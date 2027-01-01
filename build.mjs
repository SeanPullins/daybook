import {build} from "esbuild";
await build({entryPoints:["src/main.tsx"],bundle:true,minify:true,define:{"process.env.NODE_ENV":'"production"'},format:"iife",target:"es2020",outfile:"daybook.js"});
