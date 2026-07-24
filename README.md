# FlowPilot AI

An AI-powered productivity assistant that helps you plan your day, prioritize tasks, track workflows, and measure your productivity — all in one place.

## Features

- **Dashboard** — A quick overview of your tasks, workflows, and productivity score at a glance.
- **AI Chat** — A built-in copilot that can plan your day, prioritize your tasks, analyze your workflows, and give focus tips based on your real data.
- **Task Management** — Create, organize, and complete tasks with priority levels (high, medium, low) and deadlines.
- **Workflow Tracking** — Build multi-step workflows and track progress through each step.
- **Analytics** — Visual dashboards showing daily/weekly/monthly productivity scores, a 7-day bar chart, task distribution donut chart, priority breakdown, and a productivity log history.
- **Profile** — Manage your account and personal information.
- **Settings** — Configure app preferences including light/dark theme.
- **Authentication** — Secure email/password sign-up and sign-in powered by Supabase Auth.

## Tech Stack

- **React 18** + **TypeScript** — UI framework with type safety
- **Vite** — Fast build tool and dev server
- **Tailwind CSS** — Utility-first styling with a custom color system
- **Supabase** — Backend for database, authentication, and data storage
- **Lucide React** — Icon library

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm (comes with Node.js)

### Installation

1. Clone the repository:

```bash
git clone https://github.com/<your-username>/flowpilot-ai.git
cd flowpilot-ai
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables. Create a `.env` file in the project root with your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the database migration. The SQL schema is located in `supabase/migrations/`. Run it in your Supabase SQL editor to create the required tables (`tasks`, `workflows`, `productivity_logs`) with Row Level Security enabled.

### Running the App

Start the development server:

```bash
npm run dev
```

Then open `http://localhost:5173` in your browser.

### Other Commands

```bash
npm run build       # Build for production
npm run preview     # Preview the production build locally
npm run typecheck   # Run TypeScript type checking
npm run lint        # Run ESLint
```

## Project Structure

```
src/
├── components/
│   ├── auth/          # Sign-in / sign-up screen
│   ├── layout/        # App shell with sidebar navigation
│   ├── pages/         # Main app pages (Dashboard, Chat, Tasks, etc.)
│   └── ui/            # Reusable UI components (Button, Card, Modal, etc.)
├── context/           # React context providers (Auth, Theme)
├── lib/               # Supabase client, AI engine, types, and utilities
└── App.tsx            # Root component with routing
```

## How the AI Chat Works

The AI assistant analyzes your actual tasks and workflows to give personalized responses. You can ask it things like:

- "Plan my day"
- "What should I prioritize?"
- "How's my productivity?"
- "Which workflows are stalled?"
- "Give me a focus tip"

It uses your task data (priorities, deadlines, completion status) and workflow progress to generate relevant, actionable suggestions.

## Database

The app uses Supabase (PostgreSQL) with the following tables:

- **tasks** — User tasks with title, priority, deadline, and status
- **workflows** — Multi-step processes with progress tracking
- **productivity_logs** — Daily productivity scores recorded as tasks are completed

All tables have Row Level Security (RLS) enabled so users can only access their own data.

## License

This project is open source and available under the MIT License.
