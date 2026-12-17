import { useCallback, useEffect, useState } from 'react';
import {
  CUSTOM_MATERIAL_TIERS,
  CUSTOM_SERVICE_OPTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_CONTENT,
} from './data/defaults';
import type { Product, SiteContent } from './types';
import { StorefrontPage } from './components/StorefrontPage';
import { AdminPanel } from './components/admin/AdminPanel';

const SECRET_ADMIN_PATH = '/admin';
const SECRET_ADMIN_HASH = '#dfethr87814751vxcv31t';

function checkIsAdminRoute(): boolean {
  return (
    window.location.pathname === SECRET_ADMIN_PATH &&
    window.location.hash === SECRET_ADMIN_HASH
  );
}

export type SiteTheme = 'dark' | 'light';

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [theme, setTheme] = useState<SiteTheme>(() => {
    try {
      const saved = window.localStorage.getItem('maxukrauto_theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    } catch {
      return 'dark';
    }
  });
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [calculatorServices, setCalculatorServices] = useState(
    CUSTOM_SERVICE_OPTIONS.map((s) => ({ id: s.id, label: s.label }))
  );
  const [calculatorTiers, setCalculatorTiers] = useState(
    CUSTOM_MATERIAL_TIERS.map((t) => ({ id: t.id, label: t.label }))
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('maxukrauto_theme', theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const data = await res.json();
      if (data.content) setContent(data.content as SiteContent);
      if (Array.isArray(data.products)) setProducts(data.products as Product[]);
      if (data.calculatorOptions?.services) {
        setCalculatorServices(data.calculatorOptions.services);
      }
      if (data.calculatorOptions?.tiers) {
        setCalculatorTiers(data.calculatorOptions.tiers);
      }
    } catch {
      // Keep starter defaults on transient offline load
    }
  }, []);

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(checkIsAdminRoute());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  if (isAdminRoute) {
    return (
      <AdminPanel
        onRefreshStorefront={loadStorefront}
        onNavigateHome={() => {
          window.history.pushState({}, '', '/');
          setIsAdminRoute(false);
        }}
      />
    );
  }

  return (
    <StorefrontPage
      content={content}
      products={products}
      calculatorServices={calculatorServices}
      calculatorTiers={calculatorTiers}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
