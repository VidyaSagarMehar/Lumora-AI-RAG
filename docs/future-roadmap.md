# Lumora Product & Engineering Roadmap

This document outlines the strategic vision, feature milestones, and technological roadmap for **Lumora**, detailing near-term enhancements and long-term architectural expansions.

---

## 1. Roadmap Overview & Timeline

```mermaid
gantt
    title Lumora Product & Architectural Roadmap
    dateFormat  YYYY-MM
    section Phase 1: Near-Term
    Whisper Voice Ingestion        :active, p1_1, 2026-08, 30d
    Cohere Vector Reranking       :active, p1_2, 2026-08, 30d
    Automated Flashcards & Quizzes :p1_3, 2026-09, 30d

    section Phase 2: Connectors
    Google Drive & Notion Sync    :p2_1, 2026-10, 45d
    Canvas & Moodle LMS Integration:p2_2, 2026-11, 45d

    section Phase 3: Agentic AI
    Autonomous Multi-Agent Tutors :p3_1, 2026-12, 60d
    Adaptive Learning Path Graph   :p3_2, 2027-01, 60d

    section Phase 4: Search Engine
    Hybrid Search (BM25 + Dense)   :p4_1, 2027-02, 45d
```

---

## 2. Milestone Deep-Dives

### Phase 1: Near-Term Enhancements (Q3 2026)

#### 1. Whisper-Powered Voice Input & Multimodal Ingestion
- Integration with OpenAI **Whisper API** to allow students to record voice doubts directly from the UI.
- Automatic transcription of direct `.mp3`, `.mp4`, `.srt`, and `.vtt` audio/video file uploads during mentor ingestion.

#### 2. Vector Search Reranking Engine
- Integration of **Cohere Rerank v3** post-retrieval layer over Qdrant search results.
- Re-scores retrieved top 20 candidate chunks to achieve maximum semantic precision before feeding context into LLM system prompts.

#### 3. Automated AI Flashcard & Quiz Generator
- One-click quiz generation derived from ingested course content.
- Generates interactive multiple-choice questions (MCQs) and spaced-repetition flashcards.

---

### Phase 2: Enterprise Knowledge Connectors (Q4 2026)

#### 1. Cloud Storage Integration Connectors
- **Google Drive Connector**: Auto-sync course folders, Google Docs, and Slides into Qdrant.
- **Notion Workspace Connector**: Real-time webhook ingestion of Notion database notes.

#### 2. Learning Management System (LMS) Standards
- LTI 1.3 (Learning Tools Interoperability) support for seamless embedding into **Canvas LMS**, **Blackboard**, and **Moodle**.

---

### Phase 3: Agentic Learning & Adaptive Pathways (Q1 2027)

#### 1. Autonomous Agentic AI Tutors
- Multi-agent architecture featuring specialized agent roles:
  - **Socratic Tutor Agent**: Asks guiding questions rather than giving immediate code answers.
  - **Code Auditor Agent**: Analyzes student code submissions for syntax bugs and performance bottlenecks.

#### 2. Adaptive Personalized Learning Paths
- Constructs dynamic skill trees and learning paths based on student performance telemetry, feedback history, and conceptual doubt frequency.

---

### Phase 4: Hybrid Search & Advanced Retrieval (Q2 2027)

#### 1. Hybrid Search Architecture (Sparse BM25 + Dense Vector)
- Combines dense semantic vectors with sparse keyword search (BM25) to handle exact syntax tokens, function names, and error code lookups.

#### 2. Reciprocal Rank Fusion (RRF)
- Merges candidate lists from dense and sparse vector indices:

$$RRF\_Score(d) = \sum_{m \in M} \frac{1}{k + r_m(d)}$$

---

## 3. Feedback & Feature Requests

Have ideas for Lumora? We welcome community feedback and proposal submissions!
- **GitHub Discussions**: [github.com/VidyaSagarMehar/Lumora-AI-RAG/discussions](https://github.com/VidyaSagarMehar/Lumora-AI-RAG/discussions)
- **Issue Tracker**: [github.com/VidyaSagarMehar/Lumora-AI-RAG/issues](https://github.com/VidyaSagarMehar/Lumora-AI-RAG/issues)

---

## 4. Navigation Links

- **Repository Landing Page**: [README.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/README.md)
- **RAG Architecture**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **Vector Engine Specifications**: [docs/vector-search.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/vector-search.md)
