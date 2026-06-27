// Tests para order-service (sin ESB — usa mock ESB local)
import { startServer } from './server.js';
import express from 'express';
import cors from 'cors';

const BASE = 'http://localhost:3993';
let PASS = 0, FAIL = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    PASS++;
  } catch (e) {
    console.log(`  ✗ ${name}: ${e.message}`);
    FAIL++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Assertion failed');
}

async function get(path) {
  const r = await fetch(`${BASE}${path}`);
  return { status: r.status, body: await r.json() };
}
async function post(path, body) {
  const r = await fetch(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
async function put(path, body) {
  const r = await fetch(`${BASE}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

// Mock ESB: simula product-service y customer-service
const mockESB = express();
mockESB.use(express.json());
mockESB.use(cors());

// Mock: POST /register (los servicios se registran aquí al arrancar)
mockESB.post('/register', (req, res) => res.json({ ok: true }));

// Mock: customer-service
mockESB.get('/bus/customers/customers/:id', (req, res) => {
  const id = parseInt(req.params.id);
  if (id === 1) return res.json({ id: 1, name: 'María García', email: 'maria@gmail.com', city: 'Lima', tier: 'gold' });
  res.status(404).json({ error: 'Cliente no encontrado' });
});

// Mock: product-service
const mockProducts = {
  1: { id: 1, name: 'iPhone 15 Pro Max', price: 7499, stock: 15 },
  2: { id: 2, name: 'Samsung Galaxy S24', price: 6299, stock: 0 }, // sin stock
};
mockESB.get('/bus/products/products/:id', (req, res) => {
  const p = mockProducts[parseInt(req.params.id)];
  if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(p);
});
mockESB.put('/bus/products/products/:id/stock', (req, res) => {
  const p = mockProducts[parseInt(req.params.id)];
  if (p) p.stock += req.body.delta;
  res.json({ ok: true });
});

const mockESBServer = mockESB.listen(3994);
process.env.ESB_URL = 'http://localhost:3994';

const server = startServer(3993, { skipRegistration: true });
await new Promise(r => setTimeout(r, 200));

console.log('\n🛒  Order Service — Tests\n');

await test('GET /health devuelve ok', async () => {
  const { status, body } = await get('/health');
  assert(status === 200);
  assert(body.status === 'ok');
});

await test('GET /contract describe dependencias con ESB', async () => {
  const { body } = await get('/contract');
  assert(body.name === 'order-service');
  assert(Array.isArray(body.dependencies));
  assert(body.dependencies.some(d => d.includes('products')));
});

await test('GET /orders retorna 3 pedidos seed', async () => {
  const { status, body } = await get('/orders');
  assert(status === 200);
  assert(body.length === 3, `Esperado 3, recibido ${body.length}`);
});

await test('GET /orders?status=entregado filtra por estado', async () => {
  const { body } = await get('/orders?status=entregado');
  assert(body.every(o => o.status === 'entregado'));
  assert(body.length === 2);
});

await test('GET /orders/1 retorna el pedido de Roberto Flores', async () => {
  const { status, body } = await get('/orders/1');
  assert(status === 200);
  assert(body.customerName === 'Roberto Flores');
});

await test('GET /orders/999 retorna 404', async () => {
  const { status } = await get('/orders/999');
  assert(status === 404);
});

// Crear pedido (usa mock ESB)
let nuevoPedidoId;
await test('POST /orders crea pedido válido vía ESB', async () => {
  const { status, body } = await post('/orders', {
    customerId: 1,
    items: [{ productId: 1, quantity: 2 }],
  });
  assert(status === 201, `Esperado 201, recibido ${status}: ${JSON.stringify(body)}`);
  assert(body.customerName === 'María García');
  assert(body.total === 7499 * 2);
  assert(body.status === 'pendiente');
  nuevoPedidoId = body.id;
});

await test('POST /orders con cliente inexistente retorna 400', async () => {
  const { status } = await post('/orders', {
    customerId: 999,
    items: [{ productId: 1, quantity: 1 }],
  });
  assert(status === 400);
});

await test('POST /orders con producto sin stock retorna 409', async () => {
  const { status, body } = await post('/orders', {
    customerId: 1,
    items: [{ productId: 2, quantity: 1 }], // stock = 0
  });
  assert(status === 409, `Esperado 409, recibido ${status}: ${JSON.stringify(body)}`);
});

await test('POST /orders sin items retorna 400', async () => {
  const { status } = await post('/orders', { customerId: 1 });
  assert(status === 400);
});

await test('PUT /orders/:id/status actualiza el estado', async () => {
  const { status, body } = await put(`/orders/${nuevoPedidoId}/status`, { status: 'en_camino' });
  assert(status === 200);
  assert(body.status === 'en_camino');
});

await test('PUT /orders/:id/status con estado inválido retorna 400', async () => {
  const { status } = await put(`/orders/${nuevoPedidoId}/status`, { status: 'enviado_ya' });
  assert(status === 400);
});

console.log(`\n  ${PASS + FAIL} tests: ${PASS} pasaron, ${FAIL} fallaron\n`);
process.exitCode = FAIL > 0 ? 1 : 0;
server.close();
mockESBServer.close();
