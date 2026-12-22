import "./build-pages.mjs";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
mkdirSync("dist/server",{recursive:true});
writeFileSync("dist/server/index.js",["src/retail.js","worker/product.mjs","worker/photo.mjs","src/worker.mjs"].map(n=>readFileSync(n,"utf8")).join("\n"));
