import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';

const app = express();
app.use(cors());
app.use(express.json());

// Clientes TechStore Perú
const customers = [
  { id: 1, name: 'María García',    email: 'maria.garcia@gmail.com',    phone: '987654321', city: 'Lima',      tier: 'gold',   totalPurchases: 4 },
  { id: 2, name: 'Juan Pérez',      email: 'juan.perez@hotmail.com',    phone: '976543210', city: 'Arequipa',  tier: 'silver', totalPurchases: 2 },
  { id: 3, name: 'Ana Torres',      email: 'ana.torres@yahoo.com',      phone: '965432109', city: 'Cusco',     tier: 'bronze', totalPurchases: 1 },
  { id: 4, name: 'Carlos López',    email: 'carlos.lopez@outlook.com',  phone: '954321098', city: 'Trujillo',  tier: 'silver', totalPurchases: 3 },
  { id: 5, name: 'Lucía Quispe',    email: 'lucia.quispe@gmail.com',    phone: '943210987', city: 'Piura',     tier: 'bronze', totalPurchases: 1 },
  { id: 6, name: 'Roberto Flores',  email: 'roberto.flores@gmail.com',  phone: '932109876', city: 'Lima',      tier: 'gold',   totalPurchases: 7 },
  { id: 7, name: 'Sofía Mendoza',   email: 'sofia.mendoza@gmail.com',   phone: '921098765', city: 'Lima',      tier: 'silver', totalPurchases: 2 },
  { id: 8, name: 'Diego Vargas',    email: 'diego.vargas@hotmail.com',  phone: '910987654', city: 'Chiclayo',  tier: 'bronze', totalPurchases: 0 },
];
let nextId = 9;

const CONTRACT = {
  name: 'customer-service',
  version: '1.0.0',
  description: 'Gestiona los clientes registrados de TechStore Perú',
  endpoints: [
    { method: 'GET',    path: '/customers',           description: 'Listar clientes (filtros: city, tier)' },
    { method: 'GET',    path: '/customers/:id',       description: 'Obtener cliente por ID' },
    { method: 'POST',   path: '/customers',           description: 'Registrar nuevo cliente', body: { name:'string', email:'string', phone:'string', city:'string' } },
    { method: 'PUT',    path: '/customers/:id',       description: 'Actualizar datos del cliente' },
    { method: 'DELETE', path: '/customers/:id',       description: 'Eliminar cliente' },
    { method: 'GET',    path: '/contract',            description: 'Este contrato' },
  ],
  schema: {
    Customer: {
      id: 'number',
      name: 'string',
      email: 'string',
      phone: 'string',
      city: 'string',
      tier: 'string (bronze|silver|gold)',
      totalPurchases: 'number',
    },
  },
};

app.get('/health',   (req, res) => res.json({ status: 'ok', service: 'customer-service', count: customers.length }));
app.get('/contract', (req, res) => res.json(CONTRACT));

app.get('/customers', (req, res) => {
  const { city, tier } = req.query;
  let result = [...customers];
  if (city) result = result.filter(c => c.city.toLowerCase() === city.toLowerCase());
  if (tier) result = result.filter(c => c.tier === tier);
  res.json(result);
});

app.get('/customers/:id', (req, res) => {
  const c = customers.find(c => c.id === parseInt(req.params.id));
  if (!c) return res.status(404).json({ error: 'Cliente no encontrado' });
  res.json(c);
});

app.post('/customers', (req, res) => {
  const { name, email, phone, city } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'name y email son requeridos' });
  if (customers.find(c => c.email === email)) {
    return res.status(409).json({ error: 'Ya existe un cliente con ese email' });
  }
  const customer = { id: nextId++, name, email, phone: phone || '', city: city || '', tier: 'bronze', totalPurchases: 0 };
  customers.push(customer);
  res.status(201).json(customer);
});

app.put('/customers/:id', (req, res) => {
  const c = customers.find(c => c.id === parseInt(req.params.id));
  if (!c) return res.status(404).json({ error: 'Cliente no encontrado' });
  const { name, email, phone, city, tier } = req.body;
  if (name  != null) c.name  = name;
  if (email != null) c.email = email;
  if (phone != null) c.phone = phone;
  if (city  != null) c.city  = city;
  if (tier  != null) c.tier  = tier;
  res.json(c);
});

app.delete('/customers/:id', (req, res) => {
  const idx = customers.findIndex(c => c.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Cliente no encontrado' });
  customers.splice(idx, 1);
  res.json({ ok: true });
});

const PORT        = parseInt(process.env.PORT || '3002');
const ESB_URL     = process.env.ESB_URL;
const SERVICE_URL = process.env.SERVICE_URL || `http://localhost:${PORT}`;

async function registerWithESB(retries = 10) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(`${ESB_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'customers', url: SERVICE_URL, version: CONTRACT.version, contract: CONTRACT }),
      });
      if (res.ok) { console.log('[Customer Service] ✓ Registrado en el ESB'); return; }
    } catch {
      console.log(`[Customer Service] ESB no disponible, reintento ${i}/${retries}...`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.error('[Customer Service] No se pudo registrar en el ESB');
}

function startServer(port = PORT, { skipRegistration = false } = {}) {
  const server = app.listen(port, () => {
    console.log(`\n👤  Customer Service — TechStore Perú (port ${port})`);
    if (ESB_URL && !skipRegistration) registerWithESB();
  });
  return server;
}

export { app, startServer };
if (process.argv[1] === fileURLToPath(import.meta.url)) startServer();
