/**
 * @fileoverview Configuration management for the bot.
 * Handles loading environment variables and parsing them into usable config.
 */

import { BotConfig, ParsedConfig } from './types.js';

/**
 * Required environment variable keys.
 */
const ENV_KEYS = {
  TOKEN: 'TELEGRAM_BOT_TOKEN',
  HOST: 'OLLAMA_HOST',
  PORT: 'OLLAMA_PORT',
  MODEL: 'OLLAMA_MODEL',
  ALLOWED_IDS: 'ALLOWED_USER_IDS',
  TIMEOUT: 'OLLAMA_TIMEOUT',
} as const;

/**
 * Default configuration values.
 */
const DEFAULTS = {
  HOST: '127.0.0.1',
  PORT: '11434',
  MODEL: 'qwen3:8b',
  ALLOWED_IDS: '',
  TIMEOUT: 300_000, // 5 minutes in milliseconds
} as const;

/**
 * Loads configuration from environment variables.
 * @returns The parsed configuration object.
 * @throws {Error} If TELEGRAM_BOT_TOKEN is not set.
 */
export function loadConfig(): ParsedConfig {
  const rawConfig: BotConfig = {
    telegramBotToken: process.env[ENV_KEYS.TOKEN] ?? '',
    ollamaHost: process.env[ENV_KEYS.HOST] ?? DEFAULTS.HOST,
    ollamaPort: process.env[ENV_KEYS.PORT] ?? DEFAULTS.PORT,
    ollamaModel: process.env[ENV_KEYS.MODEL] ?? DEFAULTS.MODEL,
    allowedUserIds: process.env[ENV_KEYS.ALLOWED_IDS] ?? DEFAULTS.ALLOWED_IDS,
    ollamaTimeout: parseInt(process.env[ENV_KEYS.TIMEOUT] ?? String(DEFAULTS.TIMEOUT), 10),
  };

  validateConfig(rawConfig);

  return parseConfig(rawConfig);
}

/**
 * Validates that all required configuration values are present.
 * @param config - The raw configuration to validate.
 * @throws {Error} If required values are missing.
 */
function validateConfig(config: BotConfig): void {
  if (!config.telegramBotToken.trim()) {
    throw new Error(
      `Missing required environment variable: ${ENV_KEYS.TOKEN}\n` +
      'Run `pnpm run setup` to configure the bot.'
    );
  }
}

/**
 * Parses raw configuration into a usable format.
 * @param config - The raw configuration object.
 * @returns The parsed configuration with processed values.
 */
function parseConfig(config: BotConfig): ParsedConfig {
  const ollamaUrl = `http://${config.ollamaHost}:${config.ollamaPort}`;

  const allowedIds = config.allowedUserIds
    ? config.allowedUserIds
        .split(',')
        .map((id) => parseInt(id.trim(), 10))
        .filter((id): id is number => !Number.isNaN(id))
    : [];

  return {
    token: config.telegramBotToken.trim(),
    ollamaUrl,
    model: config.ollamaModel.trim(),
    allowedIds,
    timeout: config.ollamaTimeout,
  };
}

/**
 * Checks if a user ID is allowed to use the bot.
 * @param userId - The Telegram user ID to check.
 * @param allowedIds - Array of allowed user IDs.
 * @returns True if the user is allowed, false otherwise.
 */
export function isUserAllowed(userId: number, allowedIds: number[]): boolean {
  // Empty array means everyone is allowed
  return allowedIds.length === 0 || allowedIds.includes(userId);
}
