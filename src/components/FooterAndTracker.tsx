import React, { useState } from 'react';
import { Clock, Instagram, Mail, MapPin, Phone, Search } from 'lucide-react';
import type { OrderStatus, SiteContent } from '../types';
import { formatInstagramHref, formatUsPhoneLabel, formatUsTelHref } from '../utils/contactLinks';

interface FooterAndTrackerProps {
  content: SiteContent;
}

interface TrackedOrderResult {
  orderNumber: string;
  status: OrderStatus;
  itemCount: number;
  total: number;
  workshopNote: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Confirmation',
  confirmed: 'Confirmed & Scheduled',
  in_progress: 'Technician En Route / In Progress',
  ready: 'Parts Ready / Final Check',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const FooterAndTracker: React.FC<FooterAndTrackerProps> = ({ content }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrderResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
        return;
      }
      setResult(data as TrackedOrderResult);
    } catch {
      setError('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer
      id="track-order"
      className="border-t border-zinc-200 bg-[#111318] dark:border-slate-800/80 dark:bg-[#05080F] text-zinc-200 transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Brand & Contact Info */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="font-display text-2xl font-extrabold tracking-tight text-white">
                {content.brandName}
              </div>
              <p className="mt-1.5 text-sm font-medium text-blue-400">{content.footerTagline}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <div>
                  <div className="text-xs text-zinc-400">Direct Dispatch Line</div>
                  <a
                    href={formatUsTelHref(content.footerPhone)}
                    className="font-mono font-medium text-white hover:text-blue-400"
                  >
                    {formatUsPhoneLabel(content.footerPhone)}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <div>
                  <div className="text-xs text-zinc-400">Email</div>
                  <a
                    href={`mailto:${content.footerEmail}`}
                    className="font-medium text-white hover:text-blue-400"
                  >
                    {content.footerEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <div>
                  <div className="text-xs text-zinc-400">{content.footerCity}</div>
                  <div className="text-zinc-200">{content.footerAddress}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <div>
                  <div className="text-xs text-zinc-400">Operating Hours</div>
                  <div className="text-zinc-200">{content.footerHours}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-zinc-800 pt-5 text-xs text-zinc-400">
              <a
                href={formatInstagramHref(content.footerInstagram)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-blue-400 transition-colors"
              >
                <Instagram className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>{content.footerInstagram}</span>
              </a>
              <span aria-hidden="true">·</span>
              <span>{content.footerWarrantyNote}</span>
            </div>
          </div>

          {/* Right: Public Order Status Tracker (No PII) */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-7">
              <h3 className="font-display text-lg font-bold text-white">{content.trackerTitle}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{content.trackerSubtitle}</p>

              <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <label htmlFor="order-track-input" className="sr-only">
                  Order Number
                </label>
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="order-track-input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Order number (e.g. MUA-1042A)"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-10 pr-3.5 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 disabled:bg-zinc-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {loading ? 'Checking…' : 'Check Status'}
                </button>
              </form>

              {error && (
                <div className="mt-4 rounded-lg border border-red-900/60 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              {result && (
                <div className="mt-5 rounded-xl border border-zinc-700/80 bg-zinc-950/80 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                    <span className="font-mono font-semibold text-white">{result.orderNumber}</span>
                    <span className="font-medium text-blue-400">
                      {STATUS_LABELS[result.status] || result.status}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="text-zinc-500">Items</div>
                      <div className="mt-0.5 font-mono text-zinc-200 tabular-nums">
                        {result.itemCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Order Total</div>
                      <div className="mt-0.5 font-mono text-zinc-200 tabular-nums">
                        ${result.total.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Last Updated</div>
                      <div className="mt-0.5 font-mono text-zinc-200 tabular-nums">
                        {new Date(result.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  {result.workshopNote && (
                    <div className="mt-3 border-t border-zinc-800 pt-2.5 text-xs text-zinc-300">
                      <span className="text-zinc-500">Dispatch Note: </span>
                      {result.workshopNote}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} {content.brandName}. All rights reserved.</span>
          <span>{content.footerCity} · Mobile Auto Repair & OEM Parts</span>
        </div>
      </div>
    </footer>
  );
};
