import React, { useEffect, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, Product, SiteContent } from '../types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  content: SiteContent;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  products,
  content,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('Exton, PA');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(content.paymentMethods[0] || 'Pay On-Site (Card or Cash)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    subtotal: number;
    deliveryFee: number;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (content.paymentMethods.length > 0 && !content.paymentMethods.includes(paymentMethod)) {
      setPaymentMethod(content.paymentMethods[0]);
    }
  }, [content.paymentMethods, paymentMethod]);

  if (!open) return null;

  const resolvedLines = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant =
        product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
      const unitPrice = variant ? variant.price : product.basePrice;
      const unitMaxPrice = variant
        ? variant.maxPrice ?? variant.price
        : product.maxBasePrice ?? product.basePrice;
      const variantLabel = variant ? variant.label : 'Standard';
      return {
        ...item,
        product,
        variantLabel,
        unitPrice,
        unitMaxPrice,
        lineTotal: unitPrice * item.quantity,
        lineMaxTotal: unitMaxPrice * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedLines.reduce((acc, l) => acc + l.lineTotal, 0);
  const maxSubtotal = resolvedLines.reduce((acc, l) => acc + l.lineMaxTotal, 0);
  const threshold = Number(content.freeShippingThreshold) || 0;
  const flatFee = Number(content.flatShippingFee) || 0;
  const freeQualified = threshold > 0 && subtotal >= threshold;
  const deliveryFee = resolvedLines.length === 0 ? 0 : freeQualified ? 0 : flatFee;
  const total = subtotal + deliveryFee;
  const maxTotal = maxSubtotal + deliveryFee;
  const hasRange = maxTotal > total;
  const remainingForFree = Math.max(0, threshold - subtotal);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerCity,
          customerAddress,
          paymentMethod,
          notes,
          items: resolvedLines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        return;
      }
      setConfirmedOrder(data);
      onClearCart();
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setNotes('');
    } catch {
      setError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 dark:bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white dark:bg-[#0D1424] dark:border-l dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-zinc-900 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
              Your Order & Dispatch Cart
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="py-8">
              <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <h3 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                  Order Confirmed
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-slate-300">
                Your order{' '}
                <span className="font-mono font-semibold text-zinc-950 dark:text-white">
                  {confirmedOrder.orderNumber}
                </span>{' '}
                has been logged. You can monitor live service progress anytime in the footer Order Tracker.
              </p>

              <div className="mt-6 rounded-xl border border-zinc-200 bg-[#F7F6F2] dark:border-slate-800 dark:bg-[#090E1A] p-5 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-slate-400">Items Subtotal</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-slate-100 tabular-nums">
                    ${confirmedOrder.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-slate-400">{content.shippingLabel}</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-slate-100 tabular-nums">
                    {confirmedOrder.deliveryFee === 0
                      ? 'Free'
                      : `$${confirmedOrder.deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-300 dark:border-slate-800 pt-2.5 text-base font-bold text-zinc-950 dark:text-white">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">${confirmedOrder.total.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="mt-6 w-full rounded-lg bg-zinc-900 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-3 text-sm font-semibold text-white cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          ) : resolvedLines.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-zinc-300 dark:text-slate-600" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-white">
                Your cart is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-zinc-500 dark:text-slate-400">
                Add a diagnostic package, brake kit, or electrical repair to schedule mobile service.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Free Dispatch Progress */}
              {threshold > 0 && (
                <div className="rounded-xl border border-zinc-200 bg-[#F7F6F2] dark:border-slate-800 dark:bg-[#090E1A] p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-slate-300">
                    <span>
                      {freeQualified
                        ? `Free ${content.shippingLabel} unlocked`
                        : `Add $${remainingForFree.toFixed(2)} more for free mobile dispatch`}
                    </span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-white">
                      ${subtotal.toFixed(0)} / ${threshold.toFixed(0)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-blue-700 dark:bg-blue-500 transition-transform"
                      style={{ width: `${Math.min(100, (subtotal / threshold) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Cart Items */}
              <ul className="divide-y divide-zinc-200 dark:divide-slate-800">
                {resolvedLines.map((line) => (
                  <li key={`${line.productId}-${line.variantId}`} className="py-4 flex gap-4">
                    <img
                      src={line.product.imageUrl}
                      alt={line.product.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-20 rounded-lg border border-zinc-200 dark:border-slate-800 object-cover shrink-0 bg-zinc-100 dark:bg-slate-900"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-zinc-900 dark:text-white leading-snug">
                            {line.product.name}
                          </h4>
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-slate-400">{line.variantLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(line.productId, line.variantId)}
                          aria-label={`Remove ${line.product.name}`}
                          className="text-zinc-400 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-400 cursor-pointer p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-zinc-200 dark:border-slate-700">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => onUpdateQty(line.productId, line.variantId, -1)}
                            className="px-2 py-1 text-zinc-600 hover:text-zinc-950 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2.5 font-mono text-xs font-medium text-zinc-900 dark:text-white tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => onUpdateQty(line.productId, line.variantId, 1)}
                            className="px-2 py-1 text-zinc-600 hover:text-zinc-950 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="font-mono text-sm font-semibold text-zinc-950 dark:text-white tabular-nums">
                          {line.lineMaxTotal > line.lineTotal
                            ? `Est. $${line.lineTotal.toFixed(0)}–$${line.lineMaxTotal.toFixed(0)}`
                            : `$${line.lineTotal.toFixed(0)}`}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Totals Summary */}
              <div className="rounded-xl border border-zinc-200 bg-[#F7F6F2] dark:border-slate-800 dark:bg-[#090E1A] p-4 space-y-2 text-sm">
                <div className="flex justify-between text-zinc-600 dark:text-slate-300">
                  <span>Estimated Subtotal</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-white tabular-nums">
                    {maxSubtotal > subtotal
                      ? `$${subtotal.toFixed(0)} – $${maxSubtotal.toFixed(0)}`
                      : `$${subtotal.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-slate-300">
                  <span>{content.shippingLabel}</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-white tabular-nums">
                    {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-300 dark:border-slate-800 pt-2 text-base font-bold text-zinc-950 dark:text-white">
                  <span>Estimated Range</span>
                  <span className="font-mono tabular-nums">
                    {hasRange
                      ? `$${total.toFixed(0)} – $${maxTotal.toFixed(0)}`
                      : `$${total.toFixed(2)}`}
                  </span>
                </div>
                <p className="pt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-slate-400">
                  {content.pricingRangeNote}
                </p>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleCheckout} className="space-y-3.5 border-t border-zinc-200 dark:border-slate-800 pt-5">
                <h3 className="font-display text-base font-bold text-zinc-950 dark:text-white">
                  Dispatch & Contact Details
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="chk-name" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Full Name *
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Phone Number *
                    </label>
                    <input
                      id="chk-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="484-555-0140"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="chk-city" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      City *
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      required
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      placeholder="Exton, PA"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-pay" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Payment Method *
                    </label>
                    <select
                      id="chk-pay"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:focus:border-blue-500 focus:outline-none"
                    >
                      {content.paymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Street Address / Vehicle Location *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Street address or parking lot location"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="chk-notes" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Vehicle Year/Make/Model & Notes
                  </label>
                  <textarea
                    id="chk-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. 2020 Subaru Outback · parked in driveway"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#090E1A] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/40 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition-colors disabled:bg-zinc-400 dark:disabled:bg-slate-700 cursor-pointer"
                >
                  {submitting ? 'Confirming Order…' : `Place Order · $${total.toFixed(2)}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
