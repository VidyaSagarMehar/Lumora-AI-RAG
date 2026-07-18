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

  // Edit / Delete States
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    const loadDoubts = async () => {
      try {
        const response = await fetch("/api/doubts");
        const payload = await response.json();
        if (response.ok) {
          setDoubts(payload.data ?? []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    void loadDoubts();
  }, [pathname]); // Refresh doubts when navigating between threads

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const payload = await res.json();
          setUser(payload.data);
        }
      } catch (err) {
        console.error("Failed to load user in doubts layout:", err);
      }
    };
    void fetchUser();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this doubt thread? This cannot be undone.")) {
      return;
    }
    try {
      const res = await fetch(`/api/doubts/${id}`, { method: "DELETE" });
      if (res.ok) {
        // Remove from state
        setDoubts(prev => prev.filter(d => d._id !== id));
        // If we are currently viewing the deleted doubt, navigate to /doubts
        if (pathname === `/doubts/${id}`) {
          router.push("/doubts" as Route);
        }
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
        // Update sidebar doubt in state
        setDoubts(prev =>
          prev.map(d => (d._id === id ? { ...d, title: trimmed } : d))
        );
        setEditingId(null);
      } else {
        alert("Failed to rename the thread.");
      }
    } catch (e) {
      console.error("Failed to rename doubt:", e);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] w-full overflow-hidden bg-brand-bg relative">
      {/* Sidebar - Doubt History (Desktop Only) */}
      <aside className="hidden md:flex w-80 flex-shrink-0 flex-col border-r border-brand-border bg-brand-surface justify-between">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="border-b border-brand-border p-4 bg-brand-surface/90 backdrop-blur-sm">
            <Link
              href="/doubts"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-accent py-2.5 text-sm font-semibold text-brand-bg transition hover:brightness-110"
            >
              <span className="text-lg leading-none">+</span> New Thread
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loading ? (
              <p className="p-4 text-center text-xs text-brand-neutral/50 animate-pulse">Loading threads...</p>
            ) : doubts.length === 0 ? (
              <p className="p-4 text-center text-xs text-brand-neutral/50">No threads yet.</p>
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
                    onClick={() => router.push(`/doubts/${doubt._id}` as Route)}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* User Profile Footer (ChatGPT Style) */}
        {user && (
          <div className="border-t border-brand-border p-4 bg-brand-surface sticky bottom-0 z-20">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-accent/20 border border-brand-accent/40 text-xs font-bold text-brand-text">
                {user.name.split(" ").map((n) => n[0]).join("").toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-brand-text truncate leading-tight">
                  {user.name}
                </p>
                <p className="text-[10px] text-brand-neutral/50 truncate capitalize mt-0.5 leading-none">
                  {user.role}
                </p>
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
                className="text-sm hover:brightness-110 transition flex items-center justify-center h-8 w-8 rounded-full hover:bg-brand-bg"
                title="Log out"
              >
                🚪
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Backdrop & Drawer (Mobile Only) */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Drawer Content */}
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-brand-surface border-r border-brand-border h-full shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between border-b border-brand-border p-4">
              <span className="font-display text-sm font-bold text-brand-text">Doubt History</span>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 text-brand-neutral/60 hover:text-brand-text hover:bg-brand-bg rounded-lg transition"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="border-b border-brand-border p-4 bg-brand-surface">
              <Link
                href="/doubts"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-accent py-2.5 text-sm font-semibold text-brand-bg transition hover:brightness-110"
              >
                <span className="text-lg leading-none">+</span> New Thread
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {loading ? (
                <p className="p-4 text-center text-xs text-brand-neutral/50 animate-pulse">Loading threads...</p>
              ) : doubts.length === 0 ? (
                <p className="p-4 text-center text-xs text-brand-neutral/50">No threads yet.</p>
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
                        setIsMobileSidebarOpen(false);
                        router.push(`/doubts/${doubt._id}` as Route);
                      }}
                    />
                  );
                })
              )}
            </div>

            {user && (
              <div className="border-t border-brand-border p-4 bg-brand-surface">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-accent/20 border border-brand-accent/40 text-xs font-bold text-brand-text">
                    {user.name.split(" ").map((n) => n[0]).join("").toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-brand-text truncate leading-tight">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-brand-neutral/50 truncate capitalize mt-0.5 leading-none">
                      {user.role}
                    </p>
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
                    className="text-sm hover:brightness-110 transition flex items-center justify-center h-8 w-8 rounded-full hover:bg-brand-bg"
                    title="Log out"
                  >
                    🚪
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content Area (Chat Window) */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-brand-bg relative">
        {/* Mobile Sticky Header (Mobile Only) */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-brand-surface/85 backdrop-blur-md border-b border-brand-border sticky top-0 z-30 w-full shrink-0">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 text-brand-text hover:bg-brand-bg rounded-lg border border-brand-border transition-all flex items-center justify-center"
            aria-label="Open history menu"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-display text-sm font-semibold text-brand-text">My Threads</span>
          <Link
            href="/doubts"
            className="flex items-center justify-center h-8 w-8 rounded-lg bg-brand-accent text-brand-bg text-lg font-bold transition hover:brightness-110 shadow-sm"
            title="New Thread"
          >
            +
          </Link>
        </div>

        <div className="flex-1 w-full max-w-4xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

// Reusable card for a doubt thread in the sidebar
function SidebarThreadCard({
  doubt,
  isActive,
  editingId,
  editTitle,
  setEditingId,
  setEditTitle,
  handleDelete,
  handleSaveEdit,
  onClick,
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

  return (
    <div
      onClick={isEditing ? undefined : onClick}
      className={`relative group rounded-xl p-3 border transition-all ${
        isEditing
          ? "border-brand-border bg-brand-surface"
          : isActive
          ? "bg-brand-accent/10 border-brand-accent/20 cursor-pointer"
          : "border-transparent hover:bg-brand-bg cursor-pointer"
      }`}
    >
      {isEditing ? (
        <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full text-xs font-semibold rounded-lg bg-brand-bg border border-brand-border px-2 py-1.5 focus:outline-none focus:border-brand-accent text-brand-text"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void handleSaveEdit(doubt._id);
              } else if (e.key === "Escape") {
                setEditingId(null);
              }
            }}
          />
          <div className="flex gap-1.5 justify-end">
            <button
              onClick={() => void handleSaveEdit(doubt._id)}
              className="px-2 py-0.5 text-[10px] font-semibold rounded bg-brand-accent text-brand-bg hover:brightness-110"
            >
              Save
            </button>
            <button
              onClick={() => setEditingId(null)}
              className="px-2 py-0.5 text-[10px] font-semibold rounded bg-brand-surface border border-brand-border text-brand-neutral/70 hover:bg-brand-bg"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Sidebar Action Buttons (visible on hover) */}
          <div
            className="absolute right-2 top-2.5 hidden group-hover:flex items-center gap-1 bg-brand-surface/90 backdrop-blur-sm p-1 rounded-lg border border-brand-border shadow-sm z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setEditingId(doubt._id);
                setEditTitle(doubt.title);
              }}
              className="p-1 rounded text-brand-neutral/50 hover:text-brand-text hover:bg-brand-bg transition-colors"
              title="Rename thread"
            >
              {/* Pencil Icon */}
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
              </svg>
            </button>
            <button
              onClick={() => void handleDelete(doubt._id)}
              className="p-1 rounded text-brand-neutral/50 hover:text-brand-accent hover:bg-brand-accent/10 transition-colors"
              title="Delete thread"
            >
              {/* Trash Icon */}
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>

          <h4 className={`text-sm font-semibold truncate pr-14 ${isActive ? 'text-brand-accent' : 'text-brand-text'}`}>
            {doubt.title}
          </h4>
          <p className="mt-1 truncate text-xs text-brand-neutral/50">
            {doubt.description}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-brand-neutral/40">{formatDate(doubt.createdAt)}</span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              doubt.status === 'open' ? 'text-brand-success' :
              doubt.status === 'escalated' ? 'text-brand-accent' :
              'text-brand-link'
            }`}>
              {doubt.status.replace('_', ' ')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
