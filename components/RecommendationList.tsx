'use client';

import { useState } from 'react';
import type { RecommendedResource } from '@/types';

type RecommendationListProps = {
  resources: RecommendedResource[];
  title?: string;
};

const resourceIcon = (type: string) => {
  switch (type) {
    case 'video':
    case 'playlist': return { icon: '▶', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' };
    case 'course': return { icon: '🎓', color: 'text-brand-accent', bg: 'bg-brand-accent/10 border-brand-accent/20' };
    case 'article': return { icon: '📄', color: 'text-brand-cyan', bg: 'bg-brand-cyan/10 border-brand-cyan/20' };
    case 'pdf_notes': return { icon: '📓', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' };
    case 'documentation': return { icon: '📚', color: 'text-brand-success', bg: 'bg-brand-success/10 border-brand-success/20' };
    default: return { icon: '📝', color: 'text-brand-muted', bg: 'bg-brand-surface border-brand-border' };
  }
};

export function RecommendationList({
  resources,
  title = 'Sources',
}: RecommendationListProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (resources.length === 0) return null;

  return (
    <div className="mt-3">
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full border border-brand-accent/25 bg-brand-accent/8 px-3 py-1.5 text-xs font-semibold text-brand-accent transition-all hover:bg-brand-accent/12 hover:border-brand-accent/40"
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        {isOpen ? 'Hide sources' : `${resources.length} source${resources.length > 1 ? 's' : ''}`}
        <svg
          className={`h-3 w-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="mt-2.5 space-y-2 animate-fade-in">
          {resources.map((resource) => {
            let finalUrl = resource.url;
            if (finalUrl && resource.startTime && (finalUrl.includes('youtube.com') || finalUrl.includes('youtu.be'))) {
              const parts = resource.startTime.split(':');
              let seconds = 0;
              if (parts.length === 3) seconds = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
              else if (parts.length === 2) seconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
              if (seconds > 0) finalUrl += (finalUrl.includes('?') ? '&' : '?') + `t=${seconds}s`;
            }

            const meta = resourceIcon(resource.type ?? '');
            const score = Math.round(resource.score * 100);

            return (
              <article
                key={resource.embeddingId}
                className="group rounded-xl border border-brand-border/60 bg-brand-surface/50 p-3 transition-all duration-200 hover:border-brand-accent/30 hover:bg-brand-surface hover:shadow-card backdrop-blur-sm"
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-lg border text-sm ${meta.bg} transition-transform group-hover:scale-105`}>
                    <span className={meta.color}>{meta.icon}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {finalUrl ? (
                          <a
                            href={finalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-display text-xs font-semibold text-brand-text hover:text-brand-accent transition-colors leading-tight line-clamp-1"
                          >
                            {resource.title}
                          </a>
                        ) : (
                          <p className="font-display text-xs font-semibold text-brand-text leading-tight line-clamp-1">
                            {resource.title}
                          </p>
                        )}
                        {resource.startTime && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-brand-accent">
                            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {resource.startTime}{resource.endTime ? ` – ${resource.endTime}` : ''}
                          </span>
                        )}
                      </div>
                      {/* Score */}
                      <div className="shrink-0 flex items-center gap-1">
                        <div className="h-1.5 w-12 rounded-full bg-brand-border overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-brand-accent to-brand-cyan"
                            style={{ width: `${score}%` }}
                          />
                        </div>
                        <span className="text-[9px] font-semibold text-brand-muted">{score}%</span>
                      </div>
                    </div>

                    {/* Excerpt */}
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-brand-muted">
                      {resource.content}
                    </p>

                    {/* Footer */}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {resource.tags.slice(0, 3).map((tag) => (
                          <span
                            key={`${resource.embeddingId ?? 'resource'}-${tag}`}
                            className="rounded-full border border-brand-border bg-brand-bg/50 px-2 py-0.5 text-[9px] uppercase tracking-wide text-brand-muted/60"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      {finalUrl && (
                        <a
                          href={finalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 flex items-center gap-1 text-[10px] font-medium text-brand-cyan hover:text-brand-cyan/80 transition-colors"
                        >
                          Open
                          <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
