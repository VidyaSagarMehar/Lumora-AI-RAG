# Database Schemas & Data Modeling Guide

Lumora employs a hybrid persistence model: **MongoDB Atlas** serves as the primary document database for relational metadata, user profiles, chat threads, and mentor escalation states, while **Qdrant Vector Database** handles high-dimensional semantic search payloads.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o{ DOUBT : "creates / asks"
    USER ||--o{ MENTOR_REPLY : "authors (as mentor)"
    DOUBT ||--o| AIRESPONSE : "receives"
    DOUBT ||--o{ MENTOR_REPLY : "contains thread replies"
    DOUBT ||--o{ FEEDBACK : "evaluates"
    CONTENT ||--o{ CHUNK : "splits into"
    CHUNK ||--o| QDRANT_POINT : "maps to vector point"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "student | mentor | admin"
        date createdAt
        date updatedAt
    }

    DOUBT {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string description
        string status "open | resolved | escalated | mentor_replied"
        array mentorReplies
        date createdAt
        date updatedAt
    }

    AIRESPONSE {
        ObjectId _id PK
        ObjectId doubtId FK, UK
        string answer
        float confidenceScore
        string answerSource "rag | fallback"
        array recommendedResources
        date createdAt
        date updatedAt
    }

    CONTENT {
        ObjectId _id PK
        string title
        string rawContent
        string url UK
        string type
        array tags
        array chunks
        string videoId
        string channelName
        string thumbnailUrl
        date createdAt
        date updatedAt
    }

    FEEDBACK {
        ObjectId _id PK
        ObjectId doubtId FK
        ObjectId userId FK
        string rating "helpful | unhelpful"
        string comment
        date createdAt
    }
```

---

## 2. MongoDB Collection Specifications

### 2.1. `User` Collection (`models/User.ts`)
Stores user accounts, role definitions, and credentials:

```typescript
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["student", "mentor", "admin"], default: "student", index: true },
  },
  { timestamps: true }
);
```

---

### 2.2. `Doubt` Collection (`models/Doubt.ts`)
Maintains student doubt threads, escalation state, and threaded mentor replies:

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

---

### 2.3. `AIResponse` Collection (`models/AIResponse.ts`)
Stores generated answers, confidence scores, answer mode flags, and recommended resources:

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

---

### 2.4. `Content` Collection (`models/Content.ts`)
Houses ingested educational resources, text metadata, and embedded chunk arrays:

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

### 2.5. `Feedback` Collection (`models/Feedback.ts`)
Captures student ratings and continuous quality improvement telemetry:

```typescript
const feedbackSchema = new Schema(
  {
    doubtId: { type: Schema.Types.ObjectId, ref: "Doubt", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    rating: { type: String, enum: ["helpful", "unhelpful"], required: true },
    comment: { type: String, default: "" },
  },
  { timestamps: true }
);
```

---

## 3. Database Indexing Strategy

| Collection | Index Field(s) | Index Type | Purpose |
| :--- | :--- | :--- | :--- |
| **`User`** | `email` | Unique Single Field | Ensures fast account lookup & prevents duplicate emails |
| **`Doubt`** | `userId`, `createdAt` | Compound Index | Rapidly fetches a student's conversation history in chronological order |
| **`Doubt`** | `status` | Single Field Index | Enables instant queries for mentor escalation dashboard (`status: "escalated"`) |
| **`AIResponse`** | `doubtId` | Unique Single Field | 1-to-1 rapid join between doubts and AI generated responses |
| **`Content`** | `url` | Sparse Unique Index | Prevents redundant ingestion of identical URLs |
| **`Content`** | `chunks.embeddingId` | Embedded Field Index | Connects Qdrant vector points back to raw MongoDB document chunks |

---

## 4. Qdrant Vector Point Schema

Vectors in Qdrant collection `learning-content` contain both vector arrays and rich JSON payloads:

```json
{
  "id": "e3b0c442-98fc-4c14-9621-0c1b489a2435",
  "vector": [0.0124, -0.0452, 0.0891, "... (1536 floats total)"],
  "payload": {
    "title": "JavaScript Event Loop & Microtasks",
    "content": "The microtask queue handles resolved promise callbacks with higher priority than the macrotask queue...",
    "url": "https://www.youtube.com/watch?v=8aGhZQkoFbQ",
    "type": "video",
    "tags": ["javascript", "async", "event-loop"],
    "topic": "Microtask Queue vs Macrotask Queue",
    "startTime": "05:20",
    "endTime": "08:45",
    "chunkIndex": 2,
    "videoId": "8aGhZQkoFbQ",
    "channelName": "JSConf",
    "thumbnailUrl": "https://i.ytimg.com/vi/8aGhZQkoFbQ/hqdefault.jpg"
  }
}
```

---

## 5. Navigation Links

- **High-Level Design**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **Vector Search Engine**: [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md)
- **Mentor Escalation System**: [docs/mentor-workflow.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/mentor-workflow.md)
