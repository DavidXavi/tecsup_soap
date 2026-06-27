// Genera arquitectura-t2.pptx — T2: Arquitectura SOA con ESB
// Ejecutar: npm install && npm run build
const PptxGenJS = require('pptxgenjs');

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.33" × 7.5"

// ── Paleta ──────────────────────────────────────────────────────────────────
const C = {
  bg:   '0f172a',  // fondo oscuro
  sf:   '1e293b',  // superficie
  sf2:  '334155',  // borde
  tx:   'e2e8f0',  // texto claro
  mu:   '94a3b8',  // texto gris
  esb:  '4f6ef7',  // azul ESB
  prod: '059669',  // verde products
  cust: 'f59e0b',  // ámbar customers
  ord:  'c084fc',  // lila orders
  ok:   '22c55e',  // check verde
  err:  'ef4444',  // rojo error
  warn: 'fcd34d',  // amarillo warning
  white:'ffffff',
  mono: '0f172a',  // bg para código
  // pre-mixed dark tints (pptxgenjs only accepts 6-digit hex)
  esb_d: '1e2a5e', esb_m: '1e3a8a',
  prod_d: '053324', prod_m: '064e3b',
  cust_d: '3b1503', cust_m: '451a03',
  ord_d:  '2d1a3e',
  ok_d:   '14532d', ok_m: '064e3b',
  err_d:  '3d0505', err_m: '5c1a1a', err_l: '7f1d1d',
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function slide(title, sub) {
  const s = pptx.addSlide();
  // Barra superior
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  s.addText(title, { x: 0.35, y: 0.08, w: 10, h: 0.55, fontSize: 18, bold: true, color: C.tx, fontFace: 'Segoe UI' });
  if (sub) s.addText(sub, { x: 0.35, y: 0.62, w: 10, h: 0.35, fontSize: 11, color: C.mu, fontFace: 'Segoe UI' });
  return s;
}

function rr(s, x, y, w, h, fill, border, radius) {
  s.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h,
    fill: { color: fill || C.sf },
    line: { color: border || C.sf2, width: 1 },
    rectRadius: radius || 0.1,
  });
}

function txt(s, text, x, y, w, h, opts) {
  s.addText(text, { x, y, w, h, fontFace: 'Segoe UI', fontSize: 12, color: C.tx, ...opts });
}

function footerBar(s) {
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 7.3, w: 13.33, h: 0.2, fill: { color: C.esb } });
  s.addText('T2: Arquitectura SOA con ESB · TechStore Perú · Node.js · Docker · 2026', {
    x: 0.3, y: 7.28, w: 12.7, h: 0.22, fontSize: 8, color: C.mu, fontFace: 'Segoe UI'
  });
}

function badge(s, x, y, label, color) {
  rr(s, x, y, label.length * 0.1 + 0.3, 0.28, color || C.esb, color || C.esb, 0.06);
  txt(s, label, x + 0.08, y + 0.02, label.length * 0.1 + 0.15, 0.24, { fontSize: 9, bold: true, color: C.white });
}

function okBadge(s, x, y, t)  { badge(s, x, y, '✓ ' + t, C.prod); }
function noB(s, x, y, t) { badge(s, x, y, '✗ ' + t, C.err);  }

function codeBox(s, lines, x, y, w, h, lang) {
  rr(s, x, y, w, h, C.mono, C.sf2, 0.08);
  if (lang) txt(s, lang, x + 0.12, y + 0.04, 1.5, 0.22, { fontSize: 8, color: C.mu });
  const codeText = lines.map(l => ({ text: l + '\n', options: { fontFace: 'Cascadia Code', fontSize: 10.5, color: C.tx } }));
  s.addText(codeText, { x: x + 0.12, y: y + 0.26, w: w - 0.24, h: h - 0.35, fontFace: 'Cascadia Code', fontSize: 10.5, color: C.tx, valign: 'top' });
}

// Maps a solid color to its dark tinted variant (pptxgenjs rejects 8-digit hex)
function darkOf(c) {
  const m = {
    [C.esb]: C.esb_d, [C.prod]: C.prod_d, [C.cust]: C.cust_d,
    [C.ord]: C.ord_d, [C.ok]: C.ok_d, [C.err]: C.err_d, [C.mu]: '2d3748',
    [C.warn]: '451e03',
  };
  return m[c] || C.sf;
}

function serviceBox(s, x, y, label, color, sublabel) {
  rr(s, x, y, 2.5, 0.7, C.sf, color, 0.1);
  txt(s, label, x + 0.12, y + 0.06, 2.28, 0.32, { bold: true, fontSize: 13, color: color });
  if (sublabel) txt(s, sublabel, x + 0.12, y + 0.38, 2.28, 0.28, { fontSize: 10, color: C.mu });
}

