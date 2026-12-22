"use strict";
// Every pairing has an independent key. No private key or plaintext snapshot is sent.
const SyncKit=(()=>{
 const encode=b=>{let out="";for(let i=0;i<b.length;i+=8192)out+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(out).replace(/\//g,"_").replace(/\+/g,"-").replace(/=+$/,"")};
 const decode=s=>Uint8Array.from(atob(s.replace(/_/g,"/").replace(/-/g,"+")),c=>c.charCodeAt(0));
 const utf8=s=>new TextEncoder().encode(s);
 const digest=async s=>encode(new Uint8Array(await crypto.subtle.digest("SHA-256",utf8(s))));
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 async function create(){
  const key=encode(random(32));
  return key+"."+(await digest("check-v1|"+key)).slice(0,6)
 }
 async function connect(code){
  if(!/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{6}$/.test(code)||(await digest("check-v1|"+code.slice(0,43))).slice(0,6)!==code.slice(44))throw Error("Mã ghép không đúng. Hãy sao chép đầy đủ mã trên máy đầu tiên.");
  const key=await crypto.subtle.importKey("raw",decode(code.slice(0,43)),"AES-GCM",false,["encrypt","decrypt"]);
  const token=await digest("service-v1|"+code);
  const fingerprint=entry=>digest("quote-v1|"+code+"|"+entry.when+"|"+JSON.stringify(entry.snapshot));
  async function call(op,args={}){
   const res=await fetch(quoteApi+"/sync",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(20000),
    headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({op,token,...args})});
   if(!res.ok)throw Error("Không thể kết nối dịch vụ đồng bộ.");
   return res.json()
  }
  return {
   id:fingerprint,
   async list(){
    const all=new Map();let after=0;
    for(;;){
     const {items}=await call("list",{after});
     for(const x of items){all.set(x.uid,!!x.deleted);after=x.seq}
     if(items.length<200)break
    }
    return all
   },
   async put(row){
    const uid=await fingerprint(row),iv=random(12);
    const bytes=utf8(JSON.stringify({snapshot:row.snapshot,when:row.when}));
    if(bytes.byteLength>1300000)throw Error("Báo giá trên 1,3 MB chỉ được lưu cục bộ. Hãy giảm số ảnh.");
    const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf8(uid)},key,bytes);
    const payload=encode(iv)+encode(new Uint8Array(encrypted));
    if(!(await call("put",{uid,payload})).ok)throw Error("Chưa lưu bản mã.");
    return uid
   },
   async get(uid){
    const {payload}=await call("get",{uid});if(!payload)return;
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(payload.slice(0,16)),additionalData:utf8(uid)},key,decode(payload.slice(16)));
    const row=JSON.parse(new TextDecoder().decode(plain));
    if(!Number.isSafeInteger(row.when)||row.when<=0||!Array.isArray(row.snapshot?.items)||await fingerprint(row)!==uid)throw Error("Bản ghi không hợp lệ.");
    return row
   },
   async remove(uid){if(!(await call("delete",{uid})).ok)throw Error("Chưa đồng bộ thao tác xoá.")},
   queue:"bg-removed-"+(await digest("local|"+code))
  }
 }
 return {create,connect}
})();
function setupSync({$,btn,show,confirmAction,ledger,output,historyRecord,flash,update}){
 const key="bg-351-devices";
 const saved=()=>{try{return localStorage.getItem(key)||""}catch{return ""}};
 let current=saved(),busy=false,repeat=false;
 const on=()=>!!current;
 $("pairing").innerHTML=[
  '<div class="head"><h2>Đồng bộ thiết bị</h2><small id="bg-deviceState"></small></div>',
  '<small id="bg-syncStatus" role="status"></small>',
  '<details id="bg-deviceOptions"><summary id="bg-openDevices"></summary>',
  '<p>Chỉ ghép máy cá nhân. Khi bật, lịch sử trên hai máy sẽ được gộp và mã hoá, gồm cả ảnh chữ ký. Bản nháp vẫn ở từng máy. Ai có mã đều có thể đọc hoặc xoá báo giá đã đồng bộ.</p>',
  '<div id="bg-noPair">'+btn("createCode","Tạo mã trên máy này","plus","soft")+'<label>Mã từ máy khác<input type="password" id="bg-enterCode" spellcheck="false" autocomplete="off" placeholder="Dán mã ghép thiết bị"></label>'+btn("joinCode","Ghép thiết bị","link","primary")+'</div>',
  '<div id="bg-isPaired"><label>Mã ghép riêng<input type="password" autocomplete="off" readonly placeholder="••••••••••••••••••••" id="bg-viewCode"></label>',
  '<div class="tools">'+btn("copyCode","Sao chép mã","copy","soft")+btn("revealCode","Hiện mã")+btn("disconnect","Ngắt ghép")+'</div></div></details>',
  '<div class="tools" id="bg-syncTools">'+btn("syncNow","Đồng bộ ngay","clock","soft")+'</div>'
 ].join("");
 const status=(s,bad=false)=>{$("syncStatus").textContent=s;$("syncStatus").classList.toggle("bad",bad)};
 function refresh(){
  show("noPair",!current);show("isPaired",!!current);show("syncTools",!!current);
  $("openDevices").textContent=current?"Quản lý mã ghép":"Ghép máy tính và điện thoại";
  $("deviceState").textContent=current?"Đã bật":"Đang tắt";
  $("viewCode").value="";$("viewCode").type="password";$("revealCode").textContent="Hiện mã";
  $("enterCode").value="";
  status(current?"Sẵn sàng đồng bộ.":"Lịch sử chỉ có trong trình duyệt này. Xoá dữ liệu trang sẽ xoá lịch sử cục bộ.");
  $("privacy").textContent=current?"Đồng bộ lịch sử đang bật. Nháp chỉ lưu trên máy này.":"Lịch sử chỉ lưu trên trình duyệt này."
 }
 async function removing(row){
  if(!current)return;
  const client=await SyncKit.connect(current),uid=await client.id(row);
  localStorage.setItem(client.queue,JSON.stringify([...new Set([...JSON.parse(localStorage.getItem(client.queue)||"[]"),uid])]))
 }
 async function run(){
  if(!current)return;
  if(busy){repeat=true;return}
  if(current!==saved()){current=saved();refresh();return}
  const start=current;
  const check=()=>{if(start!==saved())throw Error("Phiên ghép thiết bị đã đổi.")};
  busy=true;$("syncNow").disabled=true;status("Đang đồng bộ lịch sử…");
  try{
   const client=await SyncKit.connect(start);
   const queue=()=>JSON.parse(localStorage.getItem(client.queue)||"[]");
   for(const uid of queue()){
    check();await client.remove(uid);
    localStorage.setItem(client.queue,JSON.stringify(queue().filter(x=>x!==uid)))
   }
   const remote=await client.list(),seen=new Set();
   let up=0,down=0,skipped=0;
   for(const row of await ledger.all()){
    const uid=await client.id(row);seen.add(uid);check();
    if(remote.get(uid)){await ledger.remove(row.id);continue}
    if(remote.has(uid)||queue().includes(uid))continue;
    try{await client.put(row);up++}catch(e){if(e.message.includes("1,3 MB"))skipped++;else throw e}
   }
   for(const [uid,deleted] of remote){
    if(deleted||seen.has(uid)||queue().includes(uid))continue;
    check();const row=await client.get(uid);if(!row)continue;check();
    const q=row.snapshot;
    if(!q.items.every(p=>p&&["pct","amt","sale"].includes(p.mode)))throw Error("Báo giá không đúng định dạng.");
    if(await ledger.store(historyRecord(q,output(q).total,row.when)))down++
   }
   status("Lúc "+new Date().toLocaleTimeString("vi-VN")+" • Đã gửi "+up+", nhận "+down+" báo giá."+(skipped?" Có "+skipped+" bản trên 1,3 MB chỉ lưu tại máy.":""),!!skipped)
  }catch{
   status("Đồng bộ chưa xong. Lịch sử trên máy vẫn dùng được. Kiểm tra kết nối rồi chọn Đồng bộ ngay.",true)
  }finally{
   busy=false;$("syncNow").disabled=false;await update().catch(()=>{});
   if(repeat){repeat=false;run()}
  }
 }
 async function pair(code){
  await SyncKit.connect(code);
  localStorage.setItem(key,code);current=code;refresh();run()
 }
 $("createCode").onclick=()=>confirmAction("Bật đồng bộ lịch sử?","Toàn bộ báo giá đã lưu trên máy sẽ được mã hoá rồi gửi đến dịch vụ đồng bộ. Sao chép mã này sang máy thứ hai. Không đưa mã vào báo giá.","Tạo mã và đồng bộ",async()=>{
  await pair(await SyncKit.create());flash("Đã tạo mã. Chọn Sao chép mã và ghép máy thứ hai.")
 });
 $("joinCode").onclick=()=>confirmAction("Ghép và gộp lịch sử?","Máy này và các máy có cùng mã sẽ nhận được toàn bộ lịch sử của nhau, kể cả những lần lưu và xoá về sau.","Ghép và đồng bộ",()=>pair($("enterCode").value.trim()));
 $("copyCode").onclick=async()=>{try{await navigator.clipboard.writeText(current);flash("Đã sao chép mã. Giữ mã riêng tư.")}catch{$("viewCode").value=current;$("viewCode").type="text";$("viewCode").select();flash("Hãy sao chép mã đang chọn.")}};
 $("revealCode").onclick=()=>{
  const visible=$("viewCode").type==="text";
  $("viewCode").type=visible?"password":"text";$("viewCode").value=visible?"":current;$("revealCode").textContent=visible?"Hiện mã":"Ẩn mã"
 };
 $("disconnect").onclick=()=>confirmAction("Ngắt ghép máy này?","Bản sao đã lưu trên máy và dữ liệu đã đồng bộ vẫn còn. Hãy giữ mã riêng để ghép lại về sau.","Ngắt ghép",()=>{
  if(busy)throw Error("Chờ phiên đồng bộ hoàn thành.");
  localStorage.removeItem(key);current="";refresh()
 });
 $("syncNow").onclick=run;
 $("deviceOptions").ontoggle=()=>{if(!$("deviceOptions").open){$("viewCode").type="password";$("viewCode").value="";$("revealCode").textContent="Hiện mã"}};
 window.addEventListener("online",run);
 window.addEventListener("storage",e=>{if(e.key===key||e.key===null){current=saved();refresh()}});
 refresh();return {on,run,removing}
}
