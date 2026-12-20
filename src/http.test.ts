import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createShopServer } from './http.ts';

async function withServer(run: (base: string) => Promise<void>): Promise<void> {
  const server = createShopServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

function post(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('shop HTTP API', () => {
  it('returns the product list as JSON', () => withServer(async base => {
    const response = await fetch(`${base}/products`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toContainEqual(expect.objectContaining({ sku: 'mug', priceCents: 1200 }));
  }));

  it('adds an item to the requested cart', () => withServer(async base => {
    const response = await post(`${base}/carts/guest/items`, { sku: 'tea', quantity: 2 });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ sku: 'tea', quantity: 2 }]);
  }));

  it('creates an order at checkout', () => withServer(async base => {
    const item = await post(`${base}/carts/guest/items`, { sku: 'mug', quantity: 1 });
    await item.json();
    const response = await post(`${base}/carts/guest/checkout`, { paymentToken: 'demo' });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ id: expect.any(String), totalCents: 1200 });
  }));

  it('rejects malformed JSON with a client error', () => withServer(async base => {
    const response = await fetch(`${base}/carts/guest/items`, { method: 'POST', body: '{' });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Expected a JSON object' });
  }));
});
