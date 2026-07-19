# Mentor Collaboration & Doubt Escalation System

Lumora is built around a hybrid **AI + Human Collaboration Philosophy**. While AI can instantly resolve $80\%+$ of routine student doubts, complex conceptual blocks, edge-case debugging, or missing course topics require human domain experts. 

Lumora seamlessly bridges this gap through a **One-Click Mentor Escalation Workflow**.

---

## 1. Escalation State Transition Diagram

Doubt threads transition through four explicit status states:

```mermaid
stateDiagram-v2
    [*] --> open : Student submits new doubt (AI generates RAG / Fallback response)
    
    open --> escalated : Student clicks "Escalate to Mentor" button
    open --> resolved : Student marks doubt as resolved
    
    escalated --> mentor_replied : Mentor posts threaded response from Dashboard
    
    mentor_replied --> escalated : Student submits follow-up question
    mentor_replied --> resolved : Student accepts answer and marks resolved
    
    resolved --> [*]
```

---

## 2. Status Definitions Matrix

| Status | Trigger Condition | Visual UI Badge | Visible To |
| :--- | :--- | :--- | :--- |
| **`open`** | Doubt newly created; AI has responded. | `Blue Badge ("AI Answered")` | Student Workspace |
| **`escalated`** | Student clicked "Escalate to Mentor". | `Orange Badge ("Escalated to Mentor")` | Mentor Dashboard & Student Workspace |
| **`mentor_replied`** | Mentor submitted a response turn. | `Green Badge ("Mentor Replied")` | Student Workspace & Mentor Dashboard |
| **`resolved`** | Student explicitly resolved thread. | `Gray Badge ("Resolved")` | Archived Thread History |

---

## 3. Step-by-Step Escalation Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student
    participant UI as Chat UI (ChatUI.tsx)
    participant API as Next.js API (/api/escalate)
    participant Mongo as MongoDB Atlas
    actor Mentor as Mentor / Admin
    participant MentorDash as Mentor UI (/mentor)

    Student->>UI: Click "Escalate to Mentor" Button
    UI->>API: POST /api/escalate { doubtId }
    API->>Mongo: Update Doubt status to "escalated"
    Mongo-->>API: Status Updated
    API-->>UI: Return 200 OK
    UI-->>Student: Update UI State ("Escalated to Mentor")

    Note over Mentor, MentorDash: Mentor logs into Dashboard
    MentorDash->>API: GET /api/mentor/stats & GET /api/doubts?status=escalated
    API->>Mongo: Fetch Escalated Queue
    Mongo-->>API: Return Queue & Thread Context
    MentorDash-->>Mentor: Render Escalated Thread Cards & Metrics

    Mentor->>MentorDash: Type Message & Click "Send Reply"
    MentorDash->>API: POST /api/mentor/reply { doubtId, message, recommendedResources }
    API->>Mongo: Push new reply object into 'mentorReplies' array & set status = "mentor_replied"
    Mongo-->>API: Reply Saved
    API-->>MentorDash: Return Updated Thread
    MentorDash-->>Mentor: Display Thread Updated Banner
```

---

## 4. Key Mentor System Endpoints

### 4.1. Escalation Trigger (`/api/escalate/route.ts`)
- **Method**: `POST`
- **Auth**: Required (`student` or `mentor` role).
- **Behavior**: Updates the doubt's `status` to `escalated`.

### 4.2. Mentor Reply Endpoint (`/api/mentor/reply/route.ts`)
- **Method**: `POST`
- **Auth**: Protected (`mentor` or `admin` role required).
- **Payload**:
```json
{
  "doubtId": "6699a1b2c3d4e5f678901234",
  "message": "Here is a clearer explanation of how V8 compiles JavaScript bytecode...",
  "recommendedResources": [
    {
      "title": "V8 Engine Internals",
      "url": "https://v8.dev/docs",
      "type": "documentation"
    }
  ]
}
```
- **Behavior**: Appends a new sub-document into the `mentorReplies` array on the `Doubt` model and updates thread status to `mentor_replied`.

### 4.3. System Gap Telemetry (`/api/mentor/gaps/route.ts`)
- **Method**: `GET`
- **Auth**: Protected (`mentor` or `admin` role required).
- **Behavior**: Aggregates doubts where `answerSource == "fallback"` or `status == "escalated"`, highlighting exact topics where learning content is currently weak or missing. Mentors use this feed to target future ingestion tasks!

---

## 5. Value Proposition of Mentor Escalation

1. **Zero Context Loss**: Mentors see the full student conversation, including past AI answers, retrieved chunks, and student follow-ups.
2. **Actionable Knowledge Gap Identification**: Escalated doubts automatically inform course creation and content ingestion priorities.
3. **High Student Trust**: Students never feel stuck in an AI loop; human help is always one click away.

---

## 6. Navigation Links

- **High-Level Design**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **RAG Pipeline Engine**: [docs/rag-pipeline.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/rag-pipeline.md)
- **API Reference**: [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md)
