# Codebase Directory & Project Structure Guide

This document outlines the **Folder Structure & Architecture Conventions** of Lumora, explaining the responsibility of every directory, module, service, component, and static asset in the workspace.

---

## 1. Directory Tree Map

```text
Lumora/
├── app/                        # Next.js App Router Pages & API Routes
│   ├── (auth)/                 # Authentication Route Group (Login / Signup)
│   │   ├── login/
│   │   │   └── page.tsx        # Login Page Component
│   │   ├── signup/
│   │   │   └── page.tsx        # Signup Page Component
│   │   └── layout.tsx          # Auth Shared Layout
│   ├── (dashboard)/            # Protected Dashboard Route Group
│   │   ├── dashboard/
│   │   │   ├── doubts/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx # Full-Page Interactive Doubt Thread
│   │   │   └── page.tsx        # Student Dashboard Workspace
│   │   └── mentor/
│   │       └── page.tsx        # Mentor Escalation Dashboard & Ingestion Control
│   ├── api/                    # Serverless REST API Endpoints
│   │   ├── admin/
│   │   │   └── ingest/         # Knowledge Ingestion Endpoints
│   │   ├── ai/                 # RAG AI Response Generation Endpoint
│   │   ├── auth/               # Signup, Login, Logout, Session Endpoints
│   │   ├── doubts/             # Student Doubt CRUD Endpoints
│   │   ├── escalate/           # One-Click Mentor Escalation Endpoint
│   │   ├── feedback/           # Response Feedback Submission Endpoint
│   │   └── mentor/             # Mentor Reply & Telemetry Endpoints
│   ├── globals.css             # Tailwind CSS & Global Styling System
│   ├── layout.tsx              # Root HTML Layout & Font Setup
│   └── page.tsx                # Landing Page Entry Point
│
├── components/                 # Reusable React UI Components
│   ├── AuthForm.tsx            # Login & Registration Form Component
│   ├── ChatLauncher.tsx        # Floating Chat Launcher Button
│   ├── ChatUI.tsx              # Full Interactive Chat Workspace Component
│   ├── ChatWidget.tsx          # Drawer / Popover Chat Widget Wrapper
│   ├── DashboardHeader.tsx     # Persistent Navigation Bar with User Profile & Role Badges
│   ├── Footer.tsx              # Landing Page Footer Component
│   ├── HeroSection.tsx         # Hero Section with Product Demo Showcase
│   ├── RecommendationList.tsx  # Grounded Resource Cards & Video Timestamp Embeds
│   └── providers/              # React Context Providers (AuthContext, Theme)
│
├── lib/                        # Low-Level Utilities & Service Clients
│   ├── auth.ts                 # JWT Token Signing/Verification & Password Hashing
│   ├── mongodb.ts              # Mongoose Cached Database Connection Client
│   ├── openai.ts               # OpenAI Client Singleton & Model Identifiers
│   ├── qdrant.ts               # Qdrant Vector Client & Collection Initializer
│   ├── sanitize.ts             # HTML & Text Sanitization Utility
│   ├── utils.ts                # Styling & Helper Utilities (cn, classnames)
│   └── validations.ts          # Zod Validation Schemas for Incoming Requests
│
├── models/                     # Mongoose Database Models & Schemas
│   ├── AIResponse.ts           # AI Response Model (answer, confidence, resources)
│   ├── Content.ts              # Ingested Content Model (raw text, chunks, metadata)
│   ├── Doubt.ts                # Doubt Model (threads, status, mentorReplies)
│   ├── Feedback.ts             # Student Feedback Model (helpful/unhelpful)
│   └── User.ts                 # User Profile Model (student/mentor/admin)
│
├── services/                   # Business Logic & Orchestration Layer
│   ├── auth.service.ts         # User authentication & session logic
│   ├── chunking.service.ts     # LLM clean text & semantic chunking logic
│   ├── doubt.service.ts        # Doubt thread CRUD & escalation service
│   ├── ingestion.service.ts    # Content deduplication, vector batching, ingestion
│   ├── rag.service.ts          # Context history, query rewriting, search, RAG synthesis
│   └── youtube.service.ts      # YouTube metadata & transcript scraping service
│
├── types/                      # TypeScript Global Interfaces & Types
│   └── index.ts                # UserSession, RecommendedResource, DoubtStatus, etc.
│
├── public/                     # Public Static Assets & Media
│   └── assets/
│       ├── lumora-logo.png     # Official Lumora Logo Graphic
│       └── diagrams/           # High-Resolution Architecture Diagrams
│           ├── hld.png         # High-Level Design Architecture Diagram
│           ├── lld.png         # Low-Level Design Architecture Diagram (if present)
│           ├── rag.png         # RAG Sequence Flow Architecture Diagram
│           └── ingestion.png   # Ingestion Pipeline Architecture Diagram
│
├── docs/                       # World-Class Production Documentation Suite
│   ├── architecture.md         # System Architecture Guide
│   ├── hld.md                  # High-Level Design (HLD) Specification
│   ├── lld.md                  # Low-Level Design (LLD) & Code Architecture
│   ├── rag-pipeline.md         # RAG Pipeline Mechanics & Sequence Specs
│   ├── knowledge-ingestion.md  # Content Ingestion & Chunking Specification
│   ├── database-design.md      # MongoDB Schemas & ER Modeling Guide
│   ├── vector-search.md        # Qdrant Vector Search Engine & Cosine Mechanics
│   ├── mentor-workflow.md      # Mentor Escalation & Collaboration System
│   ├── authentication.md       # Stateless JWT Auth & Session Architecture
│   ├── security.md             # Security Practices & Threat Mitigation Guide
│   ├── deployment.md           # Production Deployment & Setup Guide
│   ├── api-reference.md        # Complete REST API Endpoint Specification
│   ├── folder-structure.md     # Codebase Directory Guide (This Document)
│   ├── prompt-engineering.md   # System Prompts & LLM Contextualization Specs
│   ├── troubleshooting.md      # Troubleshooting & FAQs
│   ├── contributing.md         # Open Source Contributing Guidelines
│   └── future-roadmap.md       # Lumora Product Roadmap
│
├── middleware.ts               # Next.js Edge Middleware Route & RBAC Protection
├── README.md                   # Repository Landing Page
├── package.json                # Project Dependencies & Scripts
├── tailwind.config.ts          # Tailwind CSS Theme & Styling Config
└── tsconfig.json               # TypeScript Compiler Config
```

---

## 2. Structural Principles & Design Patterns

1. **Separation of Concerns**: UI components (`/components`) render views, service modules (`/services`) encapsulate core business logic, utility drivers (`/lib`) handle infrastructure client connections, and route handlers (`/app/api`) handle HTTP request/response lifecycles.
2. **Serverless Edge Ready**: Database connections (`lib/mongodb.ts`) and vector clients (`lib/qdrant.ts`) implement global caching patterns to remain performant across stateless serverless invocations.
3. **Strict Type Safety**: All inter-service communications, database document wrappers, and API route responses strictly conform to TypeScript types (`types/index.ts`).

---

## 3. Navigation Links

- **High-Level Design**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **Low-Level Code Implementation**: [docs/lld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/lld.md)
- **API Reference**: [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md)
