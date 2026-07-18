"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useRef, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/providers/AuthProvider";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { RecommendationList } from "@/components/RecommendationList";
import type { AIResponsePayload, DoubtDetail } from "@/types";

type ChatUIProps = {
  mode?: "page" | "widget";
  onClose?: () => void;
};

export function ChatUI({ mode = "page", onClose }: ChatUIProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  // Input state
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // History state
  const [history, setHistory] = useState<DoubtDetail[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Action states — scoped by doubtId
  const [feedbackLoadingId, setFeedbackLoadingId] = useState<string | null>(null);
  const [escalatingId, setEscalatingId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Fetch history on mount
  useEffect(() => {
    if (mode === "widget") {
      setHistory([]);
      setHistoryLoading(false);
      return;
    }

    if (!user) {
      setHistory([]);
      setHistoryLoading(false);
      return;
    }

    const fetchHistory = async () => {
      try {
        const response = await fetch("/api/doubts");
        const payload = await response.json();
        if (response.ok && payload.data) {
          setHistory([...payload.data].reverse());
        }
      } catch (err) {
        console.error("Failed to load chat history", err);
      } finally {
        setHistoryLoading(false);
      }
    };
    void fetchHistory();
  }, [mode, user]);

  // Auto-scroll to bottom when a new item is added
  useEffect(() => {
    if (history.length > 0 && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [history.length]);

  /* ── Submit doubt & get AI answer ─────────────────────────────────── */
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    if (event) event.preventDefault();
    if (loading || !description.trim()) return;
    setLoading(true);
    setError("");

    try {
      const doubtResponse = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const doubtPayload = await doubtResponse.json();

      if (!doubtResponse.ok) {
        const errorMsg = doubtPayload.details?.fieldErrors?.description?.[0]
          ? `Description: ${doubtPayload.details.fieldErrors.description[0]}`
          : (doubtPayload.error ?? "Failed to create doubt.");
        throw new Error(errorMsg);
      }

      const doubt = doubtPayload.data as DoubtDetail;

      // Optimistically add it (without AI response yet)
      setHistory((prev) => [...prev, doubt]);
      setDescription("");

      const aiResponse = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: doubt._id }),
      });
      const aiPayload = await aiResponse.json();

      if (!aiResponse.ok) {
        throw new Error(aiPayload.error ?? "Failed to generate AI answer.");
      }

      // Update the doubt with the AI response
      setHistory((prev) =>
        prev.map((d) =>
          d._id === doubt._id ? { ...d, aiResponse: aiPayload.data } : d
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Submit feedback ──────────────────────────────────────────────── */
  const submitFeedback = async (doubtId: string, isHelpful: boolean) => {
    setFeedbackLoadingId(doubtId);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId, isHelpful }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Failed to submit feedback.");

      setHistory((prev) =>
        prev.map((d) => {
          if (d._id === doubtId) {
            return {
              ...d,
              feedback: [
                ...(d.feedback || []),
                {
                  _id: "temp",
                  doubtId,
                  isHelpful,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                }
              ]
            };
          }
          return d;
        })
      );

      toast.success(
        isHelpful
          ? "👍 Glad it helped! Feedback recorded."
          : "👎 Feedback noted. Consider escalating to a mentor.",
        { autoClose: 4000 }
      );
    } catch (err) {
      toast.error(`❌ ${err instanceof Error ? err.message : "Failed to submit feedback."}`);
    } finally {
      setFeedbackLoadingId(null);
    }
  };

  /* ── Escalate to mentor ───────────────────────────────────────────── */
  const escalate = async (doubtId: string) => {
    setEscalatingId(doubtId);
    try {
      const response = await fetch("/api/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Failed to escalate doubt.");

      setHistory((prev) =>
        prev.map((d) => (d._id === doubtId ? { ...d, status: "escalated" as const } : d))
      );

      toast.success("🚀 Doubt escalated to a mentor! You'll be notified when they reply.", {
        autoClose: 5000,
      });
    } catch (err) {
      toast.error(`❌ ${err instanceof Error ? err.message : "Failed to escalate."}`);
    } finally {
      setEscalatingId(null);
    }
  };

  /* ── Spinner ─────────────────────────────────────────────────────── */
  const Spinner = () => (
    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );

  const getLatestAiThreadReply = (doubt: DoubtDetail) =>
    [...(doubt.mentorReplies ?? [])]
      .reverse()
      .find(
        (reply) =>
          reply.authorRole !== "student" &&
          (reply.mentorId === "000000000000000000000000" ||
            reply.mentorName === "Learning Assistant"),
      );

  /* ── Shared feedback + escalate block ───────────────────────────── */
  const FeedbackActions = ({ doubt, compact = false }: { doubt: DoubtDetail; compact?: boolean }) => {
    // If user is a mentor, they shouldn't see feedback or escalation actions
    if (user?.role === "mentor") return null;

    const existingFeedback = doubt.feedback && doubt.feedback.length > 0
      ? doubt.feedback[doubt.feedback.length - 1].isHelpful
      : null;
    const isEscalated = doubt.status === "escalated" || doubt.status === "mentor_replied";

    return (
      <div className={`space-y-2.5 ${compact ? "mt-3" : "mt-4"}`}>
        {/* Feedback row */}
        <div className="flex flex-wrap items-center gap-2">
          {existingFeedback !== null ? (
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${compact ? "text-xs" : "text-sm"} font-semibold ${existingFeedback
                ? "border-brand-success/50 bg-brand-success/10 text-brand-success"
                : "border-brand-accent/50 bg-brand-accent/10 text-brand-accent"
                }`}
            >
              {existingFeedback ? (
                <>
                  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                  </svg>
                  Marked as Helpful
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                  </svg>
                  Marked as Not Helpful
                </>
              )}
            </div>
          ) : (
            <>
              <span className={`${compact ? "text-xs" : "text-xs"} text-brand-neutral/50`}>
                Was this helpful?
              </span>
              <button
                onClick={() => void submitFeedback(doubt._id, true)}
                disabled={feedbackLoadingId === doubt._id}
                className={`font-display inline-flex items-center gap-1.5 rounded-full border border-brand-success/40 font-medium text-brand-success transition-colors duration-150 hover:bg-brand-success/10 disabled:cursor-not-allowed disabled:opacity-50 ${compact ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-xs"}`}
              >
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                </svg>
                Helpful
              </button>
              <button
                onClick={() => void submitFeedback(doubt._id, false)}
                disabled={feedbackLoadingId === doubt._id}
                className={`font-display inline-flex items-center gap-1.5 rounded-full border border-brand-border font-medium text-brand-neutral/70 transition-colors duration-150 hover:border-brand-accent/40 hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-50 ${compact ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-xs"}`}
              >
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                </svg>
                Not helpful
              </button>
            </>
          )}
        </div>

        {/* Escalate row */}
        <div>
          <button
            onClick={() => void escalate(doubt._id)}
            disabled={escalatingId === doubt._id || isEscalated}
            className={`font-display inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${compact ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-xs"} ${isEscalated
              ? "border-brand-link/20 text-brand-link/50"
              : "border-brand-link/40 text-brand-link hover:bg-brand-link/10"
              }`}
          >
            {isEscalated ? "🚀 Escalated to mentor" : escalatingId === doubt._id ? "⏳ Escalating..." : "🚀 Escalate to mentor"}
          </button>
        </div>
      </div>
    );
  };

  /* ── Render Chat Item ───────────────────────────────────────────── */
  const ChatItem = ({ doubt, compact = false }: { doubt: DoubtDetail; compact?: boolean }) => {
    const latestAiReply = getLatestAiThreadReply(doubt);
    const displayedAnswer = latestAiReply?.message ?? doubt.aiResponse?.answer;
    const displayedResources =
      latestAiReply?.recommendedResources?.length
        ? latestAiReply.recommendedResources
        : doubt.aiResponse?.recommendedResources ?? [];
    const isFollowUpAnswer = Boolean(latestAiReply);

    return (
      <div className="space-y-3 mb-6">
        <div className="rounded-xl border border-brand-border bg-brand-bg p-4">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <p className="font-display text-xs font-semibold uppercase tracking-wider text-brand-link">
              Student
            </p>
            <span className="text-xs text-brand-neutral/50">
              {new Date(doubt.createdAt).toLocaleDateString()}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-medium text-brand-text">
            {doubt.title || "Untitled Doubt"}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-brand-neutral/70">
            {doubt.description}
          </p>
        </div>

        {displayedAnswer ? (
          <div className="rounded-xl border border-brand-accent/25 bg-brand-accent/8 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {isFollowUpAnswer ? "AI Tutor Follow-up" : "AI Tutor"}
              </p>
              {!isFollowUpAnswer && doubt.aiResponse ? (
                <span className="rounded-full border border-brand-success/30 bg-brand-success/10 px-2.5 py-0.5 text-xs font-semibold text-brand-success">
                  {doubt.aiResponse.confidenceScore.toFixed(1)}% confidence
                </span>
              ) : null}
            </div>
            <div className="mt-3 prose prose-invert max-w-none text-sm leading-7 text-brand-neutral/90">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {displayedAnswer}
              </ReactMarkdown>
            </div>

            <div className="mt-4 border-t border-brand-accent/20 pt-3">
              <FeedbackActions doubt={doubt} compact={compact} />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-brand-border bg-brand-surface p-4 flex justify-center">
            <div className="flex items-center gap-2 text-sm text-brand-neutral/70"><Spinner /> Generating AI response...</div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              router.push(`/doubts/${doubt._id}` as Route);
              onClose?.();
            }}
            className="font-display rounded-full border border-brand-link/40 px-4 py-2 text-xs font-medium text-brand-link transition-all duration-150 hover:bg-brand-link/10"
          >
            Open full thread →
          </button>
        </div>

        {displayedResources.length > 0 ? (
          <details
            className="rounded-xl border border-brand-accent/20 bg-brand-bg open:border-brand-accent/40"
            open={displayedResources.some((resource) => resource.type === "video")}
          >
            <summary className="cursor-pointer select-none px-4 py-3 text-xs font-semibold text-brand-neutral/70 hover:text-brand-accent transition-colors">
              {displayedResources.some((resource) => resource.type === "video")
                ? "📺 Video Lecture Found"
                : "📚 Recommended Resources"}{" "}
              ({displayedResources.length})
            </summary>
            <div className="border-t border-brand-accent/10 px-4 pb-4 pt-3">
              <RecommendationList resources={displayedResources} title="" />
            </div>
          </details>
        ) : null}
      </div>
    );
  };

  // Additional states for interactive Chatbot Widget mode
  const [activeWidgetDoubt, setActiveWidgetDoubt] = useState<DoubtDetail | null>(null);
  const [widgetInput, setWidgetInput] = useState("");
  const [widgetReplying, setWidgetReplying] = useState(false);
  const [widgetDoubtLoading, setWidgetDoubtLoading] = useState(false);
  const [widgetFeedbackLoading, setWidgetFeedbackLoading] = useState(false);
  const [widgetEscalateLoading, setWidgetEscalateLoading] = useState(false);

  const handleWidgetFeedback = async (isHelpful: boolean) => {
    if (!activeWidgetDoubt || widgetFeedbackLoading) return;
    setWidgetFeedbackLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: activeWidgetDoubt._id, isHelpful }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Failed to submit feedback.");

      setActiveWidgetDoubt(prev => {
        if (!prev) return null;
        const tempFeedback = {
          _id: `temp-feedback-${Date.now()}`,
          doubtId: prev._id,
          isHelpful,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          feedback: [...(prev.feedback ?? []), tempFeedback]
        };
      });
      toast.success(isHelpful ? "👍 Glad it helped!" : "👎 Feedback noted. Consider escalating.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit feedback.");
    } finally {
      setWidgetFeedbackLoading(false);
    }
  };

  const handleWidgetEscalate = async () => {
    if (!activeWidgetDoubt || widgetEscalateLoading) return;
    setWidgetEscalateLoading(true);
    try {
      const res = await fetch("/api/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: activeWidgetDoubt._id }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Failed to escalate.");

      setActiveWidgetDoubt(payload.data);
      toast.success("🚀 Escalated to a human mentor!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to escalate.");
    } finally {
      setWidgetEscalateLoading(false);
    }
  };

  const handleWidgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!widgetInput.trim() || widgetDoubtLoading) return;

    const userQuery = widgetInput.trim();
    setWidgetInput("");
    setWidgetDoubtLoading(true);

    try {
      // 1. Create the doubt
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: userQuery }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Failed to create doubt.");

      const newDoubt = payload.data as DoubtDetail;
      
      // Set active widget doubt immediately (optimistic transition)
      setActiveWidgetDoubt(newDoubt);

      // 2. Trigger AI answer generation
      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: newDoubt._id }),
      });
      const aiPayload = await aiRes.json();
      if (!aiRes.ok) throw new Error(aiPayload.error ?? "AI response failed.");

      setActiveWidgetDoubt(prev => prev ? { ...prev, aiResponse: aiPayload.data } : null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
      setActiveWidgetDoubt(null);
    } finally {
      setWidgetDoubtLoading(false);
    }
  };

  const handleWidgetFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWidgetDoubt || !widgetInput.trim() || widgetReplying) return;

    const userMsg = widgetInput.trim();
    setWidgetInput("");
    setWidgetReplying(true);

    // Optimistically push the follow-up message to client state
    const tempReply = {
      _id: "temp-" + Date.now(),
      mentorId: user?.id ?? "student-id",
      mentorName: user?.name ?? "Student",
      authorRole: "student" as const,
      message: userMsg,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setActiveWidgetDoubt(prev => {
      if (!prev) return null;
      return {
        ...prev,
        mentorReplies: [...(prev.mentorReplies ?? []), tempReply]
      };
    });

    try {
      const response = await fetch("/api/mentor/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: activeWidgetDoubt._id, message: userMsg }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Failed to send follow-up.");

      setActiveWidgetDoubt(payload.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to get reply.");
    } finally {
      setWidgetReplying(false);
    }
  };

  /* ════════════════════════════════════════════════════════════════════
     WIDGET mode — compact single-column conversational viewport
  ════════════════════════════════════════════════════════════════════ */
  if (mode === "widget") {
    return (
      <div className="flex flex-col h-full w-full overflow-hidden bg-brand-surface">
        {/* Header Widget */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-brand-border bg-brand-surface/90 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <div>
              <h4 className="font-display text-sm font-semibold text-brand-text">AI Tutor</h4>
              <p className="text-[10px] text-brand-success font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-success animate-ping"></span> Active
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeWidgetDoubt && (
              <button
                onClick={() => {
                  setActiveWidgetDoubt(null);
                  setWidgetInput("");
                }}
                className="text-[10px] font-semibold bg-brand-bg hover:bg-brand-border text-brand-accent px-2.5 py-1 rounded-full border border-brand-border transition"
              >
                + New Chat
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close chat"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-neutral/50 transition-colors duration-150 hover:bg-brand-border hover:text-brand-text"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Conversation Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {!activeWidgetDoubt ? (
            /* Fresh Greeting state */
            <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-accent/15 border border-brand-accent/30 text-2xl shadow-sm">
                💬
              </div>
              <h3 className="font-display text-base font-bold text-brand-text">
                Ask me anything
              </h3>
              <p className="mt-2 text-xs text-brand-neutral/60 max-w-[200px] leading-relaxed">
                Type your doubt below. I will search the course study materials to generate an instant response.
              </p>
            </div>
          ) : (
            /* Active Thread Conversation */
            <div className="space-y-4 pb-2">
              {/* 1. Student Initial Question */}
              <div className="flex flex-col items-end gap-1">
                <div className="max-w-[85%] rounded-xl rounded-tr-sm bg-brand-bg border border-brand-border px-3.5 py-2.5">
                  <p className="text-xs leading-relaxed text-brand-neutral/90">
                    {activeWidgetDoubt.description}
                  </p>
                </div>
              </div>

              {/* 2. AI Initial Answer */}
              {activeWidgetDoubt.aiResponse ? (
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-brand-accent">AI Tutor</span>
                  </div>
                  <div className="w-full max-w-[85%] rounded-xl rounded-tl-sm border border-brand-accent/20 bg-brand-accent/5 px-3.5 py-2.5 shadow-sm">
                    <div className="prose prose-sm prose-invert max-w-none text-xs leading-relaxed text-brand-neutral/90">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {activeWidgetDoubt.aiResponse.answer}
                      </ReactMarkdown>
                    </div>

                    {/* Compact Actions: Feedback & Escalate */}
                    <div className="mt-3 flex items-center gap-2 border-t border-brand-accent/10 pt-2 flex-wrap text-[10px]">
                      {activeWidgetDoubt.feedback && activeWidgetDoubt.feedback.length > 0 ? (
                        <span className="text-[9px] font-semibold text-brand-success bg-brand-success/15 border border-brand-success/30 rounded-full px-2 py-0.5">
                          {activeWidgetDoubt.feedback[activeWidgetDoubt.feedback.length - 1].isHelpful ? "✅ Helpful" : "❌ Not Helpful"}
                        </span>
                      ) : (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleWidgetFeedback(true)}
                            disabled={widgetFeedbackLoading}
                            className="rounded-full border border-brand-success/35 bg-brand-success/10 px-2 py-0.5 text-[9px] font-medium text-brand-success hover:bg-brand-success/20 transition disabled:opacity-50"
                          >
                            👍 Helpful
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWidgetFeedback(false)}
                            disabled={widgetFeedbackLoading}
                            className="rounded-full border border-brand-border bg-brand-bg px-2 py-0.5 text-[9px] font-medium text-brand-neutral/70 hover:border-brand-accent/40 hover:text-brand-accent transition disabled:opacity-50"
                          >
                            👎 Not helpful
                          </button>
                        </div>
                      )}
                      
                      <span className="text-brand-neutral/35 text-[9px]">|</span>

                      <button
                        type="button"
                        onClick={handleWidgetEscalate}
                        disabled={widgetEscalateLoading || activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied"}
                        className={`text-[9px] font-medium transition ${
                          (activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied")
                            ? 'text-brand-neutral/40' 
                            : 'text-brand-link hover:underline'
                        }`}
                      >
                        {(activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied") 
                          ? "✅ Escalated" 
                          : widgetEscalateLoading 
                            ? "⏳ Escalating..." 
                            : "🚀 Escalate to Mentor"}
                      </button>
                    </div>
                  </div>

                  {/* RAG Suggested Video & Documentation Resources */}
                  {activeWidgetDoubt.aiResponse.recommendedResources && activeWidgetDoubt.aiResponse.recommendedResources.length > 0 && (
                    <div className="mt-2 w-full max-w-[85%]">
                      <RecommendationList
                        resources={activeWidgetDoubt.aiResponse.recommendedResources}
                        title="Suggested Resources"
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* Initial loading response */
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-brand-accent">AI Tutor</span>
                  </div>
                  <div className="w-fit rounded-xl rounded-tl-sm border border-brand-accent/20 bg-brand-accent/5 px-4 py-3 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}

              {/* 3. Follow-up Replies inside the thread */}
              {activeWidgetDoubt.mentorReplies?.map((reply) => {
                const isStudent = reply.authorRole === "student";
                const isBot = reply.mentorName === "Learning Assistant" || reply.mentorId === "000000000000000000000000";

                return isStudent ? (
                  <div key={reply._id} className="flex flex-col items-end gap-1">
                    <div className="max-w-[85%] rounded-xl rounded-tr-sm bg-brand-bg border border-brand-border px-3.5 py-2.5">
                      <p className="text-xs leading-relaxed text-brand-neutral/90">
                        {reply.message}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div key={reply._id} className="flex flex-col items-start gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-semibold ${isBot ? "text-brand-accent" : "text-brand-link"}`}>
                        {isBot ? "AI Assistant" : reply.mentorName}
                      </span>
                    </div>
                    <div className={`w-full max-w-[85%] rounded-xl rounded-tl-sm border px-3.5 py-2.5 shadow-sm ${
                      isBot ? "border-brand-accent/20 bg-brand-accent/5" : "border-brand-link/20 bg-brand-link/5"
                    }`}>
                      <div className="prose prose-sm prose-invert max-w-none text-xs leading-relaxed text-brand-neutral/90">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {reply.message}
                        </ReactMarkdown>
                      </div>
                    </div>

                    {/* RAG Suggested Video & Documentation Resources for AI Follow-ups */}
                    {reply.recommendedResources && reply.recommendedResources.length > 0 && (
                      <div className="mt-2 w-full max-w-[85%]">
                        <RecommendationList
                          resources={reply.recommendedResources}
                          title="Suggested Resources"
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* 4. Widget Follow-up generating/replying indicator */}
              {widgetReplying && (
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-brand-accent">AI Assistant</span>
                  </div>
                  <div className="w-fit rounded-xl rounded-tl-sm border border-brand-accent/20 bg-brand-accent/5 px-4 py-3 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-brand-border bg-brand-surface">
          <form
            onSubmit={!activeWidgetDoubt ? handleWidgetSubmit : handleWidgetFollowUp}
            className="flex items-center gap-2 bg-brand-bg border border-brand-border rounded-xl px-3 py-1.5 focus-within:border-brand-accent/50 transition-colors"
          >
            <input
              type="text"
              value={widgetInput}
              onChange={(e) => setWidgetInput(e.target.value)}
              placeholder="Type your message..."
              disabled={widgetDoubtLoading || widgetReplying}
              className="flex-1 bg-transparent text-xs text-brand-text placeholder:text-brand-neutral/40 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!widgetInput.trim() || widgetDoubtLoading || widgetReplying}
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand-text text-brand-bg hover:brightness-90 transition disabled:opacity-30"
            >
              {widgetDoubtLoading || widgetReplying ? (
                <span className="h-2 w-2 rounded-full bg-brand-bg animate-pulse"></span>
              ) : (
                <span className="text-xs font-bold leading-none">↑</span>
              )}
            </button>
          </form>
          <p className="text-[9px] text-brand-neutral/40 text-center mt-2 leading-none">
            AI Tutor can make mistakes. Verify important info.
          </p>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════════════
     PAGE mode — vertical layout with bottom input
  ════════════════════════════════════════════════════════════════════ */
  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* History Area */}
      <section className="space-y-6">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-panel">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-link/30 bg-brand-link/10">
              <span className="font-display text-xs font-bold text-brand-link">AI</span>
            </div>
            <div>
              <p className="text-xs text-brand-neutral/60">Tutor response</p>
              <h3 className="font-display text-lg font-semibold text-brand-text">
                Chat History
              </h3>
            </div>
          </div>

          <div className="space-y-8">
            {historyLoading ? (
              <div className="flex justify-center p-6"><Spinner /></div>
            ) : history.length > 0 ? (
              history.map((doubt) => <ChatItem key={doubt._id} doubt={doubt} />)
            ) : (
              <p className="text-sm leading-7 text-brand-neutral/60 text-center py-10">
                No previous doubts yet. Start the conversation below!
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Bottom — input */}
      <section className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-panel">
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-accent/30 bg-brand-accent/10">
              <span className="font-display text-sm font-bold text-brand-accent">S</span>
            </div>
            <div>
              <p className="text-xs text-brand-neutral/60">Student question</p>
              <h3 className="font-display text-lg font-semibold text-brand-text">
                Ask your doubt
              </h3>
              {user ? (
                <p className="mt-0.5 text-xs text-brand-neutral/60">
                  Signed in as {user.name} ({user.email})
                </p>
              ) : null}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium text-brand-neutral/80"
              >
                What is your doubt?
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
                  }
                }}
                placeholder="Explain what you're trying to achieve, what you've tried, and exactly where you're getting stuck. The more detail you provide, the better the AI can help!"
                className="!min-h-56"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || authLoading || !user}
              className="font-display inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3 text-sm font-semibold text-brand-bg transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Spinner />
                  Generating answer...
                </>
              ) : authLoading ? (
                "Loading session..."
              ) : (
                "Ask AI Tutor"
              )}
            </button>
          </form>
          {error ? (
            <p className="rounded-lg border border-brand-accent/30 bg-brand-accent/10 px-4 py-2.5 text-sm text-brand-accent">
              {error}
            </p>
          ) : null}
        </div>
      </section>
      <div ref={bottomRef} />
    </div>
  );
}
