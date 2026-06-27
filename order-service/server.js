import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';

const app = express();
app.use(cors());
app.use(express.json());

// Pedidos TechStore Perú (seed: algunos pedidos históricos)
const orders = [
  {
    id: 1,
    customerId: 6, customerName: 'Roberto Flores',
    items: [
      { productId: 3, name: 'MacBook Air M2 13"', price: 5999, quantity: 1 },
      { productId: 9, name: 'Logitech MX Master 3S', price: 499, quantity: 1 },
    ],
    total: 6498, status: 'entregado',
    createdAt: '2024-11-10T14:30:00.000Z',
  },
  {
    id: 2,
    customerId: 1, customerName: 'María García',
    items: [
      { productId: 1, name: 'iPhone 15 Pro Max 256GB', price: 7499, quantity: 1 },
    ],
    total: 7499, status: 'entregado',
    createdAt: '2024-12-03T09:15:00.000Z',
  },
  {
    id: 3,
    customerId: 4, customerName: 'Carlos López',
    items: [
      { productId: 7, name: 'Nintendo Switch OLED', price: 1599, quantity: 2 },
    ],
    total: 3198, status: 'en_camino',
    createdAt: '2025-01-08T16:45:00.000Z',
  },
];
let nextId = 4;

const CONTRACT = {
  name: 'order-service',
  version: '1.0.0',
  description: 'Gestiona pedidos de TechStore Perú. Orquesta product-service y customer-service a través del ESB.',
  endpoints: [
    { method: 'GET',  path: '/orders',             description: 'Listar pedidos (filtro: status, customerId)' },
    { method: 'GET',  path: '/orders/:id',          description: 'Obtener pedido por ID' },
    { method: 'POST', path: '/orders',              description: 'Crear pedido (valida cliente y stock vía ESB)', body: { customerId:'number', items:'[{productId, quantity}]' } },
    { method: 'PUT',  path: '/orders/:id/status',   description: 'Actualizar estado del pedido', body: { status:'pendiente|en_camino|entregado|cancelado' } },
    { method: 'GET',  path: '/contract',            description: 'Este contrato' },
  ],
  schema: {
    Order: {
      id: 'number',
      customerId: 'number',
      customerName: 'string',
      items: '[{ productId, name, price, quantity }]',
      total: 'number (soles)',
      status: 'string (pendiente|en_camino|entregado|cancelado)',
      createdAt: 'ISO8601',
    },
  },
  dependencies: ['products (via ESB)', 'customers (via ESB)'],
};

app.get('/health',   (req, res) => res.json({ status: 'ok', service: 'order-service', count: orders.length }));
app.get('/contract', (req, res) => res.json(CONTRACT));

app.get('/orders', (req, res) => {
  const { status, customerId } = req.query;
  let result = [...orders];
  if (status)     result = result.filter(o => o.status === status);
  if (customerId) result = result.filter(o => o.customerId === parseInt(customerId));
  res.json(result);
});

app.get('/orders/:id', (req, res) => {
  const o = orders.find(o => o.id === parseInt(req.params.id));
  if (!o) return res.status(404).json({ error: 'Pedido no encontrado' });
  res.json(o);
});

// Crear pedido: valida cliente y stock via ESB, luego descuenta stock
app.post('/orders', async (req, res) => {
  const { customerId, items } = req.body;
  if (!customerId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'customerId e items (array) son requeridos' });
  }

  const ESB = process.env.ESB_URL;
  if (!ESB) return res.status(503).json({ error: 'ESB no configurado' });

  // 1. Validar cliente vía ESB
  let customer;
  try {
    const r = await fetch(`${ESB}/bus/customers/customers/${customerId}`);
    if (!r.ok) return res.status(400).json({ error: `Cliente ${customerId} no encontrado` });
    customer = await r.json();
  } catch (e) {
    return res.status(502).json({ error: 'customer-service no disponible', detail: e.message });
  }

  // 2. Validar productos y calcular total vía ESB
  const orderItems = [];
  let total = 0;
  for (const item of items) {
    let product;
    try {
      const r = await fetch(`${ESB}/bus/products/products/${item.productId}`);
      if (!r.ok) return res.status(400).json({ error: `Producto ${item.productId} no encontrado` });
      product = await r.json();
    } catch (e) {
      return res.status(502).json({ error: 'product-service no disponible', detail: e.message });
    }

    if (product.stock < item.quantity) {
      return res.status(409).json({
        error: `Stock insuficiente para "${product.name}"`,
        disponible: product.stock,
        solicitado: item.quantity,
      });
    }

    orderItems.push({ productId: product.id, name: product.name, price: product.price, quantity: item.quantity });
    total += product.price * item.quantity;
  }

  // 3. Crear el pedido
  const order = {
    id: nextId++,
    customerId: customer.id,
    customerName: customer.name,
    items: orderItems,
    total,
    status: 'pendiente',
    createdAt: new Date().toISOString(),
  };
  orders.push(order);

  // 4. Descontar stock vía ESB (fire-and-forget con log de error)
  for (const item of orderItems) {
    fetch(`${ESB}/bus/products/products/${item.productId}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: -item.quantity }),
    }).catch(e => console.error(`[Order Service] Error descontando stock de ${item.productId}: ${e.message}`));
  }

  res.status(201).json(order);
});

app.put('/orders/:id/status', (req, res) => {
  const o = orders.find(o => o.id === parseInt(req.params.id));
  if (!o) return res.status(404).json({ error: 'Pedido no encontrado' });
  const { status } = req.body;
  const validStatuses = ['pendiente', 'en_camino', 'entregado', 'cancelado'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Estado inválido. Use: ${validStatuses.join(', ')}` });
  }
  o.status = status;
  res.json(o);
});

const PORT        = parseInt(process.env.PORT || '3003');
const ESB_URL     = process.env.ESB_URL;
const SERVICE_URL = process.env.SERVICE_URL || `http://localhost:${PORT}`;

async function registerWithESB(retries = 10) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(`${ESB_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'orders', url: SERVICE_URL, version: CONTRACT.version, contract: CONTRACT }),
      });
      if (res.ok) { console.log('[Order Service] ✓ Registrado en el ESB'); return; }
    } catch {
      console.log(`[Order Service] ESB no disponible, reintento ${i}/${retries}...`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.error('[Order Service] No se pudo registrar en el ESB');
}

function startServer(port = PORT, { skipRegistration = false } = {}) {
  const server = app.listen(port, () => {
    console.log(`\n🛒  Order Service — TechStore Perú (port ${port})`);
    if (ESB_URL && !skipRegistration) registerWithESB();
  });
  return server;
}

export { app, startServer };
if (process.argv[1] === fileURLToPath(import.meta.url)) startServer();
