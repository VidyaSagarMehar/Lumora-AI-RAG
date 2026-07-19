# Authentication & Session Architecture

Lumora enforces a robust, production-grade security architecture powered by **Stateless JSON Web Tokens (JWT)**, **HTTP-Only Secure Cookies**, **Password Hashing via bcryptjs**, and **Next.js Edge Middleware Route Protection**.

---

## 1. Authentication Architecture Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / Mentor Client
    participant AuthAPI as Auth API (/api/auth/login)
    participant Mongo as MongoDB Atlas
    participant JWT as Token Engine (lib/auth.ts)
    participant Edge as Edge Middleware (middleware.ts)
    participant ProtectedAPI as Protected Route (/api/doubts)

    User->>AuthAPI: POST /api/auth/login { email, password }
    AuthAPI->>Mongo: Query User by email
    Mongo-->>AuthAPI: User Document (includes hashed password)
    AuthAPI->>JWT: Compare password via bcrypt.compare()
    alt Password Invalid
        AuthAPI-->>User: 401 Unauthorized ("Invalid email or password")
    else Password Valid
        AuthAPI->>JWT: Sign JWT Token (HS256) with User ID, Role, Email
        JWT-->>AuthAPI: Signed JWT String
        AuthAPI-->>User: Set-Cookie: auth_token=<JWT>; HttpOnly; Secure; SameSite=Lax; Path=/
    end

    Note over User, ProtectedAPI: Subsequent Request to Protected Route
    User->>Edge: GET /api/doubts (Cookie: auth_token)
    Edge->>JWT: Verify JWT with jose.jwtVerify()
    alt JWT Expired or Malformed
        Edge-->>User: 401 Unauthorized / Redirect to /login
    else JWT Valid & Role Authorized
        Edge->>ProtectedAPI: Forward Request + Attach X-User-Id & X-User-Role Headers
        ProtectedAPI-->>User: 200 OK Response Payload
    end
```

---

## 2. Core Security & Token Implementation

### 2.1. Password Hashing (`lib/auth.ts`)
Passwords are never stored in plain text. Lumora hashes passwords using `bcryptjs` with a cost factor salt of 10 rounds during account registration:
```typescript
import bcrypt from "bcryptjs";

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  return await bcrypt.compare(password, hashed);
}
```

---

### 2.2. JWT Token Signing & Verification (`lib/auth.ts`)
Lumora uses `jose` — a zero-dependency, Edge-compatible JWT library suitable for Next.js Edge Middleware runtime:
```typescript
import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback_secret_key"
);

export async function signToken(payload: {
  userId: string;
  email: string;
  role: Role;
}): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d") // 7-day token expiration
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { userId: string; email: string; role: Role };
  } catch (err) {
    return null;
  }
}
```

---

### 2.3. HTTP-Only Cookie Configuration
Token delivery uses strict HTTP-Only cookie settings to prevent Client XSS token theft:

| Cookie Property | Config Value | Purpose |
| :--- | :--- | :--- |
| **Name** | `auth_token` | Standardized token identifier |
| **`HttpOnly`** | `true` | Prevents JavaScript read access (`document.cookie`) |
| **`Secure`** | `process.env.NODE_ENV === "production"` | Enforces HTTPS-only transmission in production |
| **`SameSite`** | `lax` | Protects against CSRF attacks during cross-site navigations |
| **`Path`** | `/` | Available globally across all client paths |
| **`Max-Age`** | `604800` (7 Days) | Automatically expires after 1 week |

---

## 3. Edge Middleware Route Protection (`middleware.ts`)

Next.js Edge Middleware intercepts client requests before route execution:

```typescript
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

const PUBLIC_ROUTES = ["/", "/login", "/signup", "/api/auth/login", "/api/auth/signup"];
const MENTOR_ROUTES = ["/mentor", "/api/mentor", "/api/admin"];

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  const path = request.nextUrl.pathname;

  // Allow public routes
  if (PUBLIC_ROUTES.includes(path)) {
    return NextResponse.next();
  }

  // Verify Token
  const payload = token ? await verifyToken(token) : null;

  if (!payload) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Enforce Mentor / Admin RBAC
  if (MENTOR_ROUTES.some((route) => path.startsWith(route))) {
    if (payload.role !== "mentor" && payload.role !== "admin") {
      if (path.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Forward user context to downstream handlers
  const response = NextResponse.next();
  response.headers.set("X-User-Id", payload.userId);
  response.headers.set("X-User-Role", payload.role);
  return response;
}
```

---

## 4. Role-Based Access Control (RBAC) Matrix

| User Role | Access to Student Chat | Escalate Doubts | Access Mentor Dashboard | Ingest Knowledge | Access Admin APIs |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`student`** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **`mentor`** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **`admin`** | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 5. Demo Credentials (For Testing & Verification)

> [!NOTE]
> Demo accounts are pre-seeded in the system for testing evaluation:

- **Student Role**:
  - Email: `demostudent@gmail.com`
  - Password: `Demo@12345`
- **Mentor / Admin Role**:
  - Email: `demomentor@gmail.com`
  - Password: `Demo@12345`

---

## 6. Navigation Links

- **High-Level System Design**: [docs/hld.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/hld.md)
- **Security & Threat Mitigation**: [docs/security.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/security.md)
- **API Reference**: [docs/api-reference.md](file:///c:/Users/cherr/Desktop/PROJECTS/Lumora/docs/api-reference.md)