// ── SLIDE 1: Portada ─────────────────────────────────────────────────────────
{
  const s = pptx.addSlide();
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });

  // Acento lateral
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: C.esb } });

  // Bloque central
  rr(s, 1.5, 1.6, 10.33, 4.5, C.sf, C.sf2, 0.2);

  // Icono bus
  txt(s, '🏭', 6.1, 1.9, 1.2, 1, { fontSize: 52 });

  txt(s, 'T2: Arquitectura SOA con ESB', 1.9, 2.85, 9.5, 0.9,
    { fontSize: 30, bold: true, color: C.tx, align: 'center', fontFace: 'Segoe UI' });

  txt(s, 'TechStore Perú · Enterprise Service Bus · 3 Servicios · Docker · 67 Tests', 1.9, 3.7, 9.5, 0.5,
    { fontSize: 14, color: C.mu, align: 'center', fontFace: 'Segoe UI' });

  // Tags
  const tags = [
    { t: 'Node.js 18', c: C.prod },
    { t: 'Express 4', c: C.cust },
    { t: 'Docker Compose', c: C.esb },
    { t: 'ESM Modules', c: C.ord },
    { t: '67 Tests', c: C.ok },
  ];
  tags.forEach((tag, i) => {
    const x = 2.8 + i * 1.6;
    rr(s, x, 4.35, 1.45, 0.35, darkOf(tag.c), tag.c, 0.1);
    txt(s, tag.t, x + 0.07, 4.37, 1.35, 0.3, { fontSize: 9.5, bold: true, color: tag.c, align: 'center' });
  });

  txt(s, 'Arquitectura de Software · Universidad · 2026', 1.9, 5.6, 9.5, 0.35,
    { fontSize: 11, color: C.mu, align: 'center' });

  s.addShape(pptx.ShapeType.rect, { x: 0, y: 7.3, w: 13.33, h: 0.2, fill: { color: C.esb } });
}

// ── SLIDE 2: ¿Por qué SOA? ──────────────────────────────────────────────────
{
  const s = slide('¿Por qué SOA?', 'El problema que resuelve — y cuándo vale la pena');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, '¿Por qué SOA?', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'El problema que resuelve — y cuándo vale la pena', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Problemas (izquierda)
  rr(s, 0.4, 0.9, 5.8, 2.8, C.err_d, C.err, 0.12);
  txt(s, '❌  El Problema', 0.55, 1.0, 5.4, 0.4, { fontSize: 13, bold: true, color: C.err });

  const problems = [
    '→  Módulo de facturación falla → cae todo',
    '→  Order Service conoce la IP de Product Service',
    '→  Mover un servicio rompe a todos sus clientes',
    '→  Sin registro central de qué APIs existen',
    '→  Imposible auditar el tráfico entre sistemas',
  ];
  problems.forEach((p, i) => txt(s, p, 0.55, 1.45 + i * 0.43, 5.5, 0.38, { fontSize: 11, color: C.mu }));

  // Solución SOA (derecha)
  rr(s, 6.6, 0.9, 6.33, 2.8, C.prod_d, C.prod, 0.12);
  txt(s, '✅  SOA + ESB lo resuelve', 6.75, 1.0, 6.0, 0.4, { fontSize: 13, bold: true, color: C.ok });

  const solutions = [
    '→  Servicios desacoplados — falla uno, siguen los demás',
    '→  Order solo conoce el nombre "products" en el bus',
    '→  Cambiar URL de un servicio = actualizar solo el ESB',
    '→  Registro central con contratos formales',
    '→  Log de tráfico en tiempo real via /traffic',
  ];
  solutions.forEach((s2, i) => txt(s, s2, 6.75, 1.45 + i * 0.43, 6.0, 0.38, { fontSize: 11, color: C.mu }));

  // Regla de uso
  rr(s, 0.4, 3.9, 12.53, 1.0, C.sf, C.sf2, 0.1);
  txt(s, '📌  Regla de oro:', 0.6, 4.0, 3, 0.35, { fontSize: 12, bold: true, color: C.cust });
  txt(s, 'App pequeña, un equipo → Monolito     |     Integrar sistemas y equipos → SOA     |     Escala masiva cloud-native → Microservicios',
    0.6, 4.38, 12, 0.45, { fontSize: 11, color: C.mu });

  // Caso de uso real
  rr(s, 0.4, 5.1, 12.53, 1.8, C.sf, C.esb, 0.1);
  txt(s, '🏭  TechStore Perú — contexto:', 0.6, 5.2, 5, 0.35, { fontSize: 12, bold: true, color: C.esb });
  const context = [
    'Tienda de electrónicos con 3 dominios claros: catálogo de productos, registro de clientes y gestión de pedidos.',
    'Cada dominio evoluciona de forma independiente. El ESB centraliza la comunicación y registra el tráfico.',
    'Order Service orquesta los otros dos para crear un pedido: valida cliente → verifica stock → registra pedido → descuenta inventario.',
  ];
  context.forEach((c, i) => txt(s, c, 0.6, 5.58 + i * 0.37, 12.1, 0.33, { fontSize: 10.5, color: C.mu }));

  footerBar(s);
}

