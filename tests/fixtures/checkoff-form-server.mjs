// Isolated browser fixture: node tests/fixtures/checkoff-form-server.mjs
// Uses Vite already supplied by Vitest. No application server or credentials.
// All save, submit, cache, and prefetch boundaries are replaced before loading.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/postcss";

const root = fileURLToPath(new URL("../../", import.meta.url));
const formPath = "/src/app/checkoff/[unitId]/[compartmentId]/checkoff-form.tsx";
const mockId = "\0checkoff-fixture-mocks";
const entryId = "/checkoff-fixture-entry.js";

const server = await createServer({
  root,
  configFile: false,
  resolve: { alias: { "@": path.join(root, "src") } },
  esbuild: { jsx: "automatic" },
  css: { postcss: { plugins: [tailwindcss()] } },
  server: { host: "127.0.0.1", port: Number(process.env.CHECKOFF_FIXTURE_PORT ?? 4173), strictPort: true },
  plugins: [{
    name: "isolated-checkoff-fixture",
    enforce: "pre",
    resolveId(source, importer) {
      if (source === entryId) return source;
      if (
        (source === "./actions" && importer?.includes("checkoff-form.tsx")) ||
        source.endsWith("/lib/checkoff-cache") ||
        source.endsWith("/components/unit-summary-prefetch")
      ) return mockId;
    },
    load(id) {
      if (id === mockId) return `
        window.fixtureCalls ??= { saves: [], submits: [] };
        export async function saveCheckData(...args) {
          window.fixtureCalls.saves.push(structuredClone(args));
        }
        export async function submitCheckData(...args) {
          window.fixtureCalls.submits.push(structuredClone(args));
        }
        export function writeCachedFormSetup() {}
        export async function prefetchUnitSummary() {}
      `;
      if (id === entryId) return `
        import { createElement } from "react";
        import { createRoot } from "react-dom/client";
        import { CheckoffForm } from "${formPath}${process.env.CHECKOFF_BASELINE === "1" ? "?baseline" : ""}";
        import "/src/app/globals.css";
        const targetType = new URLSearchParams(location.search).get("target") === "kit" ? "kit" : "compartment";
        const items = [
          { id: "condition", sort_order: 0, input_type: "condition", par_level: null, equipment_catalog: { name: "Oxygen cylinder" } },
          { id: "quantity", sort_order: 1, input_type: "quantity", par_level: 4, equipment_catalog: { name: "Gauze" } },
          { id: "checkbox", sort_order: 2, input_type: "checkbox", par_level: null, equipment_catalog: { name: "Safety check" } },
          { id: "long", sort_order: 3, input_type: "condition", par_level: null, equipment_catalog: { name: "Long historical reading" } },
          { id: "absent", sort_order: 4, input_type: "condition", par_level: null, equipment_catalog: { name: "No history" } },
        ];
        createRoot(document.getElementById("root")).render(createElement("main", { className: "min-h-screen bg-slate-100 px-5 py-6" },
          createElement("section", { className: "mx-auto max-w-3xl space-y-5" },
            createElement("h1", { className: "text-2xl font-black" }, "Isolated " + targetType + " fixture"),
            createElement(CheckoffForm, {
              unitId: "fixture-unit", compartmentId: "fixture-target", targetType, items,
              initialData: { condition: { status: "OK", value: "200" }, quantity: 4, checkbox: true },
              previousData: { condition: { status: "Low", value: "85" }, quantity: 0, checkbox: false,
                long: { status: "Low", value: "reading".repeat(40) } },
              shiftDate: "2026-12-01", shiftPeriod: "daily", sourceName: "Fixture"
            })
          )
        ));
      `;
    },
    transform(code, id) {
      if (id.includes("checkoff-form.tsx?baseline")) {
        return code
          .replace('const itemMeta = `Previous: ${formatCheckoffPreviousValue(item.input_type, previousData[item.id])}`;',
            'const prev = previousData[item.id] ?? "-"; const itemMeta = `Prev: ${typeof prev === "object" ? JSON.stringify(prev) : String(prev)}`;')
          .replace(" [overflow-wrap:anywhere]", "");
      }
    },
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/") return next();
        const html = await vite.transformIndexHtml("/", `<!doctype html>
          <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isolated checkoff fixture</title></head>
          <body><div id="root"></div><script type="module" src="${entryId}"></script></body></html>`);
        res.setHeader("Content-Type", "text/html");
        res.end(html);
      });
    },
  }],
});

await server.listen();
server.printUrls();
