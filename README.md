# Claude Manager UI

A beautiful, modern web interface for managing your Claude Code configuration ecosystem.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- **Dashboard** - Overview of your Claude Code configuration with quick stats and context advisor
- **Skills Browser** - Search, filter, and preview all your Claude Code skills
- **Agents Manager** - View agent configurations, model types, and trigger conditions
- **Hooks Viewer** - See configured hooks with conflict detection
- **Commands Browser** - Browse all available slash commands
- **Plugins Manager** - Enable/disable installed plugins
- **Config Editor** - Edit CLAUDE.md and settings.json with Monaco Editor (VS Code's editor)
- **Export Wizard** - Export selected configuration to any project's .claude/ directory

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + TypeScript + Vite 5 |
| UI Components | shadcn/ui + Radix UI |
| Styling | Tailwind CSS 3 (dark theme with glassmorphism) |
| Animation | Framer Motion |
| Icons | Lucide React |
| State Management | Zustand |
| Backend | Node.js + Express + TypeScript |
| Code Editor | Monaco Editor |
| Notifications | Sonner |

## Quick Start

### Prerequisites

- Node.js 18+
- npm or bun

### Installation

```bash
# Clone or navigate to the project directory
cd D:/projects/claudeCUI

# Install all dependencies (root + workspaces)
npm install
npm install --workspace=server
npm install --workspace=client
```

### Development

```bash
# Start both server and client concurrently
npm run dev
```

This will:
- Start the Express server on http://localhost:3001
- Start the Vite dev server on http://localhost:5173 (with hot reload)
- API requests from client are proxied to the server

### Production Build

```bash
# Build both server and client
npm run build

# Run the production server (serves static files)
npm run start
```

## Project Structure

```
claudeCUI/
├── package.json              # Root workspace config
├── server/                   # Express backend
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          # Server entry point
│       ├── routes/           # API route handlers
│       │   ├── scan.ts       # GET /api/scan
│       │   ├── skills.ts     # GET/PUT /api/skills
│       │   ├── agents.ts     # GET /api/agents
│       │   ├── hooks.ts      # GET/PUT /api/hooks
│       │   ├── commands.ts   # GET/PUT/DELETE /api/commands
│       │   ├── plugins.ts    # GET/POST /api/plugins
│       │   ├── config.ts     # GET/PUT /api/config
│       │   └── export.ts     # POST /api/export
│       └── utils/
│           ├── fs.ts         # File system utilities
│           ├── parser.ts     # Markdown frontmatter parser
│           └── paths.ts      # Path constants
├── client/                   # React frontend
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── components/
│       │   ├── Layout.tsx
│       │   ├── Sidebar.tsx
│       │   ├── SearchPalette.tsx
│       │   └── ui/           # shadcn-style components
│       ├── pages/
│       │   ├── Dashboard.tsx
│       │   ├── Skills.tsx
│       │   ├── Agents.tsx
│       │   ├── Hooks.tsx
│       │   ├── Commands.tsx
│       │   ├── Plugins.tsx
│       │   ├── Config.tsx
│       │   └── Export.tsx
│       ├── hooks/
│       │   ├── useApi.ts
│       │   └── useKeyboard.ts
│       └── store/
│           └── useStore.ts   # Zustand global state
├── .claude-plugin/
│   └── plugin.json           # Claude Code plugin manifest
└── .claude/
    └── commands/
        └── ui.md             # /ui command definition
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/scan | Scan ~/.claude/ directory structure |
| GET | /api/skills | Get all skills |
| PUT | /api/skills/:name | Update/create a skill |
| GET | /api/agents | Get all agents |
| GET | /api/hooks | Get hooks configuration |
| PUT | /api/hooks | Update hooks configuration |
| GET | /api/commands | Get all commands |
| PUT | /api/commands/:name | Update/create a command |
| DELETE | /api/commands/:name | Delete a command |
| GET | /api/plugins | Get all plugins |
| POST | /api/plugins/:name/toggle | Toggle plugin enabled state |
| GET | /api/config/claudemd | Get CLAUDE.md content |
| PUT | /api/config/claudemd | Update CLAUDE.md |
| GET | /api/config/settings | Get settings.json content |
| PUT | /api/config/settings | Update settings.json |
| POST | /api/export/preview | Preview export files |
| POST | /api/export/run | Execute export |

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+K / Ctrl+K | Open quick search palette |
| Esc | Close modals/panels |

## UI Design

The interface features a modern dark theme with:

- **Color Palette**: Zinc-950 background, indigo-500 primary accent
- **Glassmorphism**: Frosted glass effects on sidebar and cards
- **Smooth Animations**: Framer Motion spring physics with staggered entrances
- **Responsive Layout**: Sidebar navigation with adaptive content areas

## Claude Code Plugin

This project can be used as a Claude Code plugin. After installation:

```
/ui
```

This command starts the local server and opens the UI in your default browser.

## License

MIT
