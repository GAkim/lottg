/**
 * @fileoverview Main entry point for the Ollama Telegram Bot.
 * Initializes configuration, Ollama client, and Telegram bot.
 */

import 'dotenv/config';
import TelegramBot from 'node-telegram-bot-api';
import { loadConfig } from './config.js';
import { OllamaClient } from './ollama.js';
import { BotHandlers } from './bot.js';

/**
 * Main application entry point.
 */
async function main(): Promise<void> {
  // Load and validate configuration
  const config = loadConfig();

  // Extract host and port from URL for display
  const urlMatch = config.ollamaUrl.match(/:\/\/([^:]+):(\d+)/);
  const ollamaHost = urlMatch?.[1] ?? 'localhost';
  const ollamaPort = urlMatch?.[2] ?? '11434';

  // Initialize Ollama client with timeout
  const ollama = new OllamaClient(ollamaHost, ollamaPort, config.model, {
    timeout: config.timeout,
  });

  // Initialize Telegram bot
  const bot = new TelegramBot(config.token, { polling: true });

  // Initialize and register bot handlers
  const handlers = new BotHandlers(bot, {
    ollama,
    allowedIds: config.allowedIds,
    ollamaHost,
    ollamaPort,
  });
  handlers.register();

  // Log startup information
  console.log('🤖 Bot started');
  console.log(`   Ollama : ${config.ollamaUrl}`);
  console.log(`   Model  : ${config.model}`);
  console.log(`   Access : ${config.allowedIds.length > 0 ? config.allowedIds.join(', ') : 'everyone'}`);

  // Check Ollama connectivity
  try {
    const isReachable = await ollama.ping();
    if (isReachable) {
      console.log('   Ollama : ✅ reachable');
    } else {
      console.log('   Ollama : ⚠️  not reachable (check host/port)');
    }
  } catch (error) {
    console.log('   Ollama : ❌ connection error');
    console.error(error);
  }
}

// Handle graceful shutdown
function setupShutdownHandler(bot: TelegramBot): void {
  process.on('SIGINT', () => {
    console.log('\n👋 Shutting down bot...');
    bot.stopPolling();
    process.exit(0);
  });
}

// Start the application
main().catch((error) => {
  console.error('❌ Failed to start bot:', error.message);
  process.exit(1);
});
