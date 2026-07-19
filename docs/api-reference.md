# Complete REST API Reference

This document serves as the comprehensive **API Reference** for Lumora's Next.js serverless route handlers, detailing endpoint paths, HTTP methods, authorization levels, request body schemas, and response payload examples.

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1. User Registration
- **Endpoint**: `POST /api/auth/signup`
- **Auth**: Public
- **Request Body**:
```json
{
  "name": "Jane Student",
  "email": "jane@example.com",
  "password": "SecurePassword123",
  "role": "student"
}
```
- **Response (`201 Created`)**:
```json
{
  "user": {
    "id": "6699a1b2c3d4e5f678901234",
    "name": "Jane Student",
    "email": "jane@example.com",
    "role": "student"
  }
}
```

---

### 1.2. User Login
- **Endpoint**: `POST /api/auth/login`
- **Auth**: Public
- **Request Body**:
```json
{
  "email": "demostudent@gmail.com",
  "password": "Demo@12345"
}
```
- **Response (`200 OK`)**: Sets `auth_token` in `HttpOnly` cookie.
```json
{
  "user": {
    "id": "6699a1b2c3d4e5f678901234",
    "name": "Demo Student",
    "email": "demostudent@gmail.com",
    "role": "student"
  }
}
```

---

### 1.3. User Logout
- **Endpoint**: `POST /api/auth/logout`
- **Auth**: Authenticated User
- **Response (`200 OK`)**: Clears `auth_token` cookie.

---

### 1.4. Current Session Check
- **Endpoint**: `GET /api/auth/me`
- **Auth**: Authenticated User
- **Response (`200 OK`)**:
```json
{
  "user": {
    "id": "6699a1b2c3d4e5f678901234",
    "name": "Demo Student",
    "email": "demostudent@gmail.com",
    "role": "student"
  }
}
```

---

## 2. Student Doubts Endpoints (`/api/doubts`)

### 2.1. List Student Doubts
- **Endpoint**: `GET /api/doubts`
- **Auth**: Authenticated Student / Mentor
- **Response (`200 OK`)**: Array of `Doubt` objects created by the requesting user.

---

### 2.2. Create New Doubt
- **Endpoint**: `POST /api/doubts`
- **Auth**: Authenticated Student
- **Request Body**:
```json
{
  "title": "What is the V8 Event Loop?",
  "description": "How does V8 execute microtasks vs macrotasks during execution context?"
}
```
- **Response (`201 Created`)**: Returns created `Doubt` document.

---

### 2.3. Get Doubt Details & Response History
- **Endpoint**: `GET /api/doubts/[id]`
- **Auth**: Authenticated User (Owner or Mentor)
- **Response (`200 OK`)**: Returns Doubt document joined with corresponding `AIResponse`.

---

### 2.4. Delete Doubt Thread
- **Endpoint**: `DELETE /api/doubts/[id]`
- **Auth**: Owner or Admin
- **Response (`200 OK`)**: `{ "message": "Doubt deleted successfully" }`

---

## 3. AI & Escalation Endpoints (`/api/ai`, `/api/escalate`, `/api/feedback`)

### 3.1. Generate AI Response
- **Endpoint**: `POST /api/ai`
- **Auth**: Authenticated Student
- **Request Body**:
```json
{
  "doubtId": "6699a1b2c3d4e5f678901234"
}
```
- **Response (`200 OK`)**:
```json
{
  "_id": "6789a1b2c3d4e5f678905678",
  "doubtId": "6699a1b2c3d4e5f678901234",
  "answer": "The V8 event loop manages asynchronous execution by processing synchronous code on the call stack...",
  "confidenceScore": 0.88,
  "answerSource": "rag",
  "recommendedResources": [
    {
      "title": "JS Engine & V8 Architecture",
      "topic": "Event Loop & Call Stack",
      "startTime": "04:12",
      "endTime": "08:45",
      "url": "https://youtube.com/watch?v=xyz&t=252s",
      "type": "video"
    }
  ]
}
```

---

### 3.2. Escalate Doubt to Mentor
- **Endpoint**: `POST /api/escalate`
- **Auth**: Authenticated Student
- **Request Body**: `{ "doubtId": "6699a1b2c3d4e5f678901234" }`
- **Response (`200 OK`)**: Updates status to `"escalated"`.

---

### 3.3. Submit Response Feedback
- **Endpoint**: `POST /api/feedback`
- **Auth**: Authenticated Student
- **Request Body**:
```json
{
  "doubtId": "6699a1b2c3d4e5f678901234",
  "rating": "helpful",
  "comment": "Clear explanation and timestamps were spot on!"
}
```
- **Response (`201 Created`)**: Returns feedback document.

---

## 4. Mentor & Ingestion Endpoints (`/api/mentor`, `/api/admin`)

### 4.1. Mentor Reply to Escalated Doubt
- **Endpoint**: `POST /api/mentor/reply`
- **Auth**: Protected (`mentor` or `admin` role)
- **Request Body**:
```json
{
  "doubtId": "6699a1b2c3d4e5f678901234",
  "message": "Great question! Also note that Promise reactions execute before setTimeout timers.",
  "recommendedResources": []
}
```

---

### 4.2. Get Mentor Dashboard Analytics
- **Endpoint**: `GET /api/mentor/stats`
- **Auth**: Protected (`mentor` or `admin` role)
- **Response (`200 OK`)**:
```json
{
  "totalDoubts": 142,
  "escalatedCount": 5,
  "resolvedCount": 130,
  "mentorRepliedCount": 7
}
```

---

### 4.3. Get Knowledge Gap Feeds
- **Endpoint**: `GET /api/mentor/gaps`
- **Auth**: Protected (`mentor` or `admin` role)
- **Response (`200 OK`)**: Returns array of doubts where AI fallback mode was triggered due to weak retrieval scores.

---

### 4.4. Fetch YouTube Chunk Preview
- **Endpoint**: `POST /api/admin/ingest/youtube`
- **Auth**: Protected (`mentor` or `admin` role)
- **Request Body**: `{ "url": "https://www.youtube.com/watch?v=8aGhZQkoFbQ" }`
- **Response (`200 OK`)**: Returns raw clean educational chunks with extracted timestamp ranges for mentor review.

---

### 4.5. Confirm Content Ingestion
- **Endpoint**: `POST /api/admin/ingest`
- **Auth**: Protected (`mentor` or `admin` role)
- **Request Body**:
```json
{
  "title": "JavaScript Event Loop Deep Dive",
  "content": "Raw markdown text...",
  "url": "https://www.youtube.com/watch?v=8aGhZQkoFbQ",
  "type": "video",
  "tags": ["javascript", "async", "v8"],
  "preChunkedData": [
    {
      "text": "Clean chunk content...",
      "topic": "Microtasks",
      "startTime": "02:15",
      "endTime": "05:40"
    }
  ]
}
```
- **Response (`201 Created`)**: Ingests into MongoDB and upserts points to Qdrant.

---

## 5. Navigation Links

- **Low-Level Code Design**: [docs/lld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/lld.md)
- **Mentor Workflow**: [docs/mentor-workflow.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/mentor-workflow.md)
- **Authentication System**: [docs/authentication.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/authentication.md)
