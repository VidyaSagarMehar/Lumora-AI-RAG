<p align="center">
  <img src="./public/assets/lumora-logo.png" alt="Lumora Logo" width="180" />
</p>

<h1 align="center">Lumora</h1>

<p align="center">
  <strong>Your Intelligent Learning Companion</strong>
</p>

<p align="center">
  Lumora is an AI-powered learning platform that illuminates knowledge by combining Retrieval-Augmented Generation (RAG), contextual AI, video timestamp retrieval, and seamless human mentor escalation to deliver accurate, course-grounded answers.
</p>

<p align="center">
  <a href="./docs/pitch-deck.md"><img src="https://img.shields.io/badge/Pitch_Deck-15_Slides-FF4500?style=for-the-badge&logo=slides&logoColor=white" alt="Pitch Deck" /></a>
  <a href="#-demo-access"><img src="https://img.shields.io/badge/Demo-Available-success?style=for-the-badge&logo=vercel" alt="Demo Status" /></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js" alt="Next.js 15" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript" alt="TypeScript" /></a>
  <a href="https://openai.com"><img src="https://img.shields.io/badge/OpenAI-GPT--4o--mini-412991?style=for-the-badge&logo=openai" alt="OpenAI" /></a>
  <a href="https://qdrant.tech"><img src="https://img.shields.io/badge/Qdrant-Vector_DB-red?style=for-the-badge&logo=qdrant" alt="Qdrant" /></a>
  <a href="https://www.mongodb.com"><img src="https://img.shields.io/badge/MongoDB-Atlas-green?style=for-the-badge&logo=mongodb" alt="MongoDB" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-CSS-38BDF8?style=for-the-badge&logo=tailwind-css" alt="Tailwind" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License MIT" /></a>
</p>

---

## 🔑 Demo Access Credentials

Test Lumora instantly using pre-seeded role credentials:

| Role | Email | Password | Allowed Access |
| :--- | :--- | :--- | :--- |
| **Student** | `demostudent@gmail.com` | `Demo@12345` | Ask Doubts, View Resources, Escalate Threads, Rate Answers |
| **Mentor / Admin** | `demomentor@gmail.com` | `Demo@12345` | Mentor Dashboard, Ingest Content, Reply to Escalations, System Gaps |

---

## 📑 Table of Contents

