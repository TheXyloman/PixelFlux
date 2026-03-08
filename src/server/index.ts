import { createServer } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";

const app = await createServer({
  rootDir: process.cwd()
});

try {
  await app.listen({
    port,
    host
  });
  console.log(`PixelFlux server listening on http://${host}:${port}`);
} catch (error) {
  console.error(error);
  process.exit(1);
}
