# AI Website Builder

## Overview

A production-grade AI-powered website builder developer tool with a VS Code-inspired dark UI. Features a sign-in page, project dashboard, team management, and a 4-panel split editor with file explorer, Monaco code editor, live preview, and AI chat assistant.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, Monaco Editor, Zustand
- **AI**: OpenAI via Replit AI Integrations proxy

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── ai-website-builder/ # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server-side integration
│   └── integrations-openai-ai-react/   # OpenAI React integration
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Features

### Frontend (artifacts/ai-website-builder)
- **Sign In Page**: Name+email sign-in, stored in Zustand persist (localStorage)
- **Dashboard**: Project cards grid with Deploy button and live URL display per card
- **Team Page**: Invite members with roles (owner/editor/viewer)
- **File Explorer**: Left sidebar with file tree, icons per language type, create/delete files
- **Code Editor**: Monaco Editor (VS Code engine) with syntax highlighting for HTML/CSS/JS
- **Live Preview**: Real-time iframe rendering combined HTML/CSS/JS output; Deploy + Export buttons
- **AI Chat**: Streaming AI assistant that can write code, fix bugs, edit files automatically
- **Top Toolbar**: Project selector, create project, Run/Refresh, nav links
- **Auto-save**: Debounced auto-save on code changes
- **State Management**: Zustand for project state, auth state, and chat state

### Backend (artifacts/api-server)
- **Projects API**: CRUD for projects, auto-creates default HTML/CSS/JS files
- **Files API**: CRUD for project files with content storage
- **AI Chat API**: Streaming SSE endpoint using OpenAI GPT for code assistance
  - Parses special `file-edit` blocks to auto-apply code changes
- **Deploy API**: One-click auto-deploy pipeline
  - Creates/reuses a GitHub repo via GitHub API
  - Pushes all project files (index.html, style.css, script.js) to main branch
  - Deploys to Vercel via Vercel API (files-based deployment)
  - Polls until deployment is READY, returns live URL
  - Saves `slug` and `publishedAt` to the project record

### Database Schema (lib/db/src/schema/)
- `projects` - Project records with name/description
- `project_files` - File records with name/language/content
- `conversations` - OpenAI conversation threads
- `messages` - OpenAI conversation messages

## API Endpoints

- `GET /api/healthz` — health check
- `GET /api/projects` — list projects
- `POST /api/projects` — create project (auto-creates index.html, style.css, script.js)
- `GET /api/projects/:id` — get project with files
- `PUT /api/projects/:id` — update project
- `DELETE /api/projects/:id` — delete project
- `GET /api/projects/:id/files` — list files
- `POST /api/projects/:id/files` — create file
- `GET /api/projects/:id/files/:fileId` — get file
- `PUT /api/projects/:id/files/:fileId` — update file content
- `DELETE /api/projects/:id/files/:fileId` — delete file
- `POST /api/ai/chat` — AI chat with streaming SSE response

## API Endpoints (continued)

- `POST /api/projects/:id/deploy` — Deploy project to GitHub + Vercel, returns `{ url, slug, repoName }`
- `GET /api/projects/:id/deployment` — Get current deployment status `{ deployed, url, slug, publishedAt }`

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-set by Replit)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI proxy base URL (auto-set by Replit AI Integrations)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI proxy API key (auto-set by Replit AI Integrations)
- `GITHUB_TOKEN` — GitHub Personal Access Token with `repo` scope (user-provided secret)
- `VERCEL_TOKEN` — Vercel API token (user-provided secret)
- `VERCEL_TEAM_ID` — Optional Vercel team ID (for team accounts)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. Run codegen:
```bash
pnpm --filter @workspace/api-spec run codegen
```

DB migrations (development):
```bash
pnpm --filter @workspace/db run push
```
