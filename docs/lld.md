# Low-Level Design (LLD) & Code Architecture

This document provides a comprehensive **Low-Level Design (LLD)** of **Lumora**, detailing TypeScript interfaces, service contracts, database schemas, utility functions, vector client setups, and API handler mechanics.

---

## 1. Primary Data Contracts & Types (`types/index.ts`)

```typescript
export type Role = "student" | "mentor" | "admin";

export type ResourceType =
  | "video"
  | "article"
  | "pdf_notes"
  | "documentation"
  | "text"
  | "course"
  | "playlist";

export type DoubtStatus = "open" | "resolved" | "escalated" | "mentor_replied";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface RecommendedResource {
  title: string;
  content: string;
  url?: string;
  type?: ResourceType;
  tags?: string[];
  embeddingId?: string;
  topic?: string;
  startTime?: string;
  endTime?: string;
  videoId?: string;
  channelName?: string;
  thumbnailUrl?: string;
  score?: number;
}
```

---

## 2. Low-Level Database Schemas (`models/`)

### 2.1. Doubt & Mentor Reply Schema (`models/Doubt.ts`)
```typescript
const mentorReplySchema = new Schema(
  {
    mentorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    mentorName: { type: String, required: true, trim: true },
    authorRole: { type: String, enum: ["student", "mentor"], default: "mentor" },
    message: { type: String, required: true, trim: true },
    recommendedResources: { type: [Schema.Types.Mixed], default: [] },
  },
  { _id: true, timestamps: true }
);

const doubtSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["open", "resolved", "escalated", "mentor_replied"],
      default: "open",
      index: true,
    },
    mentorReplies: { type: [mentorReplySchema], default: [] },
  },
  { timestamps: true }
);
```

### 2.2. AI Response Schema (`models/AIResponse.ts`)
```typescript
const aiResponseSchema = new Schema(
  {
    doubtId: { type: Schema.Types.ObjectId, ref: "Doubt", required: true, unique: true, index: true },
    answer: { type: String, required: true },
    confidenceScore: { type: Number, required: true, default: 0 },
    answerSource: { type: String, enum: ["rag", "fallback"], default: "fallback" },
    recommendedResources: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);
```

### 2.3. Ingested Content Schema (`models/Content.ts`)
```typescript
const contentChunkSchema = new Schema({
  text: { type: String, required: true },
  topic: { type: String, required: true },
  startTime: { type: String },
  endTime: { type: String },
  chunkIndex: { type: Number, required: true },
  embeddingId: { type: String, required: true, index: true },
});

const contentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    rawContent: { type: String, required: true },
    chunks: [contentChunkSchema],
    url: { type: String, trim: true, index: true },
    type: { type: String, default: "text" },
    tags: { type: [String], default: [] },
    videoId: { type: String },
    channelName: { type: String },
    thumbnailUrl: { type: String },
  },
  { timestamps: true }
);
```

---

## 3. Infrastructure Clients & Utility Implementations (`lib/`)

### 3.1. Qdrant Vector Client & Collection Initializer (`lib/qdrant.ts`)
```typescript
import { QdrantClient } from "@qdrant/js-client-rest";

export const QDRANT_COLLECTION = process.env.QDRANT_COLLECTION || "learning-content";

export function getQdrantClient(): QdrantClient {
  const url = process.env.QDRANT_URL;
  const apiKey = process.env.QDRANT_API_KEY;
  if (!url) throw new Error("QDRANT_URL is not set.");
  return new QdrantClient({ url, apiKey });
}

export async function ensureQdrantCollection(): Promise<void> {
  const client = getQdrantClient();
  const result = await client.getCollections();
  const exists = result.collections.some((c) => c.name === QDRANT_COLLECTION);

  if (!exists) {
    await client.createCollection(QDRANT_COLLECTION, {
      vectors: { size: 1536, distance: "Cosine" },
    });
    // Create Payload Indexes for fast metadata filtering
    await client.createPayloadIndex(QDRANT_COLLECTION, {
      field_name: "tags",
      field_schema: "keyword",
    });
    await client.createPayloadIndex(QDRANT_COLLECTION, {
      field_name: "type",
      field_schema: "keyword",
    });
  }
}
```

