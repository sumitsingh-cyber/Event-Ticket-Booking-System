import { defineConfig } from "vite";
export default defineConfig({
  define: {
    "import.meta.env.CATALOG_ONLY": Boolean(
      process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL,
    ),
  },
});