// ── SLIDE 3: Comparativa de Arquitecturas ───────────────────────────────────
{
  const s = slide('Comparativa de Arquitecturas', 'Monolito · SOA · Microservicios');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Comparativa de Arquitecturas', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'Monolito · SOA · Microservicios', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Columnas de arquitectura
  const archs = [
    { title: '🧱 Monolito', color: C.err, x: 0.4 },
    { title: '🚌 SOA (este proyecto)', color: C.prod, x: 4.62 },
    { title: '☁️  Microservicios', color: C.cust, x: 8.84 },
  ];
  archs.forEach(a => {
    rr(s, a.x, 0.85, 4.1, 0.48, darkOf(a.color), a.color, 0.1);
    txt(s, a.title, a.x + 0.12, 0.9, 3.9, 0.38, { fontSize: 13, bold: true, color: a.color, align: 'center' });
  });

  // Filas de comparación
  const rows = [
    { label: 'Despliegue',       mono: '❌ Todo o nada',     soa: '✅ Por servicio',   micro: '✅ Granular' },
    { label: 'Comunicación',     mono: '— Llamadas internas', soa: '✅ ESB centralizado', micro: '⚠️  API Gateway / mesh' },
    { label: 'Contratos',        mono: '❌ Sin formalismo',  soa: '✅ Explícitos',     micro: '⚠️  OpenAPI / Protobuf' },
    { label: 'Escala',           mono: '❌ Completo',        soa: '⚠️  Por servicio',   micro: '✅ Granular' },
    { label: 'Complejidad ops',  mono: '✅ Baja',            soa: '⚠️  Media',          micro: '❌ Alta' },
    { label: 'Reutilización',    mono: '❌ Difícil',         soa: '✅ Alta (registry)', micro: '⚠️  Media' },
    { label: 'Ideal para',       mono: 'Apps pequeñas',     soa: 'Integración empresarial', micro: 'Escala masiva / cloud' },
  ];

  rows.forEach((row, i) => {
    const y = 1.48 + i * 0.72;
    const bg = i % 2 === 0 ? C.sf : C.bg;
    s.addShape(pptx.ShapeType.rect, { x: 0.4, y, w: 12.53, h: 0.65, fill: { color: bg } });
    txt(s, row.label, 0.5, y + 0.12, 1.8, 0.42, { fontSize: 10.5, bold: true, color: C.mu });
    txt(s, row.mono,  2.4, y + 0.12, 2.1, 0.42, { fontSize: 10, color: C.tx });
    txt(s, row.soa,   4.62, y + 0.12, 4.1, 0.42, { fontSize: 10, color: C.tx });
    txt(s, row.micro, 8.84, y + 0.12, 4.1, 0.42, { fontSize: 10, color: C.tx });
  });

  // Líneas divisorias de columnas
  s.addShape(pptx.ShapeType.line, { x: 2.3, y: 1.4, w: 0, h: 5.4, line: { color: C.sf2, width: 1 } });
  s.addShape(pptx.ShapeType.line, { x: 4.52, y: 1.4, w: 0, h: 5.4, line: { color: C.sf2, width: 1 } });
  s.addShape(pptx.ShapeType.line, { x: 8.74, y: 1.4, w: 0, h: 5.4, line: { color: C.sf2, width: 1 } });

  // Encabezados de columnas de detalle
  txt(s, 'Aspecto', 0.5, 1.88, 1.8, 0.22, { fontSize: 9, color: C.mu, bold: true });

  footerBar(s);
}

// ── SLIDE 4: ESB — Hub Central ───────────────────────────────────────────────
{
  const s = slide('ESB — Hub Central', 'Registro de servicios · Ruteo de mensajes · Log de tráfico');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'ESB — Hub Central', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'Registro de servicios · Ruteo de mensajes · Log de tráfico', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // ESB central — más alto para abarcar todos los servicios (y: 1.8 → 5.8)
  rr(s, 4.9, 1.8, 3.55, 4.0, C.esb_m, C.esb, 0.15);
  txt(s, '🚌  ESB', 4.9, 2.3, 3.55, 0.5, { fontSize: 16, bold: true, color: C.esb, align: 'center' });
  txt(s, ':5000', 4.9, 2.78, 3.55, 0.3, { fontSize: 11, color: C.mu, align: 'center' });
  txt(s, 'Registro', 4.9, 3.2, 3.55, 0.3, { fontSize: 10.5, color: C.mu, align: 'center' });
  txt(s, 'Router de mensajes', 4.9, 3.52, 3.55, 0.3, { fontSize: 10.5, color: C.mu, align: 'center' });
  txt(s, 'Log de tráfico', 4.9, 3.84, 3.55, 0.3, { fontSize: 10.5, color: C.mu, align: 'center' });

  // Servicios (posiciones verticales dentro del rango del ESB, sin diagonales)
  // center_y: product=2.425, customer=3.925, order=5.425 — ESB cubre 1.8-5.8 ✓
  const services = [
    { label: '📦 product-service', sub: ':5001 · 10 productos', color: C.prod, x: 0.4, y: 2.0  },
    { label: '👤 customer-service', sub: ':5002 · 8 clientes',  color: C.cust, x: 0.4, y: 3.5  },
    { label: '🛒 order-service',    sub: ':5003 · pedidos',      color: C.ord,  x: 0.4, y: 5.0  },
    { label: '🖥️  consumer-app',    sub: ':5080 · dashboard',    color: C.mu,   x: 9.8, y: 3.5  },
  ];
  services.forEach(sv => {
    rr(s, sv.x, sv.y, 2.8, 0.85, C.sf, sv.color, 0.1);
    txt(s, sv.label, sv.x + 0.1, sv.y + 0.08, 2.6, 0.38, { fontSize: 12, bold: true, color: sv.color });
    txt(s, sv.sub,   sv.x + 0.1, sv.y + 0.46, 2.6, 0.30, { fontSize: 10, color: C.mu });
  });

  // Flechas register — todas horizontales, dimensiones positivas
  // center_y de cada servicio = y + 0.425
  const regArrow = { line: { color: C.esb, width: 1.5, dashType: 'dash' }, endArrowType: 'arrow' };
  s.addShape(pptx.ShapeType.line, { x: 3.2, y: 2.425, w: 1.7, h: 0, ...regArrow }); // product → ESB
  s.addShape(pptx.ShapeType.line, { x: 3.2, y: 3.925, w: 1.7, h: 0, ...regArrow }); // customer → ESB
  s.addShape(pptx.ShapeType.line, { x: 3.2, y: 5.425, w: 1.7, h: 0, ...regArrow }); // order → ESB

  // Flecha consumer → ESB: dibujamos de ESB-derecho a consumer, startArrow en ESB edge
  // startArrowType pone el arrowhead al inicio (8.45) apuntando hacia consumer = petición entrante al ESB ✓
  s.addShape(pptx.ShapeType.line, {
    x: 8.45, y: 3.925, w: 1.35, h: 0,
    line: { color: C.mu, width: 1.5 }, startArrowType: 'arrow',
  });

  // Etiquetas
  txt(s, '① register', 3.2, 2.13, 1.7, 0.25, { fontSize: 8.5, color: C.esb, align: 'center' });
  txt(s, '① register', 3.2, 3.63, 1.7, 0.25, { fontSize: 8.5, color: C.esb, align: 'center' });
  txt(s, '① register', 3.2, 5.13, 1.7, 0.25, { fontSize: 8.5, color: C.esb, align: 'center' });
  txt(s, 'GET /bus/*',  8.45, 3.65, 1.35, 0.25, { fontSize: 8.5, color: C.mu, align: 'center' });

  // Descripción
  rr(s, 0.4, 6.35, 12.53, 0.65, C.sf, C.sf2, 0.1);
  txt(s, '🔌  Registro automático en Docker:', 0.6, 6.45, 3.5, 0.3, { fontSize: 10.5, bold: true, color: C.esb });
  txt(s, 'ESB arranca primero (healthcheck). Los servicios esperan y luego se registran con hasta 10 reintentos. El Consumer App llama siempre al ESB — nunca directamente a un servicio.',
    0.6, 6.75, 12.1, 0.2, { fontSize: 9.5, color: C.mu });

  footerBar(s);
}

