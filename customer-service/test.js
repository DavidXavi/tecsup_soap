// Tests para customer-service (sin ESB, sin Docker)
import { startServer } from './server.js';

const BASE = 'http://localhost:3992';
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
async function del(path) {
  const r = await fetch(`${BASE}${path}`, { method: 'DELETE' });
  return { status: r.status, body: await r.json() };
}

const server = startServer(3992, { skipRegistration: true });
await new Promise(r => setTimeout(r, 200));

console.log('\n👤  Customer Service — Tests\n');

await test('GET /health devuelve ok', async () => {
  const { status, body } = await get('/health');
  assert(status === 200);
  assert(body.status === 'ok');
});

await test('GET /contract tiene endpoints definidos', async () => {
  const { status, body } = await get('/contract');
  assert(status === 200);
  assert(body.name === 'customer-service');
  assert(Array.isArray(body.endpoints));
});

await test('GET /customers retorna 8 clientes seed', async () => {
  const { status, body } = await get('/customers');
  assert(status === 200);
  assert(body.length === 8, `Esperado 8, recibido ${body.length}`);
});

await test('GET /customers?city=Lima filtra por ciudad', async () => {
  const { body } = await get('/customers?city=Lima');
  assert(body.length === 3); // María, Roberto, Sofía
  assert(body.every(c => c.city === 'Lima'));
});

await test('GET /customers?tier=gold retorna clientes gold', async () => {
  const { body } = await get('/customers?tier=gold');
  assert(body.every(c => c.tier === 'gold'));
  assert(body.length === 2); // María García y Roberto Flores
});

await test('GET /customers/1 retorna María García', async () => {
  const { status, body } = await get('/customers/1');
  assert(status === 200);
  assert(body.name === 'María García');
  assert(body.city === 'Lima');
});

await test('GET /customers/999 retorna 404', async () => {
  const { status } = await get('/customers/999');
  assert(status === 404);
});

let nuevoClienteId;
await test('POST /customers crea un cliente nuevo', async () => {
  const { status, body } = await post('/customers', {
    name: 'Pedro Salas',
    email: 'pedro.salas@gmail.com',
    phone: '901234567',
    city: 'Ica',
  });
  assert(status === 201);
  assert(body.tier === 'bronze');
  assert(body.totalPurchases === 0);
  nuevoClienteId = body.id;
});

await test('POST /customers con email duplicado retorna 409', async () => {
  const { status } = await post('/customers', {
    name: 'Otro Pedro',
    email: 'pedro.salas@gmail.com',
  });
  assert(status === 409);
});

await test('POST /customers sin email retorna 400', async () => {
  const { status } = await post('/customers', { name: 'Sin email' });
  assert(status === 400);
});

await test('PUT /customers/:id actualiza la ciudad', async () => {
  const { status, body } = await put(`/customers/${nuevoClienteId}`, { city: 'Huancayo' });
  assert(status === 200);
  assert(body.city === 'Huancayo');
});

await test('PUT /customers/:id puede cambiar el tier', async () => {
  const { body } = await put(`/customers/${nuevoClienteId}`, { tier: 'silver' });
  assert(body.tier === 'silver');
});

await test('DELETE /customers/:id elimina el cliente', async () => {
  const { status } = await del(`/customers/${nuevoClienteId}`);
  assert(status === 200);
  const { status: s2 } = await get(`/customers/${nuevoClienteId}`);
  assert(s2 === 404);
});

await test('DELETE /customers/999 retorna 404', async () => {
  const { status } = await del('/customers/999');
  assert(status === 404);
});

console.log(`\n  ${PASS + FAIL} tests: ${PASS} pasaron, ${FAIL} fallaron\n`);
process.exitCode = FAIL > 0 ? 1 : 0;
server.close();
