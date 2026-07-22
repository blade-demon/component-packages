import { defineConfig } from "vite";
import { createLibraryConfig } from "../../build/vite.library";

export default defineConfig(function (env) {
  return createLibraryConfig({
    root: __dirname,
    globalName: "CompanyNameButton",
    format: env.mode === "cjs" ? "cjs" : "es",
    cssStrategy: "file"
  });
});