- [The Problem](#-the-problem)
- [The Solution](#-the-solution)
- [Product Highlights](#-product-highlights)
- [Why Lumora?](#-why-lumora)
- [System Architecture](#-system-architecture)
- [RAG Pipeline Engine](#-rag-pipeline-engine)
- [Knowledge Ingestion Flow](#-knowledge-ingestion-flow)
- [Project Folder Structure](#-project-folder-structure)
- [Tech Stack](#-tech-stack)
- [Feature Matrix](#-feature-matrix)
- [Quick Start & Installation](#-quick-start--installation)
- [Environment Variables](#-environment-variables)
- [API Overview](#-api-overview)
- [Security & Performance](#-security--performance)
- [Engineering Challenges](#-engineering-challenges)
- [Future Roadmap](#-future-roadmap)
- [Documentation Suite Hub](#-documentation-suite-hub)
- [Author & License](#-author--license)

---

## 💡 The Problem

Students enrolled in modern technical courses spend upwards of **$30\%$ of their study time searching for answers** across fragmented tools:

```text
               ┌──────────────────────────────────────────────┐
               │    Fragmented Learning Resource Chaos        │
               └──────────────────────┬───────────────────────┘
                                      │
        ┌───────────────┬─────────────┼─────────────┬───────────────┐
        ▼               ▼             ▼             ▼               ▼
┌──────────────┐ ┌────────────┐ ┌──────────┐ ┌────────────┐ ┌──────────────┐
│ YouTube Vids │ │ PDF Notes  │ │ Lecture  │ │ Docs & API │ │ Mentor Slack │
│ (No Search)  │ │ (Unindexed)│ │ Slides   │ │ Specs      │ │ & Discord    │
└──────────────┘ └────────────┘ └──────────┘ └────────────┘ └──────────────┘
```

- **Loss of Context**: Searching across multiple tabs interrupts deep learning focus.
- **Hallucinations in Generic AI**: General LLM chatbots manufacture plausible-sounding but wrong code or reference unstudied frameworks.
- **Unreachable Mentors**: When AI fails, students post in chat channels and wait hours or days without thread continuity.

---

## 🚀 The Solution

Lumora consolidates learning into a single, course-grounded platform that provides:

1. **Course-Grounded RAG**: Answers generated strictly from ingested lecture videos, documentation, and notes.
2. **Video Timestamp Deep Links**: Direct links to precise YouTube lecture segments (e.g., `04:12 - 08:45`).
3. **Automatic General Knowledge Fallback**: Explicit warning banners when course material is missing, falling back gracefully to LLM general knowledge without fake citations.
4. **Seamless Mentor Escalation**: One-click escalation transfers the doubt thread to human mentors with full conversation memory intact.

---

## ✨ Product Highlights

| Feature | Description | Status |
| :--- | :--- | :---: |
| **Grounded AI Chat** | Conversational doubt resolution backed by 1536-dim vector search. | ✅ Live |
| **Context Rewriting** | Multi-turn query contextualization preventing loss of conversational topic. | ✅ Live |
| **Video Timestamps** | Pinpoints exact lecture timestamps for instant video review. | ✅ Live |
| **Mentor Dashboard** | Real-time queue for review of escalated doubts and threaded replies. | ✅ Live |
| **Ingestion Preview** | Human-in-the-loop preview modal for cleaning and approving chunks. | ✅ Live |
| **Dual Theme System** | Sleek Dark Mode and Light Mode user interfaces. | ✅ Live |

---

## 🎯 Why Lumora?

> Lumora is not just another chatbot wrapper. It is an end-to-end **AI + Human Learning Ecosystem**.

```mermaid
graph LR
    StudentDoubt["Student Doubt"] --> RAGSearch["1. Semantic Vector Search (Qdrant)"]
    RAGSearch --> ThresholdCheck{"2. Score >= 0.45?"}
    
    ThresholdCheck -->|Yes| GroundedAnswer["3a. Grounded RAG Answer + Timestamp Cards"]
    ThresholdCheck -->|No| FallbackAnswer["3b. Fallback General Answer + Missing Content Banner"]
    
    GroundedAnswer --> Satisfied{"Satisfied?"}
    FallbackAnswer --> Satisfied
    
    Satisfied -->|No| Escalate["4. One-Click Escalate to Mentor"]
    Escalate --> MentorReply["5. Human Mentor Threaded Response"]
```

---

## 🏗 System Architecture

Lumora is built on a decoupled serverless architecture utilizing the **Next.js 15 App Router**, **MongoDB Atlas**, **Qdrant Vector Database**, and **OpenAI API**.

![High-Level Design Architecture](./public/assets/diagrams/hld.png)

- **Frontend & API**: Next.js Serverless Route Handlers & Edge Middleware.
- **Vector Search Engine**: Qdrant Cloud storing 1536-dim Cosine distance vectors.
- **Relational Storage**: MongoDB Atlas tracking users, doubts, AI responses, and feedback.

> 📖 **Deep Dive**: Read the complete architectural specification in [docs/architecture.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/architecture.md) and [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md).

---

## ⚡ RAG Pipeline Engine

The core RAG engine executes multi-turn context assembly, query contextualization, dense vector retrieval, dynamic threshold evaluation, and grounded answer synthesis:

![RAG Pipeline Flow](./public/assets/diagrams/rag.png)

1. **Context Loading**: Fetches last 3 thread turns from MongoDB.
2. **Query Rewriting**: `gpt-4o-mini` synthesizes a self-contained search query string.
3. **Embedding Creation**: `text-embedding-3-small` generates a 1536-dim vector.
4. **Vector Search**: Qdrant returns top 5 candidate chunks with payload metadata.
5. **Threshold Evaluation**: Scores $\ge 0.45$ trigger Grounded RAG Mode; scores $< 0.45$ trigger General Knowledge Fallback Mode.

> 📖 **Deep Dive**: Read the step-by-step pipeline mechanics in [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md) and prompt strategies in [docs/prompt-engineering.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/prompt-engineering.md).

---

## 📥 Knowledge Ingestion Flow

Mentors can effortlessly convert raw YouTube lecture URLs, Markdown documentation, and PDF notes into indexed vector points:

![Knowledge Ingestion Workflow](./public/assets/diagrams/ingestion.png)

1. **Deduplication Check**: Ensures URLs are unique in MongoDB.
2. **Transcript Scraping**: `youtube.service.ts` extracts caption lines and timestamps.
3. **Semantic Chunking**: `gpt-4o-mini` cleans noise and formats 150-300 word educational chunks with topic labels.
4. **Mentor Preview**: Mentors inspect and approve chunk cards in UI preview modal.
5. **Atomic Commit**: Batch embeddings generated and stored concurrently in MongoDB Atlas and Qdrant Cloud.

> 📖 **Deep Dive**: Read the full ingestion pipeline spec in [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md).

---

## 📂 Project Folder Structure

```text
Lumora/
├── app/                        # Next.js App Router (Pages & Serverless API Routes)
├── components/                 # React UI Components & Design System
├── lib/                        # Infrastructure Clients (MongoDB, Qdrant, OpenAI, Auth)
├── models/                     # Mongoose Relational Data Models
├── services/                   # Business Logic Layer (RAG, Ingestion, Doubt, Auth)
├── types/                      # TypeScript Contracts & Interfaces
├── public/assets/              # Logos & Architecture Diagrams
└── docs/                       # Comprehensive 17-File Documentation Suite
```

> 📖 **Deep Dive**: See full file-by-file directory explanation in [docs/folder-structure.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/folder-structure.md).

---

## 🛠 Tech Stack

| Domain | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) | Fullstack Serverless Application Framework |
| **Language** | TypeScript 5 | End-to-end strict type safety |
| **Styling** | Tailwind CSS | Modern responsive UI & dynamic dark/light themes |
| **AI Models** | OpenAI `gpt-4o-mini` & `text-embedding-3-small` | Contextual query rewriting, RAG synthesis, embeddings |
| **Vector DB** | Qdrant Cloud | 1536-dimensional Cosine vector similarity search |
| **Primary DB** | MongoDB Atlas (Mongoose) | Relational document storage for users, doubts, feedback |
| **Auth** | JWT (`jose`) + `bcryptjs` | Stateless session management via HTTP-Only cookies |
| **Deployment** | Vercel Edge Network | Global serverless deployment |

---

## 📋 Feature Matrix

### Student Experience
- 💬 Interactive chat workspace & floating quick-ask widget.
- 📌 Video resource cards with deep-linked timestamps (`04:15 - 08:30`).
- ⚡ Real-time confidence score indicators ($RAG\_MODE$ vs $FALLBACK\_MODE$).
- 🚨 One-click doubt escalation to human mentors.
- 👍 Thumbs Up / Thumbs Down feedback ratings.

### Mentor & Admin Experience
- 📊 Real-time mentor dashboard with pending escalation metrics.
- 💬 Threaded response editor with context retention.
- 📥 Video URL & documentation chunk preview and ingestion modal.
- 🎯 System Gap telemetry highlighting missing course topics.

> 📖 **Deep Dive**: Learn about database schemas in [docs/database-design.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/database-design.md) and vector payload indexing in [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md).

---

## ⚙️ Quick Start & Installation

### 1. Clone & Install
```bash
git clone https://github.com/VidyaSagarMehar/Lumora-AI-RAG.git
cd Lumora
npm install
```

### 2. Configure Environment
Create `.env.local`:
```env
JWT_SECRET=your_secret_key_min_32_chars
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/lumora
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_CHAT_MODEL=gpt-4o-mini
QDRANT_URL=https://xyz-example.qdrant.tech:6333
QDRANT_API_KEY=your_qdrant_api_key
QDRANT_COLLECTION=learning-content
```

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

> 📖 **Deep Dive**: Read full production deployment guide in [docs/deployment.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/deployment.md).

---

## 🔐 Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `JWT_SECRET` | Yes | Secret key used to sign stateless JWT cookies |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `OPENAI_API_KEY` | Yes | OpenAI API Key |
| `QDRANT_URL` | Yes | Qdrant Vector Cloud HTTP cluster endpoint |
| `QDRANT_API_KEY` | Yes | Qdrant Cloud API Secret Key |
| `QDRANT_COLLECTION`| No | Collection name (Default: `learning-content`) |

---

## 📡 API Overview

All API endpoints reside under `/app/api`:

- `POST /api/auth/signup` - Register student or mentor accounts.
- `POST /api/auth/login` - Authenticate & set HTTP-Only JWT cookie.
- `POST /api/doubts` - Create new student doubt thread.
- `POST /api/ai` - Trigger contextual RAG response generation.
- `POST /api/escalate` - Escalate doubt status to `escalated`.
- `POST /api/mentor/reply` - Post mentor response to escalated doubt.
- `POST /api/admin/ingest` - Ingest clean content chunks into Qdrant & MongoDB.

> 📖 **Deep Dive**: Read complete request/response schemas in [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md).

---

## 🛡 Security & Performance

- **Token Security**: Tokens stored strictly in `HttpOnly`, `SameSite=Lax`, `Secure` cookies.
- **Input Sanitization**: User inputs stripped of malicious script tags via `sanitize-html`.
- **Request Validation**: Schema parsing via strict Zod definitions.
- **Prompt Injection Defense**: Untrusted user inputs demarcated inside system prompt boundaries.

> 📖 **Deep Dive**: Read full security guide in [docs/security.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/security.md) and auth details in [docs/authentication.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/authentication.md).

---

## 🧠 Engineering Challenges & Lessons Learned

1. **Context Loss in Multi-Turn Doubts**: Solved by implementing an explicit LLM Query Rewriter turn (`0.0` temp) prior to vector search.
2. **RAG Hallucinations & False Citations**: Resolved by introducing dual similarity score thresholds ($0.45$ baseline / $0.22$ follow-up) to suppress resource cards when retrieval score is low.
3. **Fixed Character Chunking Flaws**: Solved by replacing fixed character splitters with LLM semantic chunking, outputting clean educational modules with topic titles and timestamp ranges.

---

## 🗺 Future Roadmap

- 🎙 **Whisper Voice Chat**: Direct audio recording & transcription.
- 📑 **Google Drive & Notion Connectors**: Real-time cloud knowledge synchronization.
- 🎴 **Automated Quiz & Flashcard Generation**: Interactive study cards derived from vector chunks.
- 🔍 **Hybrid Search & Reranking**: Cohere Rerank v3 + BM25 sparse keyword fusion.

> 📖 **Deep Dive**: Read the complete strategic roadmap in [docs/future-roadmap.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/future-roadmap.md).

---

## 📚 Documentation Suite Hub

Lumora includes a **17-file technical documentation suite** located in the `docs/` folder:

| Document | Topic |
| :--- | :--- |
| 🚀 [docs/pitch-deck.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/pitch-deck.md) | Premium 15-Slide Hackathon Pitch Deck & Speaker Notes |
| 📐 [docs/architecture.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/architecture.md) | High-Level Architecture & Component Overview |
| 🏢 [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md) | High-Level Design (HLD) Specification |
| 🔧 [docs/lld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/lld.md) | Low-Level Design (LLD) & Code Architecture |
| ⚡ [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md) | RAG Pipeline Sequence & Mathematical Specs |
| 📥 [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md) | Content Ingestion & Semantic Chunking Guide |
| 🗄 [docs/database-design.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/database-design.md) | MongoDB Schemas & ER Modeling Guide |
| 🎯 [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md) | Qdrant Vector Engine & Cosine Metrics |
| 🤝 [docs/mentor-workflow.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/mentor-workflow.md) | Mentor Collaboration & Escalation Mechanics |
| 🔑 [docs/authentication.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/authentication.md) | JWT & Session Architecture Guide |
| 🛡 [docs/security.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/security.md) | Security Practices & Risk Mitigation |
| 🚀 [docs/deployment.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/deployment.md) | Vercel, Mongo & Qdrant Deployment Guide |
| 📡 [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md) | Complete REST API Reference Specifications |
| 📂 [docs/folder-structure.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/folder-structure.md) | Codebase Directory & Conventions Guide |
| 💬 [docs/prompt-engineering.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/prompt-engineering.md) | System Prompts & Guardrails Guide |
| 🛠 [docs/troubleshooting.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/troubleshooting.md) | Troubleshooting & Diagnostic FAQs |
| 🤝 [docs/contributing.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/contributing.md) | Open Source Contribution Guidelines |
| 🗺 [docs/future-roadmap.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/future-roadmap.md) | Product Roadmap & Future Architectural Expansion |

---

## 👨‍💻 Author

Created with ❤️ by **Vidya Sagar Mehar**

- **GitHub**: [@VidyaSagarMehar](https://github.com/VidyaSagarMehar)
- **LinkedIn**: [Vidya Sagar Mehar](https://www.linkedin.com/in/vidyasagarmehar/)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
