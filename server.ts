import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import {
  calculateCustomEstimateServer,
  CUSTOM_MATERIAL_TIERS,
  CUSTOM_SERVICE_OPTIONS,
  DEFAULT_SITE_CONTENT,
} from './src/data/defaults.ts';
import {
  createCustomQuoteRecord,
  createOrderRecord,
  deleteCustomQuote,
  deleteOrder,
  deleteProduct,
  getAdminById,
  getAllProducts,
  getOrderByNumberPublic,
  getProductById,
  getSiteContent,
  initDb,
  listCustomQuotes,
  listOrders,
  resetSiteContent,
  restoreDefaultProducts,
  saveSiteContent,
  saveTelegramConfigRow,
  UPLOADS_DIR,
  updateAdminCredentials,
  updateCustomQuote,
  updateOrder,
  upsertProduct,
} from './src/server/db.ts';
import {
  attemptAdminLogin,
  attemptAdminSetup,
  checkLoginRateLimit,
  clearFailedLogins,
  getAuthStatus,
  hashPassword,
  hasEnvAdminOverride,
  recordFailedLogin,
  requireAdmin,
  signSessionToken,
  verifyPassword,
} from './src/server/auth.ts';
import type { AuthenticatedRequest } from './src/server/auth.ts';
import {
  getMaskedTelegramConfig,
  sendCustomQuoteTelegramAlert,
  sendOrderTelegramAlert,
  sendTelegramHtml,
} from './src/server/telegram.ts';
import type {
  CustomQuoteStatus,
  OrderItemRecord,
  OrderStatus,
  Product,
  ProductVariant,
  SiteContent,
} from './src/types.ts';

initDb();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Serve uploaded images safely from DATA_DIR/uploads
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Configure multer in-memory for strict magic-byte validation
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function detectImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

function detectVideoType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // MP4 / ISO Base Media: 'ftyp' at bytes 4..8
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { ext: '.mp4', mime: 'video/mp4' };
  }
  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { ext: '.webm', mime: 'video/webm' };
  }
  return null;
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function cleanString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

// Health check for Railway
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, status: 'healthy', timestamp: new Date().toISOString() });
});

// Public Storefront Data
app.get('/api/storefront', (_req: Request, res: Response) => {
  const content = getSiteContent();
  const products = getAllProducts();
  res.json({
    content,
    products,
    calculatorOptions: {
      services: CUSTOM_SERVICE_OPTIONS,
      tiers: CUSTOM_MATERIAL_TIERS,
    },
  });
});

// Server-side Custom Estimate Calculation
app.post('/api/custom-quote/estimate', (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const estimate = calculateCustomEstimateServer({
    serviceType: cleanString(body.serviceType, 80),
    materialTier: cleanString(body.materialTier, 80),
    dimensionWidth: Number(body.dimensionWidth),
    dimensionHeight: Number(body.dimensionHeight),
    distanceMiles: Number(body.distanceMiles),
  });
  res.json(estimate);
});

