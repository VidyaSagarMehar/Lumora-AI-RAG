"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { DoubtDetail } from "@/types";
import { formatDate } from "@/lib/utils";

export default function DoubtsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [doubts, setDoubts] = useState<DoubtDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    const loadDoubts = async () => {
      try {
        const response = await fetch("/api/doubts");
        const payload = await response.json();
        if (response.ok) setDoubts(payload.data ?? []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    void loadDoubts();
  }, [pathname]);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const payload = await res.json();
          setUser(payload.data);
        }
      } catch (err) {
        console.error("Failed to load user:", err);
      }
    };
    void fetchUser();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this thread? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/doubts/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDoubts((prev) => prev.filter((d) => d._id !== id));
        if (pathname === `/doubts/${id}`) router.push("/doubts" as Route);
      } else {
        alert("Failed to delete the thread.");
      }
    } catch (e) {
      console.error("Failed to delete doubt:", e);
    }
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    try {
      const res = await fetch(`/api/doubts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (res.ok) {
        setDoubts((prev) => prev.map((d) => (d._id === id ? { ...d, title: trimmed } : d)));
        setEditingId(null);
      } else {
        alert("Failed to rename the thread.");
      }
    } catch (e) {
      console.error("Failed to rename doubt:", e);
    }
  };

  const SidebarContent = ({ onItemClick }: { onItemClick?: () => void }) => (
    <div className="flex h-full flex-col">
      {/* New thread button */}
      <div className="border-b border-brand-border/50 p-3">
        <Link
          href="/doubts"
          onClick={onItemClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-accent to-brand-accent-2 py-2.5 text-sm font-semibold text-white shadow-glow-sm hover:shadow-glow transition-all duration-200"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Thread
        </Link>
      </div>

      {/* Thread list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {loading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-brand-surface2 animate-pulse" />
            ))}
          </div>
        ) : doubts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-surface2 text-brand-muted">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-xs text-brand-muted">No threads yet.</p>
            <p className="text-[10px] text-brand-muted/50 mt-0.5">Start a conversation above.</p>
          </div>
        ) : (
          doubts.map((doubt) => {
            const isActive = pathname === `/doubts/${doubt._id}`;
            return (
              <SidebarThreadCard
                key={doubt._id}
                doubt={doubt}
                isActive={isActive}
                editingId={editingId}
                editTitle={editTitle}
                setEditingId={setEditingId}
                setEditTitle={setEditTitle}
                handleDelete={handleDelete}
                handleSaveEdit={handleSaveEdit}
                onClick={() => {
                  onItemClick?.();
                  router.push(`/doubts/${doubt._id}` as Route);
                }}
              />
            );
          })
        )}
      </div>

      {/* User profile footer */}
      {user && (
        <div className="border-t border-brand-border/50 p-3">
          <div className="flex items-center gap-3 rounded-xl border border-brand-border/40 bg-brand-surface2/50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent to-brand-accent-2 text-xs font-bold text-white">
              {user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-brand-text truncate leading-tight">{user.name}</p>
              <p className="text-[10px] text-brand-muted truncate capitalize mt-0.5 leading-none">{user.role}</p>
            </div>
            <button
              onClick={async () => {
                try {
                  await fetch("/api/auth/logout", { method: "POST" });
                  window.location.href = "/login";
                } catch (e) {
                  console.error("Logout failed:", e);
                }
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-muted hover:bg-brand-danger/10 hover:text-brand-danger transition-colors"
              title="Log out"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-60px)] w-full overflow-hidden bg-brand-bg relative">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-brand-border/50 bg-brand-surface/50 backdrop-blur-sm">
        {/* Sidebar header */}
        <div className="border-b border-brand-border/50 px-4 py-3">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-brand-muted/60">My Threads</p>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-brand-surface border-r border-brand-border h-full shadow-2xl animate-slide-in-left">
            <div className="flex items-center justify-between border-b border-brand-border/50 px-4 py-3">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-brand-muted/60">My Threads</p>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-muted hover:bg-brand-surface2 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <SidebarContent onItemClick={() => setIsMobileSidebarOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-brand-surface/80 backdrop-blur-md border-b border-brand-border/50 shrink-0">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-surface transition-all"
            aria-label="Open sidebar"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-display text-sm font-semibold text-brand-text">My Threads</span>
          <Link
            href="/doubts"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-accent to-brand-accent-2 text-white text-sm font-bold shadow-glow-sm transition hover:shadow-glow"
            title="New Thread"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </Link>
        </div>

        {/* Thread content */}
        <div className="flex-1 overflow-y-auto">
          <div className="w-full max-w-3xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

/* ── Sidebar Thread Card ─────────────────────────────────────────── */
function SidebarThreadCard({
  doubt, isActive, editingId, editTitle, setEditingId, setEditTitle, handleDelete, handleSaveEdit, onClick,
}: {
  doubt: DoubtDetail;
  isActive: boolean;
  editingId: string | null;
  editTitle: string;
  setEditingId: (id: string | null) => void;
  setEditTitle: (title: string) => void;
  handleDelete: (id: string) => void;
  handleSaveEdit: (id: string) => void;
  onClick?: () => void;
}) {
  const isEditing = editingId === doubt._id;

  const statusColors: Record<string, string> = {
    open: "text-brand-success",
    escalated: "text-brand-warning",
    mentor_replied: "text-brand-cyan",
  };

  return (
    <div
      onClick={isEditing ? undefined : onClick}
      className={`group relative rounded-xl px-3 py-2.5 cursor-pointer transition-all duration-150 ${
        isEditing
          ? "border border-brand-border bg-brand-surface"
          : isActive
          ? "bg-brand-accent/10 border border-brand-accent/20 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.15)]"
          : "border border-transparent hover:bg-brand-surface2/80 hover:border-brand-border/40"
      }`}
    >
      {isEditing ? (
        <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full text-xs font-semibold !rounded-lg !bg-brand-bg !border-brand-border !px-2 !py-1.5 focus:!border-brand-accent"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleSaveEdit(doubt._id);
              else if (e.key === "Escape") setEditingId(null);
            }}
          />
          <div className="flex gap-1.5 justify-end">
            <button
              onClick={() => void handleSaveEdit(doubt._id)}
              className="px-2 py-0.5 text-[10px] font-semibold rounded-lg bg-gradient-to-r from-brand-accent to-brand-accent-2 text-white"
            >Save</button>
            <button
              onClick={() => setEditingId(null)}
              className="px-2 py-0.5 text-[10px] font-semibold rounded-lg bg-brand-surface2 border border-brand-border text-brand-muted"
            >Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {/* Hover actions */}
          <div
            className="absolute right-2 top-2 hidden group-hover:flex items-center gap-0.5 bg-brand-surface/90 backdrop-blur-sm p-0.5 rounded-lg border border-brand-border/60 shadow-sm z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => { setEditingId(doubt._id); setEditTitle(doubt.title); }}
              className="flex h-6 w-6 items-center justify-center rounded-md text-brand-muted hover:text-brand-text hover:bg-brand-surface2 transition-colors"
              title="Rename"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z" />
              </svg>
            </button>
            <button
              onClick={() => void handleDelete(doubt._id)}
              className="flex h-6 w-6 items-center justify-center rounded-md text-brand-muted hover:text-brand-danger hover:bg-brand-danger/10 transition-colors"
              title="Delete"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>

          <h4 className={`text-xs font-semibold truncate pr-16 ${isActive ? "text-brand-accent" : "text-brand-text"}`}>
            {doubt.title}
          </h4>
          <p className="mt-0.5 truncate text-[10px] text-brand-muted/60">{doubt.description}</p>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[9px] text-brand-muted/40">{formatDate(doubt.createdAt)}</span>
            <span className={`text-[9px] font-bold uppercase tracking-wider ${statusColors[doubt.status] ?? "text-brand-muted"}`}>
              {doubt.status.replace("_", " ")}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
