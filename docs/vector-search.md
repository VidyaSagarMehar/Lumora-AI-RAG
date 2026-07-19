# Vector Search Engine & Qdrant Mechanics

Lumora utilizes **Qdrant** — an enterprise-grade, high-performance vector search engine — to store and retrieve dense vector embeddings derived from educational resources, course notes, and video transcripts.

---

## 1. Why Qdrant for Lumora?

1. **Sub-millisecond Search Latency**: Qdrant is written in Rust and implements Hierarchical Navigable Small World (HNSW) graphs, delivering $< 20\text{ms}$ query latency across millions of vectors.
2. **Rich In-Memory Payload Filtering**: Qdrant stores arbitrary JSON metadata payloads alongside vector points, allowing Lumora to retrieve full text chunks, topics, tags, and video timestamps in a single search network hop.
3. **Payload Indexing**: Supports keyword payload indexes, enabling zero-latency filtered vector searches (e.g., matching only `type: "video"` or `tags: ["javascript"]`).
4. **Developer-Friendly Cloud & Self-Host Options**: Seamlessly connects via Qdrant Cloud or local Docker containers.

---

## 2. Vector Collection Architecture

The system operates a centralized collection named `learning-content`.

### 2.1. Vector Configuration
```typescript
{
  name: "learning-content",
  vectors: {
    size: 1536,         // OpenAI text-embedding-3-small dimension
    distance: "Cosine"  // Cosine Similarity Metric
  }
}
```

### 2.2. Distance Metric Choice: Cosine Similarity

Lumora measures semantic proximity using **Cosine Similarity**:

$$\text{Cosine Similarity}(\vec{A}, \vec{B}) = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|}$$

- **Range**: $-1.0$ (opposite direction) to $+1.0$ (identical direction).
- **Rationale**: Cosine similarity measures angle rather than vector magnitude, rendering retrieval invariant to document chunk length variations.

---

## 3. Payload Schema & Indexing

When points are upserted into Qdrant, each point holds both the 1536-dim array and a structured payload:

```typescript
export interface QdrantPayload {
  title: string;
  content: string;
  url?: string;
  type?: "video" | "article" | "pdf_notes" | "documentation" | "text" | "course" | "playlist";
  tags?: string[];
  embeddingId: string;
  topic: string;
  startTime?: string;
  endTime?: string;
  chunkIndex: number;
  videoId?: string;
  channelName?: string;
  thumbnailUrl?: string;
}
```

### Payload Index Initialization (`lib/qdrant.ts`)
To accelerate filtering operations, Lumora creates explicit payload indexes upon collection initialization:
```typescript
await client.createPayloadIndex(QDRANT_COLLECTION, {
  field_name: "tags",
  field_schema: "keyword",
});
await client.createPayloadIndex(QDRANT_COLLECTION, {
  field_name: "type",
  field_schema: "keyword",
});
```

---

## 4. Search Execution & Thresholding

### 4.1. Search Code Implementation
```typescript
const searchResults = await qdrantClient.search(QDRANT_COLLECTION, {
  vector: queryEmbedding,
  limit: 5,
  with_payload: true,
});
```

### 4.2. Score Threshold Evaluation Logic

```mermaid
flowchart TD
    QueryVector["1536-dim Query Vector"] --> QdrantSearch["Execute Qdrant Search (Limit: 5)"]
    QdrantSearch --> TopScore["Extract Top Vector Score (Score)"]
    TopScore --> CheckHistory{"Conversation History Exists?"}

    CheckHistory -->|Yes| EvaluateFollowup{"Score >= 0.22?"}
    CheckHistory -->|No| EvaluatePrimary{"Score >= 0.45?"}

    EvaluateFollowup -->|True| GroundedRAG["Activate Grounded RAG Mode"]
    EvaluateFollowup -->|False| Fallback["Activate Fallback Mode"]

    EvaluatePrimary -->|True| GroundedRAG
    EvaluatePrimary -->|False| Fallback
```

1. **Top Similarity Score Extraction**: Lumora inspects `searchResults[0].score`.
2. **Threshold Checks**:
   - Standard Baseline: `RAG_CONFIDENCE_THRESHOLD = 0.45`.
   - Multi-Turn Follow-up Tolerance: `FOLLOW_UP_RAG_THRESHOLD = 0.22`.
3. **Mode Assignment**:
   - Scores $\ge \text{Threshold} \implies$ Grounded RAG Mode (attach top 3 resource cards).
   - Scores $< \text{Threshold} \implies$ Fallback General Knowledge Mode (suppress resource cards).

---

## 5. Performance Tuning & Best Practices

> [!TIP]
> - **HNSW Graph Parameters**: For production deployments over $100\text{k}$ vectors, configure Qdrant HNSW parameters with `m: 16` and `ef_construct: 100` to maximize search precision.
> - **Batch Upserts**: Always use bulk point upserts (`upsertContentPoints()`) during content ingestion to minimize HTTP network roundtrips.

---

## 6. Navigation Links

- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Knowledge Ingestion Flow**: [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md)
- **Database Schema Guide**: [docs/database-design.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/database-design.md)
