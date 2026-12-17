import { getTelegramConfigRow } from './db.ts';
import type { CustomQuoteRecord, OrderRecord, TelegramConfigView } from '../types.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function maskBotToken(token: string): string {
  if (!token) return '';
  if (token.length <= 10) return '••••••••';
  const colonIdx = token.indexOf(':');
  if (colonIdx > 0 && colonIdx < token.length - 6) {
    return `${token.slice(0, colonIdx + 4)}••••${token.slice(-4)}`;
  }
  return `${token.slice(0, 4)}••••${token.slice(-4)}`;
}

export function getMaskedTelegramConfig(): TelegramConfigView {
  const cfg = getTelegramConfigRow();
  const envConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()
  );
  return {
    enabled: cfg.enabled,
    chatId: cfg.chatId,
    hasToken: cfg.botToken.length > 0,
    maskedToken: maskBotToken(cfg.botToken),
    envConfigured,
  };
}

export async function sendTelegramHtml(
  html: string,
  override?: { botToken?: string; chatId?: string }
): Promise<{ ok: boolean; error?: string }> {
  const cfg = getTelegramConfigRow();
  const token = override?.botToken?.trim() || cfg.botToken;
  const chatId = override?.chatId?.trim() || cfg.chatId;

  if (!override && !cfg.enabled) {
    return { ok: false, error: 'Telegram notifications are disabled' };
  }
  if (!token || !chatId) {
    return { ok: false, error: 'Bot Token or Chat ID is missing' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: html,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      return { ok: false, error: `Telegram HTTP ${response.status}: ${errBody.slice(0, 140)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function sendOrderTelegramAlert(order: OrderRecord): Promise<void> {
  const lines = order.items.map(
    (it) =>
      `• ${escapeHtml(it.productName)} (${escapeHtml(it.variantLabel)}) × ${it.quantity} — $${it.lineTotal.toFixed(2)}`
  );
  const msg = [
    `<b>NEW ORDER · ${escapeHtml(order.orderNumber)}</b>`,
    `Customer: ${escapeHtml(order.customerName)}`,
    `Phone: ${escapeHtml(order.customerPhone)}`,
    `Location: ${escapeHtml(order.customerCity)} — ${escapeHtml(order.customerAddress)}`,
    `Payment: ${escapeHtml(order.paymentMethod)}`,
    ``,
    `<b>Items:</b>`,
    ...lines,
    ``,
    `Subtotal: $${order.subtotal.toFixed(2)}`,
    `Dispatch/Delivery: $${order.deliveryFee.toFixed(2)}`,
    `<b>Total: $${order.total.toFixed(2)}</b>`,
    order.notes ? `Notes: ${escapeHtml(order.notes)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await sendTelegramHtml(msg);
  if (!res.ok) {
    console.warn('[Telegram] Order notification skipped/failed:', res.error);
  }
}

export async function sendCustomQuoteTelegramAlert(quote: CustomQuoteRecord): Promise<void> {
  const msg = [
    `<b>NEW CUSTOM JOB · ${escapeHtml(quote.quoteNumber)}</b>`,
    `Customer: ${escapeHtml(quote.customerName)}`,
    `Phone: ${escapeHtml(quote.customerPhone)}`,
    quote.customerEmail ? `Email: ${escapeHtml(quote.customerEmail)}` : '',
    quote.customerCity ? `City: ${escapeHtml(quote.customerCity)}` : '',
    `Vehicle: ${escapeHtml(quote.vehicleInfo || 'Not specified')}`,
    `Service: ${escapeHtml(quote.serviceType)} (${escapeHtml(quote.materialTier)})`,
    `Scope: ${quote.dimensionWidth} units · ${quote.dimensionHeight} hrs · ${quote.distanceMiles} mi`,
    `Est. Total: <b>$${quote.estimatedTotal.toFixed(2)}</b> (${escapeHtml(quote.estimatedTurnaround)})`,
    quote.details ? `Details: ${escapeHtml(quote.details)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await sendTelegramHtml(msg);
  if (!res.ok) {
    console.warn('[Telegram] Quote notification skipped/failed:', res.error);
  }
}
