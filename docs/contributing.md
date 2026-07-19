# Open Source Contributing Guide

Thank you for your interest in contributing to **Lumora**! We welcome contributions from developers, AI engineers, educators, and open-source enthusiasts.

---

## 1. Code of Conduct & Open Source Values

Lumora strives to foster an open, welcoming, and inclusive community. Please adhere to the following principles:
- **Respect & Empathy**: Use welcoming language and respect diverse viewpoints.
- **Focus on Quality**: Ensure code is well-tested, documented, and type-safe.
- **Constructive Review**: Provide thoughtful, actionable feedback during pull request reviews.

---

## 2. Getting Started & Local Workflow

### 2.1. Fork & Clone Repository
1. Fork the repository on GitHub: [github.com/VidyaSagarMehar/Lumora-AI-RAG](https://github.com/VidyaSagarMehar/Lumora-AI-RAG).
2. Clone your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Lumora-AI-RAG.git
   cd Lumora
   ```

### 2.2. Install Dependencies & Setup Environment
```bash
npm install
cp .env.example .env.local
```

Fill in your MongoDB, OpenAI, and Qdrant credentials in `.env.local`.

---

## 3. Branching & Commit Conventions

### 3.1. Git Branch Naming
Name your branches descriptively according to the type of work:
- Feature: `feat/voice-chat-whisper`
- Bugfix: `fix/qdrant-score-threshold`
- Documentation: `docs/prompt-engineering-update`
- Refactor: `refactor/doubt-service`

### 3.2. Commit Message Format
We follow Conventional Commits standard formatting:

```text
<type>(<scope>): <short description>

[optional body]
```

#### Allowed Types:
- **`feat`**: A new user-facing feature or API.
- **`fix`**: A bug fix.
- **`docs`**: Documentation changes only.
- **`refactor`**: Code changes that neither fix a bug nor add a feature.
- **`style`**: Formatting, missing semi-colons, white-space changes.
- **`test`**: Adding or updating automated tests.

#### Example Commits:
```bash
git commit -m "feat(rag): add multi-turn conversation query rewriting"
git commit -m "fix(auth): set secure flag on http-only cookies in production"
git commit -m "docs(api): update OpenAPI response payload examples"
```

---

## 4. Coding & Architecture Standards

1. **TypeScript Strictness**: Avoid `any` wherever possible. Define explicit interfaces in `types/index.ts`.
2. **React 19 Server/Client Boundaries**: Mark client interactive components explicitly with `'use client'`. Keep data-fetching handlers server-side.
3. **Tailwind CSS Styling**: Use standard Tailwind utility classes. Follow dynamic light/dark mode color variables.
4. **Error Handling**: Wrap asynchronous operations in `try/catch` blocks and return standardized JSON error bodies: `{ "error": "Descriptive message" }`.

---

## 5. Submitting Pull Requests (PRs)

1. Ensure your local build compiles cleanly with zero TypeScript errors:
   ```bash
   npm run build
   ```
2. Push your feature branch to your GitHub fork:
   ```bash
   git push origin feat/your-feature-name
   ```
3. Open a Pull Request against `main` on the primary Lumora repository.
4. Fill in the PR template describing changes made, motivation, and verification steps.

---

## 6. Navigation Links

- **Repository Landing Page**: [README.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/README.md)
- **Codebase Folder Structure**: [docs/folder-structure.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/folder-structure.md)
- **System Architecture**: [docs/architecture.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/architecture.md)
