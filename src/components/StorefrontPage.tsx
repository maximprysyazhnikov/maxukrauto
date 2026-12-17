import React, { useMemo, useState } from 'react';
import { ArrowRight, Instagram, Phone, Search, ShieldCheck } from 'lucide-react';
import type { CartItem, Product, SiteContent } from '../types';
import { formatInstagramHref, formatUsPhoneLabel, formatUsTelHref } from '../utils/contactLinks';
import { Navbar } from './Navbar';
import { AmbientCarBackground } from './AmbientCarBackground';
import { HeroBrandShowcase } from './HeroBrandShowcase';
import { ProductModal } from './ProductModal';
import { CustomCalculator } from './CustomCalculator';
import { CartDrawer } from './CartDrawer';
import { FooterAndTracker } from './FooterAndTracker';
import { FloatingContactWidget } from './FloatingContactWidget';

import type { SiteTheme } from '../App';

interface StorefrontPageProps {
  content: SiteContent;
  products: Product[];
  calculatorServices: { id: string; label: string }[];
  calculatorTiers: { id: string; label: string }[];
  theme: SiteTheme;
  onToggleTheme: () => void;
}

export const StorefrontPage: React.FC<StorefrontPageProps> = ({
  content,
  products,
  calculatorServices,
  calculatorTiers,
  theme,
  onToggleTheme,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [heroImgError, setHeroImgError] = useState<boolean>(false);
  const [heroVideoError, setHeroVideoError] = useState<boolean>(false);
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
    <div
      id="top"
      className="relative min-h-screen bg-[#F7F6F2] text-zinc-900 dark:bg-[#070B14] dark:text-slate-100 transition-colors"
    >
      <AmbientCarBackground theme={theme} />

      <div className="relative z-10">
        <Navbar
          content={content}
          cartCount={cartCount}
          onOpenCart={() => setCartOpen(true)}
          theme={theme}
          onToggleTheme={onToggleTheme}
        />

        <main>
        {/* 1. Hero Section (2-column items-stretch split; visual centerpiece first on portrait mobile, side-by-side in landscape) */}
        <section className="mx-auto max-w-[1280px] px-4 pt-3 pb-7 sm:px-6 sm:pt-8 sm:pb-10 lg:px-8 lg:pt-12 [@media(max-height:520px)]:pt-2 [@media(max-height:520px)]:pb-5">
          <div className="grid grid-cols-1 items-stretch gap-3.5 sm:gap-8 lg:grid-cols-12 [@media(max-height:520px)_and_(min-width:540px)]:grid-cols-12 [@media(max-height:520px)_and_(min-width:540px)]:gap-4">
            <div className="order-2 lg:order-1 lg:col-span-6 [@media(max-height:520px)_and_(min-width:540px)]:order-1 [@media(max-height:520px)_and_(min-width:540px)]:col-span-6 flex flex-col justify-center py-0.5 sm:py-2 [@media(max-height:520px)]:py-0">
              <div className="hidden sm:block [@media(max-height:520px)]:hidden text-xs font-medium text-zinc-500 dark:text-slate-400">
                <span>{content.footerCity}</span>
                <span aria-hidden="true"> · </span>
                <span>{content.footerPhone}</span>
                <span aria-hidden="true"> · </span>
                <span>{content.footerTagline}</span>
              </div>

              <h1 className="mt-0.5 sm:mt-4 [@media(max-height:520px)]:mt-0 font-display text-[25px] min-[400px]:text-[28px] sm:text-4xl lg:text-5xl [@media(max-height:520px)]:text-[22px] font-extrabold tracking-tight text-zinc-950 dark:text-white leading-[1.1] text-balance">
                {content.heroTitle}
              </h1>

              <p className="mt-2 sm:mt-5 [@media(max-height:520px)]:mt-1.5 max-w-xl text-[13px] sm:text-base lg:text-lg [@media(max-height:520px)]:text-xs leading-snug sm:leading-relaxed [@media(max-height:520px)]:leading-snug text-zinc-600 dark:text-slate-300 line-clamp-3 sm:line-clamp-none [@media(max-height:520px)]:line-clamp-2">
                {content.heroSubtitle}
              </p>

              <div className="mt-3.5 sm:mt-8 [@media(max-height:520px)]:mt-2.5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3 [@media(max-height:520px)]:flex [@media(max-height:520px)]:flex-wrap [@media(max-height:520px)]:gap-1.5">
                <a
                  href="#catalog"
                  className="order-1 col-span-2 sm:col-span-1 inline-flex min-h-[44px] [@media(max-height:520px)]:min-h-[36px] items-center justify-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-2.5 sm:py-3 [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:py-1.5 text-sm [@media(max-height:520px)]:text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>{content.heroPrimaryCta}</span>
                  <ArrowRight className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={formatUsTelHref(content.footerPhone)}
                  aria-label={`Call ${formatUsPhoneLabel(content.footerPhone)}`}
                  className="order-2 sm:order-3 inline-flex min-h-[44px] [@media(max-height:520px)]:min-h-[36px] items-center justify-center gap-1.5 sm:gap-2 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white px-3 sm:px-4 py-2.5 sm:py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 text-xs font-semibold sm:text-sm [@media(max-height:520px)]:text-xs transition-colors whitespace-nowrap"
                >
                  <Phone className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5 shrink-0 text-blue-400 dark:text-blue-700" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{formatUsPhoneLabel(content.footerPhone)}</span>
                </a>
                <a
                  href={formatInstagramHref(content.footerInstagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open Instagram ${content.footerInstagram}`}
                  className="order-3 sm:order-4 inline-flex min-h-[44px] [@media(max-height:520px)]:min-h-[36px] items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 hover:bg-zinc-50 dark:border-slate-700 dark:bg-[#0D1424] dark:text-slate-100 dark:hover:border-blue-500 dark:hover:bg-[#131D33] px-3 sm:px-4 py-2.5 sm:py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 text-xs sm:text-sm [@media(max-height:520px)]:text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Instagram className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
                <a
                  href="#custom-calculator"
                  className="order-4 sm:order-2 col-span-2 sm:col-span-1 inline-flex min-h-[44px] [@media(max-height:520px)]:min-h-[36px] items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 hover:bg-zinc-50 dark:border-slate-700 dark:bg-[#0D1424] dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-[#131D33] px-5 py-2.5 sm:py-3 [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:py-1.5 text-sm [@media(max-height:520px)]:text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {content.heroSecondaryCta}
                </a>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6 [@media(max-height:520px)_and_(min-width:540px)]:order-2 [@media(max-height:520px)_and_(min-width:540px)]:col-span-6">
              {content.heroMediaMode === 'video' && content.heroVideoUrl && !heroVideoError ? (
                <div className="h-full min-h-[205px] sm:min-h-[340px] [@media(max-height:520px)]:min-h-[205px] overflow-hidden rounded-2xl border border-zinc-300 dark:border-slate-800 bg-[#0B111E]">
                  <video
                    src={content.heroVideoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() => setHeroVideoError(true)}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : content.heroMediaMode === 'image' && content.heroImage && !heroImgError ? (
                <div className="h-full min-h-[205px] sm:min-h-[340px] [@media(max-height:520px)]:min-h-[205px] overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-zinc-200 dark:bg-[#0B111E]">
                  <img
                    src={content.heroImage}
                    alt={`${content.brandName} mobile auto repair service van in ${content.footerCity}`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <HeroBrandShowcase
                  content={content}
                  theme={theme}
                  onSelectSpecialty={(category) => {
                    setSelectedCategory(category);
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              )}
            </div>
          </div>

          {/* 2. Four Key Advantages Strip (borderless & transparent over ambient background) */}
          <div className="mt-8 sm:mt-10 [@media(max-height:520px)]:mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-8 [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:gap-4">
            {content.advantages.map((adv, idx) => (
              <div key={idx} className="bg-transparent py-2 sm:py-3 [@media(max-height:520px)]:py-1">
                <div className="font-mono text-xs font-medium text-blue-700 dark:text-blue-400 tabular-nums">
                  0{idx + 1}
                </div>
                <h2 className="mt-2 [@media(max-height:520px)]:mt-1 font-display text-base font-bold text-zinc-950 dark:text-white">
                  {adv.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-slate-300">
                  {adv.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Catalog Section */}
        <section id="catalog" className="mx-auto max-w-[1280px] px-4 py-12 sm:py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance">
                {content.catalogTitle}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-slate-300">
                {content.catalogSubtitle}
              </p>
            </div>

            {/* Live Search */}
            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-slate-400"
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
                className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 dark:border-slate-700 dark:bg-[#0D1424] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="no-scrollbar mt-7 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-zinc-200 dark:border-slate-800 pb-4 sm:flex-wrap sm:overflow-visible">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-blue-600 dark:text-white'
                      : 'bg-transparent text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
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
              const variantMaxes = product.variants
                .map((v) => v.maxPrice ?? v.price)
                .filter((n) => Number.isFinite(n));
              const maxPrice =
                variantMaxes.length > 0
                  ? Math.max(...variantMaxes, product.maxBasePrice ?? 0)
                  : product.maxBasePrice ?? minPrice;
              const hasRange = maxPrice > minPrice;

              return (
                <article
                  key={product.id}
                  onClick={() => setActiveProduct(product)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white/92 hover:border-zinc-300 dark:border-slate-800 dark:bg-[#0D1424]/88 dark:hover:border-blue-500/60 backdrop-blur-[2px] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] dark:bg-[#090E1A]">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-slate-400">
                        <span className="font-medium text-zinc-700 dark:text-blue-400">{product.category}</span>
                        <span>{product.inStock ? product.turnaround : 'Out of Stock'}</span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold text-zinc-950 dark:text-white leading-snug">
                        {product.name}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-slate-300 line-clamp-2">
                        {product.shortDescription}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-zinc-100 dark:border-slate-800/90 pt-4">
                      <div>
                        <div className="font-mono text-base font-bold text-zinc-950 dark:text-white tabular-nums">
                          {hasRange
                            ? `Est. $${minPrice.toFixed(0)} – $${maxPrice.toFixed(0)}`
                            : `Est. $${minPrice.toFixed(0)}`}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                          Confirmed after diagnostics
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 group-hover:text-blue-800 dark:text-blue-400 dark:group-hover:text-blue-300 whitespace-nowrap">
                        <span>Configure</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Dedicated Custom Specification Card */}
            <article className="flex flex-col justify-between rounded-2xl border border-zinc-900 bg-zinc-950 dark:border-blue-500/40 dark:bg-gradient-to-br dark:from-[#0F1B35] dark:to-[#090F1E] p-7 text-white">
              <div>
                <div className="text-xs font-medium text-blue-400">
                  Bespoke Service · Any Make & Model
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-white text-balance">
                  {content.customCardTitle}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-300 dark:text-slate-300">
                  {content.customCardDescription}
                </p>
              </div>

              <div className="mt-8 border-t border-zinc-800 dark:border-slate-700/70 pt-5">
                <a
                  href="#custom-calculator"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>{content.customCardCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>

          {filteredProducts.length === 0 && (
            <div className="mt-8 rounded-2xl border border-zinc-200 bg-white dark:border-slate-800 dark:bg-[#0D1424] p-8 text-center">
              <p className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                No matching packages found
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-slate-400">
                Clear your search filter or use the Custom Job Estimator below for specialized repairs.
              </p>
            </div>
          )}
        </section>

        {/* 4. Approach (3 Steps) + Materials & Standards */}
        <section id="process" className="border-t border-zinc-200/80 bg-[#EFECE6]/48 dark:border-slate-800/80 dark:bg-[#0A101D]/62 py-14 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance">
                {content.processTitle}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-slate-300">
                {content.processSubtitle}
              </p>
            </div>

            {/* 3 Numbered Steps */}
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {content.processSteps.map((step, idx) => (
                <div key={idx} className="rounded-2xl border border-zinc-200 bg-white/92 dark:border-slate-800 dark:bg-[#0D1424]/88 backdrop-blur-[2px] p-7">
                  <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-white">{step.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-slate-300">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Materials & Warranty Standards */}
            <div className="mt-10 rounded-2xl border border-zinc-200 bg-white/92 dark:border-slate-800 dark:bg-[#0D1424]/88 backdrop-blur-[2px] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 dark:border-slate-800 pb-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                    {content.materialsTitle}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-slate-300">{content.materialsSubtitle}</p>
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{content.warrantyHeadline}</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {content.materialsList.map((mat, idx) => (
                  <div key={idx} className="border-b border-zinc-100 dark:border-slate-800/80 pb-3 sm:border-b-0 sm:pb-0">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-white">{mat.title}</div>
                    <div className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-slate-300">{mat.spec}</div>
                  </div>
                ))}
              </div>

              <p className="mt-6 border-t border-zinc-100 dark:border-slate-800 pt-4 text-xs leading-relaxed text-zinc-500 dark:text-slate-400">
                {content.warrantyDetails}
              </p>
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

        <FloatingContactWidget content={content} />
      </div>
    </div>
  );
};
