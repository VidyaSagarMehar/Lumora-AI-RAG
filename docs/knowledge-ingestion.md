# Knowledge Ingestion & Content Processing Pipeline

The **Knowledge Ingestion Engine** in Lumora empowers mentors and administrators to transform raw educational content — including YouTube lecture URLs, text documentation, PDF notes, and course modules — into highly structured, vector-indexed learning chunks.

---

## 1. Ingestion Sequence Diagram

![Ingestion Workflow](../public/assets/diagrams/ingestion.png)

```mermaid
sequenceDiagram
    autonumber
    actor Mentor as Mentor / Admin UI
    participant API as Next.js API (/api/admin/ingest)
    participant YT as YouTube Service (youtube.service.ts)
    participant Chunk as Chunking Service (chunking.service.ts)
    participant Mongo as MongoDB Atlas
    participant Embed as OpenAI (text-embedding-3-small)
    participant Qdrant as Qdrant Vector Engine

    Mentor->>API: Submit URL or Raw Text (Title, Type, Tags)
    API->>Mongo: Check URL for prior ingestion
    alt URL Already Exists
        Mongo-->>API: Duplicate Found
        API-->>Mentor: Return 400 Bad Request ("URL already ingested")
    end
    opt Input is YouTube Video URL
        API->>YT: Extract video metadata & transcript
        YT-->>API: Raw Transcript + Timestamps + Video Metadata
    end
    API->>Chunk: Clean & Chunk raw text via LLM (gpt-4o-mini)
    Chunk-->>API: Array of Structured Chunks (Text, Topic, Timestamps)
    API-->>Mentor: Return Chunk Preview Payload
    Mentor->>API: Approve Ingestion Execution
    API->>Embed: Batch generate 1536-dim vector embeddings
    Embed-->>API: Array of Embeddings
    API->>Mongo: Save raw content + chunk metadata array
    API->>Qdrant: Bulk upsert points with payload metadata into 'learning-content'
    Qdrant-->>API: 200 OK Upsert Complete
    API-->>Mentor: Display Ingestion Success & Chunk Metrics
```

---

## 2. Ingestion Execution Stages

### Stage 1: Pre-Flight Deduplication Check
Before initiating AI chunking or vector creation, Lumora performs a fast indexed URL check in MongoDB (`ingestion.service.ts`):
```typescript
if (input.url) {
  const existingUrl = await Content.findOne({ url: input.url }).select("_id").lean();
  if (existingUrl) {
    throw new Error(`Content with URL ${input.url} has already been ingested.`);
  }
}
```

---

### Stage 2: YouTube Transcript Extraction
When a YouTube URL is provided, `youtube.service.ts` parses the `videoId`, fetches metadata (title, channel, thumbnail), and attempts to retrieve raw caption lines with start timestamps and duration:
```typescript
const metadata = await fetchYouTubeMetadata(url);
const rawTranscript = await fetchYouTubeTranscript(videoId);
```

---

### Stage 3: LLM Clean & Semantic Chunking (`chunking.service.ts`)
Rather than relying on fixed character splitters (e.g., 500 characters) which break context across sentences, Lumora uses `gpt-4o-mini` with strict JSON schema outputs to split text into self-contained educational modules:

```typescript
const systemPrompt = `
You are an expert educational content cleaner and chunker.
Given raw text (or transcript), split it into clean, self-contained educational chunks.

Rules:
1. Remove filler words, sponsor intros, and conversational noise.
2. Group related explanations into chunks of roughly 150-300 words.
3. For each chunk, provide:
   - "topic": A 2-5 word concise summary of the concept.
   - "text": Cleaned markdown text.
   - "startTime": (Optional) "MM:SS" format if transcript.
   - "endTime": (Optional) "MM:SS" format if transcript.

Return ONLY a valid JSON array of objects.
`;
```

---

### Stage 4: Interactive Mentor Preview Modal
Lumora features a **Human-in-the-Loop Review Stage**. When a mentor submits a video or article:
1. Lumora returns raw generated chunks to the UI preview modal.
2. The mentor can inspect topic titles, timestamp alignments, and text content.
3. The mentor clicks **Confirm & Ingest**, triggering atomic vector generation and database commits.

---

### Stage 5: Batch Embedding & Dual Persistence

#### 1. Batch Embedding Prompt Preparation
Each chunk is prefixed with document title and topic to embed contextual hierarchy:
```typescript
const textsToEmbed = rawChunks.map(
  (chunk) => `Title: ${input.title}\nTopic: ${chunk.topic}\n\n${chunk.text}`
);
```

#### 2. Atomic Database Sync
- **MongoDB Atlas**: Stores raw content string, tags, video metadata, and an array of chunk metadata objects (including `embeddingId`).
- **Qdrant Vector Engine**: Upserts point objects containing vector arrays and payload fields:
```typescript
qdrantPoints.push({
  id: embeddingId, // UUID v4
  vector: embeddings[i].embedding,
  payload: {
    title: input.title,
    content: chunk.text,
    url: input.url,
    type: input.type,
    tags: input.tags || [],
    topic: chunk.topic,
    startTime: chunk.startTime,
    endTime: chunk.endTime,
    videoId: input.youtubeMetadata?.videoId,
    thumbnailUrl: input.youtubeMetadata?.thumbnailUrl,
  },
});
```

---

## 3. Supported Content Types Matrix

| Resource Type (`type`) | Source Source | Extraction Method | Timestamp Support |
| :--- | :--- | :--- | :--- |
| **`video`** | YouTube Video URLs | Caption scraping via `youtube.service.ts` | Yes (`MM:SS` start/end) |
| **`article`** | Web Articles & Blogs | Text ingestion / DOM parser | No |
| **`pdf_notes`** | PDF Lecture Notes | Text extraction & LLM chunking | Optional page numbers |
| **`documentation`** | Code Docs & API Specs | Markdown parsing & semantic split | No |
| **`text`** | Plain Text Notes | Direct LLM semantic chunking | No |

---

## 4. Operational Best Practices

> [!TIP]
> - Always supply descriptive `tags` (e.g., `javascript`, `async`, `v8`) during ingestion to enable fast payload filtering in Qdrant.
> - For long YouTube playlists, ingest videos individually to maintain precise topic mapping per vector point.

---

## 5. Navigation Links

- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Vector Engine Specs**: [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md)
- **Database Schema Reference**: [docs/database-design.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/database-design.md)
