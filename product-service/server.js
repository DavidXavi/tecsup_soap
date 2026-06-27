import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';

const app = express();
app.use(cors());
app.use(express.json());

// Catálogo TechStore Perú
const products = [
  { id: 1, name: 'iPhone 15 Pro Max 256GB', brand: 'Apple',     category: 'smartphone',  price: 7499, stock: 15, sku: 'APP-IP15PM-256' },
  { id: 2, name: 'Samsung Galaxy S24 Ultra', brand: 'Samsung',  category: 'smartphone',  price: 6299, stock: 22, sku: 'SAM-GS24U-512'  },
  { id: 3, name: 'MacBook Air M2 13"',        brand: 'Apple',    category: 'laptop',      price: 5999, stock:  8, sku: 'APP-MBA-M2-8'   },
  { id: 4, name: 'Dell XPS 15 OLED',          brand: 'Dell',     category: 'laptop',      price: 8499, stock:  5, sku: 'DEL-XPS15-I7'   },
  { id: 5, name: 'Sony WH-1000XM5',           brand: 'Sony',     category: 'audio',       price: 1299, stock: 30, sku: 'SON-WH1000XM5'  },
  { id: 6, name: 'iPad Air M2 256GB',         brand: 'Apple',    category: 'tablet',      price: 3799, stock: 12, sku: 'APP-IPAD-AIR-M2'},
  { id: 7, name: 'Nintendo Switch OLED',      brand: 'Nintendo', category: 'gaming',      price: 1599, stock: 18, sku: 'NIN-SWOL-WHT'   },
  { id: 8, name: 'LG OLED 55" 4K C3',        brand: 'LG',       category: 'tv',          price: 4999, stock:  4, sku: 'LG-OLED55C3'    },
  { id: 9, name: 'Logitech MX Master 3S',     brand: 'Logitech', category: 'peripheral',  price:  499, stock: 45, sku: 'LOG-MXM3S-BLK'  },
  { id:10, name: 'Samsung 970 EVO Plus 1TB',  brand: 'Samsung',  category: 'storage',     price:  399, stock: 60, sku: 'SAM-970EVO-1T'  },
];
let nextId = 11;

const CONTRACT = {
  name: 'product-service',
  version: '1.0.0',
  description: 'Gestiona el catálogo de productos electrónicos de TechStore Perú',
  endpoints: [
    { method: 'GET',    path: '/products',                description: 'Listar productos (filtros: category, brand, minStock)' },
    { method: 'GET',    path: '/products/:id',            description: 'Obtener producto por ID' },
    { method: 'POST',   path: '/products',                description: 'Crear producto', body: { name:'string', brand:'string', category:'string', price:'number', stock:'number', sku:'string' } },
    { method: 'PUT',    path: '/products/:id',            description: 'Actualizar datos del producto' },
    { method: 'PUT',    path: '/products/:id/stock',      description: 'Ajustar stock (body: { delta: number })' },
    { method: 'DELETE', path: '/products/:id',            description: 'Eliminar producto' },
    { method: 'GET',    path: '/contract',                description: 'Este contrato' },
  ],
  schema: {
    Product: { id: 'number', name: 'string', brand: 'string', category: 'string', price: 'number (soles)', stock: 'number', sku: 'string' },
  },
};

app.get('/health',   (req, res) => res.json({ status: 'ok', service: 'product-service', count: products.length }));
app.get('/contract', (req, res) => res.json(CONTRACT));

app.get('/products', (req, res) => {
  const { category, brand, minStock } = req.query;
  let result = [...products];
  if (category) result = result.filter(p => p.category === category);
  if (brand)    result = result.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
  if (minStock) result = result.filter(p => p.stock >= parseInt(minStock));
  res.json(result);
});

// Must be before /products/:id to avoid route conflict
app.get('/products/category/:cat', (req, res) => {
  res.json(products.filter(p => p.category === req.params.cat));
});

app.get('/products/:id', (req, res) => {
  const p = products.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(p);
});

app.post('/products', (req, res) => {
  const { name, brand, category, price, stock, sku } = req.body;
  if (!name || !brand || !category || price == null) {
    return res.status(400).json({ error: 'name, brand, category, price son requeridos' });
  }
  const product = { id: nextId++, name, brand, category, price, stock: stock || 0, sku: sku || '' };
  products.push(product);
  res.status(201).json(product);
});

app.put('/products/:id', (req, res) => {
  const p = products.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
  const { name, brand, category, price, sku } = req.body;
  if (name     != null) p.name     = name;
  if (brand    != null) p.brand    = brand;
  if (category != null) p.category = category;
  if (price    != null) p.price    = price;
  if (sku      != null) p.sku      = sku;
  res.json(p);
});

// Positive delta = restock, negative delta = sale
app.put('/products/:id/stock', (req, res) => {
  const p = products.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
  const delta = req.body.delta ?? req.body.quantity;
  if (delta == null) return res.status(400).json({ error: 'Se requiere el campo delta' });
  if (p.stock + delta < 0) return res.status(409).json({ error: 'Stock insuficiente', disponible: p.stock });
  p.stock += delta;
  res.json({ id: p.id, name: p.name, stock: p.stock });
});

app.delete('/products/:id', (req, res) => {
  const idx = products.findIndex(p => p.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });
  products.splice(idx, 1);
  res.json({ ok: true });
});

const PORT        = parseInt(process.env.PORT || '3001');
const ESB_URL     = process.env.ESB_URL;
const SERVICE_URL = process.env.SERVICE_URL || `http://localhost:${PORT}`;

async function registerWithESB(retries = 10) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(`${ESB_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'products', url: SERVICE_URL, version: CONTRACT.version, contract: CONTRACT }),
      });
      if (res.ok) { console.log('[Product Service] ✓ Registrado en el ESB'); return; }
    } catch {
      console.log(`[Product Service] ESB no disponible, reintento ${i}/${retries}...`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.error('[Product Service] No se pudo registrar en el ESB');
}

function startServer(port = PORT, { skipRegistration = false } = {}) {
  const server = app.listen(port, () => {
    console.log(`\n📦  Product Service — TechStore Perú (port ${port})`);
    if (ESB_URL && !skipRegistration) registerWithESB();
  });
  return server;
}

export { app, startServer };
if (process.argv[1] === fileURLToPath(import.meta.url)) startServer();
