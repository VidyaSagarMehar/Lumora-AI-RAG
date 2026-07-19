'use client';

import { useEffect, useState } from 'react';
import { ChatUI } from '@/components/ChatUI';

type ChatWidgetProps = {
	isOpen: boolean;
	onClose: () => void;
};

export function ChatWidget({ isOpen, onClose }: ChatWidgetProps) {
	const [sessionKey, setSessionKey] = useState(0);

	useEffect(() => {
		if (isOpen) {
			setSessionKey((prev) => prev + 1);
		}
	}, [isOpen]);

	return (
		<div
			aria-hidden={!isOpen}
			className={`fixed bottom-24 right-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-brand-border/60 bg-brand-surface/95 shadow-[0_25px_80px_rgba(0,0,0,0.6),0_0_0_1px_rgba(99,102,241,0.1)] backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:right-6 ${
				isOpen
					? 'pointer-events-auto scale-100 opacity-100 translate-y-0'
					: 'pointer-events-none scale-95 opacity-0 translate-y-4'
			}`}
			style={{ width: 'min(400px, calc(100vw - 2rem))', height: '520px' }}
		>
			{/* Gradient top accent */}
			<div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-brand-accent/50 to-transparent" />
			{isOpen ? <ChatUI key={sessionKey} mode="widget" onClose={onClose} /> : null}
		</div>
	);
}
