/**
 * @fileoverview Interactive setup wizard for configuring the Ollama Telegram Bot.
 * Guides users through setting up their bot token, Ollama connection, and preferences.
 */

import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import axios from 'axios';

/**
 * Configuration file path (`.env` in the project root).
 */
const CONFIG_PATH = path.join(process.cwd(), '.env');

/**
 * Environment variable template.
 */
const ENV_TEMPLATE = {
  TOKEN: 'TELEGRAM_BOT_TOKEN',
  HOST: 'OLLAMA_HOST',
  PORT: 'OLLAMA_PORT',
  MODEL: 'OLLAMA_MODEL',
  ALLOWED_IDS: 'ALLOWED_USER_IDS',
  TIMEOUT: 'OLLAMA_TIMEOUT',
} as const;

/**
 * Configuration interface for the setup wizard.
 */
interface Config {
  [ENV_TEMPLATE.TOKEN]: string;
  [ENV_TEMPLATE.HOST]: string;
  [ENV_TEMPLATE.PORT]: string;
  [ENV_TEMPLATE.MODEL]: string;
  [ENV_TEMPLATE.ALLOWED_IDS]: string;
  [ENV_TEMPLATE.TIMEOUT]: string;
}

/**
 * Loads existing configuration from the `.env` file.
 * @returns Partial configuration object with existing values.
 */
function loadExistingConfig(): Partial<Config> {
  if (!fs.existsSync(CONFIG_PATH)) {
    return {};
  }

  const content = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const config: Partial<Config> = {};

  for (const line of content.split('\n')) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue; // Skip empty lines and comments
    }

    const [key, ...rest] = trimmedLine.split('=');
    if (key && rest.length > 0) {
      const configKey = key.trim() as keyof Config;
      config[configKey] = rest.join('=').trim();
    }
  }

  return config;
}

/**
 * Saves configuration to the `.env` file.
 * @param config - The configuration object to save.
 */
function saveConfig(config: Config): void {
  const content = Object.entries(config)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  fs.writeFileSync(CONFIG_PATH, content, 'utf-8');
}

/**
 * Tests connection to Ollama and retrieves available models.
 * @param host - Ollama host address.
 * @param port - Ollama port number.
 * @returns Array of available model names, or empty array on failure.
 */
async function testOllama(host: string, port: string): Promise<string[]> {
  try {
    const response = await axios.get<{
      models: Array<{ name: string }>;
    }>(`http://${host}:${port}/api/tags`, { timeout: 5000 });

    return response.data.models?.map((m) => m.name) ?? [];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.debug(`[Setup] Ollama connection test failed: ${errorMessage}`);
    return [];
  }
}

/**
 * Prompts user for Telegram bot token.
 * @param existingValue - Existing token value (if any).
 * @returns The entered bot token.
 */
async function promptToken(existingValue?: string): Promise<string> {
  const displayValue = existingValue
    ? chalk.gray(`[${existingValue.slice(0, 10)}...]`)
    : '';

  const { token } = await inquirer.prompt<{ token: string }>([
    {
      type: 'input',
      name: 'token',
      message: `${ENV_TEMPLATE.TOKEN} ${displayValue}:`,
      default: existingValue ?? '',
      validate: (value: string) => {
        if (!value.trim()) {
          return 'Bot token is required. Get one from @BotFather on Telegram.';
        }
        return true;
      },
    },
  ]);

  return token.trim();
}

/**
 * Prompts user for Ollama host address.
 * @param existingValue - Existing host value (if any).
 * @returns The entered host address.
 */
async function promptHost(existingValue?: string): Promise<string> {
  const displayValue = existingValue ? chalk.gray(`[${existingValue}]`) : '';

  const { host } = await inquirer.prompt<{ host: string }>([
    {
      type: 'input',
      name: 'host',
      message: `${ENV_TEMPLATE.HOST} ${displayValue}:`,
      default: existingValue ?? '192.168.1.x',
      validate: (value: string) => {
        if (!value.trim()) {
          return 'Ollama host is required.';
        }
        return true;
      },
    },
  ]);

  return host.trim();
}

