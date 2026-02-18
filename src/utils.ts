/**
 * @fileoverview Utility functions for the bot.
 */

/**
 * Escapes special Markdown characters for Telegram Bot API.
 * Used when sending messages with parse_mode 'MarkdownV2'.
 * 
 * @param text - The text to escape.
 * @returns The escaped text safe for MarkdownV2 parsing.
 * 
 * @example
 * ```ts
 * escapeMarkdown('Hello_World') // Returns: 'Hello\\_World'
 * ```
 */
export function escapeMarkdown(text: string): string {
  // Telegram MarkdownV2 special characters
  const specialChars = /[_*[\]()~`>#+\-=|{}.!\\]/g;
  return text.replace(specialChars, '\\$&');
}

/**
 * Splits a long message into chunks that fit within Telegram's character limit.
 * Telegram has a 4096 character limit per message.
 * 
 * @param text - The text to split.
 * @param maxLen - Maximum length per chunk (default: 4000 to be safe).
 * @returns Array of text chunks.
 * 
 * @example
 * ```ts
 * const chunks = splitMessage('A'.repeat(5000));
 * // Returns: ['A'.repeat(4000), 'A'.repeat(1000)]
 * ```
 */
export function splitMessage(text: string, maxLen = 4000): string[] {
  if (text.length <= maxLen) {
    return [text];
  }

  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < text.length) {
    const endIndex = Math.min(startIndex + maxLen, text.length);
    chunks.push(text.slice(startIndex, endIndex));
    startIndex = endIndex;
  }

  return chunks;
}

/**
 * Formats a duration in milliseconds into a human-readable string.
 * @param ms - Duration in milliseconds.
 * @returns Formatted duration string.
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }

  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) {
    return `${seconds}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

/**
 * Truncates a string to a maximum length and adds ellipsis.
 * @param str - The string to truncate.
 * @param maxLength - Maximum length before truncation.
 * @returns Truncated string with ellipsis if needed.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.slice(0, maxLength - 3) + '...';
}
