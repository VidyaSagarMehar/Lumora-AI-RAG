'use client';

import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { useEffect, useState, useRef } from 'react';

const studentNavItems = [
  { href: '/ask' as Route, label: 'Ask' },
  { href: '/doubts' as Route, label: 'Threads' },
];

const mentorNavItems = [
  { href: '/mentor' as Route, label: 'Mentor Queue' },
  ...(process.env.NODE_ENV === 'development'
    ? [{ href: '/admin/ingest' as Route, label: 'Ingest' }]
    : []),
];

export function DashboardHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    router.push('/login');
    router.refresh();
  };

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const navItems = user
    ? [...studentNavItems, ...(user.role === 'mentor' ? mentorNavItems : [])]
    : [];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-brand-bg/80 backdrop-blur-xl border-b border-brand-border/50 shadow-[0_1px_40px_rgba(0,0,0,0.4)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Logo */}
        <Link
          href={user ? '/ask' : '/'}
          className="group flex items-center gap-2.5 shrink-0"
        >
          {/* Logo mark */}
          <div className="relative h-8 w-8 shrink-0 group-hover:scale-105 transition-transform duration-300">
            <Image
              src="/assets/lumora-logo.png"
              alt="Lumora logo"
              width={32}
              height={32}
              className="rounded-lg object-cover"
              priority
            />
          </div>
          <span className="font-display text-lg font-bold gradient-text tracking-tight">
            Lumora
          </span>
        </Link>

        {/* Center Nav */}
        {navItems.length > 0 && (
          <nav className="hidden sm:flex items-center gap-1 rounded-full border border-brand-border/60 bg-brand-surface/60 px-2 py-1 backdrop-blur-sm">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href as string);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-display rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-brand-accent text-white shadow-glow-sm'
                      : 'text-brand-muted hover:text-brand-text hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Section */}
        <div className="flex items-center gap-3 shrink-0">
          {!loading && (
            <>
              {user ? (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2.5 rounded-full border border-brand-border/60 bg-brand-surface/60 px-3 py-1.5 backdrop-blur-sm transition-all duration-200 hover:border-brand-accent/30 hover:bg-brand-surface"
                  >
                    {/* Avatar */}
                    <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent to-brand-accent-2 text-xs font-bold text-white shadow-glow-sm">
                      {initials}
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-brand-bg bg-brand-success" />
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="font-display text-xs font-semibold text-brand-text leading-none">{user.name}</p>
                      <p className="text-[10px] text-brand-muted capitalize mt-0.5 leading-none">{user.role}</p>
                    </div>
                    <svg
                      className={`h-3.5 w-3.5 text-brand-muted transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown */}
                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 animate-fade-in-down rounded-2xl border border-brand-border bg-brand-surface/95 p-1.5 shadow-card backdrop-blur-xl">
                      <div className="border-b border-brand-border px-3 py-2.5 mb-1">
                        <p className="text-sm font-semibold text-brand-text truncate">{user.name}</p>
                        <p className="text-xs text-brand-muted truncate mt-0.5">{user.email}</p>
                      </div>
                      {/* Mobile nav items */}
                      <div className="sm:hidden mb-1">
                        {navItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2 w-full rounded-xl px-3 py-2 text-sm font-medium text-brand-muted hover:bg-white/5 hover:text-brand-text transition-colors"
                          >
                            {item.label}
                          </Link>
                        ))}
                        <div className="border-t border-brand-border my-1" />
                      </div>
                      <button
                        onClick={() => void handleLogout()}
                        className="flex items-center gap-2 w-full rounded-xl px-3 py-2 text-sm font-medium text-brand-danger/80 hover:bg-brand-danger/10 hover:text-brand-danger transition-colors"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="font-display rounded-full px-4 py-1.5 text-sm font-medium text-brand-muted hover:text-brand-text transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    className="font-display rounded-full bg-gradient-to-r from-brand-accent to-brand-accent-2 px-4 py-1.5 text-sm font-semibold text-white shadow-glow-sm hover:shadow-glow transition-shadow duration-300"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
