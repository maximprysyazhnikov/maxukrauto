import React, { useEffect, useState } from 'react';
import { CheckCircle2, Calculator } from 'lucide-react';
import type { CustomQuoteEstimate, SiteContent } from '../types';

interface ServiceOption {
  id: string;
  label: string;
}

interface TierOption {
  id: string;
  label: string;
}

interface CustomCalculatorProps {
  content: SiteContent;
  services: ServiceOption[];
  tiers: TierOption[];
}

export const CustomCalculator: React.FC<CustomCalculatorProps> = ({
  content,
  services,
  tiers,
}) => {
  const [serviceType, setServiceType] = useState(services[0]?.id || 'diagnostics_nostart');
  const [materialTier, setMaterialTier] = useState(tiers[0]?.id || 'oem_standard');
  const [dimensionWidth, setDimensionWidth] = useState(2);
  const [dimensionHeight, setDimensionHeight] = useState(2.5);
  const [distanceMiles, setDistanceMiles] = useState(8);
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerCity, setCustomerCity] = useState('Exton, PA');
  const [details, setDetails] = useState('');

  const [estimate, setEstimate] = useState<CustomQuoteEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<{
    quoteNumber: string;
    estimatedTotal: number;
    totalMinEstimate?: number;
    totalMaxEstimate?: number;
    estimatedTurnaround: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setEstimating(true);
      try {
        const res = await fetch('/api/custom-quote/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            serviceType,
            materialTier,
            dimensionWidth,
            dimensionHeight,
            distanceMiles,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as CustomQuoteEstimate;
          setEstimate(data);
        }
      } catch {
        // Ignore transient network failures during live slider adjustments
      } finally {
        setEstimating(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [serviceType, materialTier, dimensionWidth, dimensionHeight, distanceMiles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          materialTier,
          vehicleInfo,
          dimensionWidth,
          dimensionHeight,
          distanceMiles,
          customerName,
          customerPhone,
          customerEmail,
          customerCity,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your request.');
        return;
      }
      setSubmittedQuote(data);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setDetails('');
    } catch {
      setError('Network error while submitting custom quote.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="custom-calculator"
      className="border-t border-zinc-200/80 bg-white/55 dark:border-slate-800/80 dark:bg-[#070B14]/65 py-16 sm:py-20 transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance">
            {content.calculatorTitle}
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-slate-300">
            {content.calculatorSubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left: Parameter Controls */}
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-[#F7F6F2] dark:border-slate-800 dark:bg-[#0D1424] p-6 sm:p-8">
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="calc-service"
                  className="block text-sm font-semibold text-zinc-900 dark:text-slate-100"
                >
                  Repair or Service Category
                </label>
                <select
                  id="calc-service"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:focus:border-blue-500 focus:outline-none"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-zinc-900 dark:text-slate-100">
                  Parts & Component Grade
                </span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {tiers.map((t) => {
                    const active = materialTier === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMaterialTier(t.id)}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                            : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-300 dark:hover:border-slate-500'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="calc-units"
                    className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    <span>Axles / Assemblies</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-white">{dimensionWidth}</span>
                  </label>
                  <input
                    id="calc-units"
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={dimensionWidth}
                    onChange={(e) => setDimensionWidth(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700 dark:accent-blue-500"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-zinc-500 dark:text-slate-400">
                    <span>1 unit</span>
                    <span>8 units</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="calc-hours"
                    className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    <span>Est. Labor Scope</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-white">{dimensionHeight} hrs</span>
                  </label>
                  <input
                    id="calc-hours"
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={dimensionHeight}
                    onChange={(e) => setDimensionHeight(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700 dark:accent-blue-500"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-zinc-500 dark:text-slate-400">
                    <span>1 hr</span>
                    <span>12 hrs</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="calc-miles"
                    className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    <span>Distance from Exton</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-white">{distanceMiles} mi</span>
                  </label>
                  <input
                    id="calc-miles"
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={distanceMiles}
                    onChange={(e) => setDistanceMiles(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700 dark:accent-blue-500"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-zinc-500 dark:text-slate-400">
                    <span>0 mi (Free ≤10)</span>
                    <span>50 mi</span>
                  </div>
                </div>
              </div>

              {/* Live Server Estimate Breakdown */}
              <div className="rounded-xl border border-zinc-200 bg-white dark:border-slate-800 dark:bg-[#090E1A] p-5">
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                    <Calculator className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                    <span>Live Server-Calculated Estimate</span>
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-slate-400">
                    {estimating ? 'Recalculating…' : estimate?.estimatedTurnaround || 'Ready'}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-zinc-500 dark:text-slate-400">Parts & Materials</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-zinc-900 dark:text-slate-100 tabular-nums">
                      {estimate
                        ? `$${estimate.partsMinEstimate.toFixed(0)}–$${estimate.partsMaxEstimate.toFixed(0)}`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-zinc-500 dark:text-slate-400">Mobile Labor</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-zinc-900 dark:text-slate-100 tabular-nums">
                      {estimate
                        ? `$${estimate.laborMinEstimate.toFixed(0)}–$${estimate.laborMaxEstimate.toFixed(0)}`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-zinc-500 dark:text-slate-400">Travel Dispatch</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-zinc-900 dark:text-slate-100 tabular-nums">
                      {estimate
                        ? estimate.dispatchFee === 0
                          ? 'Free'
                          : `$${estimate.dispatchFee.toFixed(0)}`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-blue-700 dark:text-blue-400">Estimated Range</dt>
                    <dd className="mt-1 font-mono text-lg font-bold text-zinc-950 dark:text-white tabular-nums">
                      {estimate
                        ? `$${estimate.totalMinEstimate.toFixed(0)}–$${estimate.totalMaxEstimate.toFixed(0)}`
                        : '—'}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 border-t border-zinc-100 dark:border-slate-800 pt-3 text-xs text-zinc-500 dark:text-slate-400">
                  {content.pricingRangeNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Customer Request Form */}
          <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white dark:border-slate-800 dark:bg-[#0D1424] p-6 sm:p-8">
            {submittedQuote ? (
              <div className="py-6">
                <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <h3 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                    Custom Quote Request Received
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-slate-300">
                  Reference <span className="font-mono font-semibold text-zinc-950 dark:text-white">{submittedQuote.quoteNumber}</span> has
                  been sent to our Exton mobile dispatch team. We will confirm exact VIN part fitment and arrival time shortly.
                </p>
                <div className="mt-5 rounded-xl border border-zinc-200 bg-[#F7F6F2] dark:border-slate-800 dark:bg-[#090E1A] p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-600 dark:text-slate-400">Estimated Range</span>
                    <span className="font-mono font-semibold text-zinc-950 dark:text-white tabular-nums">
                      {submittedQuote.totalMinEstimate != null &&
                      submittedQuote.totalMaxEstimate != null
                        ? `$${submittedQuote.totalMinEstimate.toFixed(0)} – $${submittedQuote.totalMaxEstimate.toFixed(0)}`
                        : `$${submittedQuote.estimatedTotal.toFixed(0)}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600 dark:text-slate-400">Estimated Window</span>
                    <span className="text-zinc-900 dark:text-slate-200">{submittedQuote.estimatedTurnaround}</span>
                  </div>
                  <p className="pt-1 text-[11px] text-zinc-500 dark:text-slate-400">
                    Exact final pricing is confirmed after on-site diagnostics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittedQuote(null)}
                  className="mt-6 w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Create Another Estimate
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
                  Lock In Estimate & Schedule Dispatch
                </h3>

                <div>
                  <label htmlFor="quote-vehicle" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Vehicle Year, Make, Model (or VIN)
                  </label>
                  <input
                    id="quote-vehicle"
                    type="text"
                    required
                    placeholder="e.g. 2018 Honda CR-V EX-L"
                    value={vehicleInfo}
                    onChange={(e) => setVehicleInfo(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-name" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Full Name *
                    </label>
                    <input
                      id="quote-name"
                      type="text"
                      required
                      placeholder="Your name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="quote-phone" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Phone Number *
                    </label>
                    <input
                      id="quote-phone"
                      type="tel"
                      required
                      placeholder="484-555-0192"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-city" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      City / Township
                    </label>
                    <input
                      id="quote-city"
                      type="text"
                      placeholder="Exton, PA"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="quote-email" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Email (optional)
                    </label>
                    <input
                      id="quote-email"
                      type="email"
                      placeholder="you@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quote-details" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Symptoms, Warning Lights or Location Notes
                  </label>
                  <textarea
                    id="quote-details"
                    rows={3}
                    placeholder="Describe check engine codes, noises, no-start symptoms, or preferred driveway window..."
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition-colors disabled:bg-zinc-400 dark:disabled:bg-slate-700 cursor-pointer"
                >
                  {submitting ? 'Submitting Request…' : content.calculatorSubmitLabel}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
