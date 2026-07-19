# System Prompts & LLM Architecture Guide

This document details the **Prompt Engineering Strategy** employed in Lumora to ensure concise, accurate, course-grounded answers, prevent hallucinations, contextualize multi-turn conversations, and dynamically chunk raw educational resources.

---

## 1. LLM Model Selection & Hyperparameters

Lumora uses OpenAI's **`gpt-4o-mini`** model across all inference pipelines, offering an optimal balance of ultra-low latency, high reasoning fidelity, and low operational cost.

| Pipeline Stage | Purpose | Model | Temperature | Top-P | Output Format |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Query Rewriter** | Conversational Contextualization | `gpt-4o-mini` | `0.0` | `1.0` | Plain Text String |
| **Grounded RAG Mode** | Answer Synthesis from Vector Chunks | `gpt-4o-mini` | `0.2` | `1.0` | Grounded Markdown |
| **Fallback Mode** | General Knowledge Explanation | `gpt-4o-mini` | `0.4` | `1.0` | Concise Markdown |
| **Ingestion Chunker** | Educational Text Cleaning & Splitting | `gpt-4o-mini` | `0.0` | `1.0` | JSON Array Schema |

---

## 2. Detailed Prompt Specifications

### 2.1. Query Rewriting Prompt (`services/rag.service.ts`)

#### Objective
Converts ambiguous conversational student follow-ups (e.g., *"How does it compare to the call stack?"*) into explicit, self-contained search query vectors.

#### System Prompt
```text
You are a search query optimizer. Given a conversation history and a new student doubt, rewrite the doubt to be a self-contained, descriptive search query for vector search. Return ONLY the rewritten text.
```

#### User Prompt Payload
```text
History:
Student: What is JavaScript event loop?
AI: The event loop is a call stack monitoring mechanism that processes asynchronous callbacks from queues.

New Doubt: How does it handle microtasks?
```

#### Generated Rewritten Query
```text
JavaScript event loop microtask queue processing and execution order
```

---

### 2.2. Grounded RAG System Prompt (`services/rag.service.ts`)

#### Objective
Generates precise student answers bounded strictly by retrieved course chunks, specifying video timestamps when available.

#### System Prompt
```text
You are a helpful, brief, and concise AI tutor. 

Use the retrieved study material (including video lectures) to answer accurately. Favor brevity over length.

Rules:
- Keep answers short (max 2-3 paragraphs).
- Use bullet points for readability.
- If a relevant video lecture is found in the sources, briefly mention it.
- Explain concepts simply for students.
```

#### User Prompt Payload Assembly
```text
Retrieved Study Material:
Source 1: V8 Engine & Microtask Queue
Timestamp: 04:15 - 08:30
Topic: Promise Execution
Content: Resolved promises place their callbacks directly into the microtask queue. The microtask queue is emptied completely before the event loop yields to the macrotask queue.

Student Question:
How does the event loop handle promises vs setTimeout?
```

---

### 2.3. Fallback General Knowledge System Prompt (`services/rag.service.ts`)

#### Objective
Supplies simple explanations when course material is missing without manufacturing false course references.

#### System Prompt
```text
You are a helpful, brief, and concise AI tutor.

No exact material found. Answer briefly using general knowledge.

Rules:
- Keep answers short (max 2-3 paragraphs).
- Use bullet points for readability.
- Explain concepts simply for students.
```

---

### 2.4. Semantic Ingestion & Chunking Prompt (`services/chunking.service.ts`)

#### Objective
Cleans raw text/transcripts and extracts clean markdown chunks, topic titles, and timestamp ranges.

#### System Prompt
```text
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
```

---

## 3. Hallucination Prevention & Guardrail Tactics

```mermaid
flowchart TD
    Retrieval["Qdrant Vector Retrieval"] --> ScoreCheck{"Top Similarity Score >= 0.45?"}
    ScoreCheck -->|Yes| GroundedPrompt["Bind Model to Retrieved Chunks (Temp = 0.2)"]
    ScoreCheck -->|No| SuppressSources["Suppress Source Cards + Trigger Fallback (Temp = 0.4)"]

    GroundedPrompt --> VerifyOutput["Ensure Answer Matches Source Metadata"]
    SuppressSources --> AddBanner["Prepend 'No exact course material found' Banner"]
```

1. **Strict Context Isolation**: Course chunks are delivered in isolated text blocks.
2. **Explicit Confidence Gating**: If Qdrant retrieval similarity is low ($< 0.45$), source cards are suppressed completely, avoiding incorrect course citations.
3. **Structured JSON Validation**: Ingestion chunking outputs enforce strict JSON schema parsing, failing fast if the LLM output violates array boundaries.

---

## 4. Navigation Links

- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Knowledge Ingestion Specs**: [docs/knowledge-ingestion.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/knowledge-ingestion.md)
- **Security & Threat Mitigation**: [docs/security.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/security.md)
