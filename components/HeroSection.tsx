'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useChatWidget } from '@/components/providers/ChatWidgetProvider';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

/* ── Animated Chat Preview ───────────────────────────────────────── */
const chatDemo = [
  {
    role: 'student',
    text: 'What is Retrieval-Augmented Generation and how does it work?',
    delay: 0.2,
  },
  {
    role: 'ai',
    text: `**RAG** combines a retrieval system with a language model. Instead of relying solely on the model's training data, it:\n\n1. **Retrieves** relevant chunks from your course material using semantic search\n2. **Augments** the prompt with that context\n3. **Generates** a grounded, accurate answer\n\nThis means answers are always tied to your actual course content.`,
    confidence: 94,
    resources: [
      { type: 'video', title: 'RAG Deep Dive — Lecture 4', time: '12:30' },
      { type: 'doc', title: 'RAG Architecture Overview' },
    ],
    delay: 1.0,
  },
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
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

function AnimatedChatPreview() {
  const [visibleMessages, setVisibleMessages] = useState<number[]>([]);
  const [showTyping, setShowTyping] = useState(false);

  useEffect(() => {
    // Student message at 0.5s
    const t1 = setTimeout(() => setVisibleMessages([0]), 500);
    // Typing indicator at 1.5s
    const t2 = setTimeout(() => setShowTyping(true), 1500);
    // AI response at 3s
    const t3 = setTimeout(() => {
      setShowTyping(false);
      setVisibleMessages([0, 1]);
    }, 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  return (
    <div className="relative">
      {/* Glow behind card */}
      <div className="absolute -inset-4 rounded-3xl bg-brand-accent/5 blur-2xl pointer-events-none" />
      <div className="relative rounded-2xl border border-brand-border bg-brand-surface/80 shadow-card backdrop-blur-sm overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center gap-3 border-b border-brand-border bg-brand-surface px-4 py-3">
          <div className="relative h-8 w-8 shrink-0">
            <Image src="/assets/lumora-logo.png" alt="Lumora" width={32} height={32} className="rounded-lg object-cover" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-brand-success border-2 border-brand-surface" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display text-sm font-semibold text-brand-text">Lumora AI</p>
            <p className="text-[10px] text-brand-success font-medium">RAG-powered · Live</p>
          </div>
          <div className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
          </div>
        </div>

        {/* Messages */}
        <div className="space-y-3 p-4 min-h-[280px]">
          {/* Student message */}
          {visibleMessages.includes(0) && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="flex justify-end"
            >
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-accent/15 border border-brand-accent/25 px-3.5 py-2.5">
                <p className="text-xs leading-relaxed text-brand-text">
                  {chatDemo[0].text}
                </p>
              </div>
            </motion.div>
          )}

          {/* Typing */}
          {showTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-start gap-2"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent to-brand-accent-2">
                <Image src="/assets/lumora-logo.png" alt="AI" width={24} height={24} className="rounded-full object-cover" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-brand-border bg-brand-surface2 px-1">
                <TypingDots />
              </div>
            </motion.div>
          )}

          {/* AI response */}
          {visibleMessages.includes(1) && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="flex items-start gap-2"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent to-brand-accent-2 mt-0.5">
                <Image src="/assets/lumora-logo.png" alt="AI" width={24} height={24} className="rounded-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="rounded-2xl rounded-tl-sm border border-brand-accent/20 bg-brand-surface2 px-3.5 py-3">
                  {/* Confidence badge */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-brand-accent">Lumora AI</span>
                    <span className="rounded-full border border-brand-success/30 bg-brand-success/10 px-2 py-0.5 text-[9px] font-semibold text-brand-success">
                      94% confidence
                    </span>
                  </div>
                  {/* Simplified answer */}
                  <div className="text-xs leading-relaxed text-brand-muted space-y-1.5">
                    <p><span className="font-semibold text-brand-text">RAG</span> combines retrieval with generation:</p>
                    <div className="space-y-1 ml-2">
                      <p className="flex items-start gap-1.5"><span className="text-brand-accent shrink-0 mt-0.5">①</span><span>Retrieves relevant course chunks via semantic search</span></p>
                      <p className="flex items-start gap-1.5"><span className="text-brand-accent shrink-0 mt-0.5">②</span><span>Augments the prompt with that context</span></p>
                      <p className="flex items-start gap-1.5"><span className="text-brand-accent shrink-0 mt-0.5">③</span><span>Generates a grounded, accurate answer</span></p>
                    </div>
                  </div>
                </div>
                {/* Citations */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="flex items-center gap-1 rounded-full border border-brand-border bg-brand-surface px-2.5 py-1 text-[10px] font-medium text-brand-muted hover:border-brand-accent/30 transition-colors cursor-pointer">
                    <span className="text-red-400">▶</span> RAG Deep Dive — 12:30
                  </span>
                  <span className="flex items-center gap-1 rounded-full border border-brand-border bg-brand-surface px-2.5 py-1 text-[10px] font-medium text-brand-muted hover:border-brand-accent/30 transition-colors cursor-pointer">
                    <span>📄</span> Architecture Overview
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input mock */}
        <div className="border-t border-brand-border bg-brand-surface px-3 py-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-brand-border bg-brand-bg/50 px-3 py-2">
            <span className="flex-1 text-xs text-brand-muted/50">Ask a follow-up question...</span>
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-accent">
              <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Feature Cards ──────────────────────────────────────────────── */
const features = [
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    ),
    color: 'from-brand-accent to-brand-accent-2',
    glow: 'rgba(99,102,241,0.15)',
    title: 'Course-Aware RAG',
    description: 'Answers grounded in your actual course material — videos, docs, and lecture notes — not generic internet knowledge.',
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
    color: 'from-brand-cyan-dim to-brand-cyan',
    glow: 'rgba(34,211,238,0.12)',
    title: 'Instant Escalation',
    description: 'One click to escalate to a human mentor. They see the full AI conversation history so you never repeat yourself.',
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
      </svg>
    ),
    color: 'from-brand-success to-emerald-400',
    glow: 'rgba(52,211,153,0.12)',
    title: 'Knowledge Gap Detection',
    description: 'Low-confidence responses are automatically flagged, helping mentors identify and fill gaps in the knowledge base.',
  },
];

/* ── Stats ──────────────────────────────────────────────────────── */
const stats = [
  { value: '<2s', label: 'Average response time' },
  { value: '94%', label: 'AI resolution rate' },
  { value: '3x', label: 'Faster than forum Q&A' },
];

/* ── HeroSection ────────────────────────────────────────────────── */
export function HeroSection() {
  const { openWidget } = useChatWidget();

  return (
    <div className="relative overflow-x-hidden">
      {/* ── Animated background ── */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-animated-mesh" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-grid bg-[length:32px_32px] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_0%,white_30%,transparent_100%)] opacity-60" />

      {/* Floating orbs */}
      <div className="pointer-events-none absolute top-20 left-1/4 -z-10 h-64 w-64 rounded-full bg-brand-accent/8 blur-[80px] animate-float" style={{ animationDelay: '0s' }} />
      <div className="pointer-events-none absolute top-40 right-1/4 -z-10 h-48 w-48 rounded-full bg-brand-cyan/6 blur-[60px] animate-float" style={{ animationDelay: '2s' }} />
      <div className="pointer-events-none absolute bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-brand-accent-2/6 blur-[70px] animate-float" style={{ animationDelay: '1s' }} />

      {/* ══ HERO ══════════════════════════════════════════════════ */}
      <section className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:pt-28 sm:pb-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left — Content */}
          <div>
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="inline-flex items-center gap-2 rounded-full border border-brand-accent/25 bg-brand-accent/8 px-4 py-2 mb-6"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-success" />
              </span>
              <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-brand-accent">
                AI-Powered Learning Companion
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="font-display text-5xl font-bold leading-[1.1] tracking-tight text-brand-text sm:text-6xl lg:text-[64px]"
            >
              Learn faster with{' '}
              <span className="gradient-text">AI that knows</span>{' '}
              your course
            </motion.h1>

            {/* Subtext */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-6 text-lg leading-relaxed text-brand-muted max-w-xl"
            >
              Lumora combines RAG, contextual AI, and mentor collaboration to deliver accurate, course-grounded answers — illuminating knowledge exactly when you need it.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                onClick={openWidget}
                className="group font-display inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-accent to-brand-accent-2 px-7 py-3.5 text-sm font-semibold text-white shadow-glow hover:shadow-[0_0_60px_rgba(99,102,241,0.4)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.99]"
              >
                Start Asking Now
                <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
              <a
                href="/doubts"
                className="font-display inline-flex items-center gap-2 rounded-full border border-brand-border/80 px-6 py-3.5 text-sm font-medium text-brand-muted hover:border-brand-accent/30 hover:text-brand-text hover:bg-white/3 transition-all duration-200"
              >
                View My Threads
              </a>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.55 }}
              className="mt-10 flex flex-wrap gap-8"
            >
              {stats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-2xl font-bold gradient-text">{stat.value}</p>
                  <p className="mt-0.5 text-xs text-brand-muted">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — Chat Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <AnimatedChatPreview />
          </motion.div>
        </div>
      </section>

      {/* ══ FEATURES ══════════════════════════════════════════════ */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        {/* Section label */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-brand-accent mb-3">Why Lumora</p>
          <h2 className="font-display text-3xl font-bold text-brand-text sm:text-4xl">
            Built for serious learners
          </h2>
          <p className="mt-4 text-brand-muted max-w-xl mx-auto">
            Every feature is designed around one goal: getting you from &quot;confused&quot; to &quot;confident&quot; as fast as possible.
          </p>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group relative rounded-2xl border border-brand-border bg-brand-surface/60 p-6 backdrop-blur-sm hover:border-brand-accent/30 hover:shadow-card-hover transition-all duration-300"
            >
              {/* Hover glow */}
              <div
                className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: `radial-gradient(ellipse 80% 80% at 20% 20%, ${feature.glow}, transparent)` }}
              />
              <div className={`relative mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} text-white shadow-glow-sm`}>
                {feature.icon}
              </div>
              <h3 className="font-display text-base font-semibold text-brand-text mb-2">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-brand-muted">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══ HOW IT WORKS ══════════════════════════════════════════ */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <div className="relative rounded-3xl border border-brand-border bg-brand-surface/40 p-8 sm:p-12 overflow-hidden backdrop-blur-sm">
          {/* Background decoration */}
          <div className="pointer-events-none absolute inset-0 bg-mesh-2 opacity-50" />

          <div className="relative grid gap-10 lg:grid-cols-2 items-center">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-brand-cyan mb-3">How it works</p>
              <h2 className="font-display text-3xl font-bold text-brand-text sm:text-4xl">
                RAG in action
              </h2>
              <p className="mt-4 text-brand-muted leading-relaxed">
                When you ask a question, Lumora doesn&apos;t just prompt a generic AI. It performs a full semantic search across your ingested course content to find the most relevant context before generating a response.
              </p>
            </div>

            {/* Steps */}
            <div className="space-y-4">
              {[
                { step: '01', title: 'Embed your question', desc: 'Your query is converted into a vector embedding', color: 'text-brand-accent' },
                { step: '02', title: 'Semantic retrieval', desc: 'Qdrant searches for the most relevant course chunks', color: 'text-brand-cyan' },
                { step: '03', title: 'Grounded generation', desc: 'GPT generates an answer anchored to your course material', color: 'text-brand-success' },
              ].map((item, i) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  className="flex items-start gap-4 rounded-xl border border-brand-border bg-brand-bg/40 p-4"
                >
                  <span className={`font-display text-xs font-bold ${item.color} shrink-0 mt-0.5`}>{item.step}</span>
                  <div>
                    <p className="font-display text-sm font-semibold text-brand-text">{item.title}</p>
                    <p className="text-xs text-brand-muted mt-0.5">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ CTA ═══════════════════════════════════════════════════ */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl border border-brand-accent/20 bg-gradient-to-b from-brand-surface to-brand-bg p-10 sm:p-14 overflow-hidden"
        >
          <div className="pointer-events-none absolute inset-0 bg-mesh-1 opacity-30" />
          <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-40 w-64 rounded-full bg-brand-accent/20 blur-3xl" />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold text-brand-text sm:text-4xl">
              Ready to illuminate your learning?
            </h2>
            <p className="mt-4 text-brand-muted max-w-lg mx-auto">
              Join students who get instant, accurate answers from their course material — day or night.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={openWidget}
                className="font-display inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-accent to-brand-accent-2 px-8 py-3.5 text-sm font-semibold text-white shadow-glow hover:shadow-[0_0_60px_rgba(99,102,241,0.4)] transition-all duration-300 hover:scale-[1.02]"
              >
                Ask your first question
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
              <Link
                href="/signup"
                className="font-display inline-flex items-center gap-2 rounded-full border border-brand-border px-6 py-3.5 text-sm font-medium text-brand-muted hover:border-brand-accent/30 hover:text-brand-text transition-all duration-200"
              >
                Create free account
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
