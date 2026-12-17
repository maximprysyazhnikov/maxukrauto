export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  maxPrice?: number;
  turnaround: string;
  sku?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  basePrice: number;
  maxBasePrice?: number;
  turnaround: string;
  inStock: boolean;
  badgeText: string;
  shortDescription: string;
  fullDescription: string;
  specs: string[];
  imageUrl: string;
  variants: ProductVariant[];
  sortOrder: number;
  updatedAt?: string;
}

export interface AdvantageFact {
  title: string;
  description: string;
}

export interface ProcessStep {
  title: string;
  description: string;
}

export interface MaterialStandard {
  title: string;
  spec: string;
}

export interface SiteContent {
  brandName: string;
  navCatalog: string;
  navProcess: string;
  navCalculator: string;
  navTrack: string;
  cartButtonLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroMediaMode?: 'showcase' | 'video' | 'image';
  heroVideoUrl?: string;
  heroImage: string;
  advantages: AdvantageFact[];
  catalogTitle: string;
  catalogSubtitle: string;
  customCardTitle: string;
  customCardDescription: string;
  customCardCta: string;
  processTitle: string;
  processSubtitle: string;
  processSteps: ProcessStep[];
  testimonialQuote: string;
  testimonialAuthor: string;
  testimonialRole: string;
  testimonialOutcome: string;
  materialsTitle: string;
  materialsSubtitle: string;
  warrantyHeadline: string;
  warrantyDetails: string;
  materialsList: MaterialStandard[];
  calculatorTitle: string;
  calculatorSubtitle: string;
  calculatorSubmitLabel: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  shippingLabel: string;
  paymentMethods: string[];
  footerCity: string;
  footerAddress: string;
  footerHours: string;
  footerPhone: string;
  footerEmail: string;
  footerInstagram: string;
  footerTagline: string;
  footerWarrantyNote: string;
  pricingRangeNote: string;
  trackerTitle: string;
  trackerSubtitle: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface OrderItemRecord {
  productId: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  turnaround: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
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
  status: OrderStatus;
  workshopNote: string;
  createdAt: string;
  updatedAt: string;
}

export type CustomQuoteStatus =
  | 'new'
  | 'quoted'
  | 'approved'
  | 'in_progress'
  | 'completed'
  | 'archived';

export interface CustomQuoteEstimate {
  partsEstimate: number;
  partsMinEstimate: number;
  partsMaxEstimate: number;
  laborEstimate: number;
  laborMinEstimate: number;
  laborMaxEstimate: number;
  dispatchFee: number;
  totalEstimate: number;
  totalMinEstimate: number;
  totalMaxEstimate: number;
  estimatedTurnaround: string;
}

export interface CustomQuoteRecord {
  id: string;
  quoteNumber: string;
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
  status: CustomQuoteStatus;
  workshopNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface TelegramConfigView {
  enabled: boolean;
  chatId: string;
  hasToken: boolean;
  maskedToken: string;
  envConfigured: boolean;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}
