# night-shop
Small shop API with three flaky tests planted on purpose, used to test flake-night-crew.

## Run locally

Use Node.js 22.18 or later. Generate the lockfile with
`npm install --package-lock-only --ignore-scripts`, then run `npm ci`,
`npm run typecheck`, and `npm test`. Use `npm run test:coverage` to write
`coverage/lcov.info`.

Run `npm start` to serve the API on port 3000 (override with `PORT`):

- `GET /products`
- `POST /carts/:id/items` with `{ "sku": "mug", "quantity": 1 }`
- `POST /carts/:id/checkout` with `{ "paymentToken": "demo" }` and an optional `couponCode`