// ── SLIDE 5: Contratos de Servicio ───────────────────────────────────────────
{
  const s = slide('Contratos de Servicio', 'La interfaz formal de cada servicio — expuesta en GET /contract');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Contratos de Servicio', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'La interfaz formal de cada servicio — expuesta en GET /contract', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Contrato products (izquierda)
  codeBox(s, [
    '// GET /bus/products/contract',
    '{',
    '  "name": "product-service",',
    '  "version": "1.0.0",',
    '  "endpoints": [',
    '    { "GET":  "/products" },',
    '    { "GET":  "/products/:id" },',
    '    { "PUT":  "/products/:id/stock" },',
    '    { "POST": "/products" }',
    '  ]',
    '}',
  ], 0.4, 0.85, 5.9, 3.6, 'products contract');

  // Contrato orders (derecha - más interesante)
  codeBox(s, [
    '// GET /bus/orders/contract',
    '{',
    '  "name": "order-service",',
    '  "version": "1.0.0",',
    '  "dependencies": [',
    '    "products (via ESB)",',
    '    "customers (via ESB)"',
    '  ],',
    '  "endpoints": [',
    '    { "POST": "/orders" },',
    '    { "PUT":  "/orders/:id/status" }',
    '  ]',
    '}',
  ], 6.7, 0.85, 6.23, 3.6, 'orders contract (con dependencias)');

  // Puntos clave
  const points = [
    { icon: '📋', title: '¿Qué es el contrato?', body: 'Define los endpoints, métodos, rutas y tipos de datos que expone el servicio. Es la "ficha técnica" visible sin leer el código.' },
    { icon: '🔗', title: 'El campo dependencies', body: 'Solo el Order Service lo tiene — declara que orquesta a products y customers via ESB. Documenta la orquestación sin código.' },
    { icon: '🔍', title: 'Consultable desde el bus', body: 'curl http://localhost:5000/bus/orders/contract — el ESB enruta la petición al servicio real.' },
  ];
  points.forEach((p, i) => {
    const y = 4.65 + i * 0.82;
    rr(s, 0.4, y, 12.53, 0.72, C.sf, C.sf2, 0.08);
    txt(s, p.icon + '  ' + p.title, 0.6, y + 0.06, 3, 0.3, { fontSize: 11, bold: true, color: C.esb });
    txt(s, p.body, 3.7, y + 0.06, 9.1, 0.6, { fontSize: 10.5, color: C.mu });
  });

  footerBar(s);
}

