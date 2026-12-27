import { defineConfig } from "vite";
import books from "./books.json" with { type: "json" };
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
export default defineConfig({ server: { proxy }, preview: { proxy } });