### 3.2. OpenAI Singleton Initialization (`lib/openai.ts`)
```typescript
import OpenAI from "openai";

export const OPENAI_EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
export const OPENAI_CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";

let clientInstance: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (clientInstance) return clientInstance;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");
  clientInstance = new OpenAI({ apiKey });
  return clientInstance;
}
```

---

## 4. Service Core Implementations (`services/`)

### 4.1. Semantic Ingestion & Batch Vector Upsert (`services/ingestion.service.ts`)
1. **URL Uniqueness Check**: Queries MongoDB `Content` by URL to reject duplicate content.
2. **Chunking Pipeline**: Invokes `cleanAndChunkContent()` via `gpt-4o-mini` to extract structured JSON chunks containing clean markdown text, concise topic labels, and video timestamps (`startTime`/`endTime`).
3. **Batch Vector Embedding**: Combines document title, topic, and text into embedding prompts (`Title: {title}\nTopic: {topic}\n\n{text}`) and passes the batch to OpenAI `text-embedding-3-small`.
4. **Synchronized Persistence**:
   - Saves content metadata and chunk definitions into MongoDB Atlas.
   - Upserts 1536-dimensional vector points into Qdrant vector space with UUID point keys.

### 4.2. RAG Execution & Dual-Mode Answer Engine (`services/rag.service.ts`)
```typescript
const RAG_CONFIDENCE_THRESHOLD = 0.45;
const FOLLOW_UP_RAG_THRESHOLD = 0.22;

export async function generateAIResponseForDoubt(doubtId: string) {
  // 1. Load context history (last 3 turns)
  const historyDoubts = await Doubt.find({ userId, _id: { $ne: doubtId } })
    .sort({ createdAt: -1 }).limit(3).lean();

  // 2. Query Rewriting (Contextualization)
  let searchSourceText = `${doubt.title}\n\n${doubt.description}`;
  if (conversationHistory) {
    searchSourceText = await rewriteQueryWithLLM(conversationHistory, searchSourceText);
  }

  // 3. Embedding & Search
  const queryEmbedding = await createEmbedding(searchSourceText);
  const similarDocuments = await searchSimilarContent(queryEmbedding);
  const confidenceScore = similarDocuments[0]?.score ?? 0;

  // 4. Threshold Evaluation
  const hasStrongContext = confidenceScore >= RAG_CONFIDENCE_THRESHOLD;

  // 5. Prompt Selection & LLM Synthesis
  const systemPrompt = hasStrongContext ? GROUNDED_RAG_PROMPT : FALLBACK_PROMPT;
  const answer = await synthesizeLLMAnswer(systemPrompt, userPrompt);

  // 6. Persistence & Resource Linking
  return await AIResponse.findOneAndUpdate(
    { doubtId: doubt._id },
    { answer, confidenceScore, answerSource: hasStrongContext ? "rag" : "fallback", recommendedResources },
    { upsert: true, new: true }
  );
}
```

---

## 5. Middleware & API Route Guard Architecture

```mermaid
flowchart LR
    ClientReq["Incoming HTTP Request"] --> EdgeMiddleware["middleware.ts"]
    EdgeMiddleware -->|Read Cookie auth_token| VerifyJWT["jose.jwtVerify(token)"]
    VerifyJWT -->|Invalid / Expired| RedirectAuth["401 Unauthorized / Redirect /login"]
    VerifyJWT -->|Valid Student| CheckRoute["Route Authorization Guard"]
    CheckRoute -->|Access /mentor route| Forbidden["403 Forbidden"]
    CheckRoute -->|Access /dashboard route| Allow["Attach X-User-Id & X-User-Role Headers"]
    Allow --> RouteHandler["Next.js Route Handler (/api/...)"]
```

---

## 6. Related Technical Specs

- **High-Level System Design**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Database Schema Deep Dive**: [docs/database-design.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/database-design.md)
