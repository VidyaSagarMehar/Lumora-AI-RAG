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
		<div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-surface p-8 shadow-card">
			{/* Eyebrow */}
			<p className="font-display text-xs font-semibold uppercase tracking-[0.32em] text-brand-accent">
				{isSignup ? 'Create Account' : 'Welcome Back'}
			</p>

			{/* Heading */}
			<h1 className="font-display mt-2 text-3xl font-bold text-brand-text">
				{isSignup ? 'Join the learning hub' : 'Log in to continue'}
			</h1>

			{/* Description */}
			<p className="mt-3 text-sm leading-6 text-brand-neutral/70">
				{isSignup
					? 'Create a student or mentor account to use the doubt resolution workflow.'
					: 'Access your doubts, AI answers, and mentor workflow securely.'}
			</p>

			<form onSubmit={handleSubmit} className="mt-8 space-y-5">
				{/* Name */}
				{isSignup ? (
					<div>
						<label
							className="mb-2 block text-sm font-medium text-brand-neutral/80"
							htmlFor="name"
						>
							Full name
						</label>
						<input
							className="w-full"
							id="name"
							value={name}
							onChange={(event) => setName(event.target.value)}
							placeholder="Jane Doe"
							required
						/>
					</div>
				) : null}

				{/* Email */}
				<div>
					<label
						className="mb-2 block text-sm font-medium text-brand-neutral/80"
						htmlFor="email"
					>
						Email
					</label>
					<input
						className="w-full"
						id="email"
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						placeholder="you@example.com"
						required
					/>
				</div>

				{/* Password */}
				<div>
					<label
						className="mb-2 block text-sm font-medium text-brand-neutral/80"
						htmlFor="password"
					>
						Password
					</label>
					<div className="relative">
						<input
							className="w-full pr-10"
							id="password"
							type={showPassword ? 'text' : 'password'}
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							placeholder="Min. 8 characters"
							required
							minLength={8}
						/>
						<button
							type="button"
							onClick={() => setShowPassword(!showPassword)}
							className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-brand-neutral/40 hover:bg-brand-bg hover:text-brand-text transition"
							aria-label={showPassword ? 'Hide password' : 'Show password'}
						>
							{showPassword ? (
								// Eye Off / Slash Icon
								<svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
								</svg>
							) : (
								// Eye Icon
								<svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
									<path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
								</svg>
							)}
						</button>
					</div>
				</div>

				{/* Role */}
				{isSignup ? (
					<div>
						<label
							className="mb-2 block text-sm font-medium text-brand-neutral/80"
							htmlFor="role"
						>
							Role
						</label>
						<select
							className="w-full"
							id="role"
							value={role}
							onChange={(event) => setRole(event.target.value as UserRole)}
						>
							<option value="student">Student</option>
							<option value="mentor">Mentor</option>
						</select>
					</div>
				) : null}

				{/* Error */}
				{error ? (
					<p className="rounded-lg border border-brand-accent/30 bg-brand-accent/10 px-4 py-2.5 text-sm text-brand-accent">
						{error}
					</p>
				) : null}

				{/* Submit */}
				<button
					type="submit"
					disabled={loading}
					className="font-display w-full rounded-xl bg-brand-accent px-5 py-3 text-sm font-semibold text-brand-bg transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{loading
						? isSignup
							? 'Creating account...'
							: 'Logging in...'
						: isSignup
							? 'Create account'
							: 'Log in'}
				</button>
			</form>

			<p className="mt-6 text-sm text-brand-neutral/60">
				{isSignup ? 'Already have an account?' : 'Need an account?'}{' '}
				<Link
					href={isSignup ? ('/login' as Route) : ('/signup' as Route)}
					className="font-medium text-brand-link underline-offset-2 hover:underline"
				>
					{isSignup ? 'Log in' : 'Sign up'}
				</Link>
			</p>
		</div>
	);
}
