import { Link, Outlet } from 'react-router-dom';
import { Layers } from 'lucide-react';

export function AuthLayout() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between px-6 h-16 shrink-0">
        <Link to="/login" className="inline-flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white shadow-[var(--shadow-card)]">
            <Layers className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-[-0.02em] text-ink">
            TrackForge
          </span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 pb-12 pt-4">
        <div className="w-full max-w-[400px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
