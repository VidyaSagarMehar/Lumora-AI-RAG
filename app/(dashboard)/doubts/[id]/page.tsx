'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'react-toastify';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RecommendationList } from '@/components/RecommendationList';
import { useAuth } from '@/components/providers/AuthProvider';
import type { DoubtDetail, FeedbackPayload } from '@/types';
import { formatDate, getStatusTone } from '@/lib/utils';

export default function DoubtDetailPage() {
	const params = useParams<{ id: string }>();
	const { user } = useAuth();
	const [doubt, setDoubt] = useState<DoubtDetail | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [feedbackLoading, setFeedbackLoading] = useState(false);
	const [submittedFeedback, setSubmittedFeedback] = useState<boolean | null>(
		null,
	);
	const [escalating, setEscalating] = useState(false);
	const [replyMessage, setReplyMessage] = useState('');
	const [replying, setReplying] = useState(false);

	useEffect(() => {
		const loadDoubt = async () => {
			try {
				const response = await fetch(`/api/doubts/${params.id}`);
				const payload = await response.json();

				if (!response.ok) {
					if (response.status === 401) {
						window.location.href = '/login';
						return;
					}
					if (response.status === 403) {
						window.location.href = '/doubts';
						return;
					}
					throw new Error(payload.error ?? 'Failed to load doubt.');
				}

				setDoubt(payload.data);

				// If feedback already exists for this doubt, pre-populate the state
				const existingFeedback: FeedbackPayload[] =
					payload.data?.feedback ?? [];
				if (existingFeedback.length > 0) {
					setSubmittedFeedback(
						existingFeedback[existingFeedback.length - 1].isHelpful,
					);
				}
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Failed to load doubt.');
			} finally {
				setLoading(false);
			}
		};

		if (params.id) void loadDoubt();
	}, [params.id]);

	const submitFeedback = async (isHelpful: boolean) => {
		if (!doubt || submittedFeedback !== null) return;
		setFeedbackLoading(true);
		try {
			const response = await fetch('/api/feedback', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ doubtId: doubt._id, isHelpful }),
			});
			const payload = await response.json();
			if (!response.ok) {
				if (response.status === 401) {
					window.location.href = '/login';
					return;
				}
				if (response.status === 403) {
					window.location.href = '/doubts';
					return;
				}
				throw new Error(payload.error ?? 'Failed to submit feedback.');
			}
			setSubmittedFeedback(isHelpful);
			toast.success(
				isHelpful
					? '👍 Glad it helped! Feedback recorded.'
					: '👎 Feedback noted. Consider escalating to a mentor.',
				{ autoClose: 4000 },
			);
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : 'Failed to submit feedback.';
			toast.error(`❌ ${msg}`);
		} finally {
			setFeedbackLoading(false);
		}
	};

	const escalate = async () => {
		if (!doubt) return;
		setEscalating(true);
		try {
			const response = await fetch('/api/escalate', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ doubtId: doubt._id }),
			});
			const payload = await response.json();
			if (!response.ok) {
				if (response.status === 401) {
					window.location.href = '/login';
					return;
				}
				if (response.status === 403) {
					window.location.href = '/doubts';
					return;
				}
				throw new Error(payload.error ?? 'Failed to escalate doubt.');
			}
			setDoubt(payload.data);
			toast.success(
				"🚀 Doubt escalated to a mentor! You'll be notified when they reply.",
				{ autoClose: 5000 },
			);
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : 'Failed to escalate doubt.';
			toast.error(`❌ ${msg}`);
		} finally {
			setEscalating(false);
		}
	};

	const submitMentorReply = async () => {
		if (!doubt || !replyMessage.trim()) return;
		setReplying(true);
		try {
			const response = await fetch('/api/mentor/reply', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ doubtId: doubt._id, message: replyMessage }),
			});
			const payload = await response.json();
			if (!response.ok) {
				if (response.status === 401) {
					window.location.href = '/login';
					return;
				}
				if (response.status === 403) {
					window.location.href = isMentor ? '/mentor' : '/doubts';
					return;
				}
				throw new Error(payload.error ?? 'Failed to send reply.');
			}
			setDoubt(payload.data);
			setReplyMessage('');
			if (isMentor) {
				toast.success('✅ Reply sent to the student successfully!');
			}
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : 'Failed to send reply.';
			toast.error(`❌ ${msg}`);
		} finally {
			setReplying(false);
		}
	};

	/* State UI */
	const StateCard = ({ children }: { children: React.ReactNode }) => (
		<div className="rounded-2xl border border-brand-border bg-brand-surface p-8 shadow-panel">
			{children}
		</div>
	);

	if (loading)
		return (
			<StateCard>
				<p className="text-brand-neutral/70">Loading doubt...</p>
			</StateCard>
		);
	if (error)
		return (
			<StateCard>
				<p className="text-brand-accent">{error}</p>
			</StateCard>
		);
	if (!doubt)
		return (
			<StateCard>
				<p className="text-brand-neutral/70">Doubt not found.</p>
			</StateCard>
		);

	const isMentor = user?.role === 'mentor';
	const hasMentorReplies = (doubt.mentorReplies?.length ?? 0) > 0;
	const alreadyEscalated =
		doubt.status === 'escalated' || doubt.status === 'mentor_replied';

	return (
		<section className="mx-auto max-w-4xl space-y-6 pb-24 pt-4 px-4 md:px-0">
			{/* Header Status */}
			<div className="flex items-center justify-between border-b border-brand-border pb-4">
				<h1 className="font-display text-lg font-semibold text-brand-text">
					Thread Details
				</h1>
				<span
					className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${getStatusTone(doubt.status)}`}
				>
					{doubt.status.replace('_', ' ')}
				</span>
			</div>

			{/* Conversation Thread */}
			<div className="space-y-8">
				{/* 1. Student Doubt (User Bubble) */}
				<div className="flex flex-col items-end gap-2">
					<div className="flex items-center gap-2">
						<span className="text-xs text-brand-neutral/50">
							{formatDate(doubt.createdAt)}
						</span>
						<span className="font-display text-sm font-semibold text-brand-text">
							You
						</span>
						<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-surface border border-brand-border text-xs font-bold text-brand-text">
							U
						</div>
					</div>
					<div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-surface border border-brand-border px-5 py-4 shadow-sm">
						<h2 className="font-display mb-2 text-base font-bold text-brand-text">
							{doubt.title}
						</h2>
						<p className="whitespace-pre-wrap text-sm leading-relaxed text-brand-neutral/80">
							{doubt.description}
						</p>
					</div>
				</div>

				{/* 2. AI Response (Bot Bubble) */}
				{doubt.aiResponse ? (
					<div className="flex flex-col items-start gap-2">
						<div className="flex items-center gap-2">
							<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-accent/15 border border-brand-accent/30 text-lg">
								🤖
							</div>
							<span className="font-display text-sm font-semibold text-brand-text">
								Learning Assistant
							</span>
							{doubt.aiResponse.confidenceScore !== undefined && (
								<span className="ml-2 rounded-full border border-brand-success/30 bg-brand-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-success">
									{doubt.aiResponse.confidenceScore.toFixed(0)}% Confidence
								</span>
							)}
						</div>
						<div className="w-full max-w-[85%] rounded-2xl rounded-tl-sm border border-brand-accent/20 bg-brand-accent/5 px-5 py-4 shadow-sm">
							<div className="prose prose-sm prose-invert max-w-none leading-relaxed text-brand-neutral/90">
								<ReactMarkdown remarkPlugins={[remarkGfm]}>
									{doubt.aiResponse.answer}
								</ReactMarkdown>
							</div>

							{/* Actions: Feedback & Escalate */}
							{!isMentor && (
								<div className="mt-5 flex flex-wrap items-center gap-3 border-t border-brand-accent/10 pt-4">
									{submittedFeedback !== null ? (
										<div className="inline-flex items-center gap-2 rounded-full border border-brand-success/30 bg-brand-success/10 px-3 py-1.5 text-xs font-semibold text-brand-success">
											{submittedFeedback ? '✅ Helpful' : '❌ Not Helpful'}
										</div>
									) : (
										<div className="flex gap-2">
											<button
												onClick={() => void submitFeedback(true)}
												disabled={feedbackLoading}
												className="rounded-full border border-brand-success/40 bg-brand-success/10 px-3 py-1.5 text-xs font-medium text-brand-success transition hover:bg-brand-success/20 disabled:opacity-50"
											>
												👍 Helpful
											</button>
											<button
												onClick={() => void submitFeedback(false)}
												disabled={feedbackLoading}
												className="rounded-full border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-neutral/70 transition hover:border-brand-accent/40 hover:text-brand-accent disabled:opacity-50"
											>
												👎 Not helpful
											</button>
										</div>
									)}

									<div className="h-4 w-[1px] bg-brand-border"></div>

									<button
										onClick={() => void escalate()}
										disabled={escalating || alreadyEscalated}
										className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
											alreadyEscalated
												? 'text-brand-neutral/40'
												: 'text-brand-link hover:bg-brand-link/10'
										}`}
									>
										{alreadyEscalated ? (
											<>✅ Escalated</>
										) : escalating ? (
											<>⏳ Escalating...</>
										) : (
											<>🚀 Escalate to Mentor</>
										)}
									</button>
								</div>
							)}
						</div>
						
						{/* Resources */}
						{doubt.aiResponse.recommendedResources && doubt.aiResponse.recommendedResources.length > 0 && (
							<div className="mt-2 w-full max-w-[85%]">
								<RecommendationList
									resources={doubt.aiResponse.recommendedResources}
									title="Suggested Resources"
								/>
							</div>
						)}
					</div>
				) : (
					<div className="flex justify-center py-4 text-sm text-brand-neutral/50 italic">
						No AI response was generated for this thread.
					</div>
				)}

				{/* 3. System Event / Mentor Handover */}
				{alreadyEscalated && !hasMentorReplies && (
					<div className="flex justify-center py-4">
						<div className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-4 py-1.5 text-xs text-brand-neutral/60">
							<span className="text-brand-accent">🚀</span> 
							This thread was escalated to a human mentor and is pending review.
						</div>
					</div>
				)}

				{/* 4. Thread Replies */}
				{hasMentorReplies &&
					doubt.mentorReplies?.map((reply) => {
						const isStudentReply = reply.authorRole === "student";
						const isBot = reply.mentorName === "Learning Assistant" || reply.mentorId === "000000000000000000000000";
						
						return isStudentReply ? (
							<div key={reply._id} className="flex flex-col items-end gap-2">
								<div className="flex items-center gap-2">
									<span className="text-xs text-brand-neutral/50">
										{formatDate(reply.createdAt)}
									</span>
									<span className="font-display text-sm font-semibold text-brand-text">
										{reply.mentorName} <span className="text-brand-neutral/50">(You)</span>
									</span>
									<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-surface border border-brand-border text-xs font-bold text-brand-text">
										U
									</div>
								</div>
								<div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-surface border border-brand-border px-5 py-4 shadow-sm">
									<p className="whitespace-pre-wrap text-sm leading-relaxed text-brand-neutral/80">
										{reply.message}
									</p>
								</div>
							</div>
						) : (
							<div key={reply._id} className="flex flex-col items-start gap-2">
								<div className="flex items-center gap-2">
									<div className={`flex h-8 w-8 items-center justify-center rounded-full border text-lg ${
										isBot 
											? "bg-brand-accent/15 border-brand-accent/30" 
											: "bg-brand-link/15 border-brand-link/30"
									}`}>
										{isBot ? "🤖" : "🧑‍🏫"}
									</div>
									<span className="font-display text-sm font-semibold text-brand-text">
										{reply.mentorName}{" "}
										<span className={isBot ? "text-brand-accent font-bold" : "text-brand-link"}>
											{isBot ? "(AI Assistant)" : "(Mentor)"}
										</span>
									</span>
									<span className="text-xs text-brand-neutral/50 ml-2">
										{formatDate(reply.createdAt)}
									</span>
								</div>
								<div className={`w-full max-w-[85%] rounded-2xl rounded-tl-sm border px-5 py-4 shadow-sm ${
									isBot 
										? "border-brand-accent/20 bg-brand-accent/5" 
										: "border-brand-link/20 bg-brand-link/5"
								}`}>
									<div className="prose prose-sm prose-invert max-w-none leading-relaxed text-brand-neutral/90">
										<ReactMarkdown remarkPlugins={[remarkGfm]}>
											{reply.message}
										</ReactMarkdown>
									</div>

									{/* Actions: Feedback & Escalate under Follow-Up AI responses */}
									{isBot && !isMentor && (
										<div className="mt-5 flex flex-wrap items-center gap-3 border-t border-brand-accent/10 pt-4">
											{submittedFeedback !== null ? (
												<div className="inline-flex items-center gap-2 rounded-full border border-brand-success/30 bg-brand-success/10 px-3 py-1.5 text-xs font-semibold text-brand-success">
													{submittedFeedback ? '✅ Helpful' : '❌ Not Helpful'}
												</div>
											) : (
												<div className="flex gap-2">
													<button
														onClick={() => void submitFeedback(true)}
														disabled={feedbackLoading}
														className="rounded-full border border-brand-success/40 bg-brand-success/10 px-3 py-1.5 text-xs font-medium text-brand-success transition hover:bg-brand-success/20 disabled:opacity-50"
													>
														👍 Helpful
													</button>
													<button
														onClick={() => void submitFeedback(false)}
														disabled={feedbackLoading}
														className="rounded-full border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-neutral/70 transition hover:border-brand-accent/40 hover:text-brand-accent disabled:opacity-50"
													>
														👎 Not helpful
													</button>
												</div>
											)}

											<div className="h-4 w-[1px] bg-brand-border"></div>

											<button
												onClick={() => void escalate()}
												disabled={escalating || alreadyEscalated}
												className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
													alreadyEscalated
														? 'text-brand-neutral/40'
														: 'text-brand-link hover:bg-brand-link/10'
												}`}
											>
												{alreadyEscalated ? (
													<>✅ Escalated</>
												) : escalating ? (
													<>⏳ Escalating...</>
												) : (
													<>🚀 Escalate to Mentor</>
												)}
											</button>
										</div>
									)}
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

				{/* AI Thinking Bubble (shows while generating) */}
				{replying && !isMentor && (
					<div className="flex flex-col items-start gap-2">
						<div className="flex items-center gap-2">
							<div className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-accent/30 bg-brand-accent/15 text-lg">
								🤖
							</div>
							<span className="font-display text-sm font-semibold text-brand-text">
								Learning Assistant{" "}
								<span className="text-brand-accent font-bold">
									(AI Assistant)
								</span>
							</span>
						</div>
						<div className="w-fit rounded-2xl rounded-tl-sm border border-brand-accent/20 bg-brand-accent/5 px-5 py-4 shadow-sm flex items-center gap-1.5">
							<span className="h-2 w-2 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '0ms' }}></span>
							<span className="h-2 w-2 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '150ms' }}></span>
							<span className="h-2 w-2 rounded-full bg-brand-accent animate-bounce" style={{ animationDelay: '300ms' }}></span>
						</div>
					</div>
				)}

				{/* 5. Reply Input (ChatGPT style) */}
				<div className="sticky bottom-0 left-0 right-0 w-full bg-gradient-to-t from-brand-bg via-brand-bg/95 to-transparent pt-10 pb-4 z-10">
					<div className="mx-auto max-w-3xl px-4 flex flex-col items-center gap-2">
						<div className="w-full flex items-center gap-3 rounded-[26px] border border-brand-border bg-brand-surface px-4 py-2.5 shadow-panel focus-within:border-brand-accent/50 transition-colors">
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
								id="mentor-reply"
								value={replyMessage}
								onChange={(event) => setReplyMessage(event.target.value)}
								placeholder={isMentor ? "Type your response to the student..." : "Message AI Tutor..."}
								rows={1}
								className="flex-1 bg-transparent text-sm text-brand-text placeholder:text-brand-neutral/40 focus:outline-none resize-none py-1.5"
								onKeyDown={(e) => {
									if (e.key === 'Enter' && !e.shiftKey) {
										e.preventDefault();
										if (replyMessage.trim() && !replying) {
											void submitMentorReply();
										}
									}
								}}
							/>

							{/* Mic / Send Buttons */}
							<div className="flex items-center gap-2">
								<button 
									type="button" 
									className="text-lg text-brand-neutral/40 hover:text-brand-text transition"
									onClick={() => toast.info("Voice input coming soon!")}
								>
									🎙️
								</button>
								<button
									onClick={() => void submitMentorReply()}
									disabled={replying || !replyMessage.trim()}
									className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-text text-brand-bg hover:brightness-90 transition disabled:opacity-20"
								>
									<span className="text-lg font-bold leading-none">↑</span>
								</button>
							</div>
						</div>
						<p className="text-[10px] text-brand-neutral/40 tracking-wide text-center">
							AI Tutor can make mistakes. Verify important info.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