// ── SLIDE 6: Código — ESB Router ─────────────────────────────────────────────
{
  const s = slide('Código: ESB Router', 'esb/server.js — el núcleo del bus de integración');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Código: ESB Router', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'esb/server.js — el núcleo del bus de integración', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Registro de servicio (izquierda)
  codeBox(s, [
    '// Registro: POST /register',
    'app.post("/register", (req, res) => {',
    '  const { name, url, contract } = req.body',
    '  registry[name] = { url, contract,',
    '    registeredAt: new Date() }',
    '  res.json({ ok: true, name })',
    '})',
    '',
    '// Consultar servicios',
    'app.get("/services", (req, res) => {',
    '  res.json(Object.values(registry))',
    '})',
  ], 0.4, 0.85, 6.1, 3.7, 'registro');

  // Router (derecha)
  codeBox(s, [
    '// Ruteo: /bus/:service/*',
    'app.all("/bus/:service/*", async (req, res) => {',
    '  const svc = registry[req.params.service]',
    '  if (!svc) return res.status(404).json(…)',
    '',
    '  const suffix = req.originalUrl',
    '    .replace(`/bus/${service}`, "")',
    '  const targetUrl = svc.url + suffix',
    '',
    '  const response = await fetch(targetUrl, {',
    '    method: req.method, body: …',
    '  })',
    '  // Log tráfico + devolver respuesta',
    '})',
  ], 6.7, 0.85, 6.23, 3.7, 'router');

  // Callouts
  const callouts = [
    { color: C.esb, label: 'registry[name]', desc: 'Diccionario en memoria { products: { url, contract }, customers: {…}, orders: {…} }.' },
    { color: C.ok,  label: 'suffix',         desc: 'Preserva el path completo: /bus/products/products/1 → /products/1.' },
    { color: C.cust,label: 'fetch() forward', desc: 'Copia método, headers y body al servicio real. La respuesta vuelve tal cual al caller.' },
  ];
  callouts.forEach((c, i) => {
    const y = 4.8 + i * 0.75;
    rr(s, 0.4, y, 12.53, 0.65, C.sf, C.sf2, 0.08);
    rr(s, 0.4, y, 2.8, 0.65, darkOf(c.color), c.color, 0.08);
    txt(s, c.label, 0.55, y + 0.06, 2.55, 0.5, { fontSize: 11, bold: true, fontFace: 'Cascadia Code', color: c.color, valign: 'middle' });
    txt(s, c.desc, 3.4, y + 0.06, 9.4, 0.5, { fontSize: 10.5, color: C.mu, valign: 'middle' });
  });

  footerBar(s);
}

// ── SLIDE 7: Código — Order Service Orquestación ────────────────────────────
{
  const s = slide('Código: Order Service — Orquestación', 'order-service/server.js — cómo coordina a los otros servicios vía ESB');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Código: Order Service — Orquestación', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'order-service/server.js — cómo coordina a los otros servicios vía ESB', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  codeBox(s, [
    '// POST /orders — orquestación completa',
    'const ESB = process.env.ESB_URL  // http://esb:3000',
    '',
    '// 1. Validar cliente vía ESB',
    'const r1 = await fetch(`${ESB}/bus/customers/customers/${customerId}`)',
    'if (!r1.ok) return res.status(400).json({ error: "Cliente no encontrado" })',
    'const customer = await r1.json()',
    '',
    '// 2. Verificar stock vía ESB',
    'const r2 = await fetch(`${ESB}/bus/products/products/${item.productId}`)',
    'const product = await r2.json()',
    'if (product.stock < item.quantity)',
    '  return res.status(409).json({ error: "Stock insuficiente" })',
    '',
    '// 3. Crear pedido',
    'orders.push(order)',
    '',
    '// 4. Descontar stock — fire-and-forget (no bloquea la respuesta)',
    'fetch(`${ESB}/bus/products/products/${id}/stock`, {',
    '  method: "PUT", body: JSON.stringify({ delta: -item.quantity })',
    '}).catch(() => {})',
    '',
    'res.status(201).json(order)',
  ], 0.4, 0.85, 8.3, 6.3, 'order-service · POST /orders');

  // Callouts derecha
  const co = [
    { y: 0.95, color: C.cust, label: '① Validar cliente', desc: '400 si no existe' },
    { y: 2.3,  color: C.prod, label: '② Verificar stock', desc: '409 si insuficiente' },
    { y: 4.05, color: C.ok,   label: '③ Crear pedido', desc: 'Guardado en memoria' },
    { y: 4.78, color: C.esb,  label: '④ Fire-and-forget', desc: 'Async, sin await' },
  ];
  co.forEach(c => {
    rr(s, 8.9, c.y, 4.03, 0.65, C.sf, c.color, 0.08);
    txt(s, c.label, 9.05, c.y + 0.06, 2.8, 0.28, { fontSize: 10.5, bold: true, color: c.color });
    txt(s, c.desc, 9.05, c.y + 0.33, 2.8, 0.25, { fontSize: 9.5, color: C.mu });
  });

  footerBar(s);
}

