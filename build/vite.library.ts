import { UserConfig, Plugin } from "vite";
import path from "path";

function injectCssIntoJavaScript(styleId: string): Plugin {
  return {
    name: "inject-component-css",
    enforce: "post",
    generateBundle: function (_options, bundle) {
      var css = "";

      Object.keys(bundle).forEach(function (fileName) {
        var item = bundle[fileName];
        if (item.type === "asset" && fileName.slice(-4) === ".css") {
          css += typeof item.source === "string"
            ? item.source
            : Buffer.from(item.source).toString("utf8");
          delete bundle[fileName];
        }
      });

      if (!css) return;

      var injection =
        "(function(){if(typeof document==='undefined')return;" +
        "var id=" + JSON.stringify(styleId) + ";" +
        "if(document.getElementById(id))return;" +
        "var s=document.createElement('style');s.id=id;" +
        "s.appendChild(document.createTextNode(" + JSON.stringify(css) + "));" +
        "(document.head||document.getElementsByTagName('head')[0]).appendChild(s);" +
        "})();\n";

      Object.keys(bundle).forEach(function (fileName) {
        var item = bundle[fileName];
        if (item.type === "chunk" && item.isEntry) {
          item.code = injection + item.code;
        }
      });
    }
  };
}

function linkCssFromJavaScript(format: "es" | "cjs"): Plugin {
  return {
    name: "link-component-css",
    enforce: "post",
    generateBundle: function (_options, bundle) {
      var cssFiles = Object.keys(bundle).filter(function (fileName) {
        var item = bundle[fileName];
        return item.type === "asset" && fileName.slice(-4) === ".css";
      });

      if (!cssFiles.length) return;

      Object.keys(bundle).forEach(function (fileName) {
        var item = bundle[fileName];
        if (item.type !== "chunk" || !item.isEntry) return;

        var imports = cssFiles.map(function (cssFileName) {
          var relativePath = path.posix.relative(
            path.posix.dirname(fileName),
            cssFileName
          );
          var importPath = relativePath.charAt(0) === "."
            ? relativePath
            : "./" + relativePath;

          return format === "cjs"
            ? "require(" + JSON.stringify(importPath) + ");"
            : "import " + JSON.stringify(importPath) + ";";
        }).join("\n");

        item.code = imports + "\n" + item.code;
      });
    }
  };
}

export interface LibraryOptions {
  root: string;
  globalName: string;
  styleId?: string;
  format: "es" | "cjs";
  cssStrategy?: "inject" | "file";
}

export function createLibraryConfig(options: LibraryOptions): UserConfig {
  var cssStrategy = options.cssStrategy || "inject";
  var cssPlugin = cssStrategy === "file"
    ? linkCssFromJavaScript(options.format)
    : injectCssIntoJavaScript(
        options.styleId || options.globalName.toLowerCase() + "-styles"
      );

  return {
    build: {
      outDir: path.resolve(options.root, "dist", options.format),
      emptyOutDir: true,
      cssCodeSplit: false,
      lib: {
        entry: path.resolve(options.root, "src/entry.ts"),
        name: options.globalName,
        formats: [options.format]
      },
      rollupOptions: {
        external: ["react", "react-dom"],
        output: {
          entryFileNames: "index.js",
          exports: "named",
          globals: {
            react: "React",
            "react-dom": "ReactDOM"
          }
        }
      }
    },
    plugins: [cssPlugin]
  };
}
