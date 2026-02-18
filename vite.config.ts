import { defineConfig } from 'vite';
import { resolve } from 'path';

/**
 * Vite configuration for the Ollama Telegram Bot.
 * 
 * This configuration:
 * - Builds the bot as an SSR bundle (for Node.js execution)
 * - Externalizes Node.js dependencies and npm packages
 * - Outputs to the `dist` directory
 */
export default defineConfig({
  build: {
    // Output as ES module for Node.js
    target: 'esnext',
    
    // Enable SSR mode for proper Node.js bundling
    ssr: true,
    
    // Entry point for the build
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ollama-tg-bot',
      fileName: 'index',
      formats: ['es'],
    },
    
    // Output directory
    outDir: 'dist',
    
    // Source maps for debugging
    sourcemap: true,
    
    // Rollup-specific configuration
    rollupOptions: {
      // External dependencies (not bundled)
      external: [
        'node-telegram-bot-api',
        'axios',
        'dotenv',
        'inquirer',
        'chalk',
        /^node:.*/, // All Node.js built-in modules
      ],
      
      output: {
        dir: 'dist',
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        format: 'es',
      },
    },
    
    // Don't minify (easier debugging)
    minify: false,
  },
});
