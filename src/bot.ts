/**
 * @fileoverview Telegram bot command handlers and message processing.
 * Contains all bot logic for handling commands and user messages.
 */

import TelegramBot from 'node-telegram-bot-api';
import type { OllamaClient } from './ollama.js';
import type { ChatSession } from './types.js';
import { isUserAllowed } from './config.js';
import { escapeMarkdown, splitMessage } from './utils.js';

/**
 * Interface for bot session storage.
 * Maps chat IDs to their conversation sessions.
 */
export interface SessionStore {
  get(chatId: number): ChatSession | undefined;
  set(chatId: number, session: ChatSession): void;
  delete(chatId: number): void;
  has(chatId: number): boolean;
}

/**
 * In-memory session store implementation.
 */
export class InMemorySessionStore implements SessionStore {
  private sessions: Map<number, ChatSession> = new Map();

  get(chatId: number): ChatSession | undefined {
    return this.sessions.get(chatId);
  }

  set(chatId: number, session: ChatSession): void {
    this.sessions.set(chatId, session);
  }

  delete(chatId: number): void {
    this.sessions.delete(chatId);
  }

  has(chatId: number): boolean {
    return this.sessions.has(chatId);
  }

  /**
   * Gets or creates a session for a chat.
   * @param chatId - The Telegram chat ID.
   * @returns The chat session.
   */
  getOrCreate(chatId: number): ChatSession {
    if (!this.sessions.has(chatId)) {
      this.sessions.set(chatId, { history: [] });
    }
    return this.sessions.get(chatId)!;
  }

  /**
   * Resets (clears) the session for a chat.
   * @param chatId - The Telegram chat ID.
   */
  reset(chatId: number): void {
    this.sessions.set(chatId, { history: [] });
  }
}

/**
 * Configuration for the BotHandlers.
 */
export interface BotHandlersConfig {
  /** Ollama client instance */
  ollama: OllamaClient;
  /** List of allowed user IDs */
  allowedIds: number[];
  /** Ollama host for display */
  ollamaHost: string;
  /** Ollama port for display */
  ollamaPort: string;
}

/**
 * Handles all Telegram bot commands and messages.
 */
export class BotHandlers {
  private ollama: OllamaClient;
  private allowedIds: number[];
  private ollamaHost: string;
  private ollamaPort: string;
  private sessionStore: InMemorySessionStore;

  /**
   * Creates a new BotHandlers instance.
   * 
   * @param bot - The Telegram bot instance.
   * @param config - Configuration for handlers.
   */
  constructor(
    private bot: TelegramBot,
    config: BotHandlersConfig
  ) {
    this.ollama = config.ollama;
    this.allowedIds = config.allowedIds;
    this.ollamaHost = config.ollamaHost;
    this.ollamaPort = config.ollamaPort;
    this.sessionStore = new InMemorySessionStore();
  }

  /**
   * Registers all bot command and message handlers.
   */
  register(): void {
    this.registerStartCommand();
    this.registerHelpCommand();
    this.registerNewCommand();
    this.registerClearCommand();
    this.registerModelCommand();
    this.registerModelsCommand();
    this.registerSetModelCommand();
    this.registerStatusCommand();
    this.registerHistoryCommand();
    this.registerMessageHandler();
    this.registerErrorHandler();
  }

  /**
   * Checks if a user is allowed to use the bot.
   * @param userId - The Telegram user ID.
   * @returns True if allowed, false otherwise.
   */
  private isAllowed(userId: number): boolean {
    return isUserAllowed(userId, this.allowedIds);
  }

  /**
   * Sends an authorization error message.
   * @param chatId - The chat ID to send the message to.
   */
  private sendNotAuthorized(chatId: number): void {
    this.bot.sendMessage(chatId, '⛔ You are not authorised to use this bot.');
  }

