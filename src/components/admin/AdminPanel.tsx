import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  CustomQuoteRecord,
  CustomQuoteStatus,
  OrderRecord,
  OrderStatus,
  Product,
  SiteContent,
  TelegramConfigView,
} from '../../types';
import { AdminAuthScreen } from './AdminAuthScreen';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminCmsTab } from './AdminCmsTab';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'quotes'
  | 'products'
  | 'cms'
  | 'telegram'
  | 'credentials';

interface AdminPanelProps {
  onRefreshStorefront: () => Promise<void>;
  onNavigateHome: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
];

const QUOTE_STATUSES: CustomQuoteStatus[] = [
  'new',
  'quoted',
  'approved',
  'in_progress',
  'completed',
  'archived',
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onRefreshStorefront,
  onNavigateHome,
}) => {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    envConfigured: boolean;
  }>({ loading: true, needsSetup: false, envConfigured: false });

  const [tab, setTab] = useState<AdminTab>('overview');
  const [kpis, setKpis] = useState({
    activeOrdersValue: 0,
    ordersInProgress: 0,
    openCustomProjects: 0,
    productsInStock: 0,
    totalProducts: 0,
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [quotes, setQuotes] = useState<CustomQuoteRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [telegram, setTelegram] = useState<TelegramConfigView>({
    enabled: false,
    chatId: '',
    hasToken: false,
    maskedToken: '',
    envConfigured: false,
  });

  // Filters & drafts
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [quoteNoteDrafts, setQuoteNoteDrafts] = useState<Record<string, string>>({});

  // Telegram form state
  const [tgTokenInput, setTgTokenInput] = useState('');
  const [tgChatInput, setTgChatInput] = useState('');
  const [tgEnabled, setTgEnabled] = useState(false);
  const [tgMsg, setTgMsg] = useState('');
  const [tgErr, setTgErr] = useState('');

  // Credentials form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [credMsg, setCredMsg] = useState('');
  const [credErr, setCredErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/auth/status');
        const data = await res.json();
        setAuthStatus({
          loading: false,
          needsSetup: Boolean(data.needsSetup),
          envConfigured: Boolean(data.envConfigured),
        });
      } catch {
        setAuthStatus({ loading: false, needsSetup: false, envConfigured: false });
      }
    })();
  }, []);

  const loadAllAdminData = useCallback(
    async (authToken: string) => {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [ovRes, ordRes, qRes, prodRes, cmsRes, tgRes] = await Promise.all([
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/quotes', { headers }),
        fetch('/api/admin/products', { headers }),
        fetch('/api/admin/content', { headers }),
        fetch('/api/admin/telegram', { headers }),
      ]);

      if (ovRes.status === 401) {
        setToken(null);
        return;
      }

      if (ovRes.ok) {
        const ovData = await ovRes.json();
        setKpis(ovData.kpis);
      }
      if (ordRes.ok) {
        const oData = await ordRes.json();
        setOrders(oData.orders || []);
      }
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuotes(qData.quotes || []);
      }
      if (prodRes.ok) {
        const pData = await prodRes.json();
        setProducts(pData.products || []);
      }
      if (cmsRes.ok) {
        const cData = await cmsRes.json();
        setSiteContent(cData.content || null);
      }
      if (tgRes.ok) {
        const tData = await tgRes.json();
        setTelegram(tData.telegram);
        setTgChatInput(tData.telegram.chatId || '');
        setTgEnabled(Boolean(tData.telegram.enabled));
      }
    },
    []
  );

  useEffect(() => {
    if (token) {
      void loadAllAdminData(token);
      setNewUsername(username);
    }
  }, [token, username, loadAllAdminData]);

  const handleUpdateOrder = async (
    id: string,
    patch: { status?: OrderStatus; workshopNote?: string }
  ) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadAllAdminData(token);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadAllAdminData(token);
    }
  };

  const handleUpdateQuote = async (
    id: string,
    patch: { status?: CustomQuoteStatus; workshopNote?: string }
  ) => {
    if (!token) return;
    const res = await fetch(`/api/admin/quotes/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadAllAdminData(token);
    }
  };

  const handleDeleteQuote = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/quotes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadAllAdminData(token);
    }
  };

  const handleSaveTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setTgMsg('');
    setTgErr('');
    const res = await fetch('/api/admin/telegram', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        botToken: tgTokenInput,
        chatId: tgChatInput,
        enabled: tgEnabled,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setTgErr(data.error || 'Could not save Telegram settings.');
      return;
    }
    setTelegram(data.telegram);
    setTgTokenInput('');
    setTgMsg('Telegram settings saved.');
  };

  const handleTestTelegram = async () => {
    if (!token) return;
    setTgMsg('');
    setTgErr('');
    const res = await fetch('/api/admin/telegram/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        botToken: tgTokenInput || undefined,
        chatId: tgChatInput || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setTgErr(data.error || 'Test message failed.');
      return;
    }
    setTgMsg('Test notification delivered to Telegram.');
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCredMsg('');
    setCredErr('');
    const res = await fetch('/api/admin/auth/credentials', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword,
        newUsername,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCredErr(data.error || 'Could not update credentials.');
      return;
    }
    setToken(data.token);
    setUsername(data.username);
    setCurrentPassword('');
    setNewPassword('');
    setCredMsg('Administrator login and password updated.');
  };

  if (authStatus.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6F2] text-sm text-zinc-500">
        Loading workspace…
      </div>
    );
  }

  if (!token) {
    return (
      <AdminAuthScreen
        needsSetup={authStatus.needsSetup}
        envConfigured={authStatus.envConfigured}
        onAuthenticated={(nextToken, user) => {
          setToken(nextToken);
          setUsername(user);
        }}
        onBackToSite={onNavigateHome}
      />
    );
  }

  const filteredOrders = orders.filter((o) => {
    const statusOk = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    if (!statusOk) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      o.customerCity.toLowerCase().includes(q)
    );
  });

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="h-4 w-4" /> },
    { id: 'quotes', label: 'Custom Projects', icon: <Wrench className="h-4 w-4" /> },
    { id: 'products', label: 'Products & Pricing', icon: <Package className="h-4 w-4" /> },
    { id: 'cms', label: 'Site Content', icon: <FileText className="h-4 w-4" /> },
    { id: 'telegram', label: 'Telegram Bot', icon: <Bell className="h-4 w-4" /> },
    { id: 'credentials', label: 'Login & Password', icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen bg-[#F7F6F2] text-zinc-900">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-zinc-200 bg-white p-5 lg:flex">
        <div>
          <div className="border-b border-zinc-100 pb-4">
            <div className="font-display text-lg font-extrabold tracking-tight text-zinc-950">
              MAXUKRAUTO
            </div>
            <div className="mt-0.5 text-xs text-zinc-500">Workshop & Store Admin</div>
          </div>

          <nav className="mt-5 space-y-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-zinc-100 pt-4">
          <div className="px-2 text-xs text-zinc-500">
            Signed in as <span className="font-semibold text-zinc-800">{username}</span>
          </div>
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6 py-4">
          <div className="text-sm text-zinc-500">
            <span>Admin</span>
            <span aria-hidden="true"> / </span>
            <span className="font-semibold text-zinc-900">
              {navItems.find((n) => n.id === tab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium"
            >
              {navItems.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-6 space-y-6">
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Active Orders Value</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
                    ${kpis.activeOrdersValue.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Orders In Progress</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
                    {kpis.ordersInProgress}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Open Custom Projects</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
                    {kpis.openCustomProjects}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Catalog Items In Stock</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
                    {kpis.productsInStock} / {kpis.totalProducts}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                    <h3 className="font-display text-base font-bold text-zinc-950">
                      Recent Store Orders
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Manage All
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">No orders placed yet.</p>
                  ) : (
                    <ul className="divide-y divide-zinc-100">
                      {orders.slice(0, 5).map((o) => (
                        <li key={o.id} className="flex items-center justify-between py-3 text-sm">
                          <div>
                            <div className="font-mono font-semibold text-zinc-900">
                              {o.orderNumber}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {o.customerName} · {o.customerCity}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono font-semibold tabular-nums text-zinc-900">
                              ${o.total.toFixed(2)}
                            </div>
                            <div className="text-xs text-zinc-500">{o.status}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                    <h3 className="font-display text-base font-bold text-zinc-950">
                      Recent Custom Repair Requests
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('quotes')}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Manage All
                    </button>
                  </div>
                  {quotes.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                      No custom project inquiries yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-zinc-100">
                      {quotes.slice(0, 5).map((q) => (
                        <li key={q.id} className="flex items-center justify-between py-3 text-sm">
                          <div>
                            <div className="font-mono font-semibold text-zinc-900">
                              {q.quoteNumber}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {q.customerName} · {q.vehicleInfo || q.serviceType}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono font-semibold tabular-nums text-zinc-900">
                              ${q.estimatedTotal.toFixed(0)}
                            </div>
                            <div className="text-xs text-zinc-500">{q.status}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  placeholder="Search order #, name, phone, city…"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full max-w-xs rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(['all', ...ORDER_STATUSES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-zinc-900 text-white'
                          : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      {st === 'all' ? 'All' : st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                  No orders match your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((order) => {
                    const draftNote = noteDrafts[order.id] ?? order.workshopNote;
                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-3">
                          <div>
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-base font-bold text-zinc-950">
                                {order.orderNumber}
                              </span>
                              <span className="text-xs text-zinc-500">
                                {new Date(order.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <div className="mt-1 text-sm text-zinc-700">
                              <span className="font-semibold">{order.customerName}</span> ·{' '}
                              <span className="font-mono">{order.customerPhone}</span> ·{' '}
                              {order.customerCity}, {order.customerAddress}
                            </div>
                            <div className="mt-0.5 text-xs text-zinc-500">
                              Payment: {order.paymentMethod}
                              {order.notes ? ` · Client note: ${order.notes}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                              ${order.total.toFixed(2)}
                            </span>
                            <select
                              value={order.status}
                              onChange={(e) =>
                                handleUpdateOrder(order.id, {
                                  status: e.target.value as OrderStatus,
                                })
                              }
                              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order.id)}
                              aria-label="Delete order"
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <ul className="space-y-1 text-xs text-zinc-600">
                          {order.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>
                                {it.productName} ({it.variantLabel}) × {it.quantity}
                              </span>
                              <span className="font-mono tabular-nums">
                                ${it.lineTotal.toFixed(2)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center pt-1">
                          <input
                            type="text"
                            placeholder="Workshop / dispatch status note (visible on public order tracker)..."
                            value={draftNote}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrder(order.id, { workshopNote: draftNote })
                            }
                            className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. CUSTOM PROJECTS */}
          {tab === 'quotes' && (
            <div className="space-y-3">
              {quotes.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                  No custom repair requests yet.
                </div>
              ) : (
                quotes.map((q) => {
                  const draftNote = quoteNoteDrafts[q.id] ?? q.workshopNote;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-3">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-base font-bold text-zinc-950">
                              {q.quoteNumber}
                            </span>
                            <span className="text-xs text-zinc-500">
                              {new Date(q.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="mt-1 text-sm text-zinc-800">
                            <span className="font-semibold">{q.customerName}</span> ·{' '}
                            <span className="font-mono">{q.customerPhone}</span>
                            {q.customerEmail ? ` · ${q.customerEmail}` : ''}
                            {q.customerCity ? ` · ${q.customerCity}` : ''}
                          </div>
                          <div className="mt-1 text-xs text-zinc-600">
                            Vehicle: <strong>{q.vehicleInfo || 'Not specified'}</strong> ·{' '}
                            {q.serviceType} · {q.materialTier}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-zinc-500 tabular-nums">
                            Scope: {q.dimensionWidth} units · {q.dimensionHeight} hrs ·{' '}
                            {q.distanceMiles} mi · Turnaround: {q.estimatedTurnaround}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                            ${q.estimatedTotal.toFixed(0)}
                          </span>
                          <select
                            value={q.status}
                            onChange={(e) =>
                              handleUpdateQuote(q.id, {
                                status: e.target.value as CustomQuoteStatus,
                              })
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {QUOTE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuote(q.id)}
                            aria-label="Delete project"
                            className="rounded-lg border border-zinc-200 p-2 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {q.details && (
                        <p className="text-xs leading-relaxed text-zinc-700">{q.details}</p>
                      )}

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center pt-1">
                        <input
                          type="text"
                          placeholder="Internal workshop note..."
                          value={draftNote}
                          onChange={(e) =>
                            setQuoteNoteDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateQuote(q.id, { workshopNote: draftNote })
                          }
                          className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 4. PRODUCTS CRUD */}
          {tab === 'products' && (
            <AdminProductsTab
              token={token}
              products={products}
              onRefresh={async () => {
                await loadAllAdminData(token);
                await onRefreshStorefront();
              }}
            />
          )}

          {/* 5. SITE CONTENT CMS */}
          {tab === 'cms' && siteContent && (
            <AdminCmsTab
              token={token}
              initialContent={siteContent}
              onRefresh={async () => {
                await loadAllAdminData(token);
                await onRefreshStorefront();
              }}
            />
          )}

          {/* 6. TELEGRAM BOT */}
          {tab === 'telegram' && (
            <form
              onSubmit={handleSaveTelegram}
              className="max-w-xl rounded-xl border border-zinc-200 bg-white p-6 space-y-5"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Telegram Order & Quote Alerts
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Saved bot tokens are masked after submission and never re-exposed to the browser.
                </p>
              </div>

              {telegram.hasToken && (
                <div className="rounded-lg border border-zinc-200 bg-[#F7F6F2] px-3.5 py-2 text-xs text-zinc-700">
                  Saved Bot Token:{' '}
                  <span className="font-mono font-semibold text-zinc-950">
                    {telegram.maskedToken}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Bot Token {telegram.hasToken ? '(leave blank to keep current)' : ''}
                </label>
                <input
                  type="password"
                  value={tgTokenInput}
                  onChange={(e) => setTgTokenInput(e.target.value)}
                  placeholder="123456789:ABCdefGHIjklMNO..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">Chat ID</label>
                <input
                  type="text"
                  value={tgChatInput}
                  onChange={(e) => setTgChatInput(e.target.value)}
                  placeholder="-1001234567890 or 123456789"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tgEnabled}
                  onChange={(e) => setTgEnabled(e.target.checked)}
                  className="h-4 w-4 accent-blue-700"
                />
                <span>Enable instant Telegram notifications</span>
              </label>

              {tgMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
                  {tgMsg}
                </div>
              )}
              {tgErr && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {tgErr}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Save Telegram Settings
                </button>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Send Test Message
                </button>
              </div>
            </form>
          )}

          {/* 7. CREDENTIALS */}
          {tab === 'credentials' && (
            <form
              onSubmit={handleUpdateCredentials}
              className="max-w-md rounded-xl border border-zinc-200 bg-white p-6 space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Admin Login & Password
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Verify your current password before updating login credentials.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">Username *</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  New Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              {credMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
                  {credMsg}
                </div>
              )}
              {credErr && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {credErr}
                </div>
              )}

              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Update Credentials
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
