import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
import {webcrypto} from "node:crypto";
const js=path=>readFileSync(path,"utf8");
const env={crypto:webcrypto,AbortSignal,URL,TextEncoder,TextDecoder,btoa,atob,location:{hostname:"localhost"}};
const mem=new Map();
env.fetch=async(_,request)=>{
 const {op,token,uid,payload}=JSON.parse(request.body);
 assert(!request.body.includes("Khách minh hoạ"));
 if(!mem.has(token))mem.set(token,new Map());
 const docs=mem.get(token);
 if(op==="put")docs.set(uid,payload);
 if(op==="delete")docs.set(uid,"");
 return Response.json({ok:true,payload:docs.get(uid),items:[...docs].map(([uid,v],seq)=>({seq:seq+1,uid,deleted:!v}))})
};
const {columnPlan,readMapped,SyncKit}=vm.runInNewContext(js("src/tools.js")+"\n"+js("src/sync.js")+"\n;({columnPlan,readMapped,SyncKit})",env);
const data=[["Bảng giá"],["Giá sau giảm","Tên hàng hoá","Giá bán lẻ","SL"],["250000","Hàng thử","300000","2"]];
const plan=columnPlan(data);
assert.equal(readMapped(data,plan.header,plan.cols),"Hàng thử\t2\t300000\t250000");
const code=await SyncKit.create(),source=await SyncKit.connect(code),peer=await SyncKit.connect(code),other=await SyncKit.connect(await SyncKit.create());
const uid=await source.put({when:1000,snapshot:{client:"Khách minh hoạ",items:[]}});
assert.equal((await peer.get(uid)).snapshot.client,"Khách minh hoạ");
assert.equal(await other.get(uid),undefined);
await peer.remove(uid);assert.equal((await source.list()).get(uid),true);
assert.equal(await source.get(uid),undefined);
console.log("OK: column mapping, pairing, isolated histories, deletion");
