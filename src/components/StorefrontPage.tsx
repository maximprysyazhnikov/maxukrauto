import React, { useMemo, useState } from 'react';
import { ArrowRight, Instagram, Phone, Search, ShieldCheck, Wrench } from 'lucide-react';
import type { CartItem, Product, SiteContent } from '../types';
import { formatInstagramHref, formatUsPhoneLabel, formatUsTelHref } from '../utils/contactLinks';
import { Navbar } from './Navbar';
import { ProductModal } from './ProductModal';
import { CustomCalculator } from './CustomCalculator';
import { CartDrawer } from './CartDrawer';
import { FooterAndTracker } from './FooterAndTracker';

interface StorefrontPageProps {
  content: SiteContent;
  products: Product[];
  calculatorServices: { id: string; label: string }[];
  calculatorTiers: { id: string; label: string }[];
}

export const StorefrontPage: React.FC<StorefrontPageProps> = ({
  content,
  products,
  calculatorServices,
  calculatorTiers,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [heroImgError, setHeroImgError] = useState<boolean>(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('maxukrauto_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      window.localStorage.setItem('maxukrauto_cart', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleAddToCart = (productId: string, variantId: string, quantity: number) => {
    const existing = cart.find(
      (item) => item.productId === productId && item.variantId === variantId
    );
    if (existing) {
      persistCart(
        cart.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: Math.min(50, item.quantity + quantity) }
            : item
        )
      );
    } else {
      persistCart([...cart, { productId, variantId, quantity }]);
    }
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, variantId: string, delta: number) => {
    persistCart(
      cart
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, variantId: string) => {
    persistCart(
      cart.filter((item) => !(item.productId === productId && item.variantId === variantId))
    );
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div id="top" className="min-h-screen bg-[#F7F6F2] text-zinc-900">
      <Navbar content={content} cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />

      <main>
        {/* 1. Hero Section (2-column items-stretch split) */}
        <section className="mx-auto max-w-[1280px] px-4 pt-8 pb-10 sm:px-6 lg:px-8 lg:pt-12">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 flex flex-col justify-center py-2">
              <div className="text-xs font-medium text-zinc-500">
                <span>{content.footerCity}</span>
                <span aria-hidden="true"> · </span>
                <span>{content.footerPhone}</span>
                <span aria-hidden="true"> · </span>
                <span>{content.footerTagline}</span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl leading-[1.08] text-balance">
                {content.heroTitle}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
                {content.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                >
                  <span>{content.heroPrimaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#custom-calculator"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                >
                  {content.heroSecondaryCta}
                </a>
                <a
                  href={formatUsTelHref(content.footerPhone)}
                  aria-label={`Call ${formatUsPhoneLabel(content.footerPhone)}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-900 bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{formatUsPhoneLabel(content.footerPhone)}</span>
                </a>
                <a
                  href={formatInstagramHref(content.footerInstagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open Instagram ${content.footerInstagram}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                >
                  <Instagram className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200">
                {!heroImgError && content.heroImage ? (
                  <img
                    src={content.heroImage}
                    alt={`${content.brandName} mobile auto repair service van in ${content.footerCity}`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 bg-zinc-900 p-8 text-center text-white">
                    <Wrench className="h-10 w-10 text-blue-400" />
                    <span className="font-display text-xl font-bold">{content.brandName}</span>
                    <span className="text-sm text-zinc-300">{content.footerAddress}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. Four Key Advantages Strip */}
          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 sm:grid-cols-2 lg:grid-cols-4">
            {content.advantages.map((adv, idx) => (
              <div key={idx} className="bg-white p-6">
                <div className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                  0{idx + 1}
                </div>
                <h2 className="mt-2 font-display text-base font-bold text-zinc-950">{adv.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{adv.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Catalog Section */}
        <section id="catalog" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-950 text-balance">
                {content.catalogTitle}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-zinc-600">
                {content.catalogSubtitle}
              </p>
            </div>

            {/* Live Search */}
            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <label htmlFor="catalog-search" className="sr-only">
                Search services and parts
              </label>
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search brakes, starter, A/C…"
                className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-1.5 border-b border-zinc-200 pb-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'bg-transparent text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* 3-Column Product Grid + Dedicated Custom Job Card */}
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const minPrice =
                product.variants.length > 0
                  ? Math.min(...product.variants.map((v) => v.price))
                  : product.basePrice;
              return (
                <article
                  key={product.id}
                  onClick={() => setActiveProduct(product)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:border-zinc-300 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE6]">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                        <span className="font-medium text-zinc-700">{product.category}</span>
                        <span>{product.inStock ? product.turnaround : 'Out of Stock'}</span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold text-zinc-950 leading-snug">
                        {product.name}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-zinc-600 line-clamp-2">
                        {product.shortDescription}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                      <div>
                        <span className="text-xs text-zinc-500">From </span>
                        <span className="font-mono text-base font-bold text-zinc-950 tabular-nums">
                          ${minPrice.toFixed(0)}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 group-hover:text-blue-800 whitespace-nowrap">
                        <span>Configure</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Dedicated Custom Specification Card */}
            <article className="flex flex-col justify-between rounded-2xl border border-zinc-900 bg-zinc-950 p-7 text-white">
              <div>
                <div className="text-xs font-medium text-blue-400">
                  Bespoke Service · Any Make & Model
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-white text-balance">
                  {content.customCardTitle}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                  {content.customCardDescription}
                </p>
              </div>

              <div className="mt-8 border-t border-zinc-800 pt-5">
                <a
                  href="#custom-calculator"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-600 whitespace-nowrap"
                >
                  <span>{content.customCardCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>

          {filteredProducts.length === 0 && (
            <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-8 text-center">
              <p className="font-display text-base font-semibold text-zinc-900">
                No matching packages found
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Clear your search filter or use the Custom Job Estimator below for specialized repairs.
              </p>
            </div>
          )}
        </section>

        {/* 4. Approach (3 Steps) + Testimonial + Materials & Standards */}
        <section id="process" className="border-t border-zinc-200/80 bg-[#EFECE6]/55 py-16 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-950 text-balance">
                {content.processTitle}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-zinc-600">
                {content.processSubtitle}
              </p>
            </div>

            {/* 3 Numbered Steps */}
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {content.processSteps.map((step, idx) => (
                <div key={idx} className="rounded-2xl border border-zinc-200 bg-white p-7">
                  <h3 className="font-display text-lg font-bold text-zinc-950">{step.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Client Testimonial + Materials & Warranty Split */}
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-7 sm:p-8">
                <div>
                  <div className="text-xs font-medium text-zinc-500">Verified Local Client</div>
                  <blockquote className="mt-4 text-base leading-relaxed text-zinc-900">
                    “{content.testimonialQuote}”
                  </blockquote>
                </div>

                <div className="mt-6 border-t border-zinc-100 pt-5">
                  <div className="font-display text-sm font-bold text-zinc-950">
                    {content.testimonialAuthor}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500">{content.testimonialRole}</div>
                  <div className="mt-2 text-xs font-medium text-blue-700">
                    {content.testimonialOutcome}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-7 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-5">
                  <div>
                    <h3 className="font-display text-xl font-bold text-zinc-950">
                      {content.materialsTitle}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-600">{content.materialsSubtitle}</p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{content.warrantyHeadline}</span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {content.materialsList.map((mat, idx) => (
                    <div key={idx} className="border-b border-zinc-100 pb-3 sm:border-b-0 sm:pb-0">
                      <div className="text-sm font-semibold text-zinc-900">{mat.title}</div>
                      <div className="mt-1 text-xs leading-relaxed text-zinc-600">{mat.spec}</div>
                    </div>
                  ))}
                </div>

                <p className="mt-6 border-t border-zinc-100 pt-4 text-xs leading-relaxed text-zinc-500">
                  {content.warrantyDetails}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Custom Order / Job Calculator */}
        <CustomCalculator
          content={content}
          services={calculatorServices}
          tiers={calculatorTiers}
        />
      </main>

      {/* 6. Footer & Public Order Tracker */}
      <FooterAndTracker content={content} />

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        products={products}
        content={content}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => persistCart([])}
      />
    </div>
  );
};
