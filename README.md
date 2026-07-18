# Lumora

Lumora is an AI-powered learning companion that illuminates knowledge by combining Retrieval-Augmented Generation (RAG), contextual AI, and mentor collaboration to deliver accurate, course-grounded answers.

## Demo Access

| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `demostudent@gmail.com` | `Demo@12345` |
| Mentor / Admin | `demomentor@gmail.com` | `Demo@12345` |

## What It Does

Lumora helps students ask doubts and get:

- course-based answers from ingested learning material
- recommended resources with timestamps when relevant
- fallback general answers when course material is not a good match
- mentor escalation when AI help is not enough

Mentors can:

- ingest learning content
- review escalated doubts
- reply with full thread context

## How Answers Work

The platform supports two answer modes:

### 1. RAG Mode
Used when the system finds strong matches in the ingested course content.

- answer is grounded in course material
- resources are shown
- video timestamps are included when available

Example prompts:

- `what is javascript?`
- `what is js runtime engine?`
- `what is RAG?`
- `what is LLM?`

### 2. Fallback Mode
Used when relevant course content is weak or unavailable.

- answer is generated from the model’s general knowledge
- unrelated course references are not shown

Example prompts:

- `who is the CEO of microsoft?`
- `write a bubble sort in Python`

## Core Features

### Student Experience

- ask doubts through a full-page chat or floating chat widget
- continue follow-up questions in the same thread
- view suggested resources when retrieval is relevant
- submit feedback with thumbs up or thumbs down
- escalate doubts to mentors

### Mentor Experience

- view escalated threads
- reply inside the same conversation
- ingest new knowledge into the RAG system

### Platform Features

- OpenAI embeddings with Qdrant semantic search
- MongoDB-backed doubt, response, feedback, and content storage
- JWT auth with HTTP-only cookies
- role-based access for students and mentors
- timestamp-aware resource retrieval for video content

## Architecture

### High-Level Design
![System Architecture](./public/assets/diagrams/hld.png)

```mermaid
flowchart TD
    Student["Student"]
    Mentor["Mentor / Admin"]

    subgraph Frontend ["Frontend"]
        Dashboard["Student UI"]
        MentorDash["Mentor UI"]
        IngestUI["Ingestion UI"]
    end

    subgraph Backend ["Backend"]
        Auth["Auth Middleware"]
        RAG["RAG Service"]
        Ingest["Ingestion Service"]
    end

    subgraph Storage ["Storage"]
        Mongo[("MongoDB Atlas")]
        Qdrant[("Qdrant")]
    end

    subgraph AI ["AI Services"]
        OpenAI["OpenAI API"]
        YouTube["YouTube Transcript Source"]
    end

    Student --> Dashboard
    Mentor --> MentorDash
    Mentor --> IngestUI

    Dashboard --> Auth
    MentorDash --> Auth
    IngestUI --> Auth

    Auth --> RAG
    Auth --> Ingest

    RAG --> Mongo
    RAG --> Qdrant
    RAG --> OpenAI

    Ingest --> Mongo
    Ingest --> Qdrant
    Ingest --> OpenAI
    Ingest --> YouTube
```

### RAG Flow
![RAG Pipeline](./public/assets/diagrams/rag.png)

```mermaid
sequenceDiagram
    participant UI as Student UI
    participant API as Next.js API
    participant Mongo as MongoDB
    participant Embed as OpenAI Embeddings
    participant Qdrant as Qdrant
    participant LLM as OpenAI Chat

    UI->>API: Ask doubt
    API->>Mongo: Load thread context
    API->>LLM: Rewrite search query
    API->>Embed: Create embedding
    Embed-->>API: Query vector
    API->>Qdrant: Search similar chunks
    Qdrant-->>API: Retrieved content
    API->>LLM: Generate grounded answer
    API->>Mongo: Save AI response
    API-->>UI: Answer + resources
```

### Ingestion Flow
![Ingestion Workflow](./public/assets/diagrams/ingestion.png)

```mermaid
sequenceDiagram
    participant UI as Mentor UI
    participant API as Next.js API
    participant YT as Transcript Source
    participant LLM as Chunking / Embedding
    participant Mongo as MongoDB
    participant Qdrant as Qdrant

    UI->>API: Submit content or YouTube URL
    API->>YT: Fetch metadata/transcript
    YT-->>API: Raw transcript
    API->>LLM: Clean and chunk content
    API-->>UI: Preview chunks
    UI->>API: Approve ingestion
    API->>LLM: Create embeddings
    API->>Mongo: Save content metadata
    API->>Qdrant: Upsert vectors
    API-->>UI: Success
```

## Data Model

```mermaid
erDiagram
    USER ||--o{ DOUBT : asks
    DOUBT ||--o| AI_RESPONSE : receives
    AI_RESPONSE ||--o{ RECOMMENDED_RESOURCE : contains
    CONTENT ||--o{ CHUNK : splits_into

    USER {
        string name
        string email
        string role
    }

    DOUBT {
        string title
        string description
        string status
    }

    AI_RESPONSE {
        string answer
        float confidenceScore
    }

    CONTENT {
        string title
        string url
        string type
    }
```

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- MongoDB + Mongoose
- Qdrant
- OpenAI
- Vercel-ready deployment

## Project Structure

```text
/app
  /(auth)
  /(dashboard)
  /api
/components
/lib
/models
/services
/types
```

## Qdrant Payload Shape

```ts
{
  title: string
  content: string
  url?: string
  type: "video" | "article" | "pdf_notes" | "documentation" | "text" | "course" | "playlist"
  startTime?: string
  endTime?: string
  videoId?: string
  thumbnailUrl?: string
}
```

## Setup

### 1. Install

```bash
git clone https://github.com/VidyaSagarMehar/AI-Doubt-Resolution-System.git
npm install
```

### 2. Configure Environment

Create `.env.local`:

```env
JWT_SECRET=your_secret_key
MONGODB_URI=your_mongodb_uri
OPENAI_API_KEY=your_openai_key
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_CHAT_MODEL=gpt-4o-mini
QDRANT_URL=your_qdrant_url
QDRANT_API_KEY=your_qdrant_key
QDRANT_COLLECTION=learning-content
```

### 3. Run Locally

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
```

## Security

- JWT auth with HTTP-only cookies
- role-based route protection
- protected mentor/admin functionality
- validated and sanitized inputs

## Roadmap

- Google OAuth / SSO
- LMS integrations
- direct `.srt` and `.vtt` ingestion
- cloud storage connectors
- reranking for higher retrieval precision
- Whisper-based voice ingestion

## Author

Created by **Vidya Sagar Mehar**  
[GitHub](https://github.com/VidyaSagarMehar/) | [LinkedIn](https://www.linkedin.com/in/vidyasagarmehar/)
