import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// In-memory service registry
const registry = {};

// Traffic log (last 50 entries)
const trafficLog = [];

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const entry = {
      ts: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      ms: Date.now() - start,
    };
    trafficLog.unshift(entry);
    if (trafficLog.length > 50) trafficLog.pop();
    console.log(`[ESB] ${req.method} ${req.originalUrl} → ${res.statusCode} (${entry.ms}ms)`);
  });
  next();
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', services: Object.keys(registry).length, uptime: process.uptime() });
});

// Register a service with the bus
app.post('/register', (req, res) => {
  const { name, url, version, contract } = req.body;
  if (!name || !url) return res.status(400).json({ error: 'name and url are required' });

  registry[name] = {
    name,
    url,
    version: version || '1.0.0',
    contract: contract || null,
    registeredAt: new Date().toISOString(),
    status: 'active',
  };

  console.log(`[ESB] ✓ Registered: ${name} → ${url}`);
  res.json({ ok: true, message: `Service '${name}' registered at ${url}` });
});

// Deregister
app.delete('/register/:name', (req, res) => {
  if (!registry[req.params.name]) return res.status(404).json({ error: 'Service not found' });
  delete registry[req.params.name];
  console.log(`[ESB] ✗ Deregistered: ${req.params.name}`);
  res.json({ ok: true });
});

app.get('/services', (req, res) => res.json(Object.values(registry)));
app.get('/services/:name', (req, res) => {
  const svc = registry[req.params.name];
  if (!svc) return res.status(404).json({ error: `Service '${req.params.name}' not found` });
  res.json(svc);
});

app.get('/traffic', (req, res) => res.json(trafficLog));

// Route requests through the bus: /bus/:service/path → registered service URL/path
app.all('/bus/:service/*', async (req, res) => {
  const { service } = req.params;
  const svc = registry[service];

  if (!svc) {
    return res.status(404).json({
      error: `Service '${service}' not registered in the bus`,
      registered: Object.keys(registry),
    });
  }

  // Preserve full path + query string
  const suffix = req.originalUrl.replace(`/bus/${service}`, '');
  const targetUrl = `${svc.url}${suffix}`;

  try {
    const opts = {
      method: req.method,
      headers: { 'Content-Type': 'application/json', 'X-Via-ESB': 'true' },
    };
    if (!['GET', 'DELETE', 'HEAD'].includes(req.method)) {
      opts.body = JSON.stringify(req.body);
    }

    const upstream = await fetch(targetUrl, opts);
    const ct = upstream.headers.get('content-type') || '';
    res.status(upstream.status);
    if (ct.includes('application/json')) {
      res.json(await upstream.json());
    } else {
      res.send(await upstream.text());
    }
  } catch (err) {
    console.error(`[ESB] Error routing to ${service}: ${err.message}`);
    res.status(502).json({ error: 'Service unavailable', service, detail: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚌  ESB (Enterprise Service Bus) — TechStore Perú`);
  console.log(`    Port      : ${PORT}`);
  console.log(`    Registry  : http://localhost:${PORT}/services`);
  console.log(`    Health    : http://localhost:${PORT}/health`);
  console.log(`    Bus route : http://localhost:${PORT}/bus/:service/*\n`);
});

export default app;
