/**
 * amazon-scraper-api-sdk - Node.js / TypeScript client for
 * https://amazonscraperapi.com
 *
 * Zero-config usage:
 *   import { AmazonScraperAPI } from 'amazon-scraper-api-sdk';
 *   const client = new AmazonScraperAPI(process.env.ASA_API_KEY);
 *   const product = await client.product({ query: 'B09HN3Q81F', domain: 'com' });
 */

export interface AmazonProductParams {
  query: string;
  domain?: AmazonDomain;
  language?: string;
  add_html?: boolean;
  /** Residential exit country, ISO-2 uppercase (e.g. 'DE'). Defaults to the marketplace's country. */
  country?: string;
  /**
   * Delivery location: price, Buy Box, stock and delivery dates as a shopper at
   * this postal code sees them. US ZIP (`10001`), UK postcode (`SW1A 1AA`),
   * DE PLZ (`10115`); also fr, it, es, ca, com.mx, com.br, co.jp, se, pl, in, sg.
   * Other marketplaces return 400. No extra credits.
   */
  zip_code?: string;
}

export interface AmazonSearchParams {
  query: string;
  domain?: AmazonDomain;
  sort_by?: 'best_match' | 'price_asc' | 'price_desc' | 'avg_customer_review' | 'newest';
  /** Results page to fetch (1-based). Use this to paginate. */
  start_page?: number;
  /** Accepted by the API but currently ignored: each call returns one page. Paginate with `start_page`. */
  pages?: number;
  /** Delivery location (see `AmazonProductParams.zip_code`). Not available for search on amazon.fr. */
  zip_code?: string;
}

/** GET /v1/amazon/offers: every seller's offer for one ASIN, 10 per page, 5 credits per page returned. */
export interface AmazonOffersParams {
  /** The 10-character ASIN. */
  query: string;
  domain?: AmazonDomain;
  /** Offers page (1-based, 10 offers per page). The Buy Box and `total_offers` come with page 1. Not combinable with `all_pages`. */
  page?: number;
  /** Fetch every page in one request, up to `max_pages`. 5 credits per page returned; 5 x `max_pages` is reserved first and the rest refunded. */
  all_pages?: boolean;
  /** Most pages `all_pages` fetches, 1-10 (default 10). Also caps the credits reserved. */
  max_pages?: number;
  /** Only offers in this condition (Amazon's own filter). */
  condition?: 'new' | 'used';
  /** Only Prime-eligible offers (Amazon's own filter). */
  prime_only?: boolean;
  /** Delivery location for offers, Buy Box, shipping and delivery dates (see `AmazonProductParams.zip_code`). */
  zip_code?: string;
}

export type BestsellerList = 'best_sellers' | 'new_releases';

/** GET /v1/amazon/bestsellers: one page (50 ranks) of a Best Sellers or New Releases chart. 5 credits per page; partial pages are free. */
export interface AmazonBestsellersParams {
  domain?: AmazonDomain;
  /** `best_sellers` (default) or `new_releases`. */
  list?: BestsellerList;
  /** Browse node id (`281407`), department slug (`electronics`), `slug/node`, or an Amazon chart URL. Omit for the all-departments page. */
  category?: string;
  /** `1` for ranks 1-50 (default), `2` for ranks 51-100. */
  page?: 1 | 2;
  /** Exit IP country, ISO-2 uppercase. Does not change the marketplace or currency. */
  country?: string;
}

/** GET /v1/amazon/bestsellers/categories: the category tree of a chart. Free, cached 24 h. */
export interface AmazonBestsellerCategoriesParams {
  domain?: AmazonDomain;
  list?: BestsellerList;
  /** Walk down the tree: pass a `node` (or `slug` when node is null) from a previous response. */
  category?: string;
  country?: string;
}

/** Where a response was rendered for. Present when a delivery location was applied. */
export interface DeliveryLocation {
  zip_code: string;
  city: string | null;
  label: string | null;
  country_code: string;
  source: 'zip_code' | 'default';
}

