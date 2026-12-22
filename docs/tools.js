"use strict";
const quoteApi="https://baogia-github-351.topzone-8858.chatgpt.site";
const retailApi=location.hostname==="lebangdinh.github.io"?quoteApi:"";
async function thumbnail(file,signature=false){
 if(!file||!/^image\/(png|jpeg|webp)$/i.test(file.type)||file.size>8500000)throw Error("Chọn ảnh JPG, PNG hoặc WebP dưới 8 MB.");
 const objectURL=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=objectURL;await image.decode();
  if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>42000000)throw Error("Kích thước ảnh quá lớn.");
  const c=document.createElement("canvas"),w=c.width=signature?400:135,h=c.height=signature?160:135;
  const ctx=c.getContext("2d"),k=Math.min(w/image.naturalWidth,h/image.naturalHeight);
  ctx.fillStyle="white";ctx.fillRect(0,0,w,h);ctx.imageSmoothingQuality="high";
  const width=image.naturalWidth*k,height=image.naturalHeight*k;
  ctx.drawImage(image,(w-width)/2,(h-height)/2,width,height);
  return c.toDataURL("image/jpeg",.84)
 }finally{URL.revokeObjectURL(objectURL)}
}
async function productPhoto(raw){
 if(!/^https:\/\/(?:cdn|cdnv2)\.tgdd\.vn\//i.test(raw))return "";
 try{
  const res=await fetch(retailApi+"/photo?url="+encodeURIComponent(raw),{signal:AbortSignal.timeout(14000),credentials:retailApi?"omit":"same-origin",referrerPolicy:"no-referrer"});
  if(res.ok)return await thumbnail(await res.blob())
 }catch{}
 try{
  const res=await fetch(raw,{mode:"cors",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(5000),referrerPolicy:"no-referrer"});
  if(res.ok&&Number(res.headers.get("content-length"))<3500000)return await thumbnail(await res.blob())
 }catch{}
 return ""
}
async function sheetFile(file){
 if(file.size>15000000)throw Error("Giới hạn mỗi tệp là 15 MB.");
 const binary=await file.arrayBuffer(),isCsv=/\.csv$/i.test(file.name);
 const utf16=new Uint8Array(binary)[0]===255;
 const input=isCsv?new TextDecoder(utf16?"utf-16le":"utf-8").decode(binary).replace(/^\uFEFF/,""):new Uint8Array(binary);
 if(!globalThis.XLSX)await new Promise((resolve,reject)=>{
  const s=document.createElement("script");s.src="./xlsx.js";s.onload=resolve;s.onerror=()=>reject(Error("Chưa tải được trình đọc bảng tính."));document.head.append(s)
 });
 const doc=XLSX.read(input,{type:isCsv?"string":"array",raw:true,cellHTML:false,cellFormula:false,cellStyles:false,sheetRows:10001});
 if(!doc.SheetNames.length)throw Error("Tệp trống.");
 return doc.SheetNames.map(name=>({name,read(){
  const tab=doc.Sheets[name];if(!tab?.["!ref"])return [];
  const range=XLSX.utils.decode_range(tab["!fullref"]||tab["!ref"]);
  if(range.e.r>=10000||range.e.c>=256)throw Error("Hãy chọn tệp có tối đa 10.000 hàng và 256 cột.");
  range.s={r:0,c:0};
  return XLSX.utils.sheet_to_json(tab,{header:1,range,raw:true,blankrows:true,defval:""}).map(r=>r.map(v=>String(v??"").trim().replace(/\s+/g," ")))
 }}))
}
function columnPlan(table,header){
 const norm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
 const rules=[/^(ten (san pham|hang|sp|model)|san pham|hang hoa|model|name|product)/,/^(sl\b|so luong|quantity|qty)/,/^(gia ban le|gia le|don gia|gia niem yet|gia goc|gia ban\b|gia$|price|retail)/,/^(gia da giam|gia sau giam|gia sau khuyen mai|gia sau km|gia khuyen mai|gia km|gia uu dai|sale|discounted)/];
 if(header==null)header=table.findIndex(row=>row.some(v=>rules[0].test(norm(v))));
 const row=table[header]||[],cols=rules.map(r=>row.findIndex(v=>r.test(norm(v))));
 if(header<0){
  const first=table.find(x=>x.some(Boolean))||[];
  const offset=first.length>=5&&/^\d+$/.test(first[0])?1:0;
  const count=first.length-offset;
  cols.splice(0,4,offset,count>=3?offset+1:-1,offset+(count>=3?2:1),count>=4?offset+3:-1)
 }
 return {header,cols}
}
function readMapped(table,header,[n,q,p,s]){
 if(n<0||p<0&&s<0)throw Error("Cần chọn cột tên hàng và ít nhất một cột giá.");
 const chosen=[n,q,p,s].filter(k=>k>=0);
 if(new Set(chosen).size!==chosen.length)throw Error("Mỗi mục cần dùng một cột riêng.");
 const out=[];
 for(let r of table.slice(header+1)){
  const name=r[n];
  if(r.some(t=>/^(tổng cộng|tạm tính|cộng các dòng|các điều khoản)/i.test(t))&&!r[p]&&!r[s])break;
  if(!name||!r[p]&&!r[s])continue;
  out.push([name,r[q]||"1",r[p]||r[s],r[s]||""].join("\t"))
 }
 return out.join("\n")
}
function setupSheets({$,show,readRows}){
 let table=[],sheets=[],request=0;
 const keys=["cName","cQty","cPrice","cSale"];
 const report=e=>{$("pmsg").textContent=e.message||"Chưa đọc được. Hãy kiểm tra bảng giá."};
 function refresh(){
  $("data").value="";$("pmsg").textContent="";
  try{
   const rows=readMapped(table,Number($("colHeader").value)-1,keys.map(k=>Number($(k).value)));
   $("data").value=rows;
   const total=readRows(rows).length;
   $("pmsg").textContent="Đã nhận "+total+" dòng. Kiểm tra và bỏ những dòng không cần trước khi thêm."
  }catch(e){report(e)}
 }
 function columns(){
  const h=Math.min(table.length,Math.max(0,Math.trunc(Number($("colHeader").value)||0)))-1;
  $("colHeader").value=h+1;
  const {cols}=columnPlan(table,h),row=table[h]||[],example=table[h+1]||[];
  const width=table.reduce((w,r)=>Math.max(w,r.length),0);
  keys.forEach((id,i)=>{
   const el=$(id);el.replaceChildren(new Option(["Chọn cột","Mặc định 1","Dùng giá sau khuyến mãi","Không dùng"][i],"-1"));
   for(let k=0;k<width;k++)el.add(new Option(XLSX.utils.encode_col(k)+" · "+String(row[k]||example[k]||"Trống").slice(0,55),k));
   el.value=String(cols[i]<width?cols[i]:-1)
  });refresh()
 }
 function select(){
  show("mapping",false);$("data").value="";
  try{
   table=sheets[Number($("sheet").value)].read();
   if(!table.length)throw Error("Trang tính trống.");
   $("colHeader").value=columnPlan(table).header+1;
   show("mapping",true);columns()
  }catch(e){report(e)}
 }
 $("sheet").onchange=select;$("colHeader").onchange=columns;
 keys.forEach(k=>$(k).onchange=refresh);
 $("file").onchange=async()=>{
  const file=$("file").files[0],id=++request;if(!file)return;
  show("mapping",false);show("sheetbox",false);$("data").value="";$("pmsg").textContent="Đang đọc bảng giá…";
  try{
   const loaded=await sheetFile(file);if(request!==id)return;
   sheets=loaded;$("sheet").replaceChildren(...sheets.map((sheet,i)=>new Option(sheet.name,i)));
   show("sheetbox",sheets.length>1);select()
  }catch(e){report(e)}
 };
 $("data").oninput=()=>{$("pmsg").textContent=""};
 return ()=>{++request;show("mapping",false);show("sheetbox",false);table=[];sheets=[];$("file").value=$("data").value=$("pmsg").textContent=""}
}
