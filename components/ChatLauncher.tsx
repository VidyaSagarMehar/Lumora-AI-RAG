'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { useChatWidget } from '@/components/providers/ChatWidgetProvider';

// Lazy-load the heavy chat panel — only bundled on first click
const ChatWidget = dynamic(
	() => import('@/components/ChatWidget').then((mod) => mod.ChatWidget),
	{ ssr: false },
);

export function ChatLauncher() {
	const router = useRouter();
	const { user, loading } = useAuth();
	const { isOpen, toggleWidget, closeWidget } = useChatWidget();

	const handleClick = () => {
		if (loading) return;

		if (!user) {
			router.push('/login');
			return;
		}

		toggleWidget();
	};

	return (
		<>
			{/* Lazy-rendered chat panel */}
			<ChatWidget isOpen={isOpen} onClose={closeWidget} />

			{/* Floating launcher button */}
			<button
				id="chat-launcher-btn"
				onClick={handleClick}
				aria-label={isOpen ? 'Close AI Tutor chat' : 'Open AI Tutor chat'}
				className="group fixed bottom-6 right-4 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-accent to-brand-accent-2 pl-4 pr-5 py-3 shadow-glow hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-[0.98] sm:right-6"
			>
				{/* Icon */}
				<span className={`flex h-5 w-5 shrink-0 items-center justify-center transition-all duration-200 ${isOpen ? 'rotate-45' : 'rotate-0'}`}>
					{isOpen ? (
						<svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
							<path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
						</svg>
					) : (
						<svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
							<path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
						</svg>
					)}
				</span>

				{/* Label */}
				<span className="font-display text-sm font-semibold text-white">
					{isOpen ? 'Close' : 'Ask Lumora'}
				</span>

				{/* Live dot when idle */}
				{!isOpen && !loading && user && (
					<span className="relative flex h-2 w-2">
						<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-success opacity-75" />
						<span className="relative inline-flex rounded-full h-2 w-2 bg-brand-success" />
					</span>
				)}
			</button>
		</>
	);
}
