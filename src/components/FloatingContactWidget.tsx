import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquarePlus, Phone, Send, X } from 'lucide-react';
import type { SiteContent } from '../types';
import { formatUsPhoneLabel, formatUsTelHref } from '../utils/contactLinks';

interface FloatingContactWidgetProps {
  content: SiteContent;
}

type WidgetView = 'closed' | 'choice' | 'form' | 'success';

export const FloatingContactWidget: React.FC<FloatingContactWidgetProps> = ({ content }) => {
  const [view, setView] = useState<WidgetView>('closed');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleIssue, setVehicleIssue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [quoteNumber, setQuoteNumber] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (view === 'closed') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView('closed');
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setView('closed');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [view]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || phone.trim().length < 6) {
      setError('Please enter your name and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType: 'diag',
          materialTier: 'standard',
          vehicleInfo: vehicleIssue.trim() || 'Quick Callback Request',
          dimensionWidth: 1,
          dimensionHeight: 1,
          distanceMiles: 10,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          customerEmail: '',
          customerCity: content.footerCity,
          details: vehicleIssue.trim()
            ? `Quick callback request from floating phone widget: ${vehicleIssue.trim()}`
            : 'Quick callback request submitted from floating phone widget.',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send request. Please try calling directly.');
        return;
      }
      setQuoteNumber(data.quoteNumber || '');
      setName('');
      setPhone('');
      setVehicleIssue('');
      setView('success');
    } catch {
      setError('Network error. Please call us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleOpen = () => {
    setError('');
    setView((prev) => (prev === 'closed' ? 'choice' : 'closed'));
  };

  return (
    <div
      ref={wrapperRef}
      className="fixed right-3.5 bottom-4 sm:right-6 sm:bottom-6 [@media(max-height:520px)]:right-3 [@media(max-height:520px)]:bottom-2.5 z-40 flex flex-col items-end gap-2 sm:gap-3"
    >
      {/* Interactive Choice / Quick Request Popover */}
      {view !== 'closed' && (
        <div
          role="dialog"
          aria-label="Contact options"
          className="w-[calc(100vw-1.75rem)] max-w-[330px] max-h-[calc(100dvh-4.5rem)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white/95 text-zinc-900 shadow-2xl backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0D1424]/95 dark:text-slate-100"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-slate-800">
            <div>
              <div className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                {content.brandName} Dispatch
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                {content.footerCity} · Mobile Mechanic
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView('closed')}
              aria-label="Close contact menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {view === 'choice' && (
            <div className="space-y-2.5 p-4">
              <a
                href={formatUsTelHref(content.footerPhone)}
                onClick={() => setView('closed')}
                className="flex items-center justify-between gap-3 rounded-xl bg-blue-700 px-4 py-3 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-blue-100">Call Now</div>
                    <div className="font-mono text-sm font-bold tabular-nums">
                      {formatUsPhoneLabel(content.footerPhone)}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setView('form');
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-left text-zinc-900 hover:border-blue-600 hover:bg-blue-50/60 dark:border-slate-700 dark:bg-[#111A2E] dark:text-white dark:hover:border-blue-500 dark:hover:bg-[#16213A] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                    <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Leave a Request</div>
                    <div className="text-xs text-zinc-500 dark:text-slate-400">
                      Fast callback or custom estimate
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 dark:text-slate-400" aria-hidden="true" />
              </button>

              <a
                href="#custom-calculator"
                onClick={() => setView('closed')}
                className="block pt-1 text-center text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Open full job cost calculator →
              </a>
            </div>
          )}

          {view === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-3 p-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-slate-300">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#090F1D] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-slate-300">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(484) 000-0000"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#090F1D] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-slate-300">
                  Vehicle & Issue (optional)
                </label>
                <input
                  type="text"
                  value={vehicleIssue}
                  onChange={(e) => setVehicleIssue(e.target.value)}
                  placeholder="e.g. 2018 Honda Accord, brake vibration"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#090F1D] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setView('choice')}
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Sending…' : 'Send Request'}</span>
                </button>
              </div>
            </form>
          )}

          {view === 'success' && (
            <div className="space-y-3 p-5 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="font-display text-base font-bold text-zinc-950 dark:text-white">
                Request Sent
              </div>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-slate-300">
                We received your callback request
                {quoteNumber ? (
                  <>
                    {' '}
                    (<span className="font-mono font-semibold">{quoteNumber}</span>)
                  </>
                ) : null}{' '}
                and will reach out shortly.
              </p>
              <button
                type="button"
                onClick={() => setView('closed')}
                className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}

      {/* Vibrating Floating Phone Button (Always visible on all viewports) */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={view !== 'closed'}
        aria-label={view !== 'closed' ? 'Close phone menu' : 'Call or leave a request'}
        className="group relative inline-flex h-14 w-14 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 items-center justify-center rounded-full bg-blue-700 text-white shadow-xl shadow-blue-950/30 ring-2 ring-white/80 hover:bg-blue-800 dark:bg-blue-600 dark:ring-slate-900/90 dark:hover:bg-blue-500 transition-transform active:scale-95 cursor-pointer"
      >
        {view === 'closed' && (
          <span
            aria-hidden="true"
            className="phone-halo-ring pointer-events-none absolute inset-0 rounded-full bg-blue-500/45"
          />
        )}
        {view !== 'closed' ? (
          <X className="relative h-6 w-6 [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5" aria-hidden="true" />
        ) : (
          <Phone className="phone-vibrate-icon relative h-6 w-6 [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
