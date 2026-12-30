# CodeWatch

**AI-powered code review and bug detection**

CodeWatch helps developers review their code by finding common issues and explaining how they can improve it. It combines a static analysis engine with Google Gemini to provide useful feedback about a codebase.

## Features

- **Code scanning:** Upload a ZIP file or connect a GitHub repository.
- **Issue detection:** Find potential bugs, security problems, performance issues and code-quality concerns.
- **AI code review:** Get explanations and suggestions with help from Google Gemini.
- **AI chat:** Ask questions about your scanned codebase.
- **Live progress:** Follow scan progress while the analysis runs.
- **Quality scores:** View scores and a summary of the scan.
- **PDF reports:** Generate a report of scan results.
- **User accounts:** Sign in and manage your projects.

## How it works

1. Sign in and create a project.
2. Upload a ZIP file or connect a GitHub repository.
3. Start a code scan.
4. CodeWatch checks the files using its static analysis rules.
5. Gemini provides additional explanations and recommendations.
6. Review the results, ask questions in AI Chat, or generate a report.

## Tech Stack

| Part | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB |
| AI | Google Gemini |
| Real-time updates | Socket.io |
| Authentication | JWT, Google and GitHub OAuth |

## Run locally

### 1. Clone the repository

```bash
git clone https://github.com/Pratiksha3415/codewatch.git
cd codewatch
```

### 2. Start the backend

```bash
cd backend
npm install
```

Create a `.env` file using the project's environment variable example, then add the required configuration values.

Start the backend:

```bash
npm run dev
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown in your terminal.

## Project Links

- **GitHub:** https://github.com/Pratiksha3415/codewatch
- **Live Demo:** http://codewatch-ai.duckdns.org/

## About

CodeWatch was built to make code review easier by bringing code scanning, AI explanations and scan results into one place.

