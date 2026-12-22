// Paste, verify and add. A fetch result never modifies a line already in a quote.
function setupLinks({$,root,ic,btn,show,focus,fmt,cash,text,item,getFormula,xml,add}){
 const controls=$("links");
 controls.innerHTML=[
  '<div class="linkHeading"><label for="bg-url">Link sản phẩm</label><button id="bg-closeLink" type="button" class="flat" aria-label="Đóng ô dán link">'+ic("x")+'</button></div>',
  '<label class="market">Khu vực lấy giá<select id="bg-province"></select></label>',
  '<div class="urlRow"><input id="bg-url" type="url" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" maxlength="3500" aria-describedby="bg-linkStatus" placeholder="Link Điện Máy Xanh hoặc TGDĐ">',
  btn("fetchLink","Lấy dữ liệu","download","primary")+'</div>',
  '<div id="bg-linkStatus" role="status" aria-live="polite"></div>',
  '<details id="bg-helper"><summary>Lấy giá bằng Chrome / Edge trên máy tính</summary><small>Nếu máy chủ không đọc được link, có thể dùng tiện ích đọc trang sản phẩm. Chọn đúng tỉnh trên trang bán hàng rồi thử lại.</small><a href="./baogia-helper.zip" download>Tải tiện ích</a><small>Giải nén, mở mục Tiện ích mở rộng, bật Chế độ nhà phát triển, chọn Tải tiện ích đã giải nén và mở thư mục vừa giải nén. Tải lại trang báo giá.</small></details>',
  '<input id="url" type="hidden"><div id="bg-product" hidden>',
  '<div class="shopInfo"><img alt="" referrerpolicy="no-referrer" width="67" height="67" hidden id="bg-productImg"><div><a id="bg-source" rel="noreferrer noopener" target="_blank"></a><small id="bg-sourceInfo"></small></div></div>',
  '<label>Tên sản phẩm từ link<textarea id="bg-productName" maxlength="200" rows="2"></textarea></label>',
  '<div class="linkNumbers"><label>Giá bán lẻ (₫)<input id="bg-basePrice" inputmode="numeric" placeholder="Nhập giá gốc" maxlength="19"></label><label>Giá bán (₫)<input id="bg-nowPrice" inputmode="numeric" placeholder="Giá sau giảm" maxlength="19"></label><label>Số lượng<input id="bg-linkQty" inputmode="numeric" maxlength="6" value="1"></label></div>',
  '<details id="bg-copyPrice"><summary>Dán giá sao chép từ trang sản phẩm</summary><label>Dán tên, khu vực và giá từ trang bán hàng<textarea id="bg-priceText" rows="3"></textarea></label>'+btn("usePrice","Đọc giá đã dán","paste","soft")+'</details>',
  '<div class="linkTotal"><div><small>Thành tiền dự kiến</small><strong id="bg-linkTotal">—</strong></div>'+btn("addLink","Thêm vào báo giá","plus","primary")+'</div>',
  '<div role="alert" id="bg-linkError"></div></div>'
 ].join("");
 const url=$("url"),get=$("fetchLink"),hint=$("linkStatus"),name=$("productName"),price=$("basePrice"),sale=$("nowPrice"),qty=$("linkQty");
 const market=$("province"),installed=()=>document.documentElement.dataset.baogiaHelper==="2";
 const gh=location.hostname==="lebangdinh.github.io";
 show("helper",gh&&!installed());
 for(const [id,label] of Object.entries(Retail.regions).sort((a,b)=>a[1].localeCompare(b[1],"vi")))market.add(new Option(label,id));
 market.value="1020";
 try{const prev=localStorage.getItem("bg-market");if(Object.hasOwn(Retail.regions,prev))market.value=prev}catch{}
 market.onchange=()=>{try{localStorage.setItem("bg-market",market.value)}catch{} changed()};
 let photoJob=Promise.resolve(""),timer,request,seq=0,source=null,info=null;
 const status=(msg,bad=false)=>{hint.textContent=msg;hint.classList.toggle("problem",bad)};
 function stop(){
  ++seq;clearTimeout(timer);request?.abort();request=null;
  get.disabled=false;get.innerHTML=ic("download")+"Lấy dữ liệu"
 }
 function clear(){
  stop();source=info=null;photoJob=Promise.resolve("");show("product",false);show("productImg",false);
  name.value=price.value=sale.value=$("priceText").value=$("linkError").textContent="";
  $("copyPrice").open=false;qty.value="1";$("source").removeAttribute("href");
  status("Dán một link để tự lấy tên và giá. Kiểm tra khu vực trước khi thêm.")
 }
 function open(on){
  show("links",on);$("link").setAttribute("aria-expanded",String(on));$("link").classList.toggle("changed",on);
  if(on){show("pastebox",false);focus(url);if(url.value&&!source)changed();fitProduct()}
  else if(request||timer)stop()
 }
 const normalize=el=>{const v=Retail.amount(el.value);if(v)el.value=fmt(v)};
 function row(){
  const a=Retail.amount(price.value),b=Retail.amount(sale.value);
  if(!source||!name.value.trim())throw Error("Cần có tên sản phẩm.");
  if(!a||(!b&&text(sale.value)))throw Error("Kiểm tra giá sản phẩm. Nhập số tiền lớn hơn 0.");
  if(b&&b>a)throw Error("Giá bán không được cao hơn giá bán lẻ.");
  const q={name:text(name.value).replace(/\s+/g," "),qty:qty.value.trim(),price:fmt(a),disc:b&&a!==b?fmt(b):"",mode:b&&a!==b?"sale":"pct",source:source.href};
  if(info?.region&&!info.wrongRegion)q.region=info.region;
  if(info?.sku&&!info.mismatched)q.sku=info.sku;
  return q
 }
 function fitProduct(){
  if(!name.getClientRects().length)return;
  name.style.height="auto";
  name.style.height=Math.max(44,name.scrollHeight+2)+"px"
 }
 if(typeof ResizeObserver!=="undefined"){
  let previousWidth=0;
  new ResizeObserver(([e])=>{
   if(previousWidth!==e.contentRect.width){previousWidth=e.contentRect.width;fitProduct()}
  }).observe(controls)
 }
 function total(){
  $("linkError").textContent="";
  try{$("linkTotal").textContent=cash(item(row(),getFormula()).line)}catch{$("linkTotal").textContent="—"}
 }
 function display(u,p){
  if(p){
   const region=String(p.region||"").replace(/^giá (bán )?(tại|ở)\s*:?\s*/i,"").trim();
   p={...p,region};
   if(region.toLocaleLowerCase("vi")!==Retail.regions[market.value].toLocaleLowerCase("vi")){
    p.wrongRegion=true;p.price=p.sale=null
   }
  }
  info=p;source=u;
  const label=Retail.store(u),extra=p?.color&&!p.name.toLowerCase().includes(p.color.toLowerCase())?" - "+p.color:"";
  $("source").href=u.href;$("source").textContent=label+" ↗";
  const variant=u.searchParams.get("code")||p?.sku;
  $("sourceInfo").textContent=[p?.region?"Giá tại "+p.region:"Chưa rõ khu vực",variant?"Mã hàng "+variant:"",p?.color].filter(Boolean).join(" · ");
  const pic=$("productImg");pic.onerror=()=>show("productImg",false);
  if(p?.image&&!p.mismatched&&/^https:\/\/(?:cdn|cdnv2)\.tgdd\.vn\//i.test(p.image)){photoJob=productPhoto(p.image);photoJob.then(data=>{if(data&&info===p){pic.src=data;show("productImg",true)}})}
  name.value=(p?.name?p.name+extra:Retail.linkName(u)).slice(0,200);
  price.value=p?.price?fmt(p.price):"";
  sale.value=p?.sale?fmt(p.sale):"";
  if(!p)status("Chưa đọc được trang. Tên gợi ý lấy từ link. Mở trang nguồn để kiểm tra và nhập hoặc dán giá.",true);
  else if(p.wrongRegion)status("Nguồn chưa xác nhận giá tại "+Retail.regions[market.value]+". Kiểm tra khu vực trên trang bán hàng rồi dán giá.",true);
  else if(p.mismatched)status("Mã hàng trên trang khác mã trong link. Hãy kiểm tra phiên bản và nhập giá.",true);
  else if(p.soldOut)status("Trang báo hết hàng hoặc ngừng kinh doanh. Cần kiểm tra lại tình trạng và giá.",true);
  else if(!p.sale)status("Đã lấy tên nhưng chưa có giá. Kiểm tra trang nguồn rồi nhập hoặc dán giá.",true);
  else if(p.inconsistent)status("Trang có nhiều mức giá. Hãy kiểm tra lại giá và điều kiện áp dụng.",true);
  else status("Đã lấy dữ liệu. Kiểm tra phiên bản, khu vực và giá trước khi thêm.");
  $("copyPrice").open=!p?.sale;show("product",true);fitProduct();total()
 }
 function viaHelper(u,signal){
  return new Promise(resolve=>{
   const finish=data=>{window.removeEventListener("message",receive);signal.removeEventListener("abort",abort);resolve(data)};
   const abort=()=>finish(null);
   const receive=e=>{
    if(e.source!==window||e.origin!==location.origin||e.data?.type!=="baogia-result"||e.data.url!==u.href)return;
    const p=e.data.item;
    if(!p||!Retail.goodName(p.name))return finish(null);
    finish({name:Retail.goodName(p.name),sale:Retail.amount(p.sale),price:Retail.amount(p.price),image:p.image,region:p.region})
   };
   signal.addEventListener("abort",abort,{once:true});window.addEventListener("message",receive);
   root.querySelector("#url").value=u.href;window.dispatchEvent(new Event("baogia-lookup"))
  })
 }
 async function load(){
  clear();
  const u=Retail.fromShare(url.value);
  if(!u){status("Cần link chi tiết sản phẩm từ dienmayxanh.com hoặc thegioididong.com.",true);return}
  url.value=u.href;const serial=seq;const ctl=request=new AbortController();
  const time=setTimeout(()=>ctl.abort(),22000);
  get.disabled=true;get.textContent="Đang lấy…";status("Đang đọc trang "+Retail.store(u)+"…");
  try{
   let p;
   if(gh&&installed())p=await viaHelper(u,ctl.signal);
   if(!p){
    const r=await fetch(retailApi+"/product?province="+market.value+"&url="+encodeURIComponent(u.href),{signal:ctl.signal,credentials:gh?"omit":"same-origin",cache:"no-store",referrerPolicy:"no-referrer"});
    p=r.ok?await r.json():null
   }
   if(seq===serial)display(u,p?.name?p:null)
  }catch{if(seq===serial)display(u,null)}
  finally{clearTimeout(time);if(seq===serial){request=null;get.disabled=false;get.innerHTML=ic("download")+"Lấy lại"}}
 }
 function changed(){
  clear();const u=Retail.fromShare(url.value);
  if(u){status("Đã nhận link "+Retail.store(u)+". Đang chuẩn bị lấy dữ liệu…");timer=setTimeout(load,480)}
  else if(url.value.trim())status("Dùng link chi tiết sản phẩm Điện Máy Xanh hoặc Thế Giới Di Động.",true)
 }
 $("link").onclick=()=>open(controls.hidden);
 $("closeLink").onclick=()=>{open(false);focus($("link"))};
 get.onclick=load;url.oninput=changed;
 url.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(!request)load()}};
 name.oninput=()=>{fitProduct();total()};
 for(const el of [qty,sale,price])el.oninput=total;
 for(const el of [sale,price])el.onblur=()=>normalize(el);
 $("usePrice").onclick=()=>{
  const values=Retail.fromBlock($("priceText").value);
  const lines=$("priceText").value.split(/\n/).map(x=>x.trim()).filter(Boolean);
  const where=lines.findIndex(t=>/^giá (bán )?(tại|ở)/i.test(t));
  if(values.region&&values.region.toLocaleLowerCase("vi")!==Retail.regions[market.value].toLocaleLowerCase("vi")){
   $("linkError").textContent="Nội dung dán ghi giá tại "+values.region+". Hãy kiểm tra lại khu vực.";return
  }
  if(where>0&&!info?.name&&Retail.goodName(lines[0]))name.value=Retail.goodName(lines[0]).slice(0,200);
  if(values.region)info={...info,region:values.region,wrongRegion:false};
  if(!values.sale){$("linkError").textContent="Chưa tìm thấy giá bán. Dán dòng có số tiền kèm ký hiệu đ hoặc ₫.";return}
  price.value=fmt(values.price);sale.value=fmt(values.sale);
  $("copyPrice").open=false;total();status("Đã đọc giá bạn dán. Kiểm tra lại hai ô giá trước khi thêm.")
 };
 $("addLink").onclick=async()=>{
  const id=seq,button=$("addLink");
  button.disabled=true;button.textContent="Đang thêm…";
  try{
   const p=row();item(p,getFormula());
   const photo=await photoJob;
   if(seq!==id||controls.hidden)return;
   if(photo)p.photo=photo;add(p,!!info?.image&&!photo);
   url.value="";clear();open(false)
  }catch(e){$("linkError").textContent=e.message}finally{button.disabled=false;button.innerHTML=ic("plus")+"Thêm vào báo giá"}
 };
 root.addEventListener("paste",e=>{
  const el=e.target;
  if(el.dataset.k!=="name"||el.value.trim()||[...el.closest(".entry").querySelectorAll("input")].some(input=>input.dataset.k==="qty"?input.value!=="1":!!input.value))return;
  const link=Retail.fromShare(e.clipboardData?.getData("text/plain"));
  if(!link)return;
  e.preventDefault();open(true);url.value=link.href;changed()
 });
 clear();open(false);
 return {
  close:()=>open(false),
  reset:()=>{url.value="";clear();open(false)},
  pending:()=>!controls.hidden&&!!url.value.trim(),
  sourceLine:p=>{
   const u=p.source&&Retail.productURL(p.source);
   return u?'<div class="origin"><a href="'+xml(u.href)+'" target="_blank" rel="noopener noreferrer">'+ic("link")+xml(Retail.store(u))+' ↗</a> '+[p.sku,p.region].filter(Boolean).map(xml).join(" · ")+'</div>':""
  }
 }
}
