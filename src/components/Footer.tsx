import { Store } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-night-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-mist-400 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-display font-bold text-white">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-mint-500 text-night-950">
            <Store className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
          NOVA
        </div>
        <p>© {new Date().getFullYear()} NOVA. A modern shop demo.</p>
      </div>
    </footer>
  );
}
