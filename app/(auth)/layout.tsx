import Image from 'next/image';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-brand-bg">
      {/* Left Panel — Brand */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] relative flex-col items-start justify-between p-12 overflow-hidden shrink-0">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-accent/20 via-brand-accent-2/10 to-brand-bg" />
        <div className="absolute inset-0 bg-grid bg-[length:32px_32px] opacity-40" />
        {/* Orbs */}
        <div className="absolute top-1/4 left-1/4 h-64 w-64 rounded-full bg-brand-accent/15 blur-[80px] animate-float" />
        <div className="absolute bottom-1/4 right-1/4 h-48 w-48 rounded-full bg-brand-cyan/10 blur-[60px] animate-float" style={{ animationDelay: '2s' }} />

        {/* Top — Logo */}
        <Link href="/" className="relative flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0">
            <Image src="/assets/lumora-logo.png" alt="Lumora" width={40} height={40} className="rounded-xl object-cover" />
          </div>
          <span className="font-display text-2xl font-bold gradient-text">Lumora</span>
        </Link>

        {/* Middle — Hero text */}
        <div className="relative space-y-6">
          <h1 className="font-display text-4xl font-bold text-brand-text leading-tight">
            Your intelligent<br />
            <span className="gradient-text">learning companion</span>
          </h1>
          <p className="text-brand-muted leading-relaxed max-w-xs">
            Ask any question. Get course-grounded answers powered by RAG — or escalate to a mentor in seconds.
          </p>

          {/* Feature bullets */}
          <div className="space-y-3">
            {[
              { icon: '⚡', text: 'Instant AI answers from your course material' },
              { icon: '🎯', text: 'High-confidence responses with source citations' },
              { icon: '🤝', text: 'Human mentor escalation with full context' },
            ].map((item) => (
              <div key={item.text} className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-surface/50 text-sm">
                  {item.icon}
                </div>
                <p className="text-sm text-brand-muted leading-relaxed pt-0.5">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom — Trust */}
        <div className="relative">
          <p className="text-xs text-brand-muted/60">Powered by OpenAI · Qdrant · MongoDB</p>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
        {/* Mobile logo */}
        <Link href="/" className="lg:hidden flex items-center gap-2.5 mb-8">
          <div className="h-8 w-8 shrink-0">
            <Image src="/assets/lumora-logo.png" alt="Lumora" width={32} height={32} className="rounded-lg object-cover" />
          </div>
          <span className="font-display text-xl font-bold gradient-text">Lumora</span>
        </Link>
        {children}
      </div>
    </div>
  );
}
