// Test de integración — requiere docker-compose up
// Verifica el flujo completo SOA a través del ESB

const ESB = process.env.ESB_URL || 'http://localhost:5000';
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

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

async function get(url) {
  const r = await fetch(url);
  return { status: r.status, body: await r.json() };
}
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
async function put(url, body) {
  const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

console.log(`\n🔌  Test de Integración SOA — TechStore Perú`);
console.log(`    ESB: ${ESB}\n`);

// ── ESB ──
console.log('[ ESB ]');

await test('ESB está online', async () => {
  const { status, body } = await get(`${ESB}/health`);
  assert(status === 200);
  assert(body.status === 'ok');
});

await test('ESB tiene exactamente 3 servicios registrados', async () => {
  const { body } = await get(`${ESB}/services`);
  assert(Array.isArray(body));
  assert(body.length === 3, `Esperado 3, registrados: ${body.map(s => s.name).join(', ')} (${body.length})`);
});

await test('ESB tiene registrado: products', async () => {
  const { status } = await get(`${ESB}/services/products`);
  assert(status === 200);
});

await test('ESB tiene registrado: customers', async () => {
  const { status } = await get(`${ESB}/services/customers`);
  assert(status === 200);
});

await test('ESB tiene registrado: orders', async () => {
  const { status } = await get(`${ESB}/services/orders`);
  assert(status === 200);
});

await test('ESB retorna 404 para servicio no registrado', async () => {
  const { status } = await get(`${ESB}/services/pagos`);
  assert(status === 404);
});

// ── Contratos ──
console.log('\n[ Contratos ]');

await test('product-service expone su contrato vía ESB', async () => {
  const { status, body } = await get(`${ESB}/bus/products/contract`);
  assert(status === 200);
  assert(body.name === 'product-service');
  assert(Array.isArray(body.endpoints) && body.endpoints.length >= 5);
});

await test('customer-service expone su contrato vía ESB', async () => {
  const { status, body } = await get(`${ESB}/bus/customers/contract`);
  assert(status === 200);
  assert(body.name === 'customer-service');
});

await test('order-service expone su contrato con dependencias', async () => {
  const { status, body } = await get(`${ESB}/bus/orders/contract`);
  assert(status === 200);
  assert(body.name === 'order-service');
  assert(Array.isArray(body.dependencies) && body.dependencies.length > 0);
});

// ── Product Service (vía ESB) ──
console.log('\n[ Product Service vía ESB ]');

await test('Listar productos (10 seed)', async () => {
  const { body } = await get(`${ESB}/bus/products/products`);
  assert(body.length === 10, `Esperado 10, recibido ${body.length}`);
});

await test('Filtrar smartphones vía ESB', async () => {
  const { body } = await get(`${ESB}/bus/products/products?category=smartphone`);
  assert(body.every(p => p.category === 'smartphone'));
  assert(body.length === 2);
});

await test('Obtener producto ID=1 vía ESB', async () => {
  const { status, body } = await get(`${ESB}/bus/products/products/1`);
  assert(status === 200);
  assert(body.name.includes('iPhone'));
});

await test('Producto inexistente retorna 404 vía ESB', async () => {
  const { status } = await get(`${ESB}/bus/products/products/9999`);
  assert(status === 404);
});

// ── Customer Service (vía ESB) ──
console.log('\n[ Customer Service vía ESB ]');

await test('Listar clientes (8 seed)', async () => {
  const { body } = await get(`${ESB}/bus/customers/customers`);
  assert(body.length === 8, `Esperado 8, recibido ${body.length}`);
});

await test('Filtrar clientes por ciudad=Lima vía ESB', async () => {
  const { body } = await get(`${ESB}/bus/customers/customers?city=Lima`);
  assert(body.every(c => c.city === 'Lima'));
  assert(body.length === 3);
});

await test('Obtener cliente ID=1 vía ESB', async () => {
  const { status, body } = await get(`${ESB}/bus/customers/customers/1`);
  assert(status === 200);
  assert(body.name === 'María García');
});

// ── Order Service — flujo completo ──
console.log('\n[ Order Service — Orquestación vía ESB ]');

let stockAntes;
await test('Registrar stock inicial de iPhone (producto 1)', async () => {
  const { body } = await get(`${ESB}/bus/products/products/1`);
  stockAntes = body.stock;
  assert(typeof stockAntes === 'number');
});

let nuevoPedidoId;
await test('Crear pedido orquestando customers + products vía ESB', async () => {
  const { status, body } = await post(`${ESB}/bus/orders/orders`, {
    customerId: 2,
    items: [{ productId: 1, quantity: 1 }],
  });
  assert(status === 201, `Esperado 201, recibido ${status}: ${JSON.stringify(body)}`);
  assert(body.customerName === 'Juan Pérez');
  assert(body.total === 7499);
  assert(body.status === 'pendiente');
  nuevoPedidoId = body.id;
});

await test('Stock del iPhone se decrementó correctamente', async () => {
  await new Promise(r => setTimeout(r, 500)); // espera el fire-and-forget
  const { body } = await get(`${ESB}/bus/products/products/1`);
  assert(body.stock === stockAntes - 1, `Esperado ${stockAntes - 1}, recibido ${body.stock}`);
});

await test('El pedido aparece en el historial', async () => {
  const { body } = await get(`${ESB}/bus/orders/orders`);
  const found = body.find(o => o.id === nuevoPedidoId);
  assert(found, 'Pedido no encontrado en historial');
  assert(found.customerName === 'Juan Pérez');
});

await test('Actualizar estado del pedido a en_camino', async () => {
  const { status, body } = await put(`${ESB}/bus/orders/orders/${nuevoPedidoId}/status`, { status: 'en_camino' });
  assert(status === 200);
  assert(body.status === 'en_camino');
});

await test('Pedido con stock insuficiente retorna 409', async () => {
  // Primero vaciar el stock del producto 8 (LG TV, solo 4 en stock)
  const { status } = await post(`${ESB}/bus/orders/orders`, {
    customerId: 1,
    items: [{ productId: 8, quantity: 999 }],
  });
  assert(status === 409, `Esperado 409, recibido ${status}`);
});

await test('Pedido con cliente inexistente retorna 400', async () => {
  const { status } = await post(`${ESB}/bus/orders/orders`, {
    customerId: 9999,
    items: [{ productId: 1, quantity: 1 }],
  });
  assert(status === 400);
});

// ── Tráfico ESB ──
console.log('\n[ Tráfico ESB ]');

await test('El log de tráfico registra las llamadas realizadas', async () => {
  const { body } = await get(`${ESB}/traffic`);
  assert(Array.isArray(body));
  assert(body.length > 0, 'El log de tráfico está vacío');
  assert(body[0].method, 'Falta el método en el log');
  assert(body[0].status, 'Falta el status en el log');
});

// ── Resumen ──
console.log(`\n${'─'.repeat(45)}`);
console.log(`  ${PASS + FAIL} tests: ${PASS} pasaron, ${FAIL} fallaron`);
console.log(`${'─'.repeat(45)}\n`);
process.exit(FAIL > 0 ? 1 : 0);
