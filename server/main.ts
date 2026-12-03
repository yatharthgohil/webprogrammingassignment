import { resolve } from "node:path";
import { createApp } from "./app.js";
import { openDesigns } from "./designs.js";

function parsePort(raw: string | undefined): number {
  if (raw === undefined) {
    return 3000;
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${raw}`);
  }
  return port;
}

const host = process.env.HOST ?? "127.0.0.1";
const port = parsePort(process.env.PORT);
const dbFilename = process.env.STUDIO_DB_PATH ?? resolve("data/studio.sqlite");
const clientDir = resolve("dist/client");

const designs = openDesigns({ filename: dbFilename });
const app = createApp({ designs, clientDir });
const server = app.listen(port, host, () => {
  console.log(`Watch studio listening on http://${host}:${port}`);
});

server.on("error", (error) => {
  designs.close();
  console.error(error.message);
  process.exit(1);
});

let shuttingDown = false;

function shutdown(): void {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  server.close(() => {
    designs.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