// Submit Custom Project Request
app.post('/api/custom-quotes', async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const customerName = cleanString(body.customerName, 120);
  const customerPhone = cleanString(body.customerPhone, 50);
  const customerEmail = cleanString(body.customerEmail, 120);
  const customerCity = cleanString(body.customerCity, 120);
  const vehicleInfo = cleanString(body.vehicleInfo, 160);
  const details = cleanString(body.details, 1500);
  const serviceTypeId = cleanString(body.serviceType, 80);
  const materialTierId = cleanString(body.materialTier, 80);

  if (customerName.length < 2 || customerPhone.length < 6) {
    res.status(400).json({ error: 'Please provide your name and a valid phone number.' });
    return;
  }

  const serviceObj =
    CUSTOM_SERVICE_OPTIONS.find((s) => s.id === serviceTypeId) ?? CUSTOM_SERVICE_OPTIONS[0];
  const tierObj =
    CUSTOM_MATERIAL_TIERS.find((t) => t.id === materialTierId) ?? CUSTOM_MATERIAL_TIERS[0];

  const dimensionWidth = Math.max(1, Math.min(10, Number(body.dimensionWidth) || 2));
  const dimensionHeight = Math.max(1, Math.min(16, Number(body.dimensionHeight) || 2));
  const distanceMiles = Math.max(0, Math.min(120, Number(body.distanceMiles) || 10));

  const estimate = calculateCustomEstimateServer({
    serviceType: serviceObj.id,
    materialTier: tierObj.id,
    dimensionWidth,
    dimensionHeight,
    distanceMiles,
  });

  const record = createCustomQuoteRecord({
    serviceType: serviceObj.label,
    materialTier: tierObj.label,
    vehicleInfo,
    dimensionWidth,
    dimensionHeight,
    distanceMiles,
    estimatedTotal: estimate.totalEstimate,
    partsEstimate: estimate.partsEstimate,
    laborEstimate: estimate.laborEstimate,
    dispatchFee: estimate.dispatchFee,
    estimatedTurnaround: estimate.estimatedTurnaround,
    customerName,
    customerPhone,
    customerEmail,
    customerCity,
    details,
  });

  void sendCustomQuoteTelegramAlert(record);

  res.status(201).json({
    quoteNumber: record.quoteNumber,
    estimatedTotal: record.estimatedTotal,
    totalMinEstimate: estimate.totalMinEstimate,
    totalMaxEstimate: estimate.totalMaxEstimate,
    estimatedTurnaround: record.estimatedTurnaround,
    partsEstimate: record.partsEstimate,
    laborEstimate: record.laborEstimate,
    dispatchFee: record.dispatchFee,
  });
});

// Create Order with strict server-side pricing
app.post('/api/orders', async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const customerName = cleanString(body.customerName, 120);
  const customerPhone = cleanString(body.customerPhone, 50);
  const customerCity = cleanString(body.customerCity, 120);
  const customerAddress = cleanString(body.customerAddress, 240);
  const paymentMethod = cleanString(body.paymentMethod, 120);
  const notes = cleanString(body.notes, 1000);
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (
    customerName.length < 2 ||
    customerPhone.length < 6 ||
    customerCity.length < 2 ||
    customerAddress.length < 4
  ) {
    res.status(400).json({ error: 'Please complete all required customer and address fields.' });
    return;
  }

  if (rawItems.length === 0 || rawItems.length > 40) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  const verifiedItems: OrderItemRecord[] = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const entry = raw as Record<string, unknown>;
    const productId = cleanString(entry.productId, 80);
    const variantId = cleanString(entry.variantId, 80);
    const quantity = Math.floor(Number(entry.quantity));

    if (!productId || !Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
      res.status(400).json({ error: 'Invalid cart item quantity.' });
      return;
    }

    const product = getProductById(productId);
    if (!product || !product.inStock) {
      res.status(400).json({ error: 'One or more selected items are currently unavailable.' });
      return;
    }

    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const unitPrice = Number(variant ? variant.price : product.basePrice);
    const variantLabel = variant ? variant.label : 'Standard';
    const turnaround = variant ? variant.turnaround : product.turnaround;
    const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
    subtotal += lineTotal;

    verifiedItems.push({
      productId: product.id,
      productName: product.name,
      variantId: variant ? variant.id : 'default',
      variantLabel,
      unitPrice,
      quantity,
      lineTotal,
      turnaround,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const content = getSiteContent();
  const threshold = Math.max(0, Number(content.freeShippingThreshold) || 0);
  const flatFee = Math.max(0, Number(content.flatShippingFee) || 0);
  const deliveryFee = threshold > 0 && subtotal >= threshold ? 0 : flatFee;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;

  const allowedPayment =
    content.paymentMethods.includes(paymentMethod)
      ? paymentMethod
      : content.paymentMethods[0] || 'Pay On-Site (Card or Cash)';

  const order = createOrderRecord({
    customerName,
    customerPhone,
    customerCity,
    customerAddress,
    paymentMethod: allowedPayment,
    notes,
    items: verifiedItems,
    subtotal,
    deliveryFee,
    total,
  });

  void sendOrderTelegramAlert(order);

  res.status(201).json({
    orderNumber: order.orderNumber,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    status: order.status,
    createdAt: order.createdAt,
  });
});

// Public Non-PII Order Tracker
app.get('/api/orders/track/:orderNumber', (req: Request, res: Response) => {
  const orderNumber = cleanString(req.params.orderNumber, 40);
  if (!orderNumber) {
    res.status(400).json({ error: 'Order number is required.' });
    return;
  }
  const tracked = getOrderByNumberPublic(orderNumber);
  if (!tracked) {
    res.status(404).json({ error: 'Order not found. Please check your order number.' });
    return;
  }
  res.json(tracked);
});

// ================= ADMIN AUTH =================

app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
  res.json(getAuthStatus());
});

