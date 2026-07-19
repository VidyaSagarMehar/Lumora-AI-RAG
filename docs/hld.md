# High-Level Design (HLD) Specification

This document details the **High-Level Design (HLD)** of **Lumora**, explaining the system modules, architectural boundaries, inter-service communications, fault domains, and operational workflows.

---

## 1. High-Level Design Diagram

The overall system architecture is logically segmented into five core subsystems: Client Presentation, Gateway & Auth Middleware, Core Application Services, AI & Vector Engine, and Persistence Storage.

![High-Level Design Diagram](../public/assets/diagrams/hld.png)

---

## 2. Subsystem Decomposition

### 2.1. Client Presentation Subsystem
The client presentation layer is delivered via Next.js React 19 Client Components. It is split into three primary user views:

1. **Student Workspace Subsystem**:
   - Provides full-page interactive doubt thread interfaces (`/dashboard/doubts/[id]`).
   - Integrates floating quick-ask widget (`ChatWidget.tsx` / `ChatUI.tsx`).
   - Displays answer cards with confidence badges, source tags, video timestamp embeds, and feedback triggers (Thumbs Up/Down).
   - Escalates doubt threads to human mentors upon user request.

2. **Mentor Control Center Subsystem**:
   - Provides mentor/admin dashboards (`/mentor`) for reviewing escalated doubts.
   - Displays real-time metrics: pending escalations, resolved doubts, response rates, and system gap analytics.
   - Enables threaded mentor replies directly into student chat history.

3. **Knowledge Ingestion Interface Subsystem**:
   - Accessible by mentors/admins to upload or paste course materials, text notes, and YouTube lecture links.
   - Features an interactive **Chunk Preview Modal** allowing mentors to review, adjust, or approve clean educational chunks prior to vector embedding.

---

### 2.2. Gateway & Security Subsystem

- **Auth Middleware Gateway (`middleware.ts`)**:
  - Intercepts all incoming client requests on protected routes (`/dashboard`, `/mentor`, `/api/doubts`, `/api/mentor`, `/api/admin`).
  - Extracts and verifies stateless JSON Web Tokens (JWT) stored in HTTP-only cookies (`auth_token`).
  - Enforces Role-Based Access Control (RBAC) preventing student access to mentor endpoints.

- **Request Validator (`lib/validations.ts`)**:
  - Validates request body structures against strict Zod schemas before hitting service layers.
- **Sanitizer (`lib/sanitize.ts`)**:
  - Strips malicious HTML/script tags from user-submitted text using `sanitize-html`.

---

### 2.3. Core Application Services Subsystem

Located inside `/services`, these modular TypeScript modules encapsulate all business logic:

| Service | Responsibility | Primary Dependencies |
| :--- | :--- | :--- |
| **`rag.service.ts`** | Conversation history retrieval, query rewriting, embedding creation, Qdrant vector search, confidence evaluation, prompt building, response generation, resource attachment. | MongoDB, Qdrant, OpenAI |
| **`ingestion.service.ts`** | URL deduplication, raw text cleaning, semantic chunking execution, batch vector embedding creation, MongoDB document creation, Qdrant point upsertion. | YouTube Service, Chunking Service, Qdrant, MongoDB, OpenAI |
| **`doubt.service.ts`** | Student doubt creation, status updates, escalation workflow execution, mentor reply appendation, thread context loading. | MongoDB |
| **`youtube.service.ts`** | YouTube video ID extraction, channel/video metadata fetching, raw transcript retrieval via scraping fallbacks. | Axios / Transcript scraper |
| **`chunking.service.ts`** | Semantic text splitting, topic extraction, timestamp alignment, clean educational chunking. | OpenAI |
| **`auth.service.ts`** | User signup, login verification, password hashing, JWT generation, session cookie setting/clearing. | MongoDB, bcryptjs, jose |

---

### 2.4. Data & Vector Storage Subsystem

- **MongoDB Document Store**:
  - `User`: Handles account profiles, hashed passwords, roles (`student`, `mentor`, `admin`).
  - `Doubt`: Stores thread metadata, titles, descriptions, statuses (`open`, `escalated`, `mentor_replied`, `resolved`), and threaded mentor responses.
  - `AIResponse`: Stores generated AI answers, confidence scores, answer sources (`rag` vs `fallback`), and recommended resource arrays.
  - `Content`: Holds raw ingested course texts, metadata, tags, and array of chunk objects.
  - `Feedback`: Captures student ratings (helpful vs unhelpful) and text notes for continuous AI quality auditing.

- **Qdrant Vector Engine**:
  - Collection: `learning-content`.
  - Vector Config: 1536-dimensional Cosine distance vectors.
  - Payload Storage: Stores text content, source titles, topics, video timestamps (`startTime`, `endTime`), tags, and resource URLs directly inside vector points for zero-latency retrieval.

---

## 3. Inter-Service Communication Protocols

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Gateway as Next.js Middleware
    participant API as Doubt Route Handler
    participant RAG as RAG Service
    participant Mongo as MongoDB Atlas
    participant Qdrant as Qdrant Vector Engine
    participant OpenAI as OpenAI API

    Student->>Gateway: POST /api/doubts (JWT Cookie)
    Gateway->>API: Route Request (User Context attached)
    API->>RAG: generateAIResponseForDoubt(doubtId)
    RAG->>Mongo: Fetch Recent Doubts & AI History
    RAG->>OpenAI: Rewrite Search Query (gpt-4o-mini)
    OpenAI-->>RAG: Contextualized Search Query
    RAG->>OpenAI: Create Query Embedding (text-embedding-3-small)
    OpenAI-->>RAG: 1536-dim Query Vector
    RAG->>Qdrant: Cosine Vector Search (Limit: 5)
    Qdrant-->>RAG: Retrieved Chunks & Payload Metadata
    RAG->>RAG: Compute Top Confidence Score (Threshold >= 0.45)
    RAG->>OpenAI: Generate Grounded Answer (gpt-4o-mini)
    OpenAI-->>RAG: Synthesized Answer Text
    RAG->>Mongo: Save AIResponse Record & Link Resources
    Mongo-->>API: Saved Response Object
    API-->>Student: Return 200 OK (Answer + Confidence + Resources)
```

---

## 4. Fault Isolation & Resiliency Strategies

> [!WARNING]
> External service failures (e.g., OpenAI outage, Qdrant network timeout) must never bring down the core student workspace.

1. **Graceful Fallback Mode**: If Qdrant is unreachable or returns zero matches, the system gracefully shifts from Grounded RAG to Fallback Mode, utilizing general LLM knowledge while setting confidence score to 0.
2. **Database Connection Pooling**: MongoDB connections are cached globally across serverless invocation cycles using Mongoose `global` caching (`lib/mongodb.ts`) to prevent pool exhaustion.
3. **Qdrant Collection Auto-Provisioning**: On app startup or service calls, `ensureQdrantCollection()` verifies collection existence and automatically creates missing vector spaces and payload indexes.
4. **Duplicate Content Protection**: Ingesting identical URLs triggers an explicit pre-flight MongoDB check preventing redundant OpenAI embedding cost generation.

---

## 5. Navigation Links

- **Main Architecture Specification**: [docs/architecture.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/architecture.md)
- **Low-Level Code Implementation**: [docs/lld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/lld.md)
- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
