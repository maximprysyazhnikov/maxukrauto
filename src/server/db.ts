import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_PRODUCTS, DEFAULT_SITE_CONTENT } from '../data/defaults.ts';
import type {
  CustomQuoteRecord,
  CustomQuoteStatus,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  Product,
  ProductVariant,
  SiteContent,
} from '../types.ts';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'maxukrauto.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

export function initDb(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_secrets (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      base_price REAL NOT NULL,
      max_base_price REAL,
      turnaround TEXT NOT NULL,
      in_stock INTEGER NOT NULL DEFAULT 1,
      badge_text TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      image_url TEXT NOT NULL,
      variants_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_city TEXT NOT NULL,
      customer_address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      delivery_fee REAL NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      workshop_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_quotes (
      id TEXT PRIMARY KEY,
      quote_number TEXT UNIQUE NOT NULL,
      service_type TEXT NOT NULL,
      material_tier TEXT NOT NULL,
      vehicle_info TEXT NOT NULL DEFAULT '',
      dimension_width REAL NOT NULL,
      dimension_height REAL NOT NULL,
      distance_miles REAL NOT NULL,
      estimated_total REAL NOT NULL,
      parts_estimate REAL NOT NULL,
      labor_estimate REAL NOT NULL,
      dispatch_fee REAL NOT NULL,
      estimated_turnaround TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      customer_city TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      workshop_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS telegram_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      bot_token TEXT NOT NULL DEFAULT '',
      chat_id TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
  `);

  try {
    db.exec('ALTER TABLE products ADD COLUMN max_base_price REAL');
  } catch {
    // Column already exists
  }

  const productCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number };
  if (productCountRow.cnt === 0) {
    seedDefaultProducts();
  } else {
    // Ensure default starter items carry updated min-max range metadata if missing
    for (const def of DEFAULT_PRODUCTS) {
      const existing = db.prepare('SELECT max_base_price, variants_json FROM products WHERE id = ?').get(def.id) as
        | { max_base_price: number | null; variants_json: string }
        | undefined;
      if (existing && (existing.max_base_price == null || !existing.variants_json.includes('"maxPrice"'))) {
        db.prepare('UPDATE products SET max_base_price = ?, variants_json = ? WHERE id = ?').run(
          def.maxBasePrice ?? null,
          JSON.stringify(def.variants),
          def.id
        );
      }
    }
  }

  const contentRow = db.prepare("SELECT key FROM site_content WHERE key = 'main'").get();
  if (!contentRow) {
    saveSiteContent(DEFAULT_SITE_CONTENT);
  }

  const tgRow = db.prepare('SELECT id FROM telegram_config WHERE id = 1').get();
  if (!tgRow) {
    db.prepare(
      'INSERT INTO telegram_config (id, bot_token, chat_id, enabled, updated_at) VALUES (1, ?, ?, 0, ?)'
    ).run('', '', new Date().toISOString());
  }
}

export function getOrCreateSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const existing = db.prepare("SELECT value FROM app_secrets WHERE key = 'session_secret'").get() as
    | { value: string }
    | undefined;
  if (existing?.value) {
    return existing.value;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare("INSERT INTO app_secrets (key, value) VALUES ('session_secret', ?)").run(generated);
  return generated;
}

export function seedDefaultProducts(): void {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO products (
      id, slug, name, category, base_price, max_base_price, turnaround, in_stock, badge_text,
      short_description, full_description, specs_json, image_url, variants_json,
      sort_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const item of DEFAULT_PRODUCTS) {
    stmt.run(
      item.id,
      item.slug,
      item.name,
      item.category,
      item.basePrice,
      item.maxBasePrice ?? null,
      item.turnaround,
      item.inStock ? 1 : 0,
      item.badgeText,
      item.shortDescription,
      item.fullDescription,
      JSON.stringify(item.specs),
      item.imageUrl,
      JSON.stringify(item.variants),
      item.sortOrder,
      now
    );
  }
}

export function restoreDefaultProducts(): Product[] {
  db.prepare('DELETE FROM products').run();
  seedDefaultProducts();
  return getAllProducts();
}

function mapProductRow(row: Record<string, unknown>): Product {
  let specs: string[] = [];
  let variants: ProductVariant[] = [];
  try {
    specs = JSON.parse(String(row.specs_json || '[]')) as string[];
  } catch {
    specs = [];
  }
  try {
    variants = JSON.parse(String(row.variants_json || '[]')) as ProductVariant[];
  } catch {
    variants = [];
  }
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.category),
    basePrice: Number(row.base_price),
    maxBasePrice: row.max_base_price != null ? Number(row.max_base_price) : undefined,
    turnaround: String(row.turnaround),
    inStock: Boolean(row.in_stock),
    badgeText: String(row.badge_text || ''),
    shortDescription: String(row.short_description),
    fullDescription: String(row.full_description),
    specs,
    imageUrl: String(row.image_url),
    variants,
    sortOrder: Number(row.sort_order || 0),
    updatedAt: String(row.updated_at || ''),
  };
}

export function getAllProducts(): Product[] {
  const rows = db
    .prepare('SELECT * FROM products ORDER BY sort_order ASC, name ASC')
    .all() as Record<string, unknown>[];
  return rows.map(mapProductRow);
}

export function getProductById(id: string): Product | null {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapProductRow(row) : null;
}

export function upsertProduct(product: Omit<Product, 'updatedAt'>): Product {
  const now = new Date().toISOString();
  const existing = getProductById(product.id);
  if (existing) {
    db.prepare(`
      UPDATE products SET
        slug = ?, name = ?, category = ?, base_price = ?, max_base_price = ?, turnaround = ?,
        in_stock = ?, badge_text = ?, short_description = ?, full_description = ?,
        specs_json = ?, image_url = ?, variants_json = ?, sort_order = ?, updated_at = ?
      WHERE id = ?
    `).run(
      product.slug,
      product.name,
      product.category,
      product.basePrice,
      product.maxBasePrice ?? null,
      product.turnaround,
      product.inStock ? 1 : 0,
      product.badgeText,
      product.shortDescription,
      product.fullDescription,
      JSON.stringify(product.specs),
      product.imageUrl,
      JSON.stringify(product.variants),
      product.sortOrder,
      now,
      product.id
    );
  } else {
    db.prepare(`
      INSERT INTO products (
        id, slug, name, category, base_price, max_base_price, turnaround, in_stock, badge_text,
        short_description, full_description, specs_json, image_url, variants_json,
        sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      product.id,
      product.slug,
      product.name,
      product.category,
      product.basePrice,
      product.maxBasePrice ?? null,
      product.turnaround,
      product.inStock ? 1 : 0,
      product.badgeText,
      product.shortDescription,
      product.fullDescription,
      JSON.stringify(product.specs),
      product.imageUrl,
      JSON.stringify(product.variants),
      product.sortOrder,
      now
    );
  }
  return getProductById(product.id)!;
}

export function deleteProduct(id: string): boolean {
  const res = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function getSiteContent(): SiteContent {
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_SITE_CONTENT;
  try {
    const parsed = JSON.parse(row.value_json) as Partial<SiteContent>;
    return {
      ...DEFAULT_SITE_CONTENT,
      ...parsed,
      advantages:
        Array.isArray(parsed.advantages) && parsed.advantages.length === 4
          ? parsed.advantages
          : DEFAULT_SITE_CONTENT.advantages,
      processSteps:
        Array.isArray(parsed.processSteps) && parsed.processSteps.length === 3
          ? parsed.processSteps
          : DEFAULT_SITE_CONTENT.processSteps,
      materialsList:
        Array.isArray(parsed.materialsList) && parsed.materialsList.length > 0
          ? parsed.materialsList
          : DEFAULT_SITE_CONTENT.materialsList,
      paymentMethods:
        Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length > 0
          ? parsed.paymentMethods
          : DEFAULT_SITE_CONTENT.paymentMethods,
    };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveSiteContent(content: SiteContent): SiteContent {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO site_content (key, value_json, updated_at)
    VALUES ('main', ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(JSON.stringify(content), now);
  return getSiteContent();
}

export function resetSiteContent(): SiteContent {
  return saveSiteContent(DEFAULT_SITE_CONTENT);
}

function generateCode(prefix: string): string {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `${prefix}-${num}${suffix}`;
}

function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  let items: OrderItemRecord[] = [];
  try {
    items = JSON.parse(String(row.items_json || '[]')) as OrderItemRecord[];
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerCity: String(row.customer_city),
    customerAddress: String(row.customer_address),
    paymentMethod: String(row.payment_method),
    notes: String(row.notes || ''),
    items,
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    status: String(row.status) as OrderStatus,
    workshopNote: String(row.workshop_note || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createOrderRecord(input: {
  customerName: string;
  customerPhone: string;
  customerCity: string;
  customerAddress: string;
  paymentMethod: string;
  notes: string;
  items: OrderItemRecord[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}): OrderRecord {
  const id = crypto.randomUUID();
  let orderNumber = generateCode('MUA');
  while (db.prepare('SELECT id FROM orders WHERE order_number = ?').get(orderNumber)) {
    orderNumber = generateCode('MUA');
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO orders (
      id, order_number, customer_name, customer_phone, customer_city,
      customer_address, payment_method, notes, items_json,
      subtotal, delivery_fee, total, status, workshop_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', ?, ?)
  `).run(
    id,
    orderNumber,
    input.customerName,
    input.customerPhone,
    input.customerCity,
    input.customerAddress,
    input.paymentMethod,
    input.notes,
    JSON.stringify(input.items),
    input.subtotal,
    input.deliveryFee,
    input.total,
    now,
    now
  );
  return getOrderById(id)!;
}

export function getOrderById(id: string): OrderRecord | null {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapOrderRow(row) : null;
}

export function getOrderByNumberPublic(orderNumber: string): {
  orderNumber: string;
  status: OrderStatus;
  itemCount: number;
  total: number;
  workshopNote: string;
  createdAt: string;
  updatedAt: string;
} | null {
  const normalized = orderNumber.trim().toUpperCase();
  const row = db
    .prepare('SELECT order_number, status, items_json, total, workshop_note, created_at, updated_at FROM orders WHERE UPPER(order_number) = ?')
    .get(normalized) as Record<string, unknown> | undefined;
  if (!row) return null;
  let itemCount = 0;
  try {
    const items = JSON.parse(String(row.items_json || '[]')) as OrderItemRecord[];
    itemCount = items.reduce((acc, item) => acc + Number(item.quantity || 1), 0);
  } catch {
    itemCount = 0;
  }
  return {
    orderNumber: String(row.order_number),
    status: String(row.status) as OrderStatus,
    itemCount,
    total: Number(row.total),
    workshopNote: String(row.workshop_note || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listOrders(): OrderRecord[] {
  const rows = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapOrderRow);
}

export function updateOrder(
  id: string,
  updates: { status?: OrderStatus; workshopNote?: string }
): OrderRecord | null {
  const existing = getOrderById(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare('UPDATE orders SET status = ?, workshop_note = ?, updated_at = ? WHERE id = ?').run(
    updates.status ?? existing.status,
    updates.workshopNote ?? existing.workshopNote,
    now,
    id
  );
  return getOrderById(id);
}

export function deleteOrder(id: string): boolean {
  const res = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

function mapQuoteRow(row: Record<string, unknown>): CustomQuoteRecord {
  return {
    id: String(row.id),
    quoteNumber: String(row.quote_number),
    serviceType: String(row.service_type),
    materialTier: String(row.material_tier),
    vehicleInfo: String(row.vehicle_info || ''),
    dimensionWidth: Number(row.dimension_width),
    dimensionHeight: Number(row.dimension_height),
    distanceMiles: Number(row.distance_miles),
    estimatedTotal: Number(row.estimated_total),
    partsEstimate: Number(row.parts_estimate),
    laborEstimate: Number(row.labor_estimate),
    dispatchFee: Number(row.dispatch_fee),
    estimatedTurnaround: String(row.estimated_turnaround),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email || ''),
    customerCity: String(row.customer_city || ''),
    details: String(row.details || ''),
    status: String(row.status) as CustomQuoteStatus,
    workshopNote: String(row.workshop_note || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createCustomQuoteRecord(input: {
  serviceType: string;
  materialTier: string;
  vehicleInfo: string;
  dimensionWidth: number;
  dimensionHeight: number;
  distanceMiles: number;
  estimatedTotal: number;
  partsEstimate: number;
  laborEstimate: number;
  dispatchFee: number;
  estimatedTurnaround: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerCity: string;
  details: string;
}): CustomQuoteRecord {
  const id = crypto.randomUUID();
  let quoteNumber = generateCode('JOB');
  while (db.prepare('SELECT id FROM custom_quotes WHERE quote_number = ?').get(quoteNumber)) {
    quoteNumber = generateCode('JOB');
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO custom_quotes (
      id, quote_number, service_type, material_tier, vehicle_info,
      dimension_width, dimension_height, distance_miles,
      estimated_total, parts_estimate, labor_estimate, dispatch_fee, estimated_turnaround,
      customer_name, customer_phone, customer_email, customer_city, details,
      status, workshop_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)
  `).run(
    id,
    quoteNumber,
    input.serviceType,
    input.materialTier,
    input.vehicleInfo,
    input.dimensionWidth,
    input.dimensionHeight,
    input.distanceMiles,
    input.estimatedTotal,
    input.partsEstimate,
    input.laborEstimate,
    input.dispatchFee,
    input.estimatedTurnaround,
    input.customerName,
    input.customerPhone,
    input.customerEmail,
    input.customerCity,
    input.details,
    now,
    now
  );
  return getCustomQuoteById(id)!;
}

export function getCustomQuoteById(id: string): CustomQuoteRecord | null {
  const row = db.prepare('SELECT * FROM custom_quotes WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapQuoteRow(row) : null;
}

export function listCustomQuotes(): CustomQuoteRecord[] {
  const rows = db
    .prepare('SELECT * FROM custom_quotes ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapQuoteRow);
}

export function updateCustomQuote(
  id: string,
  updates: { status?: CustomQuoteStatus; workshopNote?: string }
): CustomQuoteRecord | null {
  const existing = getCustomQuoteById(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE custom_quotes SET status = ?, workshop_note = ?, updated_at = ? WHERE id = ?'
  ).run(updates.status ?? existing.status, updates.workshopNote ?? existing.workshopNote, now, id);
  return getCustomQuoteById(id);
}

export function deleteCustomQuote(id: string): boolean {
  const res = db.prepare('DELETE FROM custom_quotes WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function getTelegramConfigRow(): { botToken: string; chatId: string; enabled: boolean } {
  const row = db
    .prepare('SELECT bot_token, chat_id, enabled FROM telegram_config WHERE id = 1')
    .get() as { bot_token: string; chat_id: string; enabled: number } | undefined;
  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const envChat = process.env.TELEGRAM_CHAT_ID?.trim() || '';
  if (!row) {
    return {
      botToken: envToken,
      chatId: envChat,
      enabled: Boolean(envToken && envChat),
    };
  }
  const dbToken = String(row.bot_token || '');
  const dbChat = String(row.chat_id || '');
  return {
    botToken: dbToken || envToken,
    chatId: dbChat || envChat,
    enabled: Boolean(row.enabled) || (!dbToken && Boolean(envToken && envChat)),
  };
}

export function saveTelegramConfigRow(input: {
  botToken?: string;
  clearToken?: boolean;
  chatId: string;
  enabled: boolean;
}): { botToken: string; chatId: string; enabled: boolean } {
  const current = db
    .prepare('SELECT bot_token FROM telegram_config WHERE id = 1')
    .get() as { bot_token: string } | undefined;
  let nextToken = current?.bot_token || '';
  if (input.clearToken) {
    nextToken = '';
  } else if (typeof input.botToken === 'string' && input.botToken.trim().length > 0) {
    nextToken = input.botToken.trim();
  }
  db.prepare(
    'UPDATE telegram_config SET bot_token = ?, chat_id = ?, enabled = ?, updated_at = ? WHERE id = 1'
  ).run(nextToken, input.chatId.trim(), input.enabled ? 1 : 0, new Date().toISOString());
  return getTelegramConfigRow();
}

export function getAdminCount(): number {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM admins').get() as { cnt: number };
  return Number(row.cnt);
}

export function getAdminByUsername(
  username: string
): { id: string; username: string; password_hash: string } | null {
  const row = db
    .prepare('SELECT id, username, password_hash FROM admins WHERE username = ?')
    .get(username) as { id: string; username: string; password_hash: string } | undefined;
  return row || null;
}

export function getAdminById(id: string): { id: string; username: string; password_hash: string } | null {
  const row = db
    .prepare('SELECT id, username, password_hash FROM admins WHERE id = ?')
    .get(id) as { id: string; username: string; password_hash: string } | undefined;
  return row || null;
}

export function createInitialAdmin(username: string, passwordHash: string): { id: string; username: string } {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO admins (id, username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, username, passwordHash, now, now);
  return { id, username };
}

export function updateAdminCredentials(
  id: string,
  username: string,
  passwordHash: string
): { id: string; username: string } {
  const now = new Date().toISOString();
  db.prepare('UPDATE admins SET username = ?, password_hash = ?, updated_at = ? WHERE id = ?').run(
    username,
    passwordHash,
    now,
    id
  );
  return { id, username };
}
