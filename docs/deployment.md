# Deployment & Production Setup Guide

This guide details step-by-step procedures for running **Lumora** locally in development, provisioning production database instances (MongoDB Atlas & Qdrant Cloud), configuring environment secrets, and deploying to Vercel.

---

## 1. Environment Variables Matrix

Create a `.env.local` file in the root directory:

| Environment Variable | Description | Example / Default Value | Required |
| :--- | :--- | :--- | :---: |
| `JWT_SECRET` | Secret key used to sign session JWTs | `super_secret_lumora_jwt_key_2026` | Yes |
| `MONGODB_URI` | Connection URI for MongoDB Atlas document database | `mongodb+srv://user:pass@cluster.mongodb.net/lumora` | Yes |
| `OPENAI_API_KEY` | OpenAI API Secret Key for embeddings & completions | `sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx` | Yes |
| `OPENAI_EMBEDDING_MODEL` | OpenAI Embedding model name | `text-embedding-3-small` | No (default) |
| `OPENAI_CHAT_MODEL` | OpenAI Chat model for synthesis & query rewriting | `gpt-4o-mini` | No (default) |
| `QDRANT_URL` | Qdrant Vector DB HTTP URL | `https://xyz-example.qdrant.tech:6333` | Yes |
| `QDRANT_API_KEY` | Qdrant Cloud API Secret Key | `qdrant_cloud_api_key_xxx` | Yes |
| `QDRANT_COLLECTION` | Qdrant vector collection name | `learning-content` | No (default) |

---

## 2. Local Development Setup

### Step 1: Clone Repository
```bash
git clone https://github.com/VidyaSagarMehar/Lumora-AI-RAG.git
cd Lumora
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Local Environment
Copy `.env.example` or create `.env.local`:
```bash
cp .env.example .env.local
```

### Step 4: Launch Local Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 3. Database Cluster Provisioning

### 3.1. MongoDB Atlas Setup
1. Create a free/dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write privileges.
3. Network Access: Allow access from all IP addresses (`0.0.0.0/0`) or Vercel Deployment IPs.
4. Copy connection string into `MONGODB_URI`.

### 3.2. Qdrant Cloud Setup
1. Sign up for a cluster on [Qdrant Cloud](https://cloud.qdrant.io/).
2. Create a standard cluster and obtain the cluster Endpoint URL and API Key.
3. Set `QDRANT_URL` and `QDRANT_API_KEY` in environment config.
4. **Note**: Lumora automatically initializes the `learning-content` collection and payload indexes on first API invocation (`ensureQdrantCollection()`).

---

## 4. Production Deployment to Vercel

```mermaid
flowchart LR
    GitPush["Git Push to GitHub Main Branch"] --> VercelBuild["Vercel Auto-Trigger Build"]
    VercelBuild --> NextBuild["npm run build (Next.js Compile)"]
    NextBuild --> EnvInject["Inject Vercel Environment Variables"]
    EnvInject --> DeployEdge["Deploy Serverless API & Edge Middleware"]
```

### Deploying via Vercel CLI
```bash
npm install -g vercel
vercel login
vercel --prod
```

### Deploying via Vercel Web Dashboard
1. Import the GitHub repository into Vercel.
2. Select **Next.js** framework preset.
3. Paste all key-value pairs from your `.env.local` into Vercel **Environment Variables**.
4. Click **Deploy**.

---

## 5. Post-Deployment Verification Checklist

- [ ] Test student sign up & sign in at `/signup` and `/login`.
- [ ] Ask a doubt and verify AI response generation in RAG mode vs Fallback mode.
- [ ] Log in as mentor (`demomentor@gmail.com`), access `/mentor`, and test knowledge ingestion.
- [ ] Escalate a doubt from student view and confirm appearance on mentor dashboard.
- [ ] Verify Qdrant Cloud dashboard shows point count incrementing in `learning-content`.

---

## 6. Navigation Links

- **System Architecture**: [docs/architecture.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/architecture.md)
- **Security Guide**: [docs/security.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/security.md)
- **Troubleshooting & FAQs**: [docs/troubleshooting.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/troubleshooting.md)
