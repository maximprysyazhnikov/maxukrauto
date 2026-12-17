import React, { useState } from 'react';
import { RotateCcw, Save, Upload } from 'lucide-react';
import type { SiteContent } from '../../types';

interface AdminCmsTabProps {
  token: string;
  initialContent: SiteContent;
  onRefresh: () => Promise<void>;
}

export const AdminCmsTab: React.FC<AdminCmsTabProps> = ({
  token,
  initialContent,
  onRefresh,
}) => {
  const [draft, setDraft] = useState<SiteContent>(initialContent);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: draft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save site content.');
        return;
      }
      setDraft(data.content);
      await onRefresh();
      setMessage('All storefront texts and settings updated.');
    } catch {
      setError('Network error saving CMS content.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setMessage('');
    const res = await fetch('/api/admin/content/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      setDraft(data.content);
      await onRefresh();
      setMessage('Site content reset to factory defaults.');
    }
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to upload hero photo.');
        return;
      }
      setDraft((prev) => ({ ...prev, heroImage: data.url }));
      setMessage('Hero image uploaded. Click Save All Changes to publish.');
    } catch {
      setError('Network error uploading hero image.');
    } finally {
      setUploadingHero(false);
      e.target.value = '';
    }
  };

  const handleHeroVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload-video', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to upload hero video.');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        heroVideoUrl: data.url,
        heroMediaMode: 'video',
      }));
      setMessage('Hero video uploaded and set to Video mode. Click Save All Changes to publish.');
    } catch {
      setError('Network error uploading hero video.');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">Site Content (Full CMS)</h2>
          <p className="text-sm text-zinc-500">
            Edit navigation labels, hero copy & photo, 4 facts, process steps, testimonial, shipping threshold, and footer details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Defaults</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-zinc-400 cursor-pointer whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving…' : 'Save All Changes'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Navigation & Brand */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">Brand & Navigation</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Brand Name</label>
            <input
              type="text"
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Nav: Catalog</label>
            <input
              type="text"
              value={draft.navCatalog}
              onChange={(e) => setDraft({ ...draft, navCatalog: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Nav: Process</label>
            <input
              type="text"
              value={draft.navProcess}
              onChange={(e) => setDraft({ ...draft, navProcess: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Nav: Calculator</label>
            <input
              type="text"
              value={draft.navCalculator}
              onChange={(e) => setDraft({ ...draft, navCalculator: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Nav: Track</label>
            <input
              type="text"
              value={draft.navTrack}
              onChange={(e) => setDraft({ ...draft, navTrack: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Cart Button</label>
            <input
              type="text"
              value={draft.cartButtonLabel}
              onChange={(e) => setDraft({ ...draft, cartButtonLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">
          Hero Section, Interactive Showcase & Video
        </h3>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Hero Right-Side Display Mode</label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {(
              [
                { id: 'showcase', label: 'Interactive MAXUKRAUTO Showcase' },
                { id: 'video', label: 'Looping Video (MP4 / WebM)' },
                { id: 'image', label: 'Static Photo' },
              ] as const
            ).map((opt) => {
              const active = (draft.heroMediaMode || 'showcase') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, heroMediaMode: opt.id })}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Hero Headline</label>
            <input
              type="text"
              value={draft.heroTitle}
              onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Hero Video (MP4 / WebM up to 25 MB)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                placeholder="/uploads/... or https://..."
                value={draft.heroVideoUrl || ''}
                onChange={(e) => setDraft({ ...draft, heroVideoUrl: e.target.value })}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingVideo ? 'Uploading…' : 'Upload Video'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={handleHeroVideoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">Hero Image URL or Upload</label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={draft.heroImage}
                onChange={(e) => setDraft({ ...draft, heroImage: e.target.value })}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingHero ? 'Uploading…' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleHeroUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600">Hero Subtitle</label>
          <textarea
            rows={2}
            value={draft.heroSubtitle}
            onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Primary CTA Label</label>
            <input
              type="text"
              value={draft.heroPrimaryCta}
              onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Secondary CTA Label</label>
            <input
              type="text"
              value={draft.heroSecondaryCta}
              onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* 4 Key Advantages */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">4 Key Advantages Strip</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {draft.advantages.map((adv, idx) => (
            <div key={idx} className="rounded-lg border border-zinc-200 bg-[#F7F6F2] p-3.5 space-y-2">
              <div className="text-xs font-mono text-zinc-500">Fact 0{idx + 1}</div>
              <input
                type="text"
                value={adv.title}
                onChange={(e) => {
                  const next = [...draft.advantages];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setDraft({ ...draft, advantages: next });
                }}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium"
              />
              <textarea
                rows={2}
                value={adv.description}
                onChange={(e) => {
                  const next = [...draft.advantages];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setDraft({ ...draft, advantages: next });
                }}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Catalog & Custom Card */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">Catalog & Custom Card</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Catalog Heading</label>
            <input
              type="text"
              value={draft.catalogTitle}
              onChange={(e) => setDraft({ ...draft, catalogTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Custom Card Heading</label>
            <input
              type="text"
              value={draft.customCardTitle}
              onChange={(e) => setDraft({ ...draft, customCardTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Catalog Subtitle</label>
            <textarea
              rows={2}
              value={draft.catalogSubtitle}
              onChange={(e) => setDraft({ ...draft, catalogSubtitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Custom Card Description</label>
            <textarea
              rows={2}
              value={draft.customCardDescription}
              onChange={(e) => setDraft({ ...draft, customCardDescription: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* 3 Process Steps */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">3 Process Steps</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Process Heading</label>
            <input
              type="text"
              value={draft.processTitle}
              onChange={(e) => setDraft({ ...draft, processTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Process Subtitle</label>
            <input
              type="text"
              value={draft.processSubtitle}
              onChange={(e) => setDraft({ ...draft, processSubtitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {draft.processSteps.map((step, idx) => (
            <div key={idx} className="rounded-lg border border-zinc-200 bg-[#F7F6F2] p-3 space-y-2">
              <input
                type="text"
                value={step.title}
                onChange={(e) => {
                  const next = [...draft.processSteps];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setDraft({ ...draft, processSteps: next });
                }}
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-medium"
              />
              <textarea
                rows={3}
                value={step.description}
                onChange={(e) => {
                  const next = [...draft.processSteps];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setDraft({ ...draft, processSteps: next });
                }}
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Materials, Warranty & Calculator */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">
          Materials, Warranty & Calculator
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Materials Heading</label>
            <input
              type="text"
              value={draft.materialsTitle}
              onChange={(e) => setDraft({ ...draft, materialsTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Warranty Headline</label>
            <input
              type="text"
              value={draft.warrantyHeadline}
              onChange={(e) => setDraft({ ...draft, warrantyHeadline: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">Warranty Details</label>
            <textarea
              rows={2}
              value={draft.warrantyDetails}
              onChange={(e) => setDraft({ ...draft, warrantyDetails: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Calculator Heading</label>
            <input
              type="text"
              value={draft.calculatorTitle}
              onChange={(e) => setDraft({ ...draft, calculatorTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Calculator Submit CTA</label>
            <input
              type="text"
              value={draft.calculatorSubmitLabel}
              onChange={(e) => setDraft({ ...draft, calculatorSubmitLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">Calculator Subtitle</label>
            <input
              type="text"
              value={draft.calculatorSubtitle}
              onChange={(e) => setDraft({ ...draft, calculatorSubtitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">
              Estimated Range / Post-Diagnostics Disclaimer
            </label>
            <input
              type="text"
              value={draft.pricingRangeNote}
              onChange={(e) => setDraft({ ...draft, pricingRangeNote: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Delivery & Footer */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-zinc-950">
          Dispatch Pricing, Footer & Order Tracker
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Free Dispatch Threshold ($)
            </label>
            <input
              type="number"
              min={0}
              value={draft.freeShippingThreshold}
              onChange={(e) =>
                setDraft({ ...draft, freeShippingThreshold: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Flat Dispatch / Delivery Fee ($)
            </label>
            <input
              type="number"
              min={0}
              value={draft.flatShippingFee}
              onChange={(e) => setDraft({ ...draft, flatShippingFee: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Shipping Label</label>
            <input
              type="text"
              value={draft.shippingLabel}
              onChange={(e) => setDraft({ ...draft, shippingLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600">City</label>
            <input
              type="text"
              value={draft.footerCity}
              onChange={(e) => setDraft({ ...draft, footerCity: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Phone</label>
            <input
              type="text"
              value={draft.footerPhone}
              onChange={(e) => setDraft({ ...draft, footerPhone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Email</label>
            <input
              type="text"
              value={draft.footerEmail}
              onChange={(e) => setDraft({ ...draft, footerEmail: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Instagram</label>
            <input
              type="text"
              value={draft.footerInstagram}
              onChange={(e) => setDraft({ ...draft, footerInstagram: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">Service Area / Address</label>
            <input
              type="text"
              value={draft.footerAddress}
              onChange={(e) => setDraft({ ...draft, footerAddress: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-600">Hours</label>
            <input
              type="text"
              value={draft.footerHours}
              onChange={(e) => setDraft({ ...draft, footerHours: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600">Tracker Heading</label>
            <input
              type="text"
              value={draft.trackerTitle}
              onChange={(e) => setDraft({ ...draft, trackerTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
};
