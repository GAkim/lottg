# 🤖 LOTTG or (Local Ollama To Telegram Bot)

---

## ✨ Features

- 🚀 **Interactive Setup Wizard** - Easy configuration with fresh start or edit options
- 🔄 **Model Switching** - Change models on the fly with `/setmodel`
- 🔒 **Access Control** - Restrict bot usage to specific Telegram users
- 📋 **Model Discovery** - Auto-detect and list available Ollama models

---

## 📋 Prerequisites

- **Node.js** 18.0 or higher
- **pnpm** (recommended) or npm
- **Ollama** instance running locally or on your network
- **Telegram Bot Token** from [@BotFather](https://t.me/BotFather)

---

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone https://github.com/GAkim/lottg
cd lottg

# Install dependencies
pnpm install
```

### 2. Run the Setup Wizard

```bash
pnpm run setup
```

The wizard will guide you through:

| Step | Description |
|------|-------------|
| **Config Mode** | Start fresh or edit existing config |
| **Bot Token** | Your Telegram bot token from @BotFather |
| **Ollama Host** | IP/hostname of your Ollama server (e.g., `192.168.1.100`) |
| **Ollama Port** | Port number (default: `11434`) |
| **Model** | Select from available models or enter manually |
| **Allowed Users** | Telegram user IDs (leave empty for everyone) |

### 3. Start the Bot

**Development mode** (with hot reload):
```bash
pnpm run dev
```

**Production mode**:
```bash
pnpm run build
pnpm run preview
```

---

## 📖 Commands

| Command | Description | Example |
|---------|-------------|---------|
| `/start` | Welcome message with current config | `/start` |
| `/help` | Show all available commands | `/help` |
| `/new` | Start a new conversation (clears history) | `/new` |
| `/clear` | Clear conversation history (alias for `/new`) | `/clear` |
| `/model` | Display current model | `/model` |
| `/models` | List all available models on Ollama | `/models` |
| `/setmodel` | Switch to a different model | `/setmodel llama3.2:latest` |
| `/status` | Check Ollama connection status | `/status` |
| `/history` | Show conversation length | `/history` |

**Just send any regular message** to chat with the AI model!

---

## ⚙️ Configuration

### Environment Variables (.env)

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather | - | ✅ |
| `OLLAMA_HOST` | Ollama server hostname/IP | `127.0.0.1` | ✅ |
| `OLLAMA_PORT` | Ollama server port | `11434` | ✅ |
| `OLLAMA_MODEL` | Model name to use | `qwen3:8b` | ✅ |
| `OLLAMA_TIMEOUT` | Request timeout in milliseconds | `300000` (5min) | ❌ |
| `ALLOWED_USER_IDS` | Comma-separated Telegram user IDs | (empty = all) | ❌ |

> **Tip:** If you're experiencing timeout errors, increase `OLLAMA_TIMEOUT` to `600000` (10 minutes) for larger models.

### Example .env

```env
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
OLLAMA_HOST=192.168.1.100
OLLAMA_PORT=11434
OLLAMA_MODEL=qwen3:8b
OLLAMA_TIMEOUT=300000
ALLOWED_USER_IDS=123456789,987654321
```

---

## 🏗️ Project Structure

```
ollama-tg-bot/
├── src/
│   ├── index.ts      # Main entry point
│   ├── bot.ts        # Bot handlers and commands
│   ├── config.ts     # Configuration management
│   ├── ollama.ts     # Ollama API client
│   ├── setup.ts      # Interactive setup wizard
│   ├── types.ts      # TypeScript type definitions
│   └── utils.ts      # Utility functions
├── dist/             # Built output (production)
├── .env              # Configuration (created by setup)
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### Module Overview

| Module | Purpose |
|--------|---------|
| `index.ts` | Application bootstrap and initialization |
| `bot.ts` | Telegram command handlers and message processing |
| `config.ts` | Environment variable loading and validation |
| `ollama.ts` | HTTP client for Ollama API interactions |
| `setup.ts` | Interactive CLI setup wizard |
| `types.ts` | Shared TypeScript interfaces and types |
| `utils.ts` | Helper functions (markdown escaping, message splitting) |

---

## 📦 Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm run dev` | Start development server with hot reload |
| `pnpm run build` | Build for production |
| `pnpm run preview` | Run the production build |
| `pnpm run setup` | Run the interactive setup wizard |
| `pnpm run typecheck` | Check TypeScript types without building |
| `pnpm run clean` | Remove the dist directory |

---

## 🔧 Advanced Usage

### Finding Your Telegram User ID

1. Start a chat with [@userinfobot](https://t.me/userinfobot)
2. Send any message
3. The bot will reply with your user ID

### Allowing Multiple Users

Set `ALLOWED_USER_IDS` to a comma-separated list:
```env
ALLOWED_USER_IDS=123456789,987654321,111222333
```

### Connecting to Remote Ollama

Ensure your Ollama instance is accessible if you are runing ollama on different device:
```bash
# On the Ollama server, set:
OLLAMA_HOST=0.0.0.0
```

Then configure your bot:
```env
OLLAMA_HOST=192.168.1.100
```

---

## 🔧 Troubleshooting

### Request Timeout Errors

If you see `timeout of XXXms exceeded` errors:

1. **Increase the timeout** in `.env`:
   ```env
   OLLAMA_TIMEOUT=600000  # 10 minutes
   ```

2. **Use a smaller/faster model** - Larger models take longer to generate responses

3. **Check Ollama server performance** - Ensure your server has enough RAM and CPU

### Connection Refused

If you see `ECONNREFUSED` errors:

1. **For remote Ollama**, set on the server:
   ```bash
   export OLLAMA_HOST=0.0.0.0
   ollama serve
   ```

### Bot Not Responding

1. **Check bot token** - Ensure it's valid from @BotFather

2. **Check allowed users** - If `ALLOWED_USER_IDS` is set, your Telegram ID must be in the list

---

## 🛠️ Development

### Building from Source

```bash
# Install dependencies
pnpm install

# Type check
pnpm run typecheck

# Build for production
pnpm run build
```

### Adding New Commands

1. Add the handler in `src/bot.ts`
2. Register it in the `register()` method
3. Update the `/help` command description

---

## 📝 License

MIT License - feel free to use and modify!

---

## 🙏 Acknowledgments

- [Ollama](https://ollama.ai) - Local LLM runtime
- [Telegraf](https://telegraf.js.org) / [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api) - Telegram bot framework
- [Vite](https://vitejs.dev) - Build tool
- [TypeScript](https://typescriptlang.org) - Programming language