/**
 * Prompts user for Ollama port number.
 * @param existingValue - Existing port value (if any).
 * @returns The entered port number.
 */
async function promptPort(existingValue?: string): Promise<string> {
  const displayValue = existingValue ? chalk.gray(`[${existingValue}]`) : '';

  const { port } = await inquirer.prompt<{ port: string }>([
    {
      type: 'input',
      name: 'port',
      message: `${ENV_TEMPLATE.PORT} ${displayValue}:`,
      default: existingValue ?? '11434',
      validate: (value: string) => {
        const portNum = parseInt(value, 10);
        if (Number.isNaN(portNum) || portNum < 1 || portNum > 65535) {
          return 'Please enter a valid port number (1-65535).';
        }
        return true;
      },
    },
  ]);

  return port.trim();
}

/**
 * Prompts user to select or enter an Ollama model name.
 * @param availableModels - List of models available on the Ollama server.
 * @param existingValue - Currently selected model (if any).
 * @returns The selected or entered model name.
 */
async function promptModel(
  availableModels: string[],
  existingValue?: string
): Promise<string> {
  if (availableModels.length > 0) {
    const { selectedModel } = await inquirer.prompt<{ selectedModel: string }>([
      {
        type: 'list',
        name: 'selectedModel',
        message: 'Select Ollama model:',
        choices: [
          ...availableModels,
          new inquirer.Separator(),
          { name: '✏️  Enter manually', value: '__manual__' },
        ],
        default: existingValue,
      },
    ]);

    if (selectedModel === '__manual__') {
      const { manualModel } = await inquirer.prompt<{ manualModel: string }>([
        {
          type: 'input',
          name: 'manualModel',
          message: 'Enter model name:',
          default: existingValue ?? 'qwen3:8b',
        },
      ]);
      return manualModel.trim();
    }

    return selectedModel.trim();
  }

  // No models available, prompt manually
  const { manualModel } = await inquirer.prompt<{ manualModel: string }>([
    {
      type: 'input',
      name: 'manualModel',
      message: 'Ollama model name:',
      default: existingValue ?? 'qwen3:8b',
    },
  ]);

  return manualModel.trim();
}

/**
 * Prompts user for allowed Telegram user IDs.
 * @param existingValue - Existing allowed IDs (if any).
 * @returns Comma-separated list of user IDs.
 */
async function promptAllowedIds(existingValue?: string): Promise<string> {
  const displayValue = existingValue ? chalk.gray(`[${existingValue}]`) : '';

  const { allowedIds } = await inquirer.prompt<{ allowedIds: string }>([
    {
      type: 'input',
      name: 'allowedIds',
      message: `${ENV_TEMPLATE.ALLOWED_IDS} (comma-separated, empty = everyone) ${displayValue}:`,
      default: existingValue ?? '',
      validate: (value: string) => {
        if (!value.trim()) {
          return true; // Empty is valid (allows everyone)
        }

        const ids = value.split(',').map((id) => id.trim());
        for (const id of ids) {
          const numId = parseInt(id, 10);
          if (Number.isNaN(numId)) {
            return `Invalid user ID: ${id}. Please enter numeric IDs.`;
          }
        }
        return true;
      },
    },
  ]);

  return allowedIds.trim();
}

/**
 * Prompts user for Ollama request timeout.
 * @param existingValue - Existing timeout value (if any).
 * @returns Timeout in milliseconds as string.
 */
async function promptTimeout(existingValue?: string): Promise<string> {
  const defaultValue = existingValue ?? '300000';
  const displayValue = existingValue ? chalk.gray(`[${existingValue}ms]`) : '';

  const { timeout } = await inquirer.prompt<{ timeout: string }>([
    {
      type: 'input',
      name: 'timeout',
      message: `${ENV_TEMPLATE.TIMEOUT} (ms) ${displayValue}:`,
      default: defaultValue,
      validate: (value: string) => {
        const timeoutMs = parseInt(value, 10);
        if (Number.isNaN(timeoutMs) || timeoutMs < 5000) {
          return 'Timeout must be at least 5000ms (5 seconds).';
        }
        if (timeoutMs > 600000) {
          return 'Timeout must be at most 600000ms (10 minutes).';
        }
        return true;
      },
    },
  ]);

  return timeout.trim();
}

