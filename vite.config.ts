import { defineConfig } from "vite";
export default defineConfig({
  define: {
    "import.meta.env.CATALOG_ONLY": Boolean(
      process.env.VERCEL && !process.env.DATABASE_URL,
    ),
  },
});
