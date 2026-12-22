const origins=["https://lebangdinh.github.io"];
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function historyRequest(req,db){
 if(req.method!=="POST"||!req.headers.get("content-type")?.startsWith("text/plain"))return json({},405);
 const {op,token,uid,payload,after}=JSON.parse(await (await readBytes(req.body,1751000)).text());
 const ok=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{43}$/.test(x);
 if(!ok(token))return json({},400);
 const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));
 const ch=btoa(String.fromCharCode(...hash));
 const query=sql=>db.prepare(sql);
 if(op==="list"){
  if(!Number.isSafeInteger(after)||after<0)return json({},400);
  const page=await query("SELECT seq,uid,length(payload)=0 AS deleted FROM history WHERE channel=? AND seq>? ORDER BY seq LIMIT 200").bind(ch,after).all();
  return json({items:page.results})
 }
 if(!ok(uid))return json({},400);
 if(op==="get"){
  const row=await query("SELECT payload FROM history WHERE channel=? AND uid=?").bind(ch,uid).first();
  return json({payload:row?.payload||""})
 }
 if(op==="put"){
  if(typeof payload!=="string"||payload.length<50||payload.length>1750000||/[^A-Za-z0-9_=-]/.test(payload))return json({},413);
  await query("INSERT OR IGNORE INTO history(channel,uid,payload) VALUES(?,?,?)").bind(ch,uid,payload).run();
  return json({ok:true})
 }
 if(op==="delete"){
  await query("INSERT OR REPLACE INTO history(channel,uid,payload) VALUES(?,?,?)").bind(ch,uid,"").run();
  return json({ok:true})
 }
 return json({},400)
}
async function route(req,env){
 const u=new URL(req.url),p=u.searchParams;
 if(req.method==="OPTIONS")return new Response(null,{status:204});
 if(u.pathname==="/sync")return historyRequest(req,env.DB);
 if(req.method!=="GET")return json({},405);
 if(u.pathname==="/photo")return photo(p.get("url"));
 if(u.pathname==="/product"){
  const target=productURL(p.get("url")),province=p.get("province");
  if(!target||!Object.hasOwn(Retail.regions,province))return json({},400);
  const reason={};const data=await readProduct(target,province,reason);
  return data?json(data):json(reason,422)
 }
 if(u.pathname==="/")return json({service:"Sổ báo giá",version:6});
 return json({},404)
}
export default {
 async fetch(req,env){
  const origin=req.headers.get("Origin");
  if(origin&&!origins.includes(origin))return json({},403);
  let r;
  try{r=await route(req,env)}catch{r=json({error:"Dịch vụ tạm thời không phản hồi."},503)}
  if(origin){
   r.headers.set("Vary","Origin");
   r.headers.set("Access-Control-Allow-Origin",origin);
   r.headers.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");
   r.headers.set("Access-Control-Allow-Headers","Content-Type")
  }
  return r
 }
};
