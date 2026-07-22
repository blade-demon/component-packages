var fs = require("fs");
var path = require("path");

var packageRoot = process.cwd();
var workspaceRoot = path.resolve(__dirname, "..");
var dist = path.resolve(packageRoot, "dist");

if (packageRoot.indexOf(path.join(workspaceRoot, "packages") + path.sep) !== 0) {
  throw new Error("clean-package must run from a package directory");
}

fs.rmSync(dist, { recursive: true, force: true });
