/**
 * @fileoverview Type definitions for the Ollama Telegram Bot.
 */

/**
 * Configuration interface for the bot.
 */
export interface BotConfig {
  /** Telegram Bot API token obtained from @BotFather */
  telegramBotToken: string;
  /** Hostname or IP address of the Ollama server */
  ollamaHost: string;
  /** Port number for the Ollama server (default: 11434) */
  ollamaPort: string;
  /** Name of the Ollama model to use (e.g., 'qwen3:8b') */
  ollamaModel: string;
  /** Comma-separated list of allowed Telegram user IDs (empty = everyone) */
  allowedUserIds: string;
  /** Request timeout in milliseconds (default: 300000 = 5 minutes) */
  ollamaTimeout: number;
}

/**
 * Parsed configuration with processed values.
 */
export interface ParsedConfig {
  /** Telegram Bot API token */
  token: string;
  /** Ollama server URL */
  ollamaUrl: string;
  /** Model name */
  model: string;
  /** Array of allowed user IDs (empty array = everyone allowed) */
  allowedIds: number[];
  /** Request timeout in milliseconds */
  timeout: number;
}

/**
 * Message role in a chat conversation.
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * A single message in the chat history.
 */
export interface ChatMessage {
  /** The role of the message sender */
  role: MessageRole;
  /** The text content of the message */
  content: string;
}

/**
 * Session state for a chat conversation.
 */
export interface ChatSession {
  /** Array of messages in the conversation history */
  history: ChatMessage[];
}

/**
 * Ollama API response for a chat completion.
 */
export interface OllamaChatResponse {
  /** The generated message from the model */
  message: {
    /** Content of the response message */
    content: string;
  };
}

/**
 * Ollama API response for listing models.
 */
export interface OllamaModelsResponse {
  /** Array of model information objects */
  models: Array<{
    /** Name of the model */
    name: string;
  }>;
}
