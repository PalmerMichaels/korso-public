import { createServer, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { createWorkspaceSummary } from "./analytics.js";
import type { ManufacturingDataset } from "./types.js";
import { renderWebApp } from "./web.js";

const port = Number(process.env.PORT ?? 3000);
const dataPath = resolve(process.env.DATA_PATH ?? "data/seed-factory.json");

const server = createServer(async (request, response) => {
  try {
    const dataset = JSON.parse(await readFile(dataPath, "utf8")) as ManufacturingDataset;
    const summary = createWorkspaceSummary(dataset);
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

    if (url.pathname === "/api/summary") {
      send(response, 200, "application/json; charset=utf-8", JSON.stringify(summary, null, 2));
      return;
    }

    if (url.pathname === "/health") {
      send(response, 200, "application/json; charset=utf-8", JSON.stringify({ ok: true, mocked: true }));
      return;
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      send(response, 200, "text/html; charset=utf-8", renderWebApp(summary));
      return;
    }

    send(response, 404, "text/plain; charset=utf-8", "Not found");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    send(response, 500, "text/plain; charset=utf-8", `Server error: ${message}`);
  }
});

server.listen(port, () => {
  console.log(`Korso public clean-room demo running at http://localhost:${port}`);
});

function send(response: ServerResponse, status: number, contentType: string, body: string): void {
  response.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store"
  });
  response.end(body);
}