export interface AmazonOffer {
  /** 0 for the Buy Box offer, then 1, 2, ... in Amazon's order. */
  position: number;
  is_buybox_winner: boolean;
  condition: string | null;
  condition_code: 'new' | 'used' | 'refurbished' | 'collectible' | null;
  condition_note: string | null;
  price: number | null;
  currency: string | null;
  price_text: string | null;
  shipping_price: number | null;
  shipping_currency: string | null;
  shipping_text: string | null;
  delivery_date: string | null;
  fastest_delivery_date: string | null;
  ships_from: string | null;
  seller_name: string | null;
  seller_id: string | null;
  seller_url: string | null;
  is_amazon_seller: boolean;
  fulfilled_by_amazon: boolean | null;
  seller_rating: number | null;
  seller_positive_percent: number | null;
  seller_ratings_count: number | null;
  offer_listing_id: string | null;
  max_quantity: number | null;
}

export interface AmazonOffersResponse {
  asin: string;
  domain: string;
  url: string;
  product_title: string | null;
  total_offers: number | null;
  page: number;
  page_size: number;
  /** Pages in this response. Charged 5 credits per page. */
  pages_fetched: number;
  total_pages: number | null;
  has_more: boolean;
  failed_pages: number[];
  no_featured_offer: boolean;
  filters: { condition: 'new' | 'used' | null; prime_only: boolean };
  buybox: AmazonOffer | null;
  offers: AmazonOffer[];
  delivery_location: DeliveryLocation | null;
}

export interface BestsellerCategoryRef {
  name: string | null;
  slug: string | null;
  node: string | null;
  url: string;
}

export interface BestsellerItem {
  rank: number;
  asin: string;
  title: string | null;
  url: string;
  image: string | null;
  price: number | null;
  currency: string | null;
  rating: number | null;
  reviews_count: number | null;
  author: string | null;
  format: string | null;
  offers_count: number | null;
}

export interface AmazonBestsellerCategoriesResponse {
  domain: string;
  list: BestsellerList;
  category: BestsellerCategoryRef;
  breadcrumbs: BestsellerCategoryRef[];
  subcategories: BestsellerCategoryRef[];
}

export interface AmazonBestsellersResponse extends AmazonBestsellerCategoriesResponse {
  page: number;
  ranked_count: number;
  /** True when some ranks came back without details. A partial page is free (0 credits). */
  partial: boolean;
  missing_details: number[];
  items: BestsellerItem[];
}

export type AmazonDomain =
  | 'com' | 'co.uk' | 'de' | 'fr' | 'it' | 'es' | 'nl' | 'pl' | 'se' | 'ca'
  | 'com.mx' | 'com.br' | 'com.au' | 'co.jp' | 'sg' | 'in' | 'com.tr' | 'ae' | 'sa' | 'eg';

export interface BatchCreateParams {
  endpoint: 'amazon.product' | 'amazon.search' | 'amazon.offers' | 'amazon.bestsellers';
  items: Array<Record<string, unknown>>;
  webhook_url?: string;
}

export interface BatchCreateResponse {
  id: string;
  status: 'pending';
  total_count: number;
  created_at: string;
  webhook_signature_secret?: string;
  poll_url: string;
}

export interface BatchStatusResponse {
  id: string;
  status: 'pending' | 'running' | 'complete' | 'failed';
  endpoint: string;
  total_count: number;
  processed_count: number;
  success_count: number;
  failure_count: number;
  credits_charged: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  webhook_url: string | null;
  webhook_delivered_at: string | null;
  results: Array<{ input: unknown; status: 'ok' | 'error'; data?: unknown; error?: string }>;
}

export interface AmazonScraperAPIOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * The API returns two error shapes: `{ "error": "target_unreachable", ... }`
 * for scrape outcomes and `{ "error": { "code": "INVALID_API_KEY", ... } }`
 * for account and limit errors. Returns the code from either, or null.
 */
export function errorCode(body: unknown): string | null {
  const e = (body as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  if (e && typeof e === 'object' && typeof (e as { code?: unknown }).code === 'string') return (e as { code: string }).code;
  return null;
}

export class AmazonScraperAPIError extends Error {
  readonly status: number;
  readonly body: unknown;
  /** Error code from the response body, e.g. `target_unreachable` or `INSUFFICIENT_CREDITS`. */
  readonly code: string | null;
  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.status = status;
    this.body = body;
    this.code = errorCode(body);
    this.name = 'AmazonScraperAPIError';
  }
}

