"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { RecommendationList } from "@/components/RecommendationList";
import { useAuth } from "@/components/providers/AuthProvider";
import type { DoubtDetail } from "@/types";
import { formatDate, getStatusTone } from "@/lib/utils";

export default function DoubtsPage() {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!description.trim() || loading) return;

    setLoading(true);
    try {
      // 1. Create the doubt
      const doubtResponse = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const doubtPayload = await doubtResponse.json();

      if (!doubtResponse.ok) {
        throw new Error(doubtPayload.error ?? "Failed to start thread.");
      }

      const newDoubtId = doubtPayload.data._id;

      // 2. Trigger AI Generation (wait for it to ensure the thread is populated)
      const aiResponse = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubtId: newDoubtId }),
      });
      
      if (!aiResponse.ok) {
        toast.warning("Doubt created, but AI response failed.");
      }

      // 3. Navigate to the new thread
      router.push(`/doubts/${newDoubtId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false); // Only stop loading on error, on success we navigate away
    }
  };

  return (
    <div className="flex h-full flex-col items-center justify-center relative">
      <div className="flex flex-col items-center justify-center p-8 text-center -mt-20">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand-surface border border-brand-border shadow-sm">
          <span className="text-2xl">🤖</span>
        </div>
        <h2 className="font-display text-2xl font-bold text-brand-text">
          How can I help you today?
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-brand-neutral/60">
          Type your question below to start a new learning thread. The AI Tutor will analyze your course materials to provide an answer.
        </p>
      </div>

      {/* ChatGPT style bottom input */}
      <div className="absolute bottom-0 left-0 right-0 w-full bg-gradient-to-t from-brand-bg via-brand-bg/95 to-transparent pt-10 pb-4 z-10">
        <div className="mx-auto max-w-3xl px-4 flex flex-col items-center gap-2">
          <form 
            onSubmit={handleSubmit}
            className={`w-full flex items-center gap-3 rounded-[26px] border border-brand-border bg-brand-surface px-4 py-2.5 shadow-panel transition-colors ${loading ? "opacity-70 pointer-events-none" : "focus-within:border-brand-accent/50"}`}
          >
            {/* Attachment '+' button */}
            <button 
              type="button"
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-bg text-lg text-brand-neutral/80 hover:text-brand-text transition"
              onClick={() => toast.info("Attachments coming soon!")}
            >
              +
            </button>

            {/* Text Area */}
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Message AI Tutor..."
              rows={1}
              className="flex-1 bg-transparent text-sm text-brand-text placeholder:text-brand-neutral/40 focus:outline-none resize-none py-1.5"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (description.trim() && !loading) {
                    void handleSubmit();
                  }
                }
              }}
            />

            {/* Send Button */}
            <div className="flex items-center gap-2">
              <button 
                type="button" 
                className="text-lg text-brand-neutral/40 hover:text-brand-text transition"
                onClick={() => toast.info("Voice input coming soon!")}
              >
                🎙️
              </button>
              <button
                type="submit"
                disabled={loading || !description.trim()}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-text text-brand-bg hover:brightness-90 transition disabled:opacity-20"
              >
                {loading ? (
                  <span className="h-3 w-3 rounded-sm bg-brand-bg animate-pulse"></span>
                ) : (
                  <span className="text-lg font-bold leading-none">↑</span>
                )}
              </button>
            </div>
          </form>
          <p className="text-[10px] text-brand-neutral/40 tracking-wide text-center">
            AI Tutor can make mistakes. Verify important info.
          </p>
        </div>
      </div>
    </div>
  );
}
