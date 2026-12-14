# amazon-scraper-api-sdk

[![npm](https://img.shields.io/npm/v/amazon-scraper-api-sdk)](https://www.npmjs.com/package/amazon-scraper-api-sdk)
[![npm downloads](https://img.shields.io/npm/dm/amazon-scraper-api-sdk)](https://www.npmjs.com/package/amazon-scraper-api-sdk)
[![license](https://img.shields.io/npm/l/amazon-scraper-api-sdk)](./LICENSE)

Official Node.js / TypeScript SDK for **[Amazon Scraper API](https://www.amazonscraperapi.com/)**. Pay only for successful (2xx) responses: each successful request costs 5 credits and failed requests cost 0. Pricing starts at $0.90 / 1,000 requests (5,000 credits) on pay-as-you-go and drops to a flat **$0.50 / 1,000 requests (5,000 credits)** on Custom plans. The free tier is 1,000 requests (5,000 credits), one time, no card. Drop into any Node.js project to fetch structured Amazon product data, all sellers' offers, Best Sellers and New Releases charts, keyword searches, or queue async batches with webhook callbacks, for any delivery ZIP or postcode.

> **Full docs & endpoint reference:** https://amazonscraperapi.com/docs

## Benchmark (live production, 2026-04)

Measured on our own infrastructure against a 30-query mixed international set:

| Metric | Value |
|---|---|
| Median latency (product, US) | **~2.6 s** |
| P95 latency | **~6 s** |
| P99 latency | ~10.5 s |
| Price | **$0.50 / 1,000 requests (5,000 credits)** on Custom plans |
| Concurrent threads (entry paid plan) | **50** |
| Marketplaces supported | **20+** |
| Billing unit | per successful (2xx) request, 5 credits; failed requests cost 0 |

---

## Install

```bash
npm install amazon-scraper-api-sdk
```

Requires Node >= 18. ESM package (from CommonJS, use `await import('amazon-scraper-api-sdk')`). TypeScript types included.

## Quick start - single product

```typescript
import { AmazonScraperAPI } from 'amazon-scraper-api-sdk';

const asa = new AmazonScraperAPI(process.env.ASA_API_KEY!);

const product = await asa.product({ query: 'B09HN3Q81F', domain: 'com' });

console.log(product.title);
// "LEGEND COOKWARE 5-Ply Stainless Steel Cookware Set, 14-Piece..."
console.log(product.price, product.currency);
// 549.99 USD
console.log(product.rating, product.reviews_count);
// 4.5 865
```

### Example output (trimmed, ~55 fields in total)

```json
{
  "asin": "B09HN3Q81F",
  "title": "LEGEND COOKWARE 5-Ply Stainless Steel Cookware Set, 14-Piece...",
  "brand": "LEGEND COOKWARE",
  "price": 549.99,
  "price_strikethrough": null,
  "currency": "USD",
  "rating": 4.5,
  "reviews_count": 865,
  "stock": "In Stock",
  "is_prime": true,
  "images": ["https://m.media-amazon.com/images/I/71Q3a8JH5NL._AC_SY355_.jpg", "..."],
  "bullet_points": "5-PLY STAINLESS STEEL COOKWARE HEATS EVENLY - Five layers of steel...",
  "sales_rank": [
    { "ladder": [{ "name": "Kitchen & Dining", "url": null }], "rank": 36177 },
    { "ladder": [{ "name": "Kitchen Cookware Sets", "url": null }], "rank": 174 }
  ]
}
```

## Keyword search

```typescript
const results = await asa.search({
  query: 'wireless headphones',
  domain: 'co.uk',
  sort_by: 'avg_customer_review',
  start_page: 1, // one page per call; increment to paginate
});

for (const p of results.products) {
  // Sponsored cards have sponsored_position instead of organic_position.
  console.log(p.organic_position, p.asin, p.title, p.price, p.rating, p.reviews_count);
}
```

## All sellers' offers for an ASIN

`offers()` returns every seller's offer from Amazon's offer panel: price, shipping, condition, seller rating, FBA and the Buy Box winner. 10 offers per page, 5 credits per page returned.

```typescript
const o = await asa.offers({ query: 'B09HN3Q81F', domain: 'com', zip_code: '10001' });

console.log(o.total_offers, o.buybox?.seller_name, o.buybox?.price);
for (const offer of o.offers) {
  console.log(offer.position, offer.seller_name, offer.price, offer.shipping_price, offer.condition_code);
}

// Every page in one request (5 credits per page returned, capped by max_pages):
const all = await asa.offers({ query: 'B09HN3Q81F', all_pages: true, max_pages: 3, condition: 'new' });
console.log(all.pages_fetched, all.has_more);
```

Filters: `condition` (`new` | `used`), `prime_only`, `page` (1-based) or `all_pages` with `max_pages` (1-10).

## Best Sellers and New Releases

`bestsellers()` returns one chart page: 50 ranked products with ASIN, title, price, rating and reviews, plus the category's breadcrumbs and subcategory node ids. 5 credits per page; a partial page (`partial: true`) is free.

```typescript
const chart = await asa.bestsellers({ domain: 'com', category: 'electronics', page: 1 });
for (const item of chart.items) console.log(item.rank, item.asin, item.title, item.price);

// Hot New Releases, ranks 51-100:
const fresh = await asa.bestsellers({ domain: 'de', list: 'new_releases', category: 'ce-de', page: 2 });
```

`category` takes a browse node id (`281407`), a department slug (`electronics`), `slug/node`, or an Amazon chart URL. Omit it for the all-departments page.

### Category ids (free)

`bestsellerCategories()` returns departments and subcategories with their node ids. It costs 0 credits and is cached for 24 hours.

```typescript
const root = await asa.bestsellerCategories({ domain: 'com' });
console.log(root.subcategories.map((c) => c.slug)); // departments

const electronics = await asa.bestsellerCategories({ domain: 'com', category: 'electronics' });
console.log(electronics.subcategories.map((c) => [c.name, c.node]));
```

## Delivery location (ZIP code / postcode)

Pass `zip_code` to `product()`, `search()` or `offers()` to get price, Buy Box, stock and delivery dates as a shopper at that address sees them. No extra credits.

```typescript
const p = await asa.product({ query: 'B01N5IB20Q', domain: 'com', zip_code: '96813' });
console.log(p.delivery_location);
// { zip_code: '96813', city: 'HONOLULU', label: 'Deliver to Honolulu 96813', country_code: 'US', source: 'zip_code' }
```

Supported: `com` (ZIP), `co.uk` (postcode), `de` (PLZ), `fr` (product only), `it`, `es`, `ca`, `com.mx`, `com.br`, `co.jp`, `se`, `pl`, `in`, `sg`. Other marketplaces return 400. If Amazon will not render the requested location you get `502 location_unavailable` (not charged), never data for another address. See the [delivery location guide](https://amazonscraperapi.com/docs/guides/delivery-location).

## Async batch (up to 1,000 ASINs with webhook callback)

```typescript
const batch = await asa.createBatch({
  endpoint: 'amazon.product',
  items: [
    { query: 'B09HN3Q81F', domain: 'com' },
    { query: 'B000ALVUM6', domain: 'de', language: 'de_DE' },
    // ... up to 1,000 items
  ],
  webhook_url: 'https://your.server/webhooks/asa',
});

console.log('batch id:', batch.id);
// SAVE THIS. The webhook signing secret is returned only once:
console.log('webhook secret:', batch.webhook_signature_secret);

// Alternatively poll:
const status = await asa.getBatch(batch.id);
console.log(`${status.processed_count}/${status.total_count} processed`);
```

Batch `endpoint` can be `amazon.product`, `amazon.search`, `amazon.offers` or `amazon.bestsellers` (bestsellers items take `{ domain, list, category, page }` and no `query`).

## Verifying webhook signatures

Every webhook POST carries `X-ASA-Signature: sha256=<hmac-hex>` over the raw body (same pattern as Stripe / GitHub):

```typescript
import { verifyWebhookSignature } from 'amazon-scraper-api-sdk';

// Express / Fastify / Hono. Read the RAW body, not the parsed JSON.
app.post('/webhooks/asa', async (req, res) => {
  const signature = req.header('X-ASA-Signature');
  const rawBody = req.rawBody;
  const valid = await verifyWebhookSignature(signature, rawBody, process.env.WEBHOOK_SECRET!);
  if (!valid) return res.status(401).send('invalid signature');
  const { id, status, results } = req.body;
  // process results safely
});
```

## What the API solves for you

Building a production-grade Amazon scraper in-house is a 2-4 week engineering sprint plus permanent 10-20% maintenance overhead. This SDK wraps [Amazon Scraper API](https://www.amazonscraperapi.com/), which has already solved:

| Pain point | What we handle |
|---|---|
| **Amazon CAPTCHAs / robot pages** | Auto-detected, retried through a heavier proxy tier (datacenter, residential, premium). You never see them. |
| **Brittle CSS selectors** | Extractor library updates as Amazon changes layouts. Your code doesn't care. |
| **20+ marketplaces** | `amazon.de`, `.co.uk`, `.co.jp`, `.com.br`, and more. Marketplace-specific parsing (language, currency, layout) handled. Pass `domain: 'de'`, done. |
| **Country-matched residential IPs** | For non-US targets we auto-route through IPs in that country (`amazon.de` uses German residential). Override with `country: 'DE'`. |
| **Rotating proxies + anti-fingerprinting** | TLS fingerprints, headers, cookie handling. You never configure a proxy. |
| **Structured JSON output** | Title, price, rating, reviews, variants, seller, images, categories. All parsed, typed. No `BeautifulSoup` selectors. |
| **Batch/async jobs** | Submit 1,000 ASINs, get a webhook when done. |

**Time saved:** a greenfield Node.js Amazon scraper built to this feature set takes roughly 80 engineer-hours. This SDK is 10 minutes.

## Error handling

Every failed call throws an `AmazonScraperAPIError` with `status` (HTTP status), `code` (the API's error code, or `null`) and `body` (the parsed JSON body). The SDK does not retry on its own, so `switch` on `err.code` and decide:

```typescript
import { AmazonScraperAPIError } from 'amazon-scraper-api-sdk';

try {
  await asa.product({ query: 'B09HN3Q81F', domain: 'com' });
} catch (err) {
  if (!(err instanceof AmazonScraperAPIError)) throw err;
  if (err.code === 'INSUFFICIENT_CREDITS') {
    // top up
  } else if (err.code === 'RATE_LIMITED') {
    await sleep((err.body as any)?.error?.retry_after_ms ?? 1000);
  } else if (err.code === 'target_unreachable') {
    await sleep(60_000); // then retry once
  } else {
    throw err;
  }
}
```

| HTTP | `code` | When you see it | Recommended client action |
|---|---|---|---|
| 400 | `invalid_params` | Missing `query`, unsupported `domain`, invalid `sort_by` | Fix request, don't retry |
| 401 | `INVALID_API_KEY` | Missing, malformed, or revoked key | Verify `ASA_API_KEY` env; rotate if leaked |
| 402 | `INSUFFICIENT_CREDITS` | Credit balance empty | Top up; balance refreshed on renewal |
| 404 | `product_not_found` | ASIN delisted, malformed, or not on this marketplace | Don't retry; drop the ASIN |
| 404 | `category_not_found` | No Best Sellers chart for this category on this marketplace | Check the id with `bestsellerCategories()` |
| 429 | `RATE_LIMITED` | Over request-rate budget | Wait `error.retry_after_ms`, then retry |
| 429 | `CONCURRENCY_LIMIT` | Over plan's parallel-thread cap | Drop parallelism or upgrade plan. `X-Concurrency-Limit` + `X-Concurrency-Remaining` headers guide backoff |
| 502 | `target_unreachable` | Amazon blocked every internal retry (`last_block_reason` says why) | Retry after 60s or more. Not charged |
| 502 | `extraction_failed` | Amazon returned a page we can't parse | Retry later; report with `X-Request-Id` if it persists. Not charged |
| 502 | `location_unavailable` | Amazon did not accept the requested `zip_code` right now | Retry after 60s or more, or drop `zip_code`. Not charged |
| 503 | `SERVICE_OVERLOADED` | Global circuit breaker tripped | Honor `Retry-After: 60`. Rare; alerts us automatically |
| 500 | `INTERNAL_ERROR` | Our bug | Report with `X-Request-Id` |

The default request timeout is 120s (the API's own ceiling); override it with `new AmazonScraperAPI(key, { timeoutMs })`.

**Billing:** each successful request costs 5 credits and failed (non-2xx) requests cost 0, so $0.90 / 1,000 requests (5,000 credits) on pay-as-you-go. Offers cost 5 credits per page returned, a Best Sellers page costs 5 credits (partial pages are free), and the categories endpoint is free. The `X-Request-Id` header is returned on every response: paste it in any support ticket and we'll trace the request in under a minute.

## Endpoints

| Method | Endpoint | Cost |
|---|---|---|
| `product()` | `GET /api/v1/amazon/product` | 5 credits |
| `search()` | `GET /api/v1/amazon/search` | 5 credits per page |
| `offers()` | `GET /api/v1/amazon/offers` | 5 credits per page returned |
| `bestsellers()` | `GET /api/v1/amazon/bestsellers` | 5 credits per page; partial pages free |
| `bestsellerCategories()` | `GET /api/v1/amazon/bestsellers/categories` | free |
| `createBatch()` / `getBatch()` / `listBatches()` | `/api/v1/amazon/batch` | per item, as above |

## API reference (typed)

```typescript
class AmazonScraperAPI {
  constructor(apiKey: string, opts?: { baseUrl?: string; timeoutMs?: number; fetchImpl?: typeof fetch });

  product(params: {
    query: string;                            // ASIN or Amazon URL
    domain?: 'com' | 'co.uk' | 'de' | string; // 20 marketplaces
    language?: string;                        // 'en_US', 'de_DE', etc.
    add_html?: boolean;                       // include raw HTML in response
    country?: string;                         // residential IP country (ISO-2)
    zip_code?: string;                        // delivery location, e.g. '10001'
  }): Promise<any>;                           // product JSON, ~55 fields

  search(params: {
    query: string;
    domain?: AmazonDomain;
    sort_by?: 'best_match' | 'price_asc' | 'price_desc' | 'avg_customer_review' | 'newest';
    start_page?: number;                      // 1-based; one page per call
    pages?: number;                           // accepted but currently ignored
    zip_code?: string;                        // delivery location
  }): Promise<any>;                           // { page, products: [...] }

  offers(params: {
    query: string;                            // ASIN
    domain?: AmazonDomain;
    page?: number;                            // 1-based, 10 offers per page
    all_pages?: boolean;                      // every page, up to max_pages
    max_pages?: number;                       // 1-10, default 10
    condition?: 'new' | 'used';
    prime_only?: boolean;
    zip_code?: string;                        // delivery location
  }): Promise<AmazonOffersResponse>;

  bestsellers(params?: {
    domain?: AmazonDomain;
    list?: 'best_sellers' | 'new_releases';
    category?: string;                        // node id, slug, slug/node or chart URL
    page?: 1 | 2;                             // ranks 1-50 or 51-100
    country?: string;
  }): Promise<AmazonBestsellersResponse>;

  bestsellerCategories(params?: {
    domain?: AmazonDomain;
    list?: 'best_sellers' | 'new_releases';
    category?: string;
    country?: string;
  }): Promise<AmazonBestsellerCategoriesResponse>;

  createBatch(params: {
    endpoint: 'amazon.product' | 'amazon.search' | 'amazon.offers' | 'amazon.bestsellers';
    items: Array<Record<string, unknown>>;
    webhook_url?: string;
  }): Promise<BatchCreateResponse>;

  getBatch(id: string): Promise<BatchStatusResponse>;
}
```

## Get an API key

[app.amazonscraperapi.com](https://app.amazonscraperapi.com). **1,000 free requests (5,000 credits), one time, no credit card required.**

## Links

- **Website:** https://www.amazonscraperapi.com/
- **Docs:** https://amazonscraperapi.com/docs
- **Pricing:** https://amazonscraperapi.com/pricing
- **Support:** [info@amazonscraperapi.com](mailto:info@amazonscraperapi.com) (quote the `X-Request-Id` header for fastest debugging)
- **Python SDK:** [amazonscraperapi-sdk](https://pypi.org/project/amazonscraperapi-sdk/) · **Go SDK:** [github.com/ChocoData-com/amazon-scraper-api-sdk-go](https://github.com/ChocoData-com/amazon-scraper-api-sdk-go) · **CLI:** [amazon-scraper-api-cli](https://www.npmjs.com/package/amazon-scraper-api-cli) · **MCP server:** [amazon-scraper-api-mcp](https://www.npmjs.com/package/amazon-scraper-api-mcp)

## License

MIT