// ── SLIDE 8: Ventajas y Desventajas ─────────────────────────────────────────
{
  const s = slide('SOA — Ventajas y Desventajas', 'Un ESB no es la solución a todo — hay que conocer sus limitaciones');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'SOA — Ventajas y Desventajas', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'Un ESB no es la solución a todo — hay que conocer sus limitaciones', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Ventajas
  rr(s, 0.4, 0.9, 6.1, 0.4, C.ok_m, C.ok, 0.1);
  txt(s, '✅  Ventajas', 0.6, 0.94, 6, 0.32, { fontSize: 13, bold: true, color: C.ok });

  const pros = [
    ['Desacoplamiento', 'Los servicios no se conocen entre sí — solo conocen el nombre en el bus.'],
    ['Contrato formal', 'Cada servicio define su interfaz. Consumidores no necesitan leer el código.'],
    ['Registro central', 'Sabés qué servicios existen, qué versión tienen y qué endpoints exponen.'],
    ['Log de tráfico', 'Auditoría completa: qué se llamó, cuándo, con qué respuesta y en cuánto tiempo.'],
    ['Reemplazable', 'Cambiar tecnología de un servicio no afecta a los demás (solo cambia la URL en el ESB).'],
  ];
  pros.forEach((p, i) => {
    const y = 1.45 + i * 0.88;
    rr(s, 0.4, y, 6.1, 0.78, C.sf, C.sf2, 0.08);
    txt(s, '✓  ' + p[0], 0.6, y + 0.06, 5.8, 0.3, { fontSize: 11, bold: true, color: C.ok });
    txt(s, p[1], 0.6, y + 0.36, 5.8, 0.35, { fontSize: 10, color: C.mu });
  });

  // Desventajas
  rr(s, 6.8, 0.9, 6.13, 0.4, C.err_m, C.err, 0.1);
  txt(s, '❌  Desventajas', 7.0, 0.94, 6, 0.32, { fontSize: 13, bold: true, color: C.err });

  const cons = [
    ['SPOF — Punto único de fallo', 'Si el ESB cae, todo el sistema se detiene. Requiere alta disponibilidad en producción.'],
    ['Latencia adicional', 'Cada llamada entre servicios hace un salto extra por el bus. No apto para tiempo real estricto.'],
    ['Complejidad del bus', 'El ESB se vuelve complejo con el tiempo: transformaciones, seguridad, throttling, SLAs.'],
    ['Cuello de botella', 'Todo el tráfico pasa por un punto. Requiere escalar el bus antes que los servicios.'],
    ['Consistencia distribuida', 'Transacciones que abarcan varios servicios requieren Saga Pattern o 2PC.'],
  ];
  cons.forEach((c, i) => {
    const y = 1.45 + i * 0.88;
    rr(s, 6.8, y, 6.13, 0.78, C.sf, C.sf2, 0.08);
    txt(s, '✗  ' + c[0], 7.0, y + 0.06, 5.9, 0.3, { fontSize: 11, bold: true, color: C.err });
    txt(s, c[1], 7.0, y + 0.36, 5.9, 0.35, { fontSize: 10, color: C.mu });
  });

  // Nota ESB lite
  rr(s, 0.4, 6.58, 12.53, 0.55, C.esb_d, C.esb, 0.1);
  txt(s, '💡  ESB ligero (este proyecto) vs ESB empresarial (WSO2, MuleSoft):', 0.6, 6.64, 5, 0.28, { fontSize: 10, bold: true, color: C.esb });
  txt(s, 'Este ESB demuestra el patrón. Un ESB empresarial agrega: transformación de formatos, políticas de seguridad, throttling, SLAs, colas de mensajes y métricas detalladas.',
    0.6, 6.88, 12.1, 0.2, { fontSize: 9, color: C.mu });

  footerBar(s);
}

// ── SLIDE 9: Flujo Completo ──────────────────────────────────────────────────
{
  const s = slide('Flujo Completo: Creación de un Pedido', '8 llamadas coordinadas por el ESB — desde el browser hasta el inventario');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Flujo Completo: Creación de un Pedido', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, '8 llamadas coordinadas por el ESB — desde el browser hasta el inventario', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Actores
  const actors = [
    { label: '🖥️\nApp', color: C.mu, x: 0.5 },
    { label: '🚌\nESB', color: C.esb, x: 2.8 },
    { label: '🛒\nOrders', color: C.ord, x: 5.1 },
    { label: '👤\nCustomers', color: C.cust, x: 7.6 },
    { label: '📦\nProducts', color: C.prod, x: 10.4 },
  ];
  actors.forEach(a => {
    rr(s, a.x, 0.9, 1.5, 0.7, C.sf, a.color, 0.1);
    txt(s, a.label, a.x, 0.92, 1.5, 0.66, { fontSize: 10, bold: true, color: a.color, align: 'center', valign: 'middle' });
  });

  // Líneas verticales de los actores
  const actorCenters = [1.25, 3.55, 5.85, 8.35, 11.15];
  actorCenters.forEach(cx => {
    s.addShape(pptx.ShapeType.line, { x: cx, y: 1.62, w: 0, h: 5.25, line: { color: C.sf2, width: 1, dashType: 'dash' } });
  });

  // Llamadas (flechas horizontales)
  const calls = [
    { from: 0, to: 1,  y: 1.95, label: '① POST /bus/orders/orders', color: C.mu },
    { from: 1, to: 2,  y: 2.25, label: '② POST /orders', color: C.esb },
    { from: 2, to: 1,  y: 2.6,  label: '③ GET /bus/customers/customers/:id', color: C.ord },
    { from: 1, to: 3,  y: 2.9,  label: '④ GET /customers/:id', color: C.esb },
    { from: 3, to: 1,  y: 3.25, label: '⑤ { id, name, tier }', color: C.cust, dashed: true },
    { from: 1, to: 2,  y: 3.55, label: '⑥ customer data', color: C.esb, dashed: true },
    { from: 2, to: 1,  y: 3.9,  label: '⑦ GET /bus/products/products/:id', color: C.ord },
    { from: 1, to: 4,  y: 4.2,  label: '⑧ GET /products/:id', color: C.esb },
    { from: 4, to: 1,  y: 4.55, label: '⑨ { price, stock }', color: C.prod, dashed: true },
    { from: 1, to: 2,  y: 4.85, label: '⑩ product data', color: C.esb, dashed: true },
    { from: 2, to: 1,  y: 5.25, label: '⑪ PUT /bus/products/:id/stock {delta:-1}', color: C.ok },
    { from: 1, to: 4,  y: 5.55, label: '⑫ PUT /products/:id/stock', color: C.esb },
    { from: 2, to: 0,  y: 5.95, label: '⑬ 201 Created { order }', color: C.ok, dashed: true },
  ];

  calls.forEach(c => {
    const x1 = actorCenters[c.from];
    const x2 = actorCenters[c.to];
    const going = x2 > x1;
    // No pasar undefined — usar spread condicional para evitar XML inválido
    const arrowProps = going ? { endArrowType: 'arrow' } : { startArrowType: 'arrow' };
    s.addShape(pptx.ShapeType.line, {
      x: Math.min(x1, x2), y: c.y,
      w: Math.abs(x2 - x1), h: 0,
      line: { color: c.color, width: 1.2, dashType: c.dashed ? 'dash' : 'solid' },
      ...arrowProps,
    });
    const lx = Math.min(x1, x2) + 0.05;
    const lw = Math.abs(x2 - x1) - 0.1;
    txt(s, c.label, lx, c.y - 0.23, lw, 0.22, { fontSize: 7.5, color: c.color, align: 'center' });
  });

  footerBar(s);
}

