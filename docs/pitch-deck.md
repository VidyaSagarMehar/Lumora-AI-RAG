# 🚀 Lumora — Pitch Deck

<br/>

---

<br/>

<div align="center">

<img src="../public/assets/lumora-logo.png" alt="Lumora Logo" width="120" />

# Lumora
### *Your Intelligent Learning Companion*

<br/>

<img width="1910" height="910" alt="image" src="https://github.com/user-attachments/assets/332de23a-cf49-47a2-8006-8931ae14853f" />

<br/>

**Vidya Sagar Mehar**  
Hackathon Submission

</div>

<br/>

---

<br/>

# The Fragmented Learning Journey

<br/>


<br/>

- Context switching breaks deep learning focus.
- Students jump across disconnected tabs daily.
- Generic AI chatbots hallucinate wrong information.
- Standard AI ignores your course syllabus completely.
- Human mentor queues take hours for replies.

<br/>

**Students spend more time searching than learning.**

<br/>

---

<br/>

# Grounded RAG + Mentor Escalation

<br/>

<div align="center">

**Student**  
↓  
**Lumora AI Engine**  
↓  
**Course Material**  
↓  
**Timestamped Answer**  
↓  
**Human Mentor**

</div>

<br/>

- Grounded strictly in your course syllabus.
- Conversation context preserved automatically.
- Video timestamps pinpoint exact lessons.
- Seamless one-click escalation to human mentors.

<br/>

**Accurate answers from course material, backed by human expertise.**

<br/>

---

<br/>

# Seamless End-to-End Experience

<br/>

<div align="center">

<img width="1910" height="910" alt="image" src="https://github.com/user-attachments/assets/d1e0043f-4991-465e-be94-b11aa6a7044b" />
*Clean startup pitch & feature showcase.*

<br/>

<img width="1908" height="1000" alt="image" src="https://github.com/user-attachments/assets/e49294ab-7bb9-4bac-9a29-1ddff4a9b9c4" />

*Student Workspace & History.*

<br/>

<img width="1905" height="985" alt="image" src="https://github.com/user-attachments/assets/a4cd612d-f286-437e-a34f-a2642dec0d24" />

*Grounded Chat with Timestamp Cards.*

<br/>

<img width="1912" height="997" alt="image" src="https://github.com/user-attachments/assets/48fe7673-94a4-43d9-89dc-21b19515058d" />

*Real-time Mentor Escalation Queue.*

</div>

<br/>

**A unified workspace designed for frictionless learning.**

<br/>

---

<br/>

# Platform Capabilities

<br/>

### 💬 Course-Grounded AI Chat
Answers strict to your syllabus.

### 🔍 Semantic Vector Search
Finds exact concepts in milliseconds.

### ⏱️ Timestamped Resources
Jump instantly to relevant video moments.

### 👥 Mentor Escalation
Zero context loss when requesting human help.

### 📥 Knowledge Ingestion
Clean semantic chunking with mentor preview.

### 🌗 Dynamic Responsive UI
Beautiful Light & Dark modes anywhere.

<br/>

**Enterprise-grade tools built for modern education.**

<br/>

---

<br/>

# Traditional AI vs Lumora

<br/>

| Feature | Traditional AI Chatbots | Lumora Engine |
| :--- | :--- | :--- |
| **Knowledge Base** | Generic Internet Data | Strict Course Syllabus |
| **Accuracy** | Frequent Code Hallucinations | Confidence Score Thresholds |
| **Context** | Forgets Thread History | Multi-Turn Query Rewriting |
| **Resources** | Static Text Only | Timestamped Video Links |
| **Support** | Dead End on Failure | One-Click Mentor Escalation |
| **Architecture** | Single Static Database | Dual Mongo + Qdrant Engine |

<br/>

**Students resolve doubts 3x faster, mentors save 80% of their time.**

<br/>

---

<br/>

# System Architecture

<br/>

<div align="center">
  <img src="../public/assets/diagrams/hld.png" alt="High-Level Design Architecture" width="800" />
</div>

<br/>

- **Presentation:** Next.js 15 App Router + Tailwind CSS.
- **Security:** Edge Middleware with stateless JWT cookies.
- **Vector DB:** Qdrant Cloud for 1536-dimensional semantic search.
- **Relational DB:** MongoDB Atlas for user state and threads.
- **AI Core:** OpenAI gpt-4o-mini & text-embedding-3-small.

