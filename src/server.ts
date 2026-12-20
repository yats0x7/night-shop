import { createShopServer } from './http.ts';

const port = Number(process.env.PORT ?? 3000);
createShopServer().listen(port, () => console.log(`night-shop listening on port ${port}`));
