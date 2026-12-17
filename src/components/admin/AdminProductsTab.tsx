import React, { useState } from 'react';
import { Pencil, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { Product, ProductVariant } from '../../types';

interface AdminProductsTabProps {
  token: string;
  products: Product[];
  onRefresh: () => Promise<void>;
}

const EMPTY_PRODUCT: Omit<Product, 'id' | 'slug' | 'updatedAt'> = {
  name: '',
  category: 'Diagnostics',
  basePrice: 120,
  maxBasePrice: 180,
  turnaround: 'Same-day · 60 min',
  inStock: true,
  badgeText: '',
  shortDescription: '',
  fullDescription: '',
  specs: ['OEM-spec inspection & parts verification'],
  imageUrl: '/src/assets/images/product_diagnostic_scan_1797469821256.jpg',
  variants: [
    {
      id: 'var-std',
      label: 'Standard Package',
      price: 120,
      maxPrice: 180,
      turnaround: 'Same-day · 60 min',
      sku: 'MUA-NEW-01',
    },
  ],
  sortOrder: 10,
};

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  token,
  products,
  onRefresh,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Omit<Product, 'id' | 'slug' | 'updatedAt'>>(EMPTY_PRODUCT);
  const [specsText, setSpecsText] = useState(EMPTY_PRODUCT.specs.join('\n'));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
    setSpecsText(EMPTY_PRODUCT.specs.join('\n'));
    setError('');
    setMessage('');
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      basePrice: p.basePrice,
      maxBasePrice: p.maxBasePrice,
      turnaround: p.turnaround,
      inStock: p.inStock,
      badgeText: p.badgeText,
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      specs: p.specs,
      imageUrl: p.imageUrl,
      variants: p.variants,
      sortOrder: p.sortOrder,
    });
    setSpecsText(p.specs.join('\n'));
    setError('');
    setMessage('');
    setFormOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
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
        setError(data.error || 'Image upload failed.');
        return;
      }
      setForm((prev) => ({ ...prev, imageUrl: data.url }));
      setMessage('Image uploaded successfully.');
    } catch {
      setError('Upload failed due to network error.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  };

  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          id: `var-${Date.now()}`,
          label: 'New Option',
          price: prev.basePrice,
          turnaround: prev.turnaround,
          sku: '',
        },
      ],
    }));
  };

  const removeVariant = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    const specs = specsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, specs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save product.');
        return;
      }
      await onRefresh();
      setFormOpen(false);
      setMessage(editingId ? 'Product updated.' : 'Product added.');
    } catch {
      setError('Network error saving product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      setMessage('Product deleted.');
    }
  };

  const handleRestoreDefaults = async () => {
    setError('');
    const res = await fetch('/api/admin/products/restore-defaults', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      setFormOpen(false);
      setMessage('Starter catalog templates restored.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">Products & Service Packages</h2>
          <p className="text-sm text-zinc-500">
            Manage catalog items, variant pricing tiers, turnaround windows, and uploaded photos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Starter Templates</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product / Service</span>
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

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h3 className="font-display text-base font-bold text-zinc-950">
              {editingId ? 'Edit Catalog Item' : 'Create Catalog Item'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Title *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Category *</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Min Est. ($) *</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Max Est. ($)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.maxBasePrice ?? ''}
                placeholder="Optional"
                onChange={(e) =>
                  setForm({
                    ...form,
                    maxBasePrice: e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Turnaround / Lead Time</label>
              <input
                type="text"
                value={form.turnaround}
                onChange={(e) => setForm({ ...form, turnaround: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Sort Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.inStock}
                  onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                  className="h-4 w-4 accent-blue-700"
                />
                <span>In Stock / Available for Dispatch</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Short Description</label>
              <textarea
                rows={2}
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Full Description</label>
              <textarea
                rows={2}
                value={form.fullDescription}
                onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Specs (one bullet per line)
              </label>
              <textarea
                rows={4}
                value={specsText}
                onChange={(e) => setSpecsText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Product Photo URL or Upload (JPG/PNG/WebP up to 5 MB)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Uploading…' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadImage}
                    className="hidden"
                  />
                </label>
              </div>
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="mt-2 h-24 w-36 rounded-lg border border-zinc-200 object-cover"
                />
              )}
            </div>
          </div>

          {/* Variants Editor */}
          <div className="border-t border-zinc-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700">
                Variants / Pricing Tiers
              </span>
              <button
                type="button"
                onClick={addVariant}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                + Add Variant
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {form.variants.map((v, idx) => (
                <div
                  key={v.id || idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-zinc-200 bg-[#F7F6F2] p-3 sm:grid-cols-12 items-center"
                >
                  <input
                    type="text"
                    placeholder="Variant name"
                    value={v.label}
                    onChange={(e) => updateVariant(idx, { label: e.target.value })}
                    className="sm:col-span-4 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Min $"
                    value={v.price}
                    onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                    className="sm:col-span-2 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Max $"
                    value={v.maxPrice ?? ''}
                    onChange={(e) =>
                      updateVariant(idx, {
                        maxPrice: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="sm:col-span-2 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Turnaround"
                    value={v.turnaround}
                    onChange={(e) => updateVariant(idx, { turnaround: e.target.value })}
                    className="sm:col-span-2 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="SKU"
                    value={v.sku || ''}
                    onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                    className="sm:col-span-1 rounded-md border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    aria-label="Remove variant"
                    className="sm:col-span-1 flex justify-center text-zinc-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-zinc-400 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Product'}
            </button>
          </div>
        </form>
      )}

      {/* Products Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Base Price</th>
              <th className="px-4 py-3">Variants</th>
              <th className="px-4 py-3">Availability</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-zinc-50/70">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-14 rounded-md border border-zinc-200 object-cover shrink-0"
                    />
                    <div>
                      <div className="font-semibold text-zinc-900">{p.name}</div>
                      <div className="text-xs text-zinc-500">{p.turnaround}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600">{p.category}</td>
                <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-zinc-900">
                  {p.maxBasePrice && p.maxBasePrice > p.basePrice
                    ? `$${p.basePrice.toFixed(0)}–$${p.maxBasePrice.toFixed(0)}`
                    : `$${p.basePrice.toFixed(0)}`}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-600 tabular-nums">
                  {p.variants.length} option(s)
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs font-medium ${
                      p.inStock ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {p.inStock ? 'In Stock' : 'Paused'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-md border border-zinc-200 p-1.5 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
