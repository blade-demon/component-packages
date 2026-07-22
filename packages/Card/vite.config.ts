import { defineConfig } from "vite";
import { createLibraryConfig } from "../../build/vite.library";

export default defineConfig(function (env) {
  return createLibraryConfig({
    root: __dirname,
    globalName: "CompanyNameCard",
    styleId: "companyname-card-styles",
    format: env.mode === "cjs" ? "cjs" : "es"
  });
});