// ── SLIDE 10: Tests ──────────────────────────────────────────────────────────
{
  const s = slide('Tests — 67/67 ✅', '43 unitarios sin Docker · 24 integración completa vía ESB');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, 'Tests — 67/67 ✅', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, '43 unitarios sin Docker · 24 integración completa vía ESB', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Suites (tres + integración)
  const suites = [
    { icon: '📦', name: 'product-service', tests: 17, port: '3991', color: C.prod,
      cases: ['health, contract', 'CRUD, filtros por categoría', 'stock delta +/-', 'stock insuficiente 409'] },
    { icon: '👤', name: 'customer-service', tests: 14, port: '3992', color: C.cust,
      cases: ['health, contract', 'CRUD, filtros ciudad/tier', 'email duplicado 409', 'GET /customers/:id'] },
    { icon: '🛒', name: 'order-service', tests: 12, port: '3993', color: C.ord,
      cases: ['health, contract', 'pedido válido (mock ESB)', 'cliente inexistente 400', 'stock cero 409'] },
  ];
  suites.forEach((suite, i) => {
    const x = 0.4 + i * 4.1;
    rr(s, x, 0.9, 3.9, 3.9, C.sf, suite.color, 0.1);
    txt(s, suite.icon + ' ' + suite.name, x + 0.12, 0.98, 3.6, 0.38, { fontSize: 12, bold: true, color: suite.color });
    txt(s, suite.tests + ' tests · port ' + suite.port, x + 0.12, 1.36, 3.6, 0.3, { fontSize: 10, color: C.mu });
    suite.cases.forEach((c, j) => {
      txt(s, '✓  ' + c, x + 0.18, 1.78 + j * 0.68, 3.5, 0.58, { fontSize: 10, color: C.tx });
    });
  });

  // Integración
  rr(s, 0.4, 5.0, 12.53, 1.25, C.sf, C.esb, 0.12);
  txt(s, '🔌  Integración — 24 tests · requiere docker-compose up', 0.6, 5.1, 9, 0.35, { fontSize: 12, bold: true, color: C.esb });
  const intTests = [
    'ESB online · 3 servicios registrados · contratos correctos',
    'Listar productos/clientes vía ESB · filtros · ID',
    'Crear pedido (orquestación) · 201 · stock decrementado',
    'Pedido cliente/stock inválido · 400/409 · log de tráfico no vacío',
  ];
  intTests.forEach((t, i) => txt(s, '✓  ' + t, 0.6, 5.5 + i * 0.3, 12, 0.28, { fontSize: 10, color: C.mu }));

  // Comandos
  rr(s, 0.4, 6.45, 12.53, 0.6, C.mono, C.sf2, 0.08);
  txt(s, '$ cd product-service && node test.js     $ cd customer-service && node test.js     $ cd order-service && node test.js     $ node test-integration.js',
    0.6, 6.52, 12, 0.5, { fontSize: 9.5, fontFace: 'Cascadia Code', color: C.ok });

  footerBar(s);
}

