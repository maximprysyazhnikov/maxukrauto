import React from 'react';
import { Moon, ShoppingBag, Sun } from 'lucide-react';
import type { SiteContent } from '../types';
import type { SiteTheme } from '../App';

interface NavbarProps {
  content: SiteContent;
  cartCount: number;
  onOpenCart: () => void;
  theme: SiteTheme;
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  content,
  cartCount,
  onOpenCart,
  theme,
  onToggleTheme,
}) => {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-slate-800/80 bg-[#F7F6F2]/95 dark:bg-[#070B14]/95 backdrop-blur-md transition-colors">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-4 py-2.5 sm:py-3.5 [@media(max-height:520px)]:py-1.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg [@media(max-height:520px)]:text-base font-extrabold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {content.brandName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-zinc-600 dark:text-slate-300"
        >
          <a
            href="#catalog"
            className="hover:text-zinc-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {content.navCatalog}
          </a>
          <a
            href="#process"
            className="hover:text-zinc-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {content.navProcess}
          </a>
          <a
            href="#custom-calculator"
            className="hover:text-zinc-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {content.navCalculator}
          </a>
          <a
            href="#track-order"
            className="hover:text-zinc-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {content.navTrack}
          </a>
        </nav>

        {/* Zone 3: Theme Switcher + Primary Cart Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 dark:border-slate-700 dark:bg-[#0D1424] dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 shrink-0 cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-blue-700" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-9 sm:h-10 [@media(max-height:520px)]:h-8 items-center gap-2 rounded-lg bg-zinc-900 px-3.5 sm:px-4 [@media(max-height:520px)]:px-3 text-sm [@media(max-height:520px)]:text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:border dark:border-slate-700 dark:bg-[#0D1424] dark:hover:border-blue-500 dark:hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-blue-400" aria-hidden="true" />
            <span>{content.cartButtonLabel}</span>
            <span className="font-mono text-xs tabular-nums text-zinc-300 dark:text-slate-300">
              ({cartCount})
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
