// Tests para product-service (sin ESB, sin Docker)
import { startServer } from './server.js';

const BASE = 'http://localhost:3991';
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

const server = startServer(3991, { skipRegistration: true });

// Espera que el servidor esté listo
await new Promise(r => setTimeout(r, 200));

console.log('\n📦  Product Service — Tests\n');

// Health & contrato
await test('GET /health devuelve ok', async () => {
  const { status, body } = await get('/health');
  assert(status === 200);
  assert(body.status === 'ok');
});

await test('GET /contract tiene endpoints definidos', async () => {
  const { status, body } = await get('/contract');
  assert(status === 200);
  assert(body.name === 'product-service');
  assert(Array.isArray(body.endpoints) && body.endpoints.length > 0);
});

// Listado de productos
await test('GET /products retorna 10 productos seed', async () => {
  const { status, body } = await get('/products');
  assert(status === 200);
  assert(body.length === 10, `Esperado 10, recibido ${body.length}`);
});

await test('GET /products?category=smartphone filtra correctamente', async () => {
  const { body } = await get('/products?category=smartphone');
  assert(body.every(p => p.category === 'smartphone'));
  assert(body.length === 2);
});

await test('GET /products?brand=Apple filtra por marca', async () => {
  const { body } = await get('/products?brand=Apple');
  assert(body.length === 3); // iPhone, MacBook, iPad
});

await test('GET /products?minStock=20 filtra por stock mínimo', async () => {
  const { body } = await get('/products?minStock=20');
  assert(body.every(p => p.stock >= 20));
});

// Obtener por ID
await test('GET /products/1 retorna el iPhone', async () => {
  const { status, body } = await get('/products/1');
  assert(status === 200);
  assert(body.id === 1);
  assert(body.name.includes('iPhone'));
});

await test('GET /products/999 retorna 404', async () => {
  const { status } = await get('/products/999');
  assert(status === 404);
});

// Categoría
await test('GET /products/category/laptop retorna laptops', async () => {
  const { body } = await get('/products/category/laptop');
  assert(body.length === 2);
  assert(body.every(p => p.category === 'laptop'));
});

// Crear producto
let nuevoProductoId;
await test('POST /products crea un producto nuevo', async () => {
  const { status, body } = await post('/products', {
    name: 'Headset Razer BlackShark V2',
    brand: 'Razer',
    category: 'audio',
    price: 799,
    stock: 20,
    sku: 'RAZ-BSV2-BLK',
  });
  assert(status === 201);
  assert(body.id > 0);
  assert(body.name === 'Headset Razer BlackShark V2');
  nuevoProductoId = body.id;
});

await test('POST /products sin campos requeridos retorna 400', async () => {
  const { status } = await post('/products', { name: 'Incompleto' });
  assert(status === 400);
});

// Actualizar
await test('PUT /products/:id actualiza el precio', async () => {
  const { status, body } = await put(`/products/${nuevoProductoId}`, { price: 750 });
  assert(status === 200);
  assert(body.price === 750);
});

// Stock
await test('PUT /products/1/stock con delta positivo aumenta stock', async () => {
  const antes = (await get('/products/1')).body.stock;
  await put('/products/1/stock', { delta: 5 });
  const despues = (await get('/products/1')).body.stock;
  assert(despues === antes + 5, `Esperado ${antes + 5}, recibido ${despues}`);
});

await test('PUT /products/1/stock con delta negativo reduce stock', async () => {
  const antes = (await get('/products/1')).body.stock;
  await put('/products/1/stock', { delta: -2 });
  const despues = (await get('/products/1')).body.stock;
  assert(despues === antes - 2);
});

await test('PUT /products/1/stock con delta que genera negativo retorna 409', async () => {
  const { status } = await put('/products/1/stock', { delta: -99999 });
  assert(status === 409);
});

// Eliminar
await test('DELETE /products/:id elimina el producto', async () => {
  const { status } = await del(`/products/${nuevoProductoId}`);
  assert(status === 200);
  const { status: s2 } = await get(`/products/${nuevoProductoId}`);
  assert(s2 === 404);
});

await test('DELETE /products/999 retorna 404', async () => {
  const { status } = await del('/products/999');
  assert(status === 404);
});

console.log(`\n  ${PASS + FAIL} tests: ${PASS} pasaron, ${FAIL} fallaron\n`);
process.exitCode = FAIL > 0 ? 1 : 0;
server.close();