  /**
   * Registers the /start command handler.
   */
  private registerStartCommand(): void {
    this.bot.onText(/\/start/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from?.id ?? 0;

      if (!this.isAllowed(userId)) {
        return this.sendNotAuthorized(chatId);
      }

      await this.bot.sendMessage(
        chatId,
        `👋 *Ollama Bot* ready\\!\n\n` +
        `🧠 Model: \`${escapeMarkdown(this.ollama.getModel())}\`\n` +
        `🌐 Host: \`${escapeMarkdown(this.ollamaHost)}:${this.ollamaPort}\`\n\n` +
        `Just send me a message to start chatting\\.\n` +
        `Use /help to see all commands\\.`,
        { parse_mode: 'MarkdownV2' }
      );
    });
  }

  /**
   * Registers the /help command handler.
   */
  private registerHelpCommand(): void {
    this.bot.onText(/\/help/, (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      this.bot.sendMessage(
        msg.chat.id,
        `*Available commands:*\n\n` +
        `/start — Welcome message\n` +
        `/help  — Show this help\n` +
        `/new   — Start a new conversation \\(clear history\\)\n` +
        `/clear — Clear conversation history \\(same as /new\\)\n` +
        `/model — Show current model\n` +
        `/models — List available models\n` +
        `/setmodel \\<name\\> — Switch model\n` +
        `/status — Check Ollama connection\n` +
        `/history — Show conversation length`,
        { parse_mode: 'MarkdownV2' }
      );
    });
  }

  /**
   * Registers the /new command handler (reset conversation).
   */
  private registerNewCommand(): void {
    this.bot.onText(/\/new/, (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      this.sessionStore.reset(msg.chat.id);
      this.bot.sendMessage(msg.chat.id, '🆕 New conversation started! Previous history cleared.');
    });
  }

  /**
   * Registers the /clear command handler (alias for /new - clears conversation history).
   */
  private registerClearCommand(): void {
    this.bot.onText(/\/clear/, (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      this.sessionStore.reset(msg.chat.id);
      this.bot.sendMessage(
        msg.chat.id,
        '🧹 Chat cleared! Previous conversation history has been removed.'
      );
    });
  }

  /**
   * Registers the /model command handler (show current model).
   */
  private registerModelCommand(): void {
    this.bot.onText(/\/model$/, (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      this.bot.sendMessage(
        msg.chat.id,
        `🧠 Current model: \`${escapeMarkdown(this.ollama.getModel())}\``,
        { parse_mode: 'MarkdownV2' }
      );
    });
  }

  /**
   * Registers the /models command handler (list available models).
   */
  private registerModelsCommand(): void {
    this.bot.onText(/\/models/, async (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      const chatId = msg.chat.id;
      const waitMsg = await this.bot.sendMessage(chatId, '⏳ Fetching models...');

      try {
        const models = await this.ollama.listModels();
        await this.bot.deleteMessage(chatId, waitMsg.message_id);

        if (models.length === 0) {
          return this.bot.sendMessage(chatId, '❌ No models found or Ollama unreachable.');
        }

        const list = models
          .map((m, i) => `${i + 1}\\. \`${escapeMarkdown(m)}\``)
          .join('\n');

        this.bot.sendMessage(chatId, `*Available models:*\n\n${list}`, {
          parse_mode: 'MarkdownV2',
        });
      } catch (error) {
        await this.bot.deleteMessage(chatId, waitMsg.message_id);
        this.bot.sendMessage(chatId, '❌ Error fetching models.');
        console.error('[BotHandlers] Error listing models:', error);
      }
    });
  }

  /**
   * Registers the /setmodel command handler.
   */
  private registerSetModelCommand(): void {
    this.bot.onText(/\/setmodel (.+)/, async (msg, match) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      const modelName = match?.[1]?.trim();
      if (!modelName) {
        return this.bot.sendMessage(msg.chat.id, 'Usage: /setmodel <model-name>');
      }

      this.ollama.setModel(modelName);
      this.bot.sendMessage(
        msg.chat.id,
        `✅ Model switched to \`${escapeMarkdown(modelName)}\``,
        { parse_mode: 'MarkdownV2' }
      );
    });
  }

  /**
   * Registers the /status command handler.
   */
  private registerStatusCommand(): void {
    this.bot.onText(/\/status/, async (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      const isOnline = await this.ollama.ping();
      const hostDisplay = `${this.ollamaHost}:${this.ollamaPort}`;

      if (isOnline) {
        this.bot.sendMessage(
          msg.chat.id,
          `✅ Ollama is *online*\n` +
          `🌐 \`${escapeMarkdown(hostDisplay)}\`\n` +
          `🧠 Model: \`${escapeMarkdown(this.ollama.getModel())}\``,
          { parse_mode: 'MarkdownV2' }
        );
      } else {
        this.bot.sendMessage(
          msg.chat.id,
          `❌ Ollama is *offline*\n` +
          `Cannot reach \`${escapeMarkdown(hostDisplay)}\``,
          { parse_mode: 'MarkdownV2' }
        );
      }
    });
  }

  /**
   * Registers the /history command handler.
   */
  private registerHistoryCommand(): void {
    this.bot.onText(/\/history/, (msg) => {
      if (!this.isAllowed(msg.from?.id ?? 0)) return;

      const session = this.sessionStore.getOrCreate(msg.chat.id);
      const turns = Math.floor(session.history.length / 2);

      this.bot.sendMessage(
        msg.chat.id,
        `📜 Current session: *${turns}* exchange${turns !== 1 ? 's' : ''}`,
        { parse_mode: 'MarkdownV2' }
      );
    });
  }

  /**
   * Registers the main message handler for chat messages.
   */
  private registerMessageHandler(): void {
    this.bot.on('message', async (msg) => {
      // Ignore non-text messages and commands
      if (!msg.text || msg.text.startsWith('/')) return;

      const userId = msg.from?.id ?? 0;
      const chatId = msg.chat.id;

      if (!this.isAllowed(userId)) {
        return this.sendNotAuthorized(chatId);
      }

      // Show typing indicator
      await this.bot.sendChatAction(chatId, 'typing');

      // Send interim "thinking" message
      let thinkMsg: TelegramBot.Message | null = null;
      try {
        thinkMsg = await this.bot.sendMessage(chatId, '💭 Thinking...');
      } catch (error) {
        console.error('[BotHandlers] Failed to send thinking message:', error);
      }

      const session = this.sessionStore.getOrCreate(chatId);

      try {
        const response = await this.ollama.chat(session, msg.text);

        // Delete the "thinking" message
        if (thinkMsg) {
          await this.bot.deleteMessage(chatId, thinkMsg.message_id).catch(() => {});
        }

        // Split long messages and send each chunk
        const chunks = splitMessage(response);
        for (const chunk of chunks) {
          await this.bot.sendMessage(chatId, chunk);
        }
      } catch (error: unknown) {
        // Delete the "thinking" message
        if (thinkMsg) {
          await this.bot.deleteMessage(chatId, thinkMsg.message_id).catch(() => {});
        }

        const errorMessage = error instanceof Error
          ? error.message
          : 'Unknown error occurred';

        await this.bot.sendMessage(chatId, `❌ Error: ${errorMessage}`);
        console.error('[BotHandlers] Chat error:', error);
      }
    });
  }

  /**
   * Registers error handlers for the bot.
   */
  private registerErrorHandler(): void {
    this.bot.on('polling_error', (error) => {
      console.error('[BotHandlers] Polling error:', error.message);
    });
  }
}
