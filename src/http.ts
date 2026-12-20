import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { Shop, ShopError } from './shop.ts';

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size <= 16 * 1024) chunks.push(buffer);
  }
  if (size > 16 * 1024) throw new ShopError(413, 'Request body too large');

  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new ShopError(400, 'Expected a JSON object');
}

export function createShopServer(shop = new Shop()): Server {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url ?? '/', 'http://localhost').pathname;
      if (req.method === 'GET' && path === '/products') {
        send(res, 200, await shop.listProducts());
        return;
      }

      const route = /^\/carts\/([\w-]+)\/(items|checkout)$/.exec(path);
      if (req.method !== 'POST' || !route) throw new ShopError(404, 'Route not found');
      const [, cartId, action] = route;
      const body = await readBody(req);
      if (action === 'items') {
        const { sku, quantity } = body;
        if (typeof sku !== 'string' || typeof quantity !== 'number') {
          throw new ShopError(400, 'Expected sku and quantity');
        }
        send(res, 200, await shop.addToCart(cartId, sku, quantity));
      } else {
        const { paymentToken, couponCode } = body;
        if (typeof paymentToken !== 'string' || (couponCode !== undefined && typeof couponCode !== 'string')) {
          throw new ShopError(400, 'Expected paymentToken and an optional couponCode');
        }
        send(res, 201, await shop.checkout(cartId, { paymentToken, couponCode }));
      }
    } catch (error) {
      if (error instanceof ShopError) send(res, error.status, { error: error.message });
      else send(res, 500, { error: 'Internal server error' });
    }
  });
}
