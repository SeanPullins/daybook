import {build} from "esbuild";
import {readFile,writeFile} from "node:fs/promises";
const version=JSON.parse(await readFile("version.json","utf8"));
if(!Number.isSafeInteger(version.build)||version.build<1)throw new Error("Invalid build number");
const html=await readFile("index.html","utf8");
await writeFile("index.html",html.replace(/(daybook\.(?:css|js)\?v=)\d+/g,(_,prefix)=>prefix+String(version.build)));
await build({entryPoints:["src/main.tsx"],bundle:true,minify:true,define:{"process.env.NODE_ENV":'"production"'},format:"iife",target:"es2020",outfile:"daybook.js"});
