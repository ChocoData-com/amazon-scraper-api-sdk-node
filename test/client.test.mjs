// Unit tests against the built package (run `npm test`, which builds first).
// A fake fetch records each request, so no network or API key is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AmazonScraperAPI, AmazonScraperAPIError } from '../dist/index.js';

function fakeClient(status = 200, body = { ok: true }) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: new URL(url), init });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
  const client = new AmazonScraperAPI('asa_test_key', { fetchImpl, baseUrl: 'https://api.example.test' });
  return { client, calls };
}

test('product sends zip_code with the query and api_key', async () => {
  const { client, calls } = fakeClient();
  await client.product({ query: 'B09HN3Q81F', domain: 'com', zip_code: '10001' });
  const u = calls[0].url;
  assert.equal(u.pathname, '/api/v1/amazon/product');
  assert.equal(u.searchParams.get('api_key'), 'asa_test_key');
  assert.equal(u.searchParams.get('query'), 'B09HN3Q81F');
  assert.equal(u.searchParams.get('zip_code'), '10001');
});

test('search sends zip_code', async () => {
  const { client, calls } = fakeClient();
  await client.search({ query: 'usb c cable', domain: 'co.uk', zip_code: 'SW1A 1AA' });
  assert.equal(calls[0].url.pathname, '/api/v1/amazon/search');
  assert.equal(calls[0].url.searchParams.get('zip_code'), 'SW1A 1AA');
});

test('offers hits /offers with paging, filters and zip_code', async () => {
  const { client, calls } = fakeClient(200, { asin: 'B09HN3Q81F', offers: [], pages_fetched: 2 });
  const r = await client.offers({
    query: 'B09HN3Q81F',
    domain: 'de',
    all_pages: true,
    max_pages: 2,
    condition: 'new',
    prime_only: true,
    zip_code: '10115',
  });
  const q = calls[0].url.searchParams;
  assert.equal(calls[0].url.pathname, '/api/v1/amazon/offers');
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(q.get('query'), 'B09HN3Q81F');
  assert.equal(q.get('domain'), 'de');
  assert.equal(q.get('all_pages'), 'true');
  assert.equal(q.get('max_pages'), '2');
  assert.equal(q.get('condition'), 'new');
  assert.equal(q.get('prime_only'), 'true');
  assert.equal(q.get('zip_code'), '10115');
  assert.equal(r.pages_fetched, 2);
});

test('bestsellers hits /bestsellers with list, category and page', async () => {
  const { client, calls } = fakeClient();
  await client.bestsellers({ domain: 'com', list: 'new_releases', category: '281407', page: 2 });
  const q = calls[0].url.searchParams;
  assert.equal(calls[0].url.pathname, '/api/v1/amazon/bestsellers');
  assert.equal(q.get('list'), 'new_releases');
  assert.equal(q.get('category'), '281407');
  assert.equal(q.get('page'), '2');
});

test('bestsellers works with no params (all-departments page)', async () => {
  const { client, calls } = fakeClient();
  await client.bestsellers();
  assert.equal(calls[0].url.pathname, '/api/v1/amazon/bestsellers');
  assert.deepEqual([...calls[0].url.searchParams.keys()], ['api_key']);
});

test('bestsellerCategories hits /bestsellers/categories', async () => {
  const { client, calls } = fakeClient();
  await client.bestsellerCategories({ domain: 'de', category: 'ce-de' });
  assert.equal(calls[0].url.pathname, '/api/v1/amazon/bestsellers/categories');
  assert.equal(calls[0].url.searchParams.get('category'), 'ce-de');
});

test('undefined params are not sent', async () => {
  const { client, calls } = fakeClient();
  await client.offers({ query: 'B09HN3Q81F', zip_code: undefined });
  assert.equal(calls[0].url.searchParams.has('zip_code'), false);
});

test('non-2xx throws AmazonScraperAPIError with the code', async () => {
  const { client } = fakeClient(502, { error: 'location_unavailable', retryable: true });
  await assert.rejects(client.offers({ query: 'B09HN3Q81F', zip_code: '10001' }), (e) => {
    assert.ok(e instanceof AmazonScraperAPIError);
    assert.equal(e.status, 502);
    assert.equal(e.code, 'location_unavailable');
    return true;
  });
});
