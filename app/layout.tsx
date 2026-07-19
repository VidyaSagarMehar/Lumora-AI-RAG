import type { Metadata } from 'next';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './globals.css';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
	title: {
		default: 'Lumora',
		template: '%s | Lumora',
	},
	description: 'Your Intelligent Learning Companion. AI-powered RAG that delivers accurate, course-grounded answers.',
	icons: {
		icon: '/assets/lumora-logo.png',
		apple: '/assets/lumora-logo.png',
		shortcut: '/assets/lumora-logo.png',
	},
	openGraph: {
		title: 'Lumora — Your Intelligent Learning Companion',
		description: 'AI-powered RAG that delivers accurate, course-grounded answers.',
		images: [{ url: '/assets/lumora-logo.png', width: 1080, height: 1080 }],
		type: 'website',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Lumora — Your Intelligent Learning Companion',
		description: 'AI-powered RAG that delivers accurate, course-grounded answers.',
		images: ['/assets/lumora-logo.png'],
	},
};


export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<link rel="preconnect" href="https://fonts.googleapis.com" />
				<link
					rel="preconnect"
					href="https://fonts.gstatic.com"
					crossOrigin="anonymous"
				/>
			</head>
			<body>
				<AuthProvider>
					{children}
					<Footer />
				</AuthProvider>
				<ToastContainer
					position="bottom-right"
					autoClose={4000}
					hideProgressBar={false}
					newestOnTop
					closeOnClick
					pauseOnFocusLoss
					draggable
					pauseOnHover
					theme="dark"
					toastStyle={{
						background: 'var(--color-surface, #1a1a2e)',
						color: 'var(--color-text, #e2e8f0)',
						border: '1px solid var(--color-border, #2d2d44)',
						borderRadius: '12px',
						fontSize: '14px',
					}}
				/>
			</body>
		</html>
	);
}
