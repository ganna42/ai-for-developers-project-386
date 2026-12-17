import { fileURLToPath } from 'node:url';
import { buildApp } from './app';

const port = Number(process.env.PORT ?? 3000);
const webRoot =
  process.env.WEB_ROOT ?? fileURLToPath(new URL('../../web/dist/', import.meta.url));
const app = buildApp({ logger: true, webRoot });

try {
  await app.listen({ host: '0.0.0.0', port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await app.close();
    process.exit(0);
  });
}
