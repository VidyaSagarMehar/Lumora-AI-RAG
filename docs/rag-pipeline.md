# RAG Pipeline Architecture & Mechanics

Lumora features an advanced, course-grounded **Retrieval-Augmented Generation (RAG)** engine designed specifically for technical education. Unlike simple naive RAG systems, Lumora implements **Conversation Contextualization**, **Confidence Thresholding**, **Timestamped Video Chunk Retrieval**, and **Automatic General Knowledge Fallbacks**.

---

## 1. RAG Sequence Diagram

The following sequence diagram represents the complete end-to-end execution of a student query lifecycle:

![RAG Pipeline Diagram](../public/assets/diagrams/rag.png)

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student Client
    participant API as Next.js API (/api/ai)
    participant Mongo as MongoDB Atlas
    participant LLM as OpenAI (gpt-4o-mini)
    participant Embed as OpenAI (text-embedding-3-small)
    participant Qdrant as Qdrant Vector Engine

    Student->>API: Submit Doubt ("What is JS engine?")
    API->>Mongo: Query previous 3 thread turns
    Mongo-->>API: Conversation History Context
    API->>LLM: Rewrite ambiguous query to self-contained search query
    LLM-->>API: Rewritten Query ("JavaScript runtime v8 engine definition")
    API->>Embed: Generate 1536-dim embedding vector
    Embed-->>API: Query Vector
    API->>Qdrant: Search top 5 vectors in 'learning-content'
    Qdrant-->>API: Array of Scored Documents + Payload Metadata
    API->>API: Evaluate top score vs RAG_CONFIDENCE_THRESHOLD (0.45)
    alt Top Score >= 0.45 (Grounded RAG Mode)
        API->>LLM: Synthesize answer grounded strictly in retrieved context
        LLM-->>API: Grounded Answer Text
        API->>Mongo: Store AIResponse with recommended resources & timestamp metadata
    else Top Score < 0.45 (Fallback Mode)
        API->>LLM: Synthesize brief answer using general LLM knowledge
        LLM-->>API: General Answer Text
        API->>Mongo: Store AIResponse with 'No exact course material found' banner
    end
    API-->>Student: Return AI Response Payload + Confidence Badge + Resources
```

---

## 2. Step-by-Step RAG Execution Engine

### Step 1: Conversation Context Retrieval
When a student asks a doubt, Lumora loads up to 3 recent interactions from MongoDB to maintain multi-turn thread memory:
```typescript
const historyDoubts = await Doubt.find({
  userId: doubt.userId,
  _id: { $ne: doubtId },
})
  .sort({ createdAt: -1 })
  .limit(3)
  .lean();
```

---

### Step 2: Contextual Query Rewriting
Raw user follow-ups like *"Can you explain its execution context?"* lack explicit subject names. Lumora uses `gpt-4o-mini` with zero temperature to convert conversational state into standalone search queries:
```typescript
const rewriteCompletion = await openai.chat.completions.create({
  model: OPENAI_CHAT_MODEL,
  temperature: 0,
  messages: [
    {
      role: "system",
      content:
        "You are a search query optimizer. Given a conversation history and a new student doubt, rewrite the doubt to be a self-contained, descriptive search query for vector search. Return ONLY the rewritten text.",
    },
    {
      role: "user",
      content: `History:\n${conversationHistory}\n\nNew Doubt: ${searchSourceText}`,
    },
  ],
});
```

---

### Step 3: Vector Embedding Creation
The contextualized search query string is converted into a 1536-dimensional float array using OpenAI's `text-embedding-3-small`:
```typescript
const embeddingResponse = await openai.embeddings.create({
  model: OPENAI_EMBEDDING_MODEL,
  input: searchSourceText,
});
const queryEmbedding = embeddingResponse.data[0].embedding;
```

---

### Step 4: Vector Retrieval & Cosine Similarity Search
Lumora queries Qdrant to find up to 5 nearest vector points within the `learning-content` collection using Cosine distance:
```typescript
const searchResults = await qdrant.search(QDRANT_COLLECTION, {
  vector: queryEmbedding,
  limit: 5,
  with_payload: true,
});
```

Each returned point carries rich metadata payload:
- `title`: Lesson or document name
- `content`: Extracted markdown educational text chunk
- `url`: Direct link to article or YouTube lecture
- `topic`: Extracted concept topic
- `startTime` & `endTime`: Video timestamps (e.g., `04:15` to `07:30`)
- `videoId`: YouTube ID for video preview renders

---

### Step 5: Dual Threshold Evaluation Strategy

> [!IMPORTANT]
> To prevent hallucinated recommendations or irrelevant course links, Lumora evaluates top similarity score against dynamic thresholds:

- **Primary Threshold ($RAG\_CONFIDENCE\_THRESHOLD = 0.45$)**: Governs standard doubts. Top vector score $\ge 0.45$ activates Grounded RAG Mode.
- **Follow-up Threshold ($FOLLOW\_UP\_RAG\_THRESHOLD = 0.22$)**: If active conversation history exists, Lumora lowers threshold tolerance to preserve thread continuity without interrupting student flow.

---

### Step 6: Dynamic Prompt Synthesis

#### Grounded RAG Prompt Structure
```text
System: You are a helpful, brief, and concise AI tutor. Use the retrieved study material (including video lectures) to answer accurately. Favor brevity over length. Keep answers short (max 2-3 paragraphs), use bullet points, and mention relevant video lectures if found.

User Context:
Retrieved Study Material:
Source 1: JS Event Loop Deep Dive
Timestamp: 04:12 - 08:45
Content: The call stack handles synchronous tasks while the microtask queue processes resolved promises...

Student Question: How does the event loop handle promises?
```

#### Fallback Mode Prompt Structure
If confidence score $< 0.45$, Lumora isolates the query from course content and falls back to general knowledge generation:
```text
System: No exact course material found. Answer briefly using general knowledge. Keep answers short (max 2-3 paragraphs) and explain concepts simply.
```

---

### Step 7: Final Formatting & Timestamp Recommendation Cards

When operating in **Grounded RAG Mode**, Lumora constructs up to 3 clickable **Resource Recommendation Cards** (`RecommendationList.tsx`) directly under the response text:

| Resource Field | Description | Example |
| :--- | :--- | :--- |
| **Title** | Lesson / Document Title | `JavaScript Engine & V8 Architecture` |
| **Topic** | Specific Subtopic | `Call Stack & Memory Heap` |
| **Timestamp Range** | Precise Video Segment | `03:40 - 06:15` |
| **Direct URL** | Deep Link with Timestamp Query | `https://youtube.com/watch?v=xyz&t=220s` |

---

## 3. Grounded vs. Fallback Comparison Matrix

| Metric / Behavior | Grounded RAG Mode ($\text{Score} \ge 0.45$) | Fallback Mode ($\text{Score} < 0.45$) |
| :--- | :--- | :--- |
| **Source Data** | Ingested Course Chunks | General LLM Knowledge Base |
| **Confidence Score** | High ($0.45 - 1.00$) | Low ($0.00 - 0.44$) |
| **Resource Cards** | Included with video timestamps | Suppressed to prevent wrong links |
| **UI Banner** | None (Grounded Answer) | *"No exact course material found..."* |
| **Mentor Escalation** | Available upon request | Recommended automatically |

---

## 4. Navigation Links

- **High-Level System Architecture**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **Knowledge Ingestion Flow**: [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md)
- **Vector Engine Specs**: [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md)
- **Prompt Engineering Guide**: [docs/prompt-engineering.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/prompt-engineering.md)