export class AmazonScraperAPI {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(apiKey: string, opts: AmazonScraperAPIOptions = {}) {
    if (!apiKey) throw new Error('AmazonScraperAPI: apiKey is required');
    this.apiKey = apiKey;
    this.baseUrl = (opts.baseUrl ?? 'https://api.amazonscraperapi.com').replace(/\/$/, '');
    this.fetchImpl = opts.fetchImpl ?? fetch;
    // 120s: the API's own ceiling. Slow but successful scrapes can take 70s+.
    this.timeoutMs = opts.timeoutMs ?? 120_000;
  }

  /** GET /v1/amazon/product */
  async product(params: AmazonProductParams): Promise<any> {
    return this.request('GET', '/api/v1/amazon/product', params as unknown as Record<string, unknown>);
  }

  /** GET /v1/amazon/search */
  async search(params: AmazonSearchParams): Promise<any> {
    return this.request('GET', '/api/v1/amazon/search', params as unknown as Record<string, unknown>);
  }

  /** GET /v1/amazon/offers - all sellers' offers for one ASIN (5 credits per page returned). */
  async offers(params: AmazonOffersParams): Promise<AmazonOffersResponse> {
    return this.request('GET', '/api/v1/amazon/offers', params as unknown as Record<string, unknown>);
  }

  /** GET /v1/amazon/bestsellers - one Best Sellers / New Releases chart page, 50 ranks (5 credits; partial pages free). */
  async bestsellers(params: AmazonBestsellersParams = {}): Promise<AmazonBestsellersResponse> {
    return this.request('GET', '/api/v1/amazon/bestsellers', params as unknown as Record<string, unknown>);
  }

  /** GET /v1/amazon/bestsellers/categories - departments and subcategory node ids (free, cached 24 h). */
  async bestsellerCategories(params: AmazonBestsellerCategoriesParams = {}): Promise<AmazonBestsellerCategoriesResponse> {
    return this.request('GET', '/api/v1/amazon/bestsellers/categories', params as unknown as Record<string, unknown>);
  }

  /** POST /v1/amazon/batch - create an async batch. */
  async createBatch(params: BatchCreateParams): Promise<BatchCreateResponse> {
    return this.request('POST', '/api/v1/amazon/batch', undefined, params);
  }

  /** GET /v1/amazon/batch/:id - fetch current batch status. */
  async getBatch(id: string): Promise<BatchStatusResponse> {
    return this.request('GET', `/api/v1/amazon/batch/${encodeURIComponent(id)}`);
  }

  /** GET /v1/amazon/batch - list your recent batches. */
  async listBatches(limit = 20): Promise<{ batches: any[] }> {
    return this.request('GET', '/api/v1/amazon/batch', { limit });
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    queryParams?: Record<string, unknown>,
    jsonBody?: unknown
  ): Promise<any> {
    const url = new URL(this.baseUrl + path);
    // Auth travels in the query string (?api_key=) - the documented approach.
    url.searchParams.set('api_key', this.apiKey);
    if (queryParams) {
      for (const [k, v] of Object.entries(queryParams)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
      }
    }
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url.toString(), {
        method,
        headers: {
          'User-Agent': 'amazon-scraper-api-sdk-node/0.2.0',
          ...(jsonBody ? { 'Content-Type': 'application/json' } : {}),
        },
        body: jsonBody ? JSON.stringify(jsonBody) : undefined,
        signal: ctrl.signal,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new AmazonScraperAPIError(res.status, body, `HTTP ${res.status}: ${errorCode(body) ?? 'request failed'}`);
      }
      return body;
    } finally {
      clearTimeout(to);
    }
  }
}

/** Helper: verify an inbound webhook signature from our batch endpoint. */
export async function verifyWebhookSignature(
  signatureHeader: string | null | undefined,
  rawBody: string | Buffer | Uint8Array,
  secret: string
): Promise<boolean> {
  if (!signatureHeader) return false;
  const crypto = await import('node:crypto');
  const bodyBuf = typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf-8') : Buffer.from(rawBody as Uint8Array);
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(bodyBuf).digest('hex');
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