<br/>

**A production-grade, multi-tier architecture built for scale.**

<br/>

---

<br/>

# RAG Pipeline Engine

<br/>

<div align="center">
  <img src="../public/assets/diagrams/rag.png" alt="RAG Pipeline Flow" width="800" />
</div>

<br/>

**Multi-turn contextualization combined with dynamic threshold search.**

<br/>

- Rewrites follow-up questions using conversation history.
- Retrieves vectors using Qdrant cosine distance metric.
- Evaluates similarity against strict confidence thresholds.
- Falls back to general knowledge if scores are low.

<br/>

---

<br/>

# Knowledge Ingestion Flow

<br/>

<div align="center">
  <img src="../public/assets/diagrams/ingestion.png" alt="Knowledge Ingestion Workflow" width="800" />
</div>

<br/>

- **Upload:** Scrape raw YouTube captions with timestamps.
- **Chunk:** LLM semantic chunking preserves topic context.
- **Embed:** Generate high-density OpenAI vectors.
- **Store:** Sync payloads across MongoDB and Qdrant concurrently.
- **Retrieve:** Fetch clean modules instantly on search.

<br/>

**Human-in-the-loop processing ensures pristine searchable knowledge.**

<br/>

---

<br/>

# Engineering Excellence

<br/>

### 🔺 Next.js
Modern full-stack framework for low-latency execution.

### 🍃 MongoDB
Scalable document database for threads and telemetry.

### 🗄️ Qdrant
Semantic vector search with zero-latency payload filtering.

### 🧠 OpenAI
Grounded AI responses and high-density semantic embeddings.

### 🔐 Stateless Security
Enterprise-grade JWTs validated securely at the Edge.

<br/>

**Built with modern, enterprise-ready technologies.**

<br/>

---

<br/>

# Technical Challenges & Solutions

<br/>

### ⚠️ Multi-Turn Context Loss
**↓**  
**LLM Query Rewriter creates self-contained search vectors.**

### ⚠️ Generic RAG Hallucinations
**↓**  
**Dual Confidence Thresholds suppress irrelevant source cards.**

### ⚠️ Arbitrary Text Splitting
**↓**  
**Semantic Chunking creates precise 150-300 word modules.**

<br/>

**Engineering robust solutions for real-world AI limitations.**

<br/>

---

<br/>

# Future Roadmap

<br/>

### 📍 Near Term
Whisper Voice Chat & Cohere Rerank v3.

### 📍 Mid Term
Google Drive, Notion & Canvas LMS Connectors.

### 📍 Long Term
Autonomous AI Tutors with Adaptive Skill Graphs.

### 📍 Future
Hybrid BM25 and Dense Sparse Search Fusion.

<br/>

**Continuous evolution toward autonomous educational companions.**

<br/>

---

<br/>

# Transformative Impact

<br/>

### 🎓 Students
Instant doubt resolution with targeted video reviews.

### 👥 Mentors
Massive reduction in repetitive queries to focus on complex escalations.

### 🏫 Institutions
Scalable 24/7 AI learning support with a human safety net.

<br/>

**Elevating the educational experience for everyone.**

<br/>

---

<br/>

# Live Demo

<br/>

<div align="center">
  <img src="../public/assets/qr-placeholder.png" alt="QR Code" width="150" />
</div>

<br/>

- **Live URL:** [Try Lumora Today](#)
- **GitHub:** [VidyaSagarMehar/Lumora-AI-RAG](https://github.com/VidyaSagarMehar/Lumora-AI-RAG)
- **Documentation:** [Full Technical Suite](#)
- **Demo Credentials:** `demostudent@gmail.com` / `Demo@12345`

<br/>

<div align="center">

### [🚀 Try Lumora](#)

</div>

<br/>

---

<br/>

<div align="center">

<img src="../public/assets/lumora-logo.png" alt="Lumora Logo" width="150" />

# Thank You

### *Illuminate Learning. Empower Curiosity.*

<br/>

**Vidya Sagar Mehar**  
Creator & Developer

<br/>

[GitHub](https://github.com/VidyaSagarMehar/Lumora-AI-RAG) • [LinkedIn](https://www.linkedin.com/in/vidyasagarmehar/) • [Portfolio](#)

</div>

<br/>
