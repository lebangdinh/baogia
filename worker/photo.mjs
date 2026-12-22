async function readBytes(stream,max){
 if(!stream)throw Error("blank");
 const r=stream.getReader(),buffers=[];let n=0;
 for(;;){
  const {done,value}=await r.read();if(done)break;
  if((n+=value.byteLength)>max){await r.cancel();throw Error("limit")}
  buffers.push(value)
 }
 return new Blob(buffers)
}
async function photo(raw){
 const url=new URL(raw);
 if(!["https://cdn.tgdd.vn","https://cdnv2.tgdd.vn"].includes(url.origin)||url.username||url.password||url.href.length>1800||!/\.(jpe?g|png|webp)$/i.test(url.pathname))throw Error("url");
 const r=await fetch(url.href,{redirect:"error",signal:AbortSignal.timeout(9000),headers:{Accept:"image/jpeg,image/png,image/webp"}});
 const mime=r.headers.get("content-type")?.split(";")[0]?.toLowerCase();
 if(!r.ok||!/^image\/(png|jpeg|webp)$/.test(mime)||Number(r.headers.get("content-length"))>3500000)throw Error("mime");
 return new Response(await readBytes(r.body,3500000),{headers:{"Content-Type":mime,"X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=3600"}})
}
