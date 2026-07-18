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
			className={`fixed bottom-24 right-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-2xl transition-all duration-300 ease-in-out sm:right-6 ${
				isOpen
					? 'pointer-events-auto scale-100 opacity-100'
					: 'pointer-events-none scale-95 opacity-0'
			}`}
			style={{ width: 'min(390px, calc(100vw - 2rem))', height: '480px' }}
		>
			{isOpen ? <ChatUI key={sessionKey} mode="widget" onClose={onClose} /> : null}
		</div>
	);
}
