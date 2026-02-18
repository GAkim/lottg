/**
 * @fileoverview Ollama API client for interacting with local Ollama instances.
 * Provides chat completion, model listing, and health check functionality.
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import type { ChatMessage, ChatSession, OllamaChatResponse, OllamaModelsResponse } from './types.js';

/**
 * Options for OllamaClient configuration.
 */
export interface OllamaClientOptions {
  /** Request timeout in milliseconds (default: 300000 = 5 minutes) */
  timeout?: number;
}

/**
 * Client for interacting with the Ollama API.
 *
 * @example
 * ```ts
 * const ollama = new OllamaClient('192.168.1.100', '11434', 'qwen3:8b');
 * const session: ChatSession = { history: [] };
 * const response = await ollama.chat(session, 'Hello!');
 * ```
 */
export class OllamaClient {
  /** HTTP client for making requests to Ollama API */
  private http: AxiosInstance;
  /** Current model name */
  private model: string;
  /** Request timeout in milliseconds */
  private timeout: number;

  /**
   * Creates a new Ollama client instance.
   *
   * @param host - Hostname or IP address of the Ollama server.
   * @param port - Port number of the Ollama server.
   * @param model - Name of the model to use for chat completions.
   * @param options - Optional client configuration.
   */
  constructor(
    host: string,
    port: string,
    model: string,
    options?: OllamaClientOptions
  ) {
    this.model = model;
    this.timeout = options?.timeout ?? 300_000; // 5 minutes default
    this.http = axios.create({
      baseURL: `http://${host}:${port}`,
      timeout: this.timeout,
    });
  }

  /**
   * Sends a chat message and gets a response from the model.
   * Maintains conversation history for context-aware responses.
   *
   * @param session - The chat session containing message history.
   * @param userMessage - The user's message to process.
   * @returns The model's response text.
   * @throws {AxiosError} If the Ollama API request fails.
   *
   * @example
   * ```ts
   * const session = { history: [] };
   * const response = await ollama.chat(session, 'What is TypeScript?');
   * console.log(response); // "TypeScript is a typed superset of JavaScript..."
   * ```
   */
  async chat(session: ChatSession, userMessage: string): Promise<string> {
    // Add user message to history
    const userMsg: ChatMessage = { role: 'user', content: userMessage };
    session.history.push(userMsg);

    try {
      const response = await this.http.post<OllamaChatResponse>('/api/chat', {
        model: this.model,
        messages: session.history,
        stream: false,
      });

      const assistantMessage = response.data.message?.content ?? '';

      // Add assistant response to history
      const assistantMsg: ChatMessage = { role: 'assistant', content: assistantMessage };
      session.history.push(assistantMsg);

      return assistantMessage;
    } catch (error) {
      // Remove the user message if the request failed
      session.history.pop();

      // Provide more helpful error messages
      if (error instanceof AxiosError) {
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw new Error(
            `Request timed out after ${this.timeout / 1000}s. ` +
            'The model is taking too long to respond. Consider using a smaller/faster model.'
          );
        }
        if (error.code === 'ECONNREFUSED') {
          throw new Error(
            `Cannot connect to Ollama at ${this.http.defaults.baseURL}. ` +
            'Make sure Ollama is running and accessible.'
          );
        }
      }

      throw error;
    }
  }

  /**
   * Retrieves a list of all available models on the Ollama server.
   * 
   * @returns Array of model names.
   * @throws {Error} If the server is unreachable or returns invalid data.
   * 
   * @example
   * ```ts
   * const models = await ollama.listModels();
   * console.log(models); // ['qwen3:8b', 'llama3.2:latest', 'mistral:7b']
   * ```
   */
  async listModels(): Promise<string[]> {
    try {
      const response = await this.http.get<OllamaModelsResponse>('/api/tags');
      return response.data.models?.map((m) => m.name) ?? [];
    } catch (error) {
      const errorMessage = error instanceof AxiosError
        ? error.message
        : 'Unknown error occurred';
      console.error('[OllamaClient] Failed to list models:', errorMessage);
      return [];
    }
  }

  /**
   * Checks if the Ollama server is reachable and responding.
   * 
   * @returns True if the server is online, false otherwise.
   * 
   * @example
   * ```ts
   * const isOnline = await ollama.ping();
   * if (isOnline) {
   *   console.log('Ollama is ready!');
   * } else {
   *   console.log('Ollama is not responding');
   * }
   * ```
   */
  async ping(): Promise<boolean> {
    try {
      await this.http.get('/api/tags', { timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets the current model name.
   * 
   * @returns The name of the currently selected model.
   */
  getModel(): string {
    return this.model;
  }

  /**
   * Sets a new model to use for chat completions.
   * 
   * @param model - The name of the model to switch to.
   * 
   * @example
   * ```ts
   * ollama.setModel('llama3.2:latest');
   * ```
   */
  setModel(model: string): void {
    this.model = model;
  }
}
