"use client";

import type { Route } from "next";
import Image from "next/image";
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

/* ── Icons ─────────────────────────────────────────────────────── */
function SpinnerIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

function CopyIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );
}

function CheckIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}

/* ── Copy Button ───────────────────────────────────────────────── */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 rounded-lg border border-brand-border/50 bg-brand-bg/50 px-2 py-1 text-[10px] font-medium text-brand-muted hover:text-brand-text hover:border-brand-border transition-all duration-150"
      title="Copy answer"
    >
      {copied ? <CheckIcon className="h-3 w-3 text-brand-success" /> : <CopyIcon className="h-3 w-3" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

/* ── Confidence Badge ──────────────────────────────────────────── */
function ConfidenceBadge({ score }: { score: number }) {
  const pct = score.toFixed(1);
  const color = score >= 80
    ? 'border-brand-success/30 bg-brand-success/10 text-brand-success'
    : score >= 50
    ? 'border-brand-warning/30 bg-brand-warning/10 text-brand-warning'
    : 'border-brand-danger/30 bg-brand-danger/10 text-brand-danger';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${score >= 80 ? 'bg-brand-success' : score >= 50 ? 'bg-brand-warning' : 'bg-brand-danger'}`} />
      {pct}%
    </span>
  );
}

/* ── AI Avatar ─────────────────────────────────────────────────── */
function AIAvatar({ size = "sm" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const px = size === "sm" ? 24 : 32;
  return (
    <div className={`${dim} shrink-0 rounded-full overflow-hidden ring-1 ring-brand-accent/30`}>
      <Image
        src="/assets/lumora-logo.png"
        alt="Lumora AI"
        width={px}
        height={px}
        className="object-cover w-full h-full"
      />
    </div>
  );
}

export function ChatUI({ mode = "page", onClose }: ChatUIProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<DoubtDetail[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [feedbackLoadingId, setFeedbackLoadingId] = useState<string | null>(null);
  const [escalatingId, setEscalatingId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (mode === "widget") { setHistory([]); setHistoryLoading(false); return; }
    if (!user) { setHistory([]); setHistoryLoading(false); return; }

    const fetchHistory = async () => {
      try {
        const response = await fetch("/api/doubts");
        const payload = await response.json();
        if (response.ok && payload.data) setHistory([...payload.data].reverse());
      } catch (err) {
        console.error("Failed to load chat history", err);
      } finally {
        setHistoryLoading(false);
      }
    };
    void fetchHistory();
  }, [mode, user]);

  useEffect(() => {
    if (history.length > 0 && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [history.length]);

  /* ── Auto-resize textarea ── */
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [description]);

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
      setHistory((prev) => [...prev, doubt]);
      setDescription("");

      const aiResponse = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: doubt._id }),
      });
      const aiPayload = await aiResponse.json();

      if (!aiResponse.ok) throw new Error(aiPayload.error ?? "Failed to generate AI answer.");

      setHistory((prev) =>
        prev.map((d) => d._id === doubt._id ? { ...d, aiResponse: aiPayload.data } : d)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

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
              feedback: [...(d.feedback || []), {
                _id: "temp", doubtId, isHelpful,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              }]
            };
          }
          return d;
        })
      );

      toast.success(isHelpful ? "👍 Glad it helped!" : "👎 Feedback noted. Consider escalating.", { autoClose: 3000 });
    } catch (err) {
      toast.error(`${err instanceof Error ? err.message : "Failed to submit feedback."}`);
    } finally {
      setFeedbackLoadingId(null);
    }
  };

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

      toast.success("🚀 Escalated to a mentor! They can see your full conversation.", { autoClose: 5000 });
    } catch (err) {
      toast.error(`${err instanceof Error ? err.message : "Failed to escalate."}`);
    } finally {
      setEscalatingId(null);
    }
  };

  const getLatestAiThreadReply = (doubt: DoubtDetail) =>
    [...(doubt.mentorReplies ?? [])].reverse().find(
      (reply) =>
        reply.authorRole !== "student" &&
        (reply.mentorId === "000000000000000000000000" || reply.mentorName === "Learning Assistant"),
    );

  /* ── Feedback Actions ─────────────────────────────────────────── */
  const FeedbackActions = ({ doubt, compact = false }: { doubt: DoubtDetail; compact?: boolean }) => {
    if (user?.role === "mentor") return null;
    const existingFeedback = doubt.feedback && doubt.feedback.length > 0
      ? doubt.feedback[doubt.feedback.length - 1].isHelpful
      : null;
    const isEscalated = doubt.status === "escalated" || doubt.status === "mentor_replied";

    return (
      <div className={`flex flex-wrap items-center gap-2 ${compact ? "mt-2" : "mt-3"}`}>
        {existingFeedback !== null ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
            existingFeedback
              ? "border-brand-success/30 bg-brand-success/10 text-brand-success"
              : "border-brand-danger/30 bg-brand-danger/10 text-brand-danger"
          }`}>
            {existingFeedback ? "👍 Helpful" : "👎 Not helpful"}
          </span>
        ) : (
          <>
            <span className="text-[10px] text-brand-muted/60">Helpful?</span>
            <button
              onClick={() => void submitFeedback(doubt._id, true)}
              disabled={feedbackLoadingId === doubt._id}
              className="inline-flex items-center gap-1 rounded-full border border-brand-success/30 bg-brand-success/8 px-2.5 py-1 text-[10px] font-semibold text-brand-success hover:bg-brand-success/15 transition-colors disabled:opacity-50"
            >
              👍 Yes
            </button>
            <button
              onClick={() => void submitFeedback(doubt._id, false)}
              disabled={feedbackLoadingId === doubt._id}
              className="inline-flex items-center gap-1 rounded-full border border-brand-border px-2.5 py-1 text-[10px] font-semibold text-brand-muted hover:border-brand-danger/30 hover:text-brand-danger transition-colors disabled:opacity-50"
            >
              👎 No
            </button>
          </>
        )}

        <div className="w-px h-3 bg-brand-border/50" />

        <button
          onClick={() => void escalate(doubt._id)}
          disabled={escalatingId === doubt._id || isEscalated}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed ${
            isEscalated
              ? "border-brand-cyan/20 text-brand-cyan/50"
              : "border-brand-cyan/30 text-brand-cyan hover:bg-brand-cyan/8"
          }`}
        >
          {isEscalated ? "✅ Escalated" : escalatingId === doubt._id ? "⏳ Escalating..." : "🚀 Ask mentor"}
        </button>
      </div>
    );
  };

  /* ── Chat Item ─────────────────────────────────────────────────── */
  const ChatItem = ({ doubt }: { doubt: DoubtDetail }) => {
    const latestAiReply = getLatestAiThreadReply(doubt);
    const displayedAnswer = latestAiReply?.message ?? doubt.aiResponse?.answer;
    const displayedResources = latestAiReply?.recommendedResources?.length
      ? latestAiReply.recommendedResources
      : doubt.aiResponse?.recommendedResources ?? [];
    const isFollowUpAnswer = Boolean(latestAiReply);

    return (
      <div className="space-y-3 animate-fade-in-up">
        {/* User bubble */}
        <div className="flex justify-end">
          <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-brand-accent/12 border border-brand-accent/20 px-4 py-3">
            <p className="text-sm leading-relaxed text-brand-text">{doubt.description}</p>
            <p className="mt-1.5 text-[10px] text-brand-muted/50">{new Date(doubt.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        {/* AI bubble */}
        {displayedAnswer ? (
          <div className="flex items-start gap-3">
            <AIAvatar />
            <div className="flex-1 min-w-0">
              <div className="rounded-2xl rounded-tl-sm border border-brand-border/60 bg-brand-surface2 px-4 py-3.5">
                {/* Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-brand-accent">
                      {isFollowUpAnswer ? "AI Tutor Follow-up" : "Lumora AI"}
                    </span>
                    {!isFollowUpAnswer && doubt.aiResponse && doubt.aiResponse.confidenceScore > 0 && (
                      <ConfidenceBadge score={doubt.aiResponse.confidenceScore} />
                    )}
                  </div>
                  <CopyButton text={displayedAnswer} />
                </div>

                {/* Markdown answer */}
                <div className="prose prose-sm prose-invert max-w-none text-sm leading-7 text-brand-muted">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {displayedAnswer}
                  </ReactMarkdown>
                </div>

                {/* Feedback */}
                <div className="mt-4 pt-3 border-t border-brand-border/40">
                  <FeedbackActions doubt={doubt} />
                </div>
              </div>

              {/* Resources */}
              {displayedResources.length > 0 && (
                <RecommendationList resources={displayedResources} title="Sources" />
              )}

              {/* Thread link */}
              <button
                onClick={() => { router.push(`/doubts/${doubt._id}` as Route); onClose?.(); }}
                className="mt-2 flex items-center gap-1 text-[11px] font-medium text-brand-muted hover:text-brand-cyan transition-colors"
              >
                Open full thread
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <AIAvatar />
            <div className="rounded-2xl rounded-tl-sm border border-brand-border/60 bg-brand-surface2 px-4 py-3.5">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-wider text-brand-accent">Lumora AI</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-brand-muted">
                <SpinnerIcon className="h-3.5 w-3.5 text-brand-accent" />
                Searching course material...
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  /* ════════════════════════════════════════════════════════════════
     WIDGET mode
  ════════════════════════════════════════════════════════════════ */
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
        return { ...prev, feedback: [...(prev.feedback ?? []), { _id: `temp-${Date.now()}`, doubtId: prev._id, isHelpful, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] };
      });
      toast.success(isHelpful ? "👍 Glad it helped!" : "👎 Feedback noted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed.");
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
      toast.error(err instanceof Error ? err.message : "Failed.");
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
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: userQuery }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Failed to create doubt.");
      const newDoubt = payload.data as DoubtDetail;
      setActiveWidgetDoubt(newDoubt);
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
    const tempReply = {
      _id: "temp-" + Date.now(),
      mentorId: user?.id ?? "student-id",
      mentorName: user?.name ?? "Student",
      authorRole: "student" as const,
      message: userMsg,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveWidgetDoubt(prev => prev ? { ...prev, mentorReplies: [...(prev.mentorReplies ?? []), tempReply] } : null);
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

  if (mode === "widget") {
    return (
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Widget Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-brand-border/50 bg-brand-surface/90 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <AIAvatar size="md" />
            <div>
              <h4 className="font-display text-sm font-semibold text-brand-text leading-none">Lumora AI</h4>
              <p className="text-[10px] text-brand-success font-medium flex items-center gap-1 mt-0.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-success opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-brand-success" />
                </span>
                RAG-powered · Live
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeWidgetDoubt && (
              <button
                onClick={() => { setActiveWidgetDoubt(null); setWidgetInput(""); }}
                className="text-[10px] font-semibold bg-brand-surface2 hover:bg-brand-border text-brand-muted hover:text-brand-text px-2.5 py-1 rounded-full border border-brand-border transition-all"
              >
                + New
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close chat"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-muted hover:bg-brand-border/50 hover:text-brand-text transition-colors"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {!activeWidgetDoubt ? (
            /* Welcome state */
            <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
              <div className="mb-4 h-14 w-14 overflow-hidden rounded-2xl ring-2 ring-brand-accent/30">
                <Image src="/assets/lumora-logo.png" alt="Lumora" width={56} height={56} className="object-cover w-full h-full" />
              </div>
              <h3 className="font-display text-base font-bold text-brand-text">Ask Lumora anything</h3>
              <p className="mt-2 text-xs text-brand-muted max-w-[200px] leading-relaxed">
                I&apos;ll search your course material to give accurate, grounded answers.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                {["What is RAG?", "Explain binary search", "How does JWT work?"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setWidgetInput(s)}
                    className="rounded-full border border-brand-border bg-brand-surface px-3 py-1.5 text-[10px] text-brand-muted hover:border-brand-accent/30 hover:text-brand-text transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active conversation */
            <div className="space-y-4 pb-2">
              {/* Student question */}
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-brand-accent/20 bg-brand-accent/10 px-3.5 py-2.5">
                  <p className="text-xs leading-relaxed text-brand-text">{activeWidgetDoubt.description}</p>
                </div>
              </div>

              {/* AI answer */}
              {activeWidgetDoubt.aiResponse ? (
                <div className="flex items-start gap-2">
                  <AIAvatar />
                  <div className="flex-1 min-w-0">
                    <div className="rounded-2xl rounded-tl-sm border border-brand-border/50 bg-brand-surface2 px-3.5 py-3">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-display text-[10px] font-bold uppercase tracking-wider text-brand-accent">Lumora AI</span>
                        {activeWidgetDoubt.aiResponse.confidenceScore > 0 && (
                          <ConfidenceBadge score={activeWidgetDoubt.aiResponse.confidenceScore} />
                        )}
                      </div>
                      <div className="prose prose-sm prose-invert max-w-none text-[11px] leading-relaxed text-brand-muted">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {activeWidgetDoubt.aiResponse.answer}
                        </ReactMarkdown>
                      </div>

                      {/* Compact feedback */}
                      <div className="mt-3 flex items-center gap-1.5 flex-wrap border-t border-brand-border/30 pt-2.5">
                        {activeWidgetDoubt.feedback && activeWidgetDoubt.feedback.length > 0 ? (
                          <span className="text-[9px] font-semibold text-brand-success bg-brand-success/10 border border-brand-success/20 rounded-full px-2 py-0.5">
                            {activeWidgetDoubt.feedback[activeWidgetDoubt.feedback.length - 1].isHelpful ? "✅ Helpful" : "❌ Not Helpful"}
                          </span>
                        ) : (
                          <>
                            <span className="text-[9px] text-brand-muted/60">Helpful?</span>
                            <button onClick={() => void handleWidgetFeedback(true)} disabled={widgetFeedbackLoading}
                              className="rounded-full border border-brand-success/30 bg-brand-success/8 px-2 py-0.5 text-[9px] font-medium text-brand-success hover:bg-brand-success/15 transition disabled:opacity-50">👍</button>
                            <button onClick={() => void handleWidgetFeedback(false)} disabled={widgetFeedbackLoading}
                              className="rounded-full border border-brand-border px-2 py-0.5 text-[9px] font-medium text-brand-muted hover:border-brand-danger/30 hover:text-brand-danger transition disabled:opacity-50">👎</button>
                          </>
                        )}
                        <span className="text-brand-border/80 text-[9px]">·</span>
                        <button
                          onClick={handleWidgetEscalate}
                          disabled={widgetEscalateLoading || activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied"}
                          className={`text-[9px] font-medium transition ${(activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied") ? 'text-brand-muted/40' : 'text-brand-cyan hover:underline'}`}
                        >
                          {(activeWidgetDoubt.status === "escalated" || activeWidgetDoubt.status === "mentor_replied") ? "✅ Escalated" : widgetEscalateLoading ? "⏳..." : "🚀 Ask mentor"}
                        </button>
                      </div>
                    </div>

                    {/* Resources */}
                    {activeWidgetDoubt.aiResponse.recommendedResources?.length > 0 && (
                      <div className="mt-2">
                        <RecommendationList resources={activeWidgetDoubt.aiResponse.recommendedResources} title="Sources" />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Loading */
                <div className="flex items-start gap-2">
                  <AIAvatar />
                  <div className="rounded-2xl rounded-tl-sm border border-brand-border/50 bg-brand-surface2 px-3.5 py-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-display text-[10px] font-bold uppercase tracking-wider text-brand-accent">Lumora AI</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-brand-muted">
                      <SpinnerIcon className="h-3 w-3 text-brand-accent" />
                      Searching course material...
                    </div>
                  </div>
                </div>
              )}

              {/* Follow-up replies */}
              {activeWidgetDoubt.mentorReplies?.map((reply) => {
                const isStudent = reply.authorRole === "student";
                const isBot = reply.mentorName === "Learning Assistant" || reply.mentorId === "000000000000000000000000";
                return isStudent ? (
                  <div key={reply._id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-brand-accent/20 bg-brand-accent/10 px-3.5 py-2.5">
                      <p className="text-xs leading-relaxed text-brand-text">{reply.message}</p>
                    </div>
                  </div>
                ) : (
                  <div key={reply._id} className="flex items-start gap-2">
                    <AIAvatar />
                    <div className={`flex-1 max-w-[85%] rounded-2xl rounded-tl-sm border px-3.5 py-2.5 ${isBot ? "border-brand-border/50 bg-brand-surface2" : "border-brand-cyan/20 bg-brand-cyan/5"}`}>
                      <p className={`font-display text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isBot ? "text-brand-accent" : "text-brand-cyan"}`}>
                        {isBot ? "AI Tutor" : reply.mentorName}
                      </p>
                      <div className="prose prose-sm prose-invert max-w-none text-[11px] leading-relaxed text-brand-muted">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{reply.message}</ReactMarkdown>
                      </div>
                      {(reply.recommendedResources?.length ?? 0) > 0 && (
                        <div className="mt-2">
                          <RecommendationList resources={reply.recommendedResources ?? []} title="Sources" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Follow-up generating */}
              {widgetReplying && (
                <div className="flex items-start gap-2">
                  <AIAvatar />
                  <div className="rounded-2xl rounded-tl-sm border border-brand-border/50 bg-brand-surface2 px-3.5 py-3">
                    <TypingDots />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="shrink-0 border-t border-brand-border/50 bg-brand-surface/90 p-3">
          <form
            onSubmit={!activeWidgetDoubt ? handleWidgetSubmit : handleWidgetFollowUp}
            className="flex items-end gap-2 rounded-xl border border-brand-border/60 bg-brand-bg/50 px-3 py-2 focus-within:border-brand-accent/40 transition-colors"
          >
            <input
              type="text"
              value={widgetInput}
              onChange={(e) => setWidgetInput(e.target.value)}
              placeholder={activeWidgetDoubt ? "Ask a follow-up..." : "Type your question..."}
              disabled={widgetDoubtLoading || widgetReplying}
              className="flex-1 !bg-transparent !border-none !rounded-none !px-0 !py-0 text-xs !outline-none disabled:opacity-50"
              style={{ boxShadow: 'none' }}
            />
            <button
              type="submit"
              disabled={!widgetInput.trim() || widgetDoubtLoading || widgetReplying}
              className="shrink-0 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-accent to-brand-accent-2 text-white hover:shadow-glow-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {widgetDoubtLoading || widgetReplying ? (
                <SpinnerIcon className="h-3.5 w-3.5" />
              ) : (
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              )}
            </button>
          </form>
          <p className="text-[9px] text-brand-muted/30 text-center mt-1.5">Lumora may make mistakes. Verify important info.</p>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════════
     PAGE mode
  ════════════════════════════════════════════════════════════════ */
  return (
    <div className="flex flex-col min-h-full">
      {/* Messages area */}
      <div className="flex-1 space-y-8 px-4 py-6 sm:px-6">
        {historyLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <SpinnerIcon className="h-6 w-6 text-brand-accent" />
              <p className="text-sm text-brand-muted animate-pulse">Loading your threads...</p>
            </div>
          </div>
        ) : history.length > 0 ? (
          history.map((doubt) => <ChatItem key={doubt._id} doubt={doubt} />)
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 h-16 w-16 overflow-hidden rounded-2xl ring-2 ring-brand-accent/30 mx-auto">
                <Image src="/assets/lumora-logo.png" alt="Lumora" width={64} height={64} className="object-cover w-full h-full" />
              </div>
            <h3 className="font-display text-lg font-bold text-brand-text">Ready to illuminate your learning?</h3>
            <p className="mt-2 text-sm text-brand-muted max-w-xs">
              Ask your first question below. I&apos;ll search your course material for the most accurate answer.
            </p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Pinned input */}
      <div className="sticky bottom-0 border-t border-brand-border/50 bg-brand-bg/95 backdrop-blur-md px-4 py-4 sm:px-6">
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
          <div className={`relative rounded-2xl border transition-all duration-200 ${loading ? 'border-brand-accent/30 bg-brand-surface/80' : 'border-brand-border/60 bg-brand-surface/60 focus-within:border-brand-accent/40 focus-within:bg-brand-surface/80'}`}>
            <textarea
              ref={textareaRef}
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
                }
              }}
              placeholder="Ask a question about your course... (Enter to send, Shift+Enter for new line)"
              className="!w-full !bg-transparent !border-none !rounded-2xl !px-4 !py-3.5 !pr-20 !min-h-[56px] max-h-[200px] resize-none text-sm !outline-none placeholder:text-brand-muted/40"
              style={{ boxShadow: 'none', height: 'auto' }}
              disabled={loading || authLoading || !user}
              rows={1}
            />

            {/* Send button */}
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
              {description.length > 0 && (
                <span className="text-[10px] text-brand-muted/40">{description.length}</span>
              )}
              <button
                type="submit"
                disabled={loading || authLoading || !user || !description.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-accent to-brand-accent-2 text-white shadow-glow-sm hover:shadow-glow transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {loading ? <SpinnerIcon className="h-4 w-4" /> : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-2 animate-fade-in rounded-xl border border-brand-danger/30 bg-brand-danger/8 px-4 py-2.5">
              <p className="text-xs text-brand-danger">{error}</p>
            </div>
          )}

          {!user && !authLoading && (
            <p className="mt-2 text-center text-xs text-brand-muted">
              <a href="/login" className="text-brand-accent hover:underline">Sign in</a> to ask questions
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