// ── SLIDE 11: ¿Cuándo usar SOA? ─────────────────────────────────────────────
{
  const s = slide('¿Cuándo usar SOA?', 'Patrones de uso reales — y cuándo no');
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.7, fill: { color: C.sf } });
  txt(s, '¿Cuándo usar SOA?', 0.35, 0.08, 12, 0.55, { fontSize: 18, bold: true, color: C.tx });
  txt(s, 'Patrones de uso reales — y cuándo no', 0.35, 0.52, 12, 0.25, { fontSize: 10, color: C.mu });

  // Cuando sí
  rr(s, 0.4, 0.9, 12.53, 0.4, C.ok_d, C.ok, 0.1);
  txt(s, '✅  Usar SOA cuando...', 0.6, 0.95, 12, 0.3, { fontSize: 12, bold: true, color: C.ok });

  const when = [
    { icon: '🏢', title: 'Múltiples equipos con dominios distintos', body: 'Cada equipo posee un servicio. El ESB es el contrato entre equipos. Cambios internos no afectan a los demás.' },
    { icon: '🔗', title: 'Integración de sistemas existentes (legado)', body: 'Empresa con ERP de 20 años que necesita hablar con una app nueva. El ESB adapta formatos sin modificar el sistema legado.' },
    { icon: '📋', title: 'Auditoría y gobernanza de APIs', body: 'Banco, gobierno, salud: el ESB centraliza el log de todas las llamadas entre sistemas para trazabilidad y cumplimiento normativo.' },
    { icon: '🔄', title: 'Reutilización de servicios entre aplicaciones', body: 'El servicio de clientes del ESB lo usan ventas, soporte y facturación. Cada uno lo consume sin saber de los demás.' },
  ];
  when.forEach((w, i) => {
    const y = 1.42 + i * 1.05;
    rr(s, 0.4, y, 12.53, 0.9, C.sf, C.sf2, 0.08);
    txt(s, w.icon + '  ' + w.title, 0.6, y + 0.08, 5, 0.32, { fontSize: 11, bold: true, color: C.tx });
    txt(s, w.body, 0.6, y + 0.42, 12, 0.42, { fontSize: 10, color: C.mu });
  });

  // Cuando no
  rr(s, 0.4, 5.65, 12.53, 0.4, C.err_d, C.err, 0.1);
  txt(s, '❌  No usar SOA cuando...', 0.6, 5.7, 12, 0.3, { fontSize: 12, bold: true, color: C.err });

  const whenNot = [
    '🚀  Startup o proyecto nuevo con un solo equipo → Monolito, agregá complejidad cuando la necesitás.',
    '⚡  Necesitás latencia &lt;10ms entre servicios → el bus agrega saltos de red innecesarios.',
    '🌩️  Escala masiva cloud-native → Microservicios con Kubernetes, service mesh y event streaming.',
  ];
  whenNot.forEach((w, i) => txt(s, w, 0.6, 6.15 + i * 0.35, 12, 0.32, { fontSize: 10.5, color: C.mu }));

  footerBar(s);
}

// ── SLIDE 12: Cierre ─────────────────────────────────────────────────────────
{
  const s = pptx.addSlide();
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: C.esb } });

  // Título
  txt(s, 'Resumen', 0.7, 0.55, 12, 0.6, { fontSize: 26, bold: true, color: C.tx });
  txt(s, 'T2: Arquitectura SOA con ESB — TechStore Perú', 0.7, 1.12, 12, 0.4, { fontSize: 13, color: C.mu });

  // Bloques de resumen
  const summary = [
    { icon: '🚌', title: 'ESB custom en Node.js', body: 'Registro, ruteo y log de tráfico. Todos los servicios se comunican exclusivamente a través del bus.', color: C.esb },
    { icon: '📦', title: '3 servicios desacoplados', body: 'Products, Customers, Orders. Cada uno con contrato, datos seed peruanos y tests independientes.', color: C.prod },
    { icon: '🛒', title: 'Orquestación real', body: 'Order Service coordina a los otros dos vía ESB: valida cliente → verifica stock → crea pedido → descuenta inventario.', color: C.ord },
    { icon: '✅', title: '67 tests automatizados', body: '43 unitarios (sin Docker) + 24 integración completa. Cubren el flujo feliz y los casos de error.', color: C.ok },
  ];
  summary.forEach((item, i) => {
    const x = 0.7 + (i % 2) * 6.2;
    const y = 1.7 + Math.floor(i / 2) * 1.8;
    rr(s, x, y, 5.9, 1.55, C.sf, item.color, 0.12);
    txt(s, item.icon + '  ' + item.title, x + 0.15, y + 0.12, 5.6, 0.4, { fontSize: 13, bold: true, color: item.color });
    txt(s, item.body, x + 0.15, y + 0.55, 5.6, 0.85, { fontSize: 10.5, color: C.mu });
  });

  // Comandos para correr
  rr(s, 0.7, 5.4, 12, 1.3, C.mono, C.sf2, 0.12);
  txt(s, 'Para correr:', 0.9, 5.5, 4, 0.3, { fontSize: 11, bold: true, color: C.mu });
  const cmds = [
    'docker-compose up --build',
    '# Dashboard:  http://localhost:5080',
    '# ESB:        http://localhost:5000/services',
    'node test-integration.js',
  ];
  cmds.forEach((cmd, i) => txt(s, cmd, 0.9, 5.82 + i * 0.28, 11.6, 0.26, { fontSize: 10, fontFace: 'Cascadia Code', color: i === 0 || i === 3 ? C.ok : C.mu }));

  // Footer
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 7.3, w: 13.33, h: 0.2, fill: { color: C.esb } });
  txt(s, 'Arquitectura de Software T2 · Universidad · 2026 · github.com/arquitectura_t2', 0.5, 7.28, 12.3, 0.22, { fontSize: 8, color: C.mu });
}

// ── Generar archivo ──────────────────────────────────────────────────────────
pptx.writeFile({ fileName: '../arquitectura-t2.pptx' })
  .then(() => console.log('✅  arquitectura-t2.pptx generado'))
  .catch(console.error);
