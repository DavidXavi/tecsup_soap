# TechStore Perú — Arquitectura SOA con ESB

Sistema de gestión de pedidos de una tienda de electrónicos implementado con arquitectura SOA (Service-Oriented Architecture) y un Enterprise Service Bus (ESB) como capa de integración.

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                    TechStore Perú SOA                           │
│                                                                 │
│  ┌──────────────┐         ┌─────────────────────────────────┐  │
│  │ Consumer App  │◄───────►│     ESB (Enterprise Service Bus) │  │
│  │  :8080        │         │           :3000                  │  │
│  │  Dashboard    │         │  • Registro de servicios         │  │
│  │  HTML/JS      │         │  • Ruteo de mensajes             │  │
│  └──────────────┘         │  • Log de tráfico                 │  │
│                            └────────────┬────────────────────┘  │
│                                         │                        │
│                      ┌──────────────────┼──────────────────┐    │
│                      │                  │                  │    │
│              ┌───────▼──────┐  ┌────────▼─────┐  ┌────────▼──┐ │
│              │   Products   │  │  Customers   │  │  Orders   │ │
│              │   :3001      │  │  :3002       │  │  :3003    │ │
│              │              │  │              │  │           │ │
│              │  Catálogo    │  │  Clientes    │  │ Pedidos   │ │
│              │  + Stock     │  │  + Tiers     │  │ (orquesta)│ │
│              └──────────────┘  └──────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Flujo de creación de un pedido

```
Consumer App → ESB → Order Service
                         │
                         ├──► ESB → Customer Service  (validar cliente)
                         │
                         ├──► ESB → Product Service   (verificar stock)
                         │
                         ├── crear pedido
                         │
                         └──► ESB → Product Service   (descontar stock)
```

## Servicios

| Servicio        | Puerto | Descripción                                              |
|-----------------|--------|----------------------------------------------------------|
| ESB             | 3000   | Bus de integración: registro, ruteo y log de tráfico     |
| product-service | 3001   | Catálogo de productos electrónicos y control de stock    |
| customer-service| 3002   | Registro de clientes con niveles (bronze/silver/gold)    |
| order-service   | 3003   | Pedidos — orquesta los otros dos servicios vía ESB       |
| consumer-app    | 8080   | Dashboard web que consume todos los servicios vía ESB    |

## Inicio rápido

```bash
# Construir e iniciar todo
docker-compose up --build

# Dashboard
# Abrir http://localhost:8080

# API del ESB
# Servicios registrados: http://localhost:3000/services
# Tráfico:              http://localhost:3000/traffic
```

## Contratos de servicio

Cada servicio expone su contrato en `GET /contract`. Accesibles vía ESB:

```bash
# Contrato de products
curl http://localhost:3000/bus/products/contract

# Contrato de customers
curl http://localhost:3000/bus/customers/contract

# Contrato de orders
curl http://localhost:3000/bus/orders/contract
```

## Ruteo a través del ESB

```
GET http://localhost:3000/bus/{servicio}/{ruta}
```

Ejemplos:

```bash
# Listar productos
curl http://localhost:3000/bus/products/products

# Filtrar por categoría
curl "http://localhost:3000/bus/products/products?category=laptop"

# Obtener cliente
curl http://localhost:3000/bus/customers/customers/1

# Crear pedido (orquesta 3 servicios)
curl -X POST http://localhost:3000/bus/orders/orders \
  -H "Content-Type: application/json" \
  -d '{"customerId": 1, "items": [{"productId": 3, "quantity": 1}]}'

# Ver log de tráfico ESB
curl http://localhost:3000/traffic
```

## Registro manual en el ESB

```bash
# Registrar un nuevo servicio
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "pagos", "url": "http://mi-servicio:4000", "version": "1.0.0"}'

# Ver servicios registrados
curl http://localhost:3000/services

# Desregistrar
curl -X DELETE http://localhost:3000/register/pagos
```

## Tests

### Unit tests (sin Docker)

Requieren Node.js 18+.

```bash
# Product Service
cd product-service && npm install && node test.js

# Customer Service
cd customer-service && npm install && node test.js

# Order Service (incluye mock ESB)
cd order-service && npm install && node test.js
```

### Test de integración (con Docker)

```bash
# Primero: docker-compose up
node test-integration.js
```

## Datos de prueba

**Productos seed:** 10 productos electrónicos (smartphones, laptops, audio, tablets, gaming, TV, periféricos, almacenamiento).

**Clientes seed:** 8 clientes peruanos de Lima, Arequipa, Cusco, Trujillo, Piura y Chiclayo con tiers bronze/silver/gold.

**Pedidos seed:** 3 pedidos históricos en estados variados.

## Stack

| Componente       | Tecnología              |
|------------------|-------------------------|
| Runtime          | Node.js 18              |
| Framework        | Express 4               |
| Contenedores     | Docker + Docker Compose |
| ESB              | Custom Node.js          |
| Frontend         | HTML/CSS/JS vanilla     |
| Tests            | Node.js nativo          |
