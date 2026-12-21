# YashhMart

A grocery storefront for browsing a catalog and submitting orders. Customers need a way to build a cart while the shop owner needs a restricted view of incoming orders.

## How it works

The browser loads the product catalog and cart interface. The Node.js server validates checkout input, calculates prices from the catalog and stores orders in PostgreSQL. The owner dashboard uses a separate credential for reading and updating orders.

| File | Responsibility |
| --- | --- |
| index.html, style.css, shop.js | Storefront and owner interface |
| catalog.js | Products, payment choices and statuses |
| http.js | Static assets and order API |
| start.js | Database pool, schema initialization and server startup |
| test.js | HTTP checks with a database stub |

## Run locally

Use Node.js 24 and a dedicated development PostgreSQL database. Give the application role schema creation rights only in that database for initial setup.

1. Run `npm install`.
2. Set the shell variables listed in [.env.example](.env.example). Generate a unique random owner password of at least 24 characters. The start script reads the process environment directly. A local file alone will not load these values.
3. Run `npm start`. Open http://localhost:10000 or use your configured port.

Add products, submit a test order with fictional contact details, then open `/owner` to review it. Use `curl http://localhost:10000/health` to check database connectivity. Keep customer records and real credentials out of logs and test fixtures.

## Verification

Run `npm test` without PostgreSQL. Tests start a temporary loopback server, check storefront assets, owner authorization and malformed submissions, and verify that checkout ignores a client-supplied total.

## Next steps

Exercise schema creation and order updates against an isolated PostgreSQL instance. Add browser tests for mobile checkout and document order retention before handling real customer data.