app.post('/api/admin/auth/setup', (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const username = cleanString(body.username, 64);
  const password = typeof body.password === 'string' ? body.password : '';
  const result = attemptAdminSetup(username, password);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Setup failed' });
    return;
  }
  res.status(201).json({
    token: result.token,
    username: result.username,
    mode: 'db',
  });
});

app.post('/api/admin/auth/login', (req: Request, res: Response) => {
  const rate = checkLoginRateLimit(req);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: `Too many failed login attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const username = cleanString(body.username, 64);
  const password = typeof body.password === 'string' ? body.password : '';

  const result = attemptAdminLogin(username, password);
  if (!result.ok) {
    recordFailedLogin(req);
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  clearFailedLogins(req);
  res.json({
    token: result.token,
    username: result.username,
    mode: result.mode,
  });
});

app.get('/api/admin/auth/me', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    username: req.admin!.username,
    mode: req.admin!.mode,
    envManaged: hasEnvAdminOverride(),
  });
});

app.put('/api/admin/auth/credentials', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  if (req.admin!.mode === 'env' || hasEnvAdminOverride()) {
    res.status(400).json({
      error: 'Credentials are currently controlled by ADMIN_USERNAME / ADMIN_PASSWORD environment variables.',
    });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newUsername = cleanString(body.newUsername, 48);
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const admin = getAdminById(req.admin!.sub);
  if (!admin) {
    res.status(401).json({ error: 'Admin account not found.' });
    return;
  }
  if (!verifyPassword(currentPassword, admin.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const targetUsername = newUsername || admin.username;
  if (targetUsername.length < 3) {
    res.status(400).json({ error: 'Username must be at least 3 characters.' });
    return;
  }
  let nextHash = admin.password_hash;
  if (newPassword.length > 0) {
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }
    nextHash = hashPassword(newPassword);
  }

  const updated = updateAdminCredentials(admin.id, targetUsername, nextHash);
  const freshToken = signSessionToken({
    sub: updated.id,
    username: updated.username,
    mode: 'db',
  });
  res.json({ username: updated.username, token: freshToken });
});

// ================= ADMIN OVERVIEW =================

app.get('/api/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const orders = listOrders();
  const quotes = listCustomQuotes();
  const products = getAllProducts();

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const activeOrdersValue = activeOrders.reduce((acc, o) => acc + o.total, 0);
  const inProgressCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'in_progress'
  ).length;
  const openQuotesCount = quotes.filter(
    (q) => q.status === 'new' || q.status === 'quoted' || q.status === 'approved' || q.status === 'in_progress'
  ).length;
  const inStockCount = products.filter((p) => p.inStock).length;

  res.json({
    kpis: {
      activeOrdersValue: Math.round(activeOrdersValue * 100) / 100,
      ordersInProgress: inProgressCount,
      openCustomProjects: openQuotesCount,
      productsInStock: inStockCount,
      totalProducts: products.length,
    },
    recentOrders: orders.slice(0, 6),
    recentQuotes: quotes.slice(0, 6),
  });
});

// ================= ADMIN ORDERS =================

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
];

app.get('/api/admin/orders', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ orders: listOrders() });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = cleanString(req.params.id, 80);
  const body = req.body as Record<string, unknown>;
  const updates: { status?: OrderStatus; workshopNote?: string } = {};

  if (typeof body.status === 'string') {
    if (!VALID_ORDER_STATUSES.includes(body.status as OrderStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    updates.status = body.status as OrderStatus;
  }
  if (typeof body.workshopNote === 'string') {
    updates.workshopNote = body.workshopNote.trim().slice(0, 1000);
  }
  const updated = updateOrder(id, updates);
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: updated });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const ok = deleteOrder(cleanString(req.params.id, 80));
  if (!ok) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= ADMIN CUSTOM QUOTES =================

const VALID_QUOTE_STATUSES: CustomQuoteStatus[] = [
  'new',
  'quoted',
  'approved',
  'in_progress',
  'completed',
  'archived',
];

app.get('/api/admin/quotes', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ quotes: listCustomQuotes() });
});

app.patch('/api/admin/quotes/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = cleanString(req.params.id, 80);
  const body = req.body as Record<string, unknown>;
  const updates: { status?: CustomQuoteStatus; workshopNote?: string } = {};

  if (typeof body.status === 'string') {
    if (!VALID_QUOTE_STATUSES.includes(body.status as CustomQuoteStatus)) {
      res.status(400).json({ error: 'Invalid project status.' });
      return;
    }
    updates.status = body.status as CustomQuoteStatus;
  }
  if (typeof body.workshopNote === 'string') {
    updates.workshopNote = body.workshopNote.trim().slice(0, 1000);
  }
  const updated = updateCustomQuote(id, updates);
  if (!updated) {
    res.status(404).json({ error: 'Custom project not found.' });
    return;
  }
  res.json({ quote: updated });
});

app.delete('/api/admin/quotes/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const ok = deleteCustomQuote(cleanString(req.params.id, 80));
  if (!ok) {
    res.status(404).json({ error: 'Custom project not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= ADMIN PRODUCTS CRUD =================

function parseProductBody(body: Record<string, unknown>, existingId?: string): Omit<Product, 'updatedAt'> | string {
  const name = cleanString(body.name, 160);
  const category = cleanString(body.category, 80);
  const basePrice = Number(body.basePrice);
  const rawMaxBase = body.maxBasePrice != null && body.maxBasePrice !== '' ? Number(body.maxBasePrice) : undefined;
  const maxBasePrice = rawMaxBase != null && Number.isFinite(rawMaxBase) && rawMaxBase > basePrice ? Math.round(rawMaxBase * 100) / 100 : undefined;
  const turnaround = cleanString(body.turnaround, 120);
  const shortDescription = cleanString(body.shortDescription, 400);
  const fullDescription = cleanString(body.fullDescription, 2000);
  const badgeText = cleanString(body.badgeText, 60);
  const imageUrl = cleanString(body.imageUrl, 500);
  const inStock = Boolean(body.inStock ?? true);
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 10;

  if (name.length < 2 || category.length < 2 || !Number.isFinite(basePrice) || basePrice < 0) {
    return 'Product name, category, and valid price are required.';
  }
  if (!isSafeImageUrl(imageUrl)) {
    return 'Please upload or provide a valid image URL.';
  }

  const rawSpecs = Array.isArray(body.specs) ? body.specs : [];
  const specs = rawSpecs
    .map((s) => cleanString(s, 240))
    .filter((s) => s.length > 0)
    .slice(0, 12);

  const rawVariants = Array.isArray(body.variants) ? body.variants : [];
  const variants: ProductVariant[] = [];
  for (const v of rawVariants) {
    const obj = v as Record<string, unknown>;
    const label = cleanString(obj.label, 120);
    const price = Number(obj.price);
    const rawMax = obj.maxPrice != null && obj.maxPrice !== '' ? Number(obj.maxPrice) : undefined;
    const maxPrice = rawMax != null && Number.isFinite(rawMax) && rawMax > price ? Math.round(rawMax * 100) / 100 : undefined;
    if (!label || !Number.isFinite(price) || price < 0) continue;
    variants.push({
      id: cleanString(obj.id, 60) || `var-${crypto.randomBytes(4).toString('hex')}`,
      label,
      price: Math.round(price * 100) / 100,
      maxPrice,
      turnaround: cleanString(obj.turnaround, 100) || turnaround,
      sku: cleanString(obj.sku, 40),
    });
  }

  if (variants.length === 0) {
    variants.push({
      id: `var-${crypto.randomBytes(4).toString('hex')}`,
      label: 'Standard Package',
      price: Math.round(basePrice * 100) / 100,
      maxPrice: maxBasePrice,
      turnaround: turnaround || '1–2 days',
    });
  }

  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return {
    id: existingId || `prod-${crypto.randomBytes(6).toString('hex')}`,
    slug: cleanString(body.slug, 120) || slugBase || 'service-item',
    name,
    category,
    basePrice: Math.round(basePrice * 100) / 100,
    maxBasePrice,
    turnaround: turnaround || '1–2 days',
    inStock,
    badgeText,
    shortDescription: shortDescription || name,
    fullDescription: fullDescription || shortDescription || name,
    specs,
    imageUrl,
    variants,
    sortOrder,
  };
}

app.get('/api/admin/products', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ products: getAllProducts() });
});

app.post('/api/admin/products', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = parseProductBody(req.body as Record<string, unknown>);
  if (typeof parsed === 'string') {
    res.status(400).json({ error: parsed });
    return;
  }
  const saved = upsertProduct(parsed);
  res.status(201).json({ product: saved });
});

app.put('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = cleanString(req.params.id, 80);
  const existing = getProductById(id);
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const parsed = parseProductBody(req.body as Record<string, unknown>, id);
  if (typeof parsed === 'string') {
    res.status(400).json({ error: parsed });
    return;
  }
  const saved = upsertProduct(parsed);
  res.json({ product: saved });
});

app.delete('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const ok = deleteProduct(cleanString(req.params.id, 80));
  if (!ok) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post(
  '/api/admin/products/restore-defaults',
  requireAdmin,
  (_req: AuthenticatedRequest, res: Response) => {
    const products = restoreDefaultProducts();
    res.json({ products });
  }
);

// ================= ADMIN IMAGE UPLOAD =================

app.post(
  '/api/admin/upload',
  requireAdmin,
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Upload failed';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file provided.' });
      return;
    }
    const detected = detectImageType(file.buffer);
    if (!detected) {
      res.status(400).json({ error: 'Only valid JPG, PNG, or WebP images up to 5 MB are allowed.' });
      return;
    }
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
    const destPath = path.resolve(UPLOADS_DIR, filename);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(destPath, file.buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  }
);

app.post(
  '/api/admin/upload-video',
  requireAdmin,
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    videoUpload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Video upload failed';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No video file provided.' });
      return;
    }
    const detected = detectVideoType(file.buffer);
    if (!detected) {
      res.status(400).json({ error: 'Only valid MP4 or WebM videos up to 25 MB are allowed.' });
      return;
    }
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
    const destPath = path.resolve(UPLOADS_DIR, filename);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(destPath, file.buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  }
);

// ================= ADMIN CMS CONTENT =================

app.get('/api/admin/content', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ content: getSiteContent() });
});

app.put('/api/admin/content', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const body = (req.body as { content?: Partial<SiteContent> }).content ?? (req.body as Partial<SiteContent>);
  const current = getSiteContent();
  const nextHeroImg = cleanString(body.heroImage ?? current.heroImage, 500);
  if (!isSafeImageUrl(nextHeroImg)) {
    res.status(400).json({ error: 'Invalid hero image URL.' });
    return;
  }

  const nextHeroVideo = cleanString(body.heroVideoUrl ?? current.heroVideoUrl ?? '', 500);
  if (nextHeroVideo && !isSafeImageUrl(nextHeroVideo)) {
    res.status(400).json({ error: 'Invalid hero video URL.' });
    return;
  }

  const rawMode = body.heroMediaMode ?? current.heroMediaMode ?? 'showcase';
  const nextHeroMode: 'showcase' | 'video' | 'image' =
    rawMode === 'video' || rawMode === 'image' || rawMode === 'showcase' ? rawMode : 'showcase';

  const nextContent: SiteContent = {
    ...DEFAULT_SITE_CONTENT,
    ...current,
    ...body,
    heroMediaMode: nextHeroMode,
    heroVideoUrl: nextHeroVideo,
    heroImage: nextHeroImg,
    freeShippingThreshold: Math.max(0, Number(body.freeShippingThreshold ?? current.freeShippingThreshold) || 0),
    flatShippingFee: Math.max(0, Number(body.flatShippingFee ?? current.flatShippingFee) || 0),
    advantages:
      Array.isArray(body.advantages) && body.advantages.length === 4
        ? body.advantages.map((a) => ({
            title: cleanString(a.title, 120),
            description: cleanString(a.description, 320),
          }))
        : current.advantages,
    processSteps:
      Array.isArray(body.processSteps) && body.processSteps.length === 3
        ? body.processSteps.map((s) => ({
            title: cleanString(s.title, 120),
            description: cleanString(s.description, 400),
          }))
        : current.processSteps,
    materialsList:
      Array.isArray(body.materialsList) && body.materialsList.length > 0
        ? body.materialsList.slice(0, 8).map((m) => ({
            title: cleanString(m.title, 120),
            spec: cleanString(m.spec, 260),
          }))
        : current.materialsList,
    paymentMethods:
      Array.isArray(body.paymentMethods) && body.paymentMethods.length > 0
        ? body.paymentMethods.map((p) => cleanString(p, 120)).filter(Boolean)
        : current.paymentMethods,
  };

  const saved = saveSiteContent(nextContent);
  res.json({ content: saved });
});

app.post('/api/admin/content/reset', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const content = resetSiteContent();
  res.json({ content });
});

// ================= ADMIN TELEGRAM =================

app.get('/api/admin/telegram', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ telegram: getMaskedTelegramConfig() });
});

app.put('/api/admin/telegram', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const chatId = cleanString(body.chatId, 120);
  const botToken = typeof body.botToken === 'string' ? body.botToken.trim() : undefined;
  const clearToken = Boolean(body.clearToken);
  const enabled = Boolean(body.enabled);

  saveTelegramConfigRow({
    botToken,
    clearToken,
    chatId,
    enabled,
  });

  res.json({ telegram: getMaskedTelegramConfig() });
});

app.post('/api/admin/telegram/test', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const overrideToken = typeof body.botToken === 'string' && body.botToken.trim() ? body.botToken.trim() : undefined;
  const overrideChat = typeof body.chatId === 'string' && body.chatId.trim() ? body.chatId.trim() : undefined;

  const result = await sendTelegramHtml(
    `<b>MAXUKRAUTO Test Alert</b>\nTelegram integration is connected and ready to receive orders and custom repair quotes.`,
    overrideToken || overrideChat ? { botToken: overrideToken, chatId: overrideChat } : undefined
  );

  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Failed to send test message.' });
    return;
  }
  res.json({ ok: true });
});

// ================= SEO ROUTES =================

app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  const today = new Date().toISOString().split('T')[0];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url>\n` +
      `    <loc>${baseUrl}/</loc>\n` +
      `    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>1.0</priority>\n` +
      `  </url>\n` +
      `</urlset>\n`
  );
});

// ================= VITE / STATIC SERVING =================

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAXUKRAUTO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
