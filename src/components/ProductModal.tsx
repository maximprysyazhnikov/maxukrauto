import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, Wrench, X } from 'lucide-react';
import type { Product } from '../types';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (productId: string, variantId: string, quantity: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || '');
      setQuantity(1);
      setImgError(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const unitPrice = activeVariant ? activeVariant.price : product.basePrice;
  const unitMaxPrice = activeVariant
    ? activeVariant.maxPrice ?? activeVariant.price
    : product.maxBasePrice ?? product.basePrice;
  const hasRange = unitMaxPrice > unitPrice;
  const turnaround = activeVariant ? activeVariant.turnaround : product.turnaround;
  const totalPrice = unitPrice * quantity;
  const totalMaxPrice = unitMaxPrice * quantity;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 dark:bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white dark:border-slate-800 dark:bg-[#0D1424] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white/95 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:border-slate-700 dark:bg-[#090E1A]/95 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Gallery */}
          <div className="lg:col-span-6 bg-[#EFECE6] dark:bg-[#090E1A] p-6 flex flex-col justify-between">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-100 dark:border-slate-800 dark:bg-slate-900">
              {!imgError && product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-200/70 dark:bg-slate-900 p-6 text-center text-zinc-600 dark:text-slate-400">
                  <Wrench className="h-8 w-8 text-zinc-500 dark:text-slate-400" />
                  <span className="text-sm font-medium">{product.name}</span>
                </div>
              )}
            </div>

            {product.specs.length > 0 && (
              <div className="mt-6 border-t border-zinc-300/70 dark:border-slate-800 pt-5">
                <h4 className="text-xs font-semibold tracking-wider text-zinc-500 dark:text-slate-400">
                  Included Specifications
                </h4>
                <ul className="mt-3 space-y-2">
                  {product.specs.map((spec, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-slate-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-slate-400 pr-10">
                <span className="font-medium text-zinc-700 dark:text-blue-400">{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{turnaround}</span>
                {activeVariant?.sku && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{activeVariant.sku}</span>
                  </>
                )}
              </div>

              <h2
                id="pdp-modal-title"
                className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance"
              >
                {product.name}
              </h2>

              <div className="mt-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold text-zinc-950 dark:text-white tabular-nums">
                    {hasRange
                      ? `Est. $${unitPrice.toFixed(0)} – $${unitMaxPrice.toFixed(0)}`
                      : `Est. $${unitPrice.toFixed(0)}`}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-slate-400">
                    {product.inStock ? 'Available for mobile dispatch' : 'Currently out of stock'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-slate-400">
                  Estimated range for typical vehicles · Exact final price confirmed after on-site diagnostics.
                </p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-slate-300">
                {product.fullDescription}
              </p>

              {/* Variants / Material Options */}
              {product.variants.length > 0 && (
                <div className="mt-6">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Select Configuration / Tier
                  </label>
                  <div className="mt-2.5 space-y-2">
                    {product.variants.map((variant) => {
                      const active = variant.id === activeVariant?.id;
                      const vMax = variant.maxPrice ?? variant.price;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-700 bg-blue-50/60 text-zinc-950 dark:border-blue-500 dark:bg-blue-950/40 dark:text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-[#10192D]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-zinc-900 dark:text-white">{variant.label}</div>
                            <div className="mt-0.5 text-xs text-zinc-500 dark:text-slate-400">{variant.turnaround}</div>
                          </div>
                          <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-white tabular-nums shrink-0">
                            {vMax > variant.price
                              ? `$${variant.price.toFixed(0)} – $${vMax.toFixed(0)}`
                              : `$${variant.price.toFixed(0)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 border-t border-zinc-200 dark:border-slate-800 pt-5">
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-lg border border-zinc-300 bg-white dark:border-slate-700 dark:bg-[#090E1A]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-medium text-zinc-900 dark:text-white tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => {
                    onAddToCart(product.id, activeVariant?.id || 'default', quantity);
                    onClose();
                  }}
                  className="flex-1 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:bg-zinc-300 dark:disabled:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  {product.inStock
                    ? hasRange
                      ? `Book Slot · Est. $${totalPrice.toFixed(0)}–$${totalMaxPrice.toFixed(0)}`
                      : `Book Slot · Est. $${totalPrice.toFixed(0)}`
                    : 'Currently Unavailable'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
