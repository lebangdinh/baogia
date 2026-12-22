import http from "node:http";
import {readFileSync,readdirSync} from "node:fs";
import app from "./dist/server/index.js";
const allowed=new Set(readdirSync("docs"));
const mime={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",woff:"font/woff",svg:"image/svg+xml",zip:"application/zip"};
const i=process.argv.indexOf("--port");
http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,"http://localhost"),p=u.pathname.slice(1)||"index.html";
  if(allowed.has(p)&&p!==".nojekyll"){
   res.writeHead(200,{"Content-Type":mime[p.split(".").at(-1)]||"text/plain"});res.end(readFileSync("docs/"+p));return
  }
  if(!["product","photo"].includes(p)||req.method!=="GET"){res.writeHead(404);res.end();return}
  const response=await app.fetch(new Request("http://localhost/"+p+u.search),{});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(Number(i<0?process.env.PORT||3000:process.argv[i+1]),"127.0.0.1");