/**
 * Displays the configuration summary after setup.
 * @param config - The saved configuration.
 */
function displaySummary(config: Config): void {
  console.log(chalk.bold.green('\n✅ Config saved to .env\n'));
  console.log(chalk.bold('Summary:'));
  console.log(`  Bot Token    : ${config[ENV_TEMPLATE.TOKEN].slice(0, 12)}...`);
  console.log(`  Ollama       : http://${config[ENV_TEMPLATE.HOST]}:${config[ENV_TEMPLATE.PORT]}`);
  console.log(`  Model        : ${config[ENV_TEMPLATE.MODEL]}`);
  console.log(`  Timeout      : ${parseInt(config[ENV_TEMPLATE.TIMEOUT], 10) / 1000}s`);
  console.log(`  Allowed IDs  : ${config[ENV_TEMPLATE.ALLOWED_IDS] || 'everyone'}`);
  console.log();
  console.log(chalk.cyan('Run the bot with:'));
  console.log(chalk.bold('  pnpm run dev\n'));
}

/**
 * Main setup wizard function.
 */
async function main(): Promise<void> {
  console.log(chalk.bold.cyan('\n🤖 Ollama Telegram Bot — Setup Wizard\n'));

  const existing = loadExistingConfig();
  const hasConfig = Object.keys(existing).length > 0;

  let startFresh = false;

  // Ask whether to start fresh or edit existing config
  if (hasConfig) {
    const { startFreshChoice } = await inquirer.prompt<{ startFreshChoice: boolean }>([
      {
        type: 'list',
        name: 'startFreshChoice',
        message: chalk.yellow('Existing config found. What would you like to do?'),
        choices: [
          { name: '✏️  Edit existing config (keep values as-is where you skip)', value: false },
          { name: '🆕  Start from scratch (reset all values)', value: true },
        ],
      },
    ]);

    startFresh = startFreshChoice;

    if (startFresh) {
      Object.keys(existing).forEach((key) => {
        delete (existing as Record<string, unknown>)[key];
      });
      console.log(chalk.gray('\nStarting fresh...\n'));
    } else {
      console.log(chalk.gray('\nLeave blank to keep current value.\n'));
    }
  }

  // Prompt for each configuration value
  const token = await promptToken(existing[ENV_TEMPLATE.TOKEN]);
  const host = await promptHost(existing[ENV_TEMPLATE.HOST]);
  const port = await promptPort(existing[ENV_TEMPLATE.PORT]);

  // Test Ollama connection
  console.log(chalk.gray(`\n  Connecting to Ollama at ${host}:${port}...`));
  const models = await testOllama(host, port);

  let model: string;

  if (models.length > 0) {
    console.log(chalk.green(`  ✓ Connected! Found ${models.length} model(s).\n`));
    model = await promptModel(models, existing[ENV_TEMPLATE.MODEL]);
  } else {
    console.log(
      chalk.yellow(
        `  ⚠ Could not reach Ollama at ${host}:${port}. Enter model name manually.\n`
      )
    );
    model = await promptModel([], existing[ENV_TEMPLATE.MODEL]);
  }

  const allowedIds = await promptAllowedIds(existing[ENV_TEMPLATE.ALLOWED_IDS]);

  // Prompt for timeout (advanced option)
  const timeout = await promptTimeout(existing[ENV_TEMPLATE.TIMEOUT]);

  // Build and save configuration
  const config: Config = {
    [ENV_TEMPLATE.TOKEN]: token,
    [ENV_TEMPLATE.HOST]: host,
    [ENV_TEMPLATE.PORT]: port,
    [ENV_TEMPLATE.MODEL]: model,
    [ENV_TEMPLATE.ALLOWED_IDS]: allowedIds,
    [ENV_TEMPLATE.TIMEOUT]: timeout,
  };

  saveConfig(config);
  displaySummary(config);
}

// Run the setup wizard
main().catch((error) => {
  console.error(chalk.red('Setup failed:'), error.message);
  process.exit(1);
});
