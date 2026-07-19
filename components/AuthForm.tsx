'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import type { UserRole } from '@/types';

type AuthFormProps = {
	mode: 'login' | 'signup';
};

export function AuthForm({ mode }: AuthFormProps) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { refreshUser } = useAuth();
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [role, setRole] = useState<UserRole>('student');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const isSignup = mode === 'signup';
	const redirectPath = (searchParams.get('redirect') || '/ask') as Route;

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLoading(true);
		setError('');

		try {
			const response = await fetch(`/api/auth/${mode}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify(
					isSignup ? { name, email, password, role } : { email, password },
				),
			});
			const payload = await response.json();

			if (!response.ok) {
				throw new Error(payload.error ?? `Failed to ${mode}.`);
			}

			await refreshUser();
			router.push(redirectPath);
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : `Failed to ${mode}.`);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="w-full max-w-md animate-fade-in-up">
			{/* Card */}
			<div className="rounded-2xl border border-brand-border bg-brand-surface/60 p-8 shadow-card backdrop-blur-sm">
				{/* Eyebrow */}
				<div className="mb-1 inline-flex items-center gap-2 rounded-full border border-brand-accent/25 bg-brand-accent/8 px-3 py-1">
					<span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
					<span className="font-display text-[10px] font-semibold uppercase tracking-[0.25em] text-brand-accent">
						{isSignup ? 'Create Account' : 'Welcome Back'}
					</span>
				</div>

				{/* Heading */}
				<h1 className="font-display mt-3 text-2xl font-bold text-brand-text">
					{isSignup ? 'Join Lumora' : 'Sign in to Lumora'}
				</h1>

				{/* Description */}
				<p className="mt-2 text-sm leading-relaxed text-brand-muted">
					{isSignup
						? 'Create your account to start learning with AI-powered RAG.'
						: 'Your Intelligent Learning Companion awaits.'}
				</p>

				<form onSubmit={handleSubmit} className="mt-7 space-y-4">
					{/* Name */}
					{isSignup && (
						<div className="space-y-1.5">
							<label className="block text-xs font-semibold text-brand-muted" htmlFor="name">
								Full name
							</label>
							<input
								id="name"
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Jane Doe"
								required
								autoComplete="name"
							/>
						</div>
					)}

					{/* Email */}
					<div className="space-y-1.5">
						<label className="block text-xs font-semibold text-brand-muted" htmlFor="email">
							Email address
						</label>
						<input
							id="email"
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="you@example.com"
							required
							autoComplete="email"
						/>
					</div>

					{/* Password */}
					<div className="space-y-1.5">
						<label className="block text-xs font-semibold text-brand-muted" htmlFor="password">
							Password
						</label>
						<div className="relative">
							<input
								id="password"
								type={showPassword ? 'text' : 'password'}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								placeholder={isSignup ? 'Min. 8 characters' : '••••••••'}
								required
								minLength={8}
								autoComplete={isSignup ? 'new-password' : 'current-password'}
								className="pr-10"
							/>
							<button
								type="button"
								onClick={() => setShowPassword(!showPassword)}
								className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:text-brand-text transition-colors"
								aria-label={showPassword ? 'Hide password' : 'Show password'}
							>
								{showPassword ? (
									<svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
									</svg>
								) : (
									<svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
										<path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
									</svg>
								)}
							</button>
						</div>
					</div>

					{/* Role */}
					{isSignup && (
						<div className="space-y-1.5">
							<label className="block text-xs font-semibold text-brand-muted" htmlFor="role">
								I am a...
							</label>
							<div className="grid grid-cols-2 gap-2">
								{(['student', 'mentor'] as const).map((r) => (
									<button
										key={r}
										type="button"
										onClick={() => setRole(r)}
										className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-150 capitalize ${
											role === r
												? 'border-brand-accent bg-brand-accent/10 text-brand-accent'
												: 'border-brand-border text-brand-muted hover:border-brand-border/80 hover:text-brand-text'
										}`}
									>
										{r}
									</button>
								))}
							</div>
						</div>
					)}

					{/* Error */}
					{error && (
						<div className="animate-fade-in rounded-xl border border-brand-danger/30 bg-brand-danger/10 px-4 py-3">
							<p className="text-sm text-brand-danger">{error}</p>
						</div>
					)}

					{/* Submit */}
					<button
						type="submit"
						disabled={loading}
						className="font-display mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-accent to-brand-accent-2 px-5 py-3 text-sm font-semibold text-white shadow-glow-sm hover:shadow-glow transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{loading ? (
							<>
								<svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
									<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
									<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
								</svg>
								{isSignup ? 'Creating account...' : 'Signing in...'}
							</>
						) : isSignup ? 'Create account' : 'Sign in'}
					</button>
				</form>

				{/* Footer link */}
				<p className="mt-5 text-center text-sm text-brand-muted">
					{isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
					<Link
						href={isSignup ? ('/login' as Route) : ('/signup' as Route)}
						className="font-semibold text-brand-accent hover:text-brand-accent/80 transition-colors"
					>
						{isSignup ? 'Log in' : 'Sign up free'}
					</Link>
				</p>
			</div>

			{/* Demo credentials */}
			<div className="mt-4 rounded-xl border border-brand-border/50 bg-brand-surface/30 p-4">
				<p className="text-xs font-semibold text-brand-muted mb-2">Demo credentials</p>
				<div className="grid grid-cols-2 gap-3 text-xs text-brand-muted">
					<div>
						<p className="font-medium text-brand-text">Student</p>
						<p>demostudent@gmail.com</p>
						<p>Demo@12345</p>
					</div>
					<div>
						<p className="font-medium text-brand-text">Mentor</p>
						<p>demomentor@gmail.com</p>
						<p>Demo@12345</p>
					</div>
				</div>
			</div>
		</div>
	);
}
