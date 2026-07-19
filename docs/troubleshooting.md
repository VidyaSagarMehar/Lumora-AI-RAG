# Troubleshooting & Diagnostic Guide

This guide provides technical resolutions for common setup issues, database connections, vector retrieval errors, OpenAI quota limits, authentication failures, and YouTube transcript ingestion blocks.

---

## 1. MongoDB Connection Issues

### Problem: `MongooseServerSelectionError: connect ECONNREFUSED`
- **Cause**: Invalid `MONGODB_URI`, missing network IP whitelist in MongoDB Atlas, or network firewall blocking port `27017`.
- **Solution**:
  1. Verify connection string format in `.env.local`:
     ```env
     MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lumora?retryWrites=true&w=majority
     ```
  2. Log into MongoDB Atlas $\to$ **Network Access** $\to$ Add IP Address $\to$ Add `0.0.0.0/0` (for testing/serverless).
  3. Ensure database user has `readWrite` permissions on the database.

---

## 2. Qdrant Vector Engine Issues

### Problem: `Qdrant API Key or URL missing` or `Collection 'learning-content' does not exist`
- **Cause**: Missing `QDRANT_URL` or `QDRANT_API_KEY` environment variables, or Qdrant collection failed to auto-provision.
- **Solution**:
  1. Verify Qdrant credentials in `.env.local`:
     ```env
     QDRANT_URL=https://xyz-example.qdrant.tech:6333
     QDRANT_API_KEY=your_qdrant_cloud_api_key
     ```
  2. Run Lumora's collection initializer manually by making a request to any RAG API route or invoking `ensureQdrantCollection()` in `lib/qdrant.ts`.
  3. Check Qdrant Cloud cluster status to confirm vector size is set to `1536` with `Cosine` distance.

---

## 3. OpenAI API & Quota Errors

### Problem: `429 Too Many Requests` or `insufficient_quota`
- **Cause**: OpenAI account has reached API rate limits, or account balance is empty.
- **Solution**:
  1. Check OpenAI billing status at [platform.openai.com/account/billing](https://platform.openai.com/account/billing).
  2. Verify model availability (`text-embedding-3-small` and `gpt-4o-mini`).
  3. For high-traffic test runs, consider adding exponential backoff or checking `OPENAI_API_KEY` project restrictions.

---

## 4. Authentication & Cookie Failures

### Problem: User logged in, but redirected to `/login` repeatedly
- **Cause**: `auth_token` HTTP-Only cookie not being set by browser due to secure attribute mismatch over non-HTTPS local connections.
- **Solution**:
  1. Verify `NODE_ENV` setting. In local development (`localhost`), cookie `Secure` flag should be `false`.
  2. Clear browser cookies and storage for `localhost:3000`.
  3. Ensure `JWT_SECRET` is defined in `.env.local`.

### Problem: Student trying to access `/mentor` receives `403 Forbidden`
- **Cause**: Account role is `student`.
- **Solution**:
  1. Log out and log in using the pre-seeded demo mentor credentials:
     - **Email**: `demomentor@gmail.com`
     - **Password**: `Demo@12345`
  2. Or update user document role directly in MongoDB Atlas: `{ "role": "mentor" }`.

---

## 5. YouTube Transcript Extraction Failures

### Problem: `No transcript found for video` or `Video captions disabled`
- **Cause**: The submitted YouTube video lacks closed captions (CC) or has restricted auto-generated transcripts.
- **Solution**:
  1. Ensure the YouTube video has English captions enabled in YouTube Studio.
  2. Alternatively, use Lumora's **Raw Text Ingestion** mode in the Mentor Workspace to paste video transcripts or lecture notes manually!

---

## 6. Comprehensive Diagnostic Command Matrix

```bash
# 1. Check local environment compilation & TypeScript types
npm run build

# 2. Test development server execution
npm run dev

# 3. Clear Next.js cache directory if stale compilation occurs
rm -rf .next
```

---

## 7. Navigation Links

- **Deployment & Production Setup**: [docs/deployment.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/deployment.md)
- **API Endpoint Reference**: [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md)
- **Authentication Setup**: [docs/authentication.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/authentication.md)
