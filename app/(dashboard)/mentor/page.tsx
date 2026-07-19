"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { DoubtDetail } from "@/types";
import { formatDate } from "@/lib/utils";

export default function MentorPage() {
  const [gaps, setGaps] = useState<(DoubtDetail & { confidence?: number })[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    resolvedByAI: number;
    escalated: number;
    mentorReplied: number;
    aiSuccessRate: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [doubts, setDoubts] = useState<DoubtDetail[]>([]);

  useEffect(() => {
    const loadMentorData = async () => {
      try {
        const [doubtsRes, statsRes, gapsRes] = await Promise.all([
          fetch("/api/doubts?status=escalated&allStudents=true"),
          fetch("/api/mentor/stats"),
          fetch("/api/mentor/gaps"),
        ]);

        const doubtsPayload = await doubtsRes.json();
        const statsPayload = await statsRes.json();
        const gapsPayload = await gapsRes.json();

        if (!doubtsRes.ok || !statsRes.ok || !gapsRes.ok) {
          throw new Error("Failed to load mentor data.");
        }

        setDoubts(doubtsPayload.data ?? []);
        setStats(statsPayload.data ?? null);
        setGaps(gapsPayload.data ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load mentor data.");
      } finally {
        setLoading(false);
      }
    };

    void loadMentorData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Skeleton stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl border border-brand-border bg-brand-surface animate-pulse" />
          ))}
        </div>
        <div className="h-48 rounded-2xl border border-brand-border bg-brand-surface animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-brand-danger/30 bg-brand-danger/8 p-6">
        <p className="text-sm text-brand-danger">{error}</p>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Doubts",
      value: stats?.total ?? 0,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
        </svg>
      ),
      color: "from-brand-accent to-brand-accent-2",
      bgGlow: "rgba(99,102,241,0.08)",
      textColor: "text-brand-accent",
    },
    {
      label: "AI Resolution Rate",
      value: `${stats?.aiSuccessRate ?? 0}%`,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      ),
      color: "from-brand-success to-emerald-400",
      bgGlow: "rgba(52,211,153,0.08)",
      textColor: "text-brand-success",
    },
    {
      label: "Pending Escalations",
      value: stats?.escalated ?? 0,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
        </svg>
      ),
      color: "from-brand-warning to-orange-400",
      bgGlow: "rgba(251,191,36,0.08)",
      textColor: "text-brand-warning",
    },
    {
      label: "Mentor Handled",
      value: stats?.mentorReplied ?? 0,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: "from-brand-cyan-dim to-brand-cyan",
      bgGlow: "rgba(34,211,238,0.08)",
      textColor: "text-brand-cyan",
    },
  ];

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-brand-accent mb-2">Mentor Dashboard</p>
        <h1 className="font-display text-2xl font-bold text-brand-text">Overview</h1>
        <p className="mt-1 text-sm text-brand-muted">Monitor student doubts, AI performance, and knowledge gaps.</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="group relative rounded-2xl border border-brand-border bg-brand-surface p-5 hover:border-brand-accent/20 hover:shadow-card-hover transition-all duration-300 overflow-hidden"
            >
              {/* Glow bg */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
                style={{ background: `radial-gradient(ellipse 80% 80% at 20% 20%, ${card.bgGlow}, transparent)` }}
              />
              <div className="relative">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white shadow-glow-sm`}>
                  {card.icon}
                </div>
                <p className="text-xs font-semibold text-brand-muted">{card.label}</p>
                <p className={`mt-1.5 font-display text-3xl font-bold ${card.textColor}`}>{card.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        {/* Escalated Queue */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-brand-warning mb-1">
                Support Queue
              </p>
              <h2 className="font-display text-xl font-bold text-brand-text">
                Escalated Doubts
              </h2>
            </div>
            {doubts.length > 0 && (
              <span className="rounded-full border border-brand-warning/30 bg-brand-warning/10 px-3 py-1 text-xs font-bold text-brand-warning">
                {doubts.length} pending
              </span>
            )}
          </div>

          {doubts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brand-border bg-brand-surface/30 p-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-success/10">
                <svg className="h-6 w-6 text-brand-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="font-display text-sm font-semibold text-brand-text">All clear!</p>
              <p className="text-xs text-brand-muted mt-1">No escalated doubts right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {doubts.map((doubt) => (
                <Link
                  key={doubt._id}
                  href={`/doubts/${doubt._id}` as Route}
                  className="group block rounded-2xl border border-brand-border bg-brand-surface p-5 hover:border-brand-warning/30 hover:shadow-card transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-semibold text-brand-text group-hover:text-brand-warning transition-colors line-clamp-1">
                        {doubt.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-brand-muted leading-relaxed">
                        {doubt.description}
                      </p>
                      <p className="mt-2.5 text-[10px] text-brand-muted/50">Submitted {formatDate(doubt.createdAt)}</p>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <span className="rounded-full border border-brand-warning/30 bg-brand-warning/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-warning">
                        Escalated
                      </span>
                      <svg className="h-4 w-4 text-brand-muted group-hover:text-brand-warning transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Knowledge Gaps */}
        <aside className="space-y-4">
          <div>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-brand-cyan mb-1">Knowledge Gaps</p>
            <h2 className="font-display text-xl font-bold text-brand-text">Low Confidence</h2>
          </div>

          {gaps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brand-border p-6 text-center">
              <p className="text-xs text-brand-muted">No major gaps detected. AI is performing well!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-brand-muted leading-relaxed">
                The AI struggled with these. Add course content to improve coverage.
              </p>
              {gaps.map((gap) => (
                <Link
                  key={gap._id}
                  href={`/doubts/${gap._id}` as Route}
                  className="group block rounded-xl border border-brand-border bg-brand-surface p-3.5 hover:border-brand-cyan/30 transition-all duration-150"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wide text-brand-cyan">
                      {gap.confidence ? `${gap.confidence}% match` : "No match"}
                    </span>
                    {/* Confidence bar */}
                    <div className="flex-1 max-w-[60px] h-1 rounded-full bg-brand-border overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-danger to-brand-warning"
                        style={{ width: `${gap.confidence ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <h4 className="text-xs font-semibold text-brand-text line-clamp-1 group-hover:text-brand-cyan transition-colors">{gap.title}</h4>
                  <p className="mt-0.5 text-[10px] text-brand-muted line-clamp-2">{gap.description}</p>
                </Link>
              ))}
              {process.env.NODE_ENV === "development" && (
                <Link
                  href="/admin/ingest"
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-brand-cyan/30 bg-brand-cyan/5 p-3 text-xs font-semibold text-brand-cyan hover:bg-brand-cyan/10 transition-colors"
                >
                  Go to Knowledge Ingestion →
                </Link>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
