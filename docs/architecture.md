# Lumora System Architecture

Welcome to the architectural specification of **Lumora** — an intelligent, course-grounded AI learning companion built to revolutionize how students interact with course materials, study guides, video lectures, and mentor support.

---

## 1. High-Level Architecture Overview

Lumora is structured as a decoupled, multi-tier cloud application built on top of the **Next.js App Router**, leveraging modern serverless API endpoints, MongoDB for structured relational metadata, Qdrant for ultra-fast high-dimensional vector similarity retrieval, and OpenAI for semantic query contextualization and response synthesis.

![High-Level Architecture](../public/assets/diagrams/hld.png)

---

## 2. Core System Components

The system architecture is divided into five distinct operational layers:

### 2.1. Client & Presentation Layer
- **Framework**: Next.js 15 (React 19) with Tailwind CSS.
- **Role**: Delivers dynamic client-side rendering for the **Student Workspace**, **Floating Chat Widget**, and **Mentor Control Center**.
- **State Management**: React state hooks combined with HTTP-only session cookies and custom toast messaging for real-time visual feedback.
- **Theme Engine**: Built-in support for light/dark dynamic modes.

### 2.2. Application & API Layer (Next.js App Router)
- **Role**: Acts as the centralized API gateway and business logic processor handling REST endpoints (`/api/auth/*`, `/api/doubts/*`, `/api/ai`, `/api/mentor/*`, `/api/admin/*`).
- **Authentication Gateway**: Intercepts requests using Next.js Edge Middleware (`middleware.ts`), verifying stateless JSON Web Tokens (JWT) stored in secure, HTTP-only cookies.
- **Input Validation & Sanitization**: Validates all incoming user requests via Zod schemas and sanitizes inputs against cross-site scripting (XSS).

### 2.3. AI & Vector Engine Layer
- **OpenAI API**: 
  - `text-embedding-3-small` (1536 dimensions) for converting study text and student search queries into dense vector spaces.
  - `gpt-4o-mini` for contextual query rewriting, content chunking, and final response synthesis.
- **Qdrant Vector Database**: 
  - Houses the `learning-content` collection containing dense vectors and rich payload metadata (`title`, `content`, `url`, `type`, `tags`, `topic`, `startTime`, `endTime`, `videoId`).
  - Executes Cosine Similarity searches with a baseline confidence threshold ($RAG\_CONFIDENCE\_THRESHOLD = 0.45$).

### 2.4. Primary Storage Layer
- **MongoDB Atlas**: 
  - Primary document store using Mongoose ORM.
  - Maintains persistent records of `User` credentials & roles, `Doubt` threads, `AIResponse` payloads, raw ingested `Content` metadata, and student `Feedback`.

### 2.5. External Ingestion Integrations
- **YouTube Transcript Engine**: Automatically extracts raw captions, video metadata, and timestamps from YouTube video URLs via direct transcript scraping fallback techniques.

---

## 3. Architecture Data Flow

```mermaid
flowchart TD
    subgraph Client ["Client Layer"]
        Student["Student UI"]
        Mentor["Mentor UI"]
    end

    subgraph Middleware ["Gateway Layer"]
        EdgeAuth["Next.js Edge Middleware (JWT Check)"]
    end

    subgraph ServiceLayer ["Service Layer"]
        RAGService["RAG Service (rag.service.ts)"]
        IngestService["Ingestion Service (ingestion.service.ts)"]
        DoubtService["Doubt Service (doubt.service.ts)"]
    end

    subgraph DataStores ["Data & AI Stores"]
        Mongo[("MongoDB Atlas")]
        QdrantDB[("Qdrant Vector DB")]
        OpenAISvc["OpenAI API (GPT-4o / Embeddings)"]
    end

    Student -->|Ask Doubt| EdgeAuth
    Mentor -->|Ingest Content / Reply| EdgeAuth

    EdgeAuth -->|Authorized Request| RAGService
    EdgeAuth -->|Authorized Ingest| IngestionService
    EdgeAuth -->|Mentor Action| DoubtService

    RAGService -->|Fetch Context History| Mongo
    RAGService -->|Query Rewrite & Vectorize| OpenAISvc
    RAGService -->|Cosine Search| QdrantDB
    RAGService -->|Synthesize Grounded Answer| OpenAISvc
    RAGService -->|Save Response| Mongo

    IngestService -->|Chunk & Embed| OpenAISvc
    IngestService -->|Save Metadata| Mongo
    IngestService -->|Upsert Vectors| QdrantDB
```

---

## 4. Architectural Principles & Key Engineering Decisions

### 4.1. Dual-Mode RAG (Grounded vs. General Knowledge Fallback)
> [!NOTE]
> Standard RAG systems suffer from hallucination when course material does not contain the answer. Lumora solves this by enforcing an explicit **Confidence Score Thresholding** mechanism.

- **Grounded RAG Mode**: Triggered when top Qdrant retrieval score is $\ge 0.45$. Formulates strict answers bounded by retrieved study chunks and appends clickable video timestamp recommendations.
- **Fallback Mode**: Triggered when top score $< 0.45$. Lumora explicitly informs the user that course material was weak or missing, providing an answer from general LLM knowledge while avoiding false recommendations.

### 4.2. Contextual Query Rewriting
Raw student doubts often contain ambiguous references like *"Explain this again"* or *"What did the author mean by that?"*. Before vector searching, Lumora passes the last 3 conversation turns through `gpt-4o-mini` to synthesize a self-contained, search-optimized query vector.

### 4.3. Seamless Human-in-the-Loop Mentor Escalation
When AI responses are inadequate or when students require human verification, Lumora enables one-click escalation. The doubt shifts from `open` to `escalated` status, appearing on the **Mentor Control Dashboard** with full AI history intact.

---

## 5. Scalability & Infrastructure Roadmap

| Layer | Horizontal Scaling Strategy | Target Capacity |
| :--- | :--- | :--- |
| **Frontend / API** | Serverless Edge Deployment via Vercel | Unlimited concurrent auto-scaling instances |
| **Vector DB** | Qdrant Cloud Cluster with HNSW indexing | $10M+$ vectors with $< 20\text{ms}$ search latency |
| **Primary DB** | MongoDB Atlas Sharded Cluster | Terabyte-scale thread & user storage |
| **Embeddings** | OpenAI Batch API / Cached Vector Store | $1000+$ ingest operations / minute |

---

## 6. System Architecture Navigation

- **High-Level Design Details**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **Low-Level Code Design**: [docs/lld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/lld.md)
- **RAG Mechanics Deep Dive**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Knowledge Ingestion Specifications**: [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md)
