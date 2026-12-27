import { defineConfig } from "vite";
import books from "./books.json" with { type: "json" };
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
// PDF.js loads these image decoders by filename from its worker.
const dir = fileURLToPath(
  new URL("./node_modules/pdfjs-dist/wasm/", import.meta.url),
);
const codecs = readdirSync(dir).filter(
  (n) => n.endsWith("_nowasm_fallback.js") || n.startsWith("LICENSE"),
);
const pdfImages = {
  name: "pdf-images",
  configureServer(server) {
    server.middlewares.use("/pdf-codecs", (req, res, next) => {
      const name = req.url.slice(1);
      if (!codecs.includes(name)) return next();
      res.setHeader(
        "Content-Type",
        name.endsWith(".js") ? "text/javascript" : "text/plain",
      );
      res.end(readFileSync(dir + name));
    });
  },
  generateBundle() {
    for (const name of codecs)
      this.emitFile({
        type: "asset",
        fileName: "pdf-codecs/" + name,
        source: readFileSync(dir + name),
      });
  },
};
const proxy = Object.fromEntries(
  books.map((url, i) => [
    "^/reference/" + i + "\\.pdf$",
    {
      target: "https://www.catan.com",
      changeOrigin: true,
      rewrite: () => new URL(url).pathname,
    },
  ]),
);
export default defineConfig({
  plugins: [pdfImages],
  server: { proxy },
  preview: { proxy },
});
