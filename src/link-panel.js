// Paste, verify and add. A fetch result never modifies a line already in a quote.
// Look up the requested retailer first. The second retailer is only a labelled suggestion.
function otherMarket(u){
 const dmx=Retail.host(u)==="dienmayxanh.com";
 if([...u.searchParams.keys()].some(k=>!["code","sku"].includes(k)))return null;
 const [,category,slug]=u.pathname.split("/");
 const shared=["tai-nghe","laptop","may-tinh-bang","tablet","loa","sac-dtdd","pin-sac-du-phong","dong-ho-thong-minh","dong-ho-deo-tay","chuot-may-tinh","ban-phim","camera-giam-sat","may-in","man-hinh-may-tinh","may-tinh-de-ban","cap-dien-thoai","phu-kien","adapter-sac","phu-kien-thong-minh","cap-sac","op-lung-iphone","mieng-dan-man-hinh","tui-chong-soc","day-apple-watch"];
 const changes=Retail.host(u)==="topzone.vn"?{"iphone":"dien-thoai","mac":"laptop","ipad":"may-tinh-bang","apple-watch":"dong-ho-thong-minh","am-thanh":"tai-nghe","phim-but":"phu-kien-thong-minh","sac-du-phong":"pin-sac-du-phong"}:dmx?{"dien-thoai":"dtdd"}:{"dtdd":"dien-thoai"};
 if(!shared.includes(category)&&!Object.hasOwn(changes,category))return null;
 const host=dmx?"www.thegioididong.com":"www.dienmayxanh.com";
 return Retail.productURL("https://"+host+"/"+(changes[category]||category)+"/"+slug+u.search)
}
function compareURL(u,p){
 if(!u||!p||p.mismatched||p.wrongRegion||!p.sale||!p.sku||!/^\d{8,18}$/.test(p.sku))return null;
 const [,section,slug]=u.pathname.split("/");
 const top=Retail.host(u)==="topzone.vn";
 const cat=({"dien-thoai":"iphone","dtdd":"iphone","may-tinh-bang":"ipad","tablet":"ipad","laptop":"mac","may-tinh-de-ban":"mac","dong-ho-thong-minh":"apple-watch","tai-nghe":"tai-nghe","loa":"loa",
  "phu-kien-thong-minh":"phim-but","adapter-sac":"adapter-sac","cap-sac":"cap-sac","op-lung-iphone":"op-lung-iphone",
  "mieng-dan-man-hinh":"mieng-dan-man-hinh","tui-chong-soc":"tui-chong-soc","day-apple-watch":"day-apple-watch",
  "chuot-may-tinh":"chuot-may-tinh","ban-phim":"ban-phim","pin-sac-du-phong":"sac-du-phong"})[section];
 if(!top&&(!cat||!/(?:iphone|ipad|macbook|mac mini|imac|apple|airpods|homepod|magsafe|airtag)/i.test(p.name)))return null;
 const target=top?otherMarket(u):Retail.productURL("https://www.topzone.vn/"+cat+"/"+slug);
 if(!target)return null;
 target.search="";target.searchParams.set("code",p.sku);
 return target
}
function acceptableOther(requested,result,market,expected=null){
 const target=expected||otherMarket(requested);
 if(!target||!result||result.via!=="catalog"||result.source!==target.href)return false;
 const wanted=expected?.searchParams.get("code")||requested.searchParams.get("code")||requested.searchParams.get("sku");
 return !result.wrongRegion&&!result.mismatched&&!result.soldOut&&!result.ambiguous&&
   result.province===String(market)&&result.region===Retail.regions[market]&&
   !!result.sku&&(!wanted||result.sku===wanted)&&!!Retail.amount(result.sale)&&
   !!Retail.amount(result.price)&&result.price>=result.sale
}
async function productRequest(target,market,signal){
 try{
  const r=await fetch(retailApi+"/product?province="+market+"&url="+encodeURIComponent(target.href),{
   signal,credentials:retailApi?"omit":"same-origin",cache:"no-store",referrerPolicy:"no-referrer",redirect:"error"
  });
  if(!r.ok)return null;
  const p=await r.json();
  if(!Retail.goodName(p?.name))return null;
  if(p.via==="catalog"&&(p.source!==target.href||String(p.province)!==String(market)))return null;
  return p
 }catch{return null}
}
async function lookupMarkets(u,market,signal,showOther,request=productRequest,delay=1800){
 const other=otherMarket(u);
 let otherPromise=null,timer;
 const checkOther=()=>{
  if(!other||signal.aborted)return Promise.resolve(null);
  if(!otherPromise)otherPromise=request(other,market,signal).then(p=>{
   if(!signal.aborted&&acceptableOther(u,p,market)){showOther(other,p);return p}
   return null
  }).catch(()=>null);
  return otherPromise
 };
 if(other&&Retail.host(u)!=="topzone.vn")timer=setTimeout(checkOther,delay);
 try{
  const main=await request(u,market,signal);
  if(main||signal.aborted)return main;
  await checkOther();return null
 }finally{clearTimeout(timer)}
}

function setupLinks({$,root,ic,btn,show,focus,fmt,cash,text,item,getFormula,xml,add}){
 const controls=$("links");
 controls.innerHTML=[
  '<div class="linkHeading"><label for="bg-url">Link sản phẩm</label><button id="bg-closeLink" type="button" class="flat" aria-label="Đóng ô dán link">'+ic("x")+'</button></div>',
  '<label class="market">Khu vực lấy giá<select id="bg-province"></select></label>',
  '<div class="urlRow"><input id="bg-url" type="url" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" maxlength="3500" aria-describedby="bg-linkStatus" placeholder="Dán đường dẫn sản phẩm tại đây">',
  btn("fetchLink","Lấy dữ liệu","download","primary")+'</div>',
  '<div id="bg-linkStatus" role="status" aria-live="polite"></div>',
  '<a class="openRetail" id="bg-originalURL" hidden target="_blank" rel="noopener noreferrer"></a>',
  '<div id="bg-comparison" hidden role="region" aria-label="Giá tham khảo từ nguồn khác">',
  '<div><b id="bg-otherLabel"></b><p id="bg-otherName"></p></div>',
  '<div class="otherPrice"><strong id="bg-otherAmount"></strong><s id="bg-otherOld"></s><small id="bg-otherWhen"></small></div>',
  '<small id="bg-otherExplain"></small><div class="otherTools"><a id="bg-otherURL" class="openRetail" target="_blank" rel="noopener noreferrer"></a>'+btn("chooseOther","Dùng giá tham khảo","check","soft")+'</div></div>',
  '<details id="bg-helper"><summary>Tiện ích Chrome / Edge cho ĐMX và TGDĐ</summary><small>Nếu máy chủ không đọc được link, có thể dùng tiện ích đọc trang sản phẩm. Chọn đúng tỉnh trên trang bán hàng rồi thử lại.</small><a href="./baogia-helper.zip" download>Tải tiện ích</a><small>Giải nén, mở mục Tiện ích mở rộng, bật Chế độ nhà phát triển, chọn Tải tiện ích đã giải nén và mở thư mục vừa giải nén. Tải lại trang báo giá.</small></details>',
  '<input id="url" type="hidden"><div id="bg-product" hidden>',
  '<div class="shopInfo"><img alt="" referrerpolicy="no-referrer" width="67" height="67" hidden id="bg-productImg"><div><a id="bg-source" rel="noreferrer noopener" target="_blank"></a><small id="bg-sourceInfo"></small></div></div>',
  '<div class="versionRow" hidden id="bg-options"><label id="bg-versionWrap" hidden>Phiên bản<select id="bg-version"></select></label><label id="bg-variantWrap" hidden>Màu sản phẩm<select id="bg-variant"></select></label></div>',
  '<div id="bg-checkStore" hidden>'+btn("verifyStore","So giá","search","soft")+'<small role="status" id="bg-storeResult"></small></div>',
  '<label>Tên sản phẩm từ link<textarea id="bg-productName" maxlength="200" rows="1"></textarea></label>',
  '<div class="linkNumbers"><label>Giá niêm yết (₫)<input id="bg-basePrice" inputmode="numeric" placeholder="Nhập giá niêm yết" maxlength="19"></label><label>Giá sau khuyến mãi (₫)<input id="bg-nowPrice" inputmode="numeric" placeholder="Như niêm yết" maxlength="19"></label><label>Số lượng<input id="bg-linkQty" inputmode="numeric" maxlength="6" value="1"></label></div>',
  '<details id="bg-copyPrice"><summary>Dán giá sao chép từ trang sản phẩm</summary><label>Dán tên, khu vực và giá từ trang bán hàng<textarea id="bg-priceText" rows="3"></textarea></label>'+btn("usePrice","Đọc giá đã dán","paste","soft")+'</details>',
  '<div class="linkTotal"><div><small>Thành tiền dự kiến</small><strong id="bg-linkTotal">—</strong></div>'+btn("addLink","Thêm vào báo giá","plus","primary")+'</div>',
  '<div role="alert" id="bg-linkError"></div></div>'
 ].join("");
 const url=$("url"),get=$("fetchLink"),hint=$("linkStatus"),name=$("productName"),price=$("basePrice"),sale=$("nowPrice"),qty=$("linkQty");
 const market=$("province"),installed=()=>document.documentElement.dataset.baogiaHelper==="2";
 const gh=location.hostname==="lebangdinh.github.io";
 show("helper",false);
 for(const [id,label] of Object.entries(Retail.regions).sort((a,b)=>a[1].localeCompare(b[1],"vi")))market.add(new Option(label,id));
 market.value="1020";
 try{const prev=localStorage.getItem("bg-market");if(Object.hasOwn(Retail.regions,prev))market.value=prev}catch{}
 market.onchange=()=>{try{localStorage.setItem("bg-market",market.value)}catch{} if(Retail.fromShare(url.value))load(qty.value);else changed()};
 let comparing,photoJob=Promise.resolve(""),timer,request,seq=0,source=null,info=null;
 const status=(msg,bad=false)=>{hint.textContent=msg;hint.classList.toggle("problem",bad)};
 function stop(){
  ++seq;comparing?.abort();clearTimeout(timer);request?.abort();request=null;
  get.disabled=false;get.innerHTML=ic("download")+"Lấy dữ liệu"
 }
 function clear(){
  stop();$("originalURL").after($("comparison"));show("helper",false);show("checkStore",false);show("comparison",false);show("originalURL",false);show("variantWrap",false);
  $("chooseOther").onclick=null;$("productImg").removeAttribute("src");source=info=null;photoJob=Promise.resolve("");show("product",false);show("productImg",false);
  name.value=price.value=sale.value=$("priceText").value=$("linkError").textContent="";
  $("copyPrice").open=false;qty.value="1";$("source").removeAttribute("href");
  status("Điện Máy Xanh, Thế Giới Di Động và TopZone. Dán link để tự lấy giá theo khu vực.")
 }
 function open(on){
  show("links",on);$("link").setAttribute("aria-expanded",String(on));$("link").classList.toggle("changed",on);
  if(on){show("pastebox",false);focus(url);if(url.value&&!source)changed();fitProduct()}
  else{comparing?.abort();if(request||timer)stop()}
 }
 const normalize=el=>{const v=Retail.amount(el.value);if(v)el.value=fmt(v)};
 function row(){
  const a=Retail.amount(price.value),b=/^0+$/.test(text(sale.value))?0:Retail.amount(sale.value);
  if(!source||!name.value.trim())throw Error("Cần có tên sản phẩm.");
  if(!a||(b==null&&text(sale.value)))throw Error("Kiểm tra giá niêm yết và giá sau khuyến mãi.");
  if(b&&b>a)throw Error("Giá sau khuyến mãi không được cao hơn giá niêm yết.");
  const q={name:text(name.value).replace(/\s+/g," "),qty:qty.value.trim(),price:fmt(a),disc:b!=null&&a!==b?fmt(b):"",mode:b!=null&&a!==b?"sale":"pct",source:source.href};
  if(info?.region&&!info.wrongRegion)q.region=info.region;
  if(info?.sku&&!info.mismatched){
   q.sku=info.sku;
   if(!source.search&&info.variants?.some(v=>v.code===info.sku)){
    const specific=new URL(source);specific.searchParams.set("code",info.sku);q.source=specific.href
   }
  }
  if(info?.checkedAt&&a===info.price&&(b??a)===info.sale)q.checkedAt=info.checkedAt;
  return q
 }
 function fitProduct(){
  if(!name.getClientRects().length)return;
  name.style.height="0";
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
  info=p;source=u;renderChoices(p);offerComparison(u,p);
  const label=Retail.store(u),extra=p?.color&&!p.name.toLowerCase().includes(p.color.toLowerCase())?" - "+p.color:"";
  $("source").href=u.href;$("source").textContent=label+" ↗";
  const variant=u.searchParams.get("code")||p?.sku;
  $("sourceInfo").textContent=[p?.region?"Giá tại "+p.region:"Chưa rõ khu vực",variant?"Mã hàng "+variant:"",p?.color,stamp(p)&&"Tra lúc "+stamp(p),p?.online&&"Chỉ bán online",p?.storeOnly&&"Chỉ bán tại cửa hàng"].filter(Boolean).join(" · ");
  const pic=$("productImg");pic.onerror=()=>show("productImg",false);
  if(p?.image&&!p.mismatched&&/^https:\/\/(?:cdn|cdnv2)\.tgdd\.vn\//i.test(p.image)){photoJob=productPhoto(p.image);photoJob.then(data=>{if(data&&info===p){pic.src=data;show("productImg",true)}})}
  name.value=(p?.name?p.name+extra:Retail.linkName(u)).slice(0,200);
  price.value=p?.price?fmt(p.price):"";
  sale.value=p?.sale?fmt(p.sale):"";
  if(!p)status("Chưa đọc được trang. Tên gợi ý lấy từ link. Mở trang nguồn để kiểm tra và nhập hoặc dán giá.",true);
  else if(p.wrongRegion)status("Nguồn chưa xác nhận giá tại "+Retail.regions[market.value]+". Kiểm tra khu vực trên trang bán hàng rồi dán giá.",true);
  else if(p.mismatched)status("Mã hàng trên trang khác mã trong link. Hãy kiểm tra phiên bản và nhập giá.",true);
  else if(p.soldOut)status("Trang báo hết hàng hoặc ngừng kinh doanh. Cần kiểm tra lại tình trạng và giá.",true);
  else if(p.ambiguous)status("Có nhiều mức giá theo điều kiện. Hãy kiểm tra nguồn và chọn giá thủ công.",true);
  else if(!p.sale)status("Đã lấy tên nhưng chưa có giá. Kiểm tra trang nguồn rồi nhập hoặc dán giá.",true);
  else if(p.inconsistent)status("Trang có nhiều mức giá. Hãy kiểm tra lại giá và điều kiện áp dụng.",true);
  else status("Đã lấy giá "+label+" tại "+p.region+". Kiểm tra phiên bản và điều kiện áp dụng trước khi thêm.");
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
 const variant=$("variant"),version=$("version");
 const stamp=p=>p?.checkedAt?new Date(p.checkedAt).toLocaleTimeString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"}):"";
 function renderChoices(p){
  const choices=Array.isArray(p?.variants)&&!p.mismatched&&!p.wrongRegion?p.variants.filter(c=>/^[\w-]{1,48}$/.test(c?.code)&&c.name):[];
  const ok=choices.length>1&&choices.some(c=>c.code===p.sku);
  const versions=Array.isArray(p?.versions)&&!p.mismatched&&!p.wrongRegion?p.versions.filter(v=>{
   const dest=Retail.productURL(v?.url);
   return dest&&dest.origin===source.origin&&dest.pathname.split("/")[1]===source.pathname.split("/")[1]&&v.name
  }):[];
  const current=versions.find(v=>new URL(v.url).pathname===source.pathname);
  const hasVersions=versions.length>1&&!!current;
  show("options",ok||hasVersions);show("versionWrap",hasVersions);version.replaceChildren();
  if(hasVersions){
   for(const v of versions)version.add(new Option(v.name,v.url));
   version.value=current.url
  }
  show("variantWrap",ok);variant.replaceChildren();
  if(ok){
   for(const c of choices)variant.add(new Option(c.name,c.code));
   variant.value=p.sku
  }
 }
 version.onchange=()=>{
  const choice=Retail.productURL(version.value);
  if(!source||!choice||choice.origin!==source.origin)return;
  url.value=choice.href;load(qty.value)
 };
 variant.onchange=()=>{
  if(!source||!variant.value)return;
  const target=new URL(source.href);
  target.search="";target.searchParams.set("code",variant.value);
  url.value=target.href;load(qty.value)
 };
 function offerComparison(u,p){
  const target=compareURL(u,p),btn=$("verifyStore"),out=$("storeResult");
  show("checkStore",!!target);out.textContent="";btn.onclick=null;
  if(!target)return;
  const label="So giá "+Retail.store(target);
  btn.textContent=label;btn.disabled=false;
  btn.onclick=async()=>{
   const serial=seq,area=market.value,ctl=comparing=new AbortController();
   btn.disabled=true;btn.textContent="Đang so giá…";out.textContent="";
   show("comparison",false);
   const timeout=setTimeout(()=>ctl.abort(),22500);
   try{
    const match=await productRequest(target,area,ctl.signal);
    if(seq!==serial||controls.hidden)return;
    if(!acceptableOther(u,match,area,target)){
     const same=match?.source===target.href&&match.sku===p.sku&&match.region===Retail.regions[area]&&!match.mismatched&&!match.wrongRegion;
     out.textContent=same&&match.soldOut?Retail.store(target)+" báo hết hàng hoặc ngừng bán mã này.":!match?"Nguồn chưa phản hồi. Thử so giá lại sau.":"Chưa có giá xác thực cho cùng mã ở khu vực này.";
     return
    }
    showComparison(u,target,match,p);
    $("comparison").scrollIntoView({block:"nearest",behavior:"smooth"})
   }finally{clearTimeout(timeout);if(seq===serial){btn.textContent=label;btn.disabled=false;comparing=null}}
  }
 }
 function showComparison(original,target,p,current=null){
  if(current)$("checkStore").after($("comparison"));
  $("otherLabel").textContent="Giá từ "+Retail.store(target)+" tại "+p.region;
  $("otherName").textContent=[p.name,p.color,p.sku].filter(Boolean).join(" · ");
  $("otherAmount").textContent=cash(p.sale);
  $("otherOld").textContent=p.sale<p.price?cash(p.price):"";
  $("otherWhen").textContent=[stamp(p)&&"Lúc "+stamp(p),p.online&&"Chỉ bán online",p.storeOnly&&"Chỉ bán tại cửa hàng",p.inconsistent&&"Có nhiều mức giá"].filter(Boolean).join(" · ");
  const go=$("otherURL");go.href=target.href;go.textContent="Xem sản phẩm ↗";
  $("otherExplain").textContent="Chưa xác nhận được giá từ "+Retail.store(original)+". Kiểm tra phiên bản trước khi dùng giá từ nguồn khác.";
  if(current){
   const delta=p.sale-current.sale;
   $("otherExplain").textContent="Cùng mã hàng · "+(delta===0?"Giá bằng với ":((delta<0?"Thấp hơn ":"Cao hơn ")+cash(Math.abs(delta))+" so với "))+Retail.store(original)+"."
  }
  const serial=seq;
  $("chooseOther").textContent="Dùng giá "+Retail.store(target);
  $("chooseOther").onclick=()=>{
   if(seq!==serial||controls.hidden)return;
   const units=qty.value;clear();url.value=target.href;qty.value=units;
   display(target,p);get.innerHTML=ic("download")+"Lấy lại";
   status("Đã chọn giá "+Retail.store(target)+" tại "+p.region+". Kiểm tra trước khi thêm.");
  };
  show("comparison",true)
 }
 async function load(keepQty){
  clear();
  const u=Retail.fromShare(url.value);
  if(!u){status("Dùng link sản phẩm của Điện Máy Xanh, Thế Giới Di Động hoặc TopZone.",true);return}
  if(typeof keepQty==="string")qty.value=keepQty;
  url.value=u.href;const serial=seq,area=market.value,ctl=request=new AbortController();
  const time=setTimeout(()=>ctl.abort(),23500);
  get.disabled=true;get.textContent="Đang lấy…";status("Đang lấy giá "+Retail.store(u)+" tại "+Retail.regions[area]+"…");
  $("originalURL").href=u.href;$("originalURL").textContent="Mở trang "+Retail.store(u)+" ↗";show("originalURL",true);
  try{
   let p;
   if(gh&&installed()&&Retail.host(u)!=="topzone.vn"){
    const helperCtl=new AbortController(),stop=()=>helperCtl.abort();
    ctl.signal.addEventListener("abort",stop,{once:true});
    const max=setTimeout(stop,7600);
    try{
     const fromBrowser=await viaHelper(u,helperCtl.signal);
     if(fromBrowser?.sale&&String(fromBrowser.region||"").replace(/^giá (bán )?(tại|ở)\s*:?\s*/i,"").trim().toLowerCase()===Retail.regions[area].toLowerCase())p=fromBrowser
    }finally{clearTimeout(max);ctl.signal.removeEventListener("abort",stop)}
   }
   if(!p&&!ctl.signal.aborted){
    p=await lookupMarkets(u,area,ctl.signal,(target,offer)=>{
     if(seq===serial&&!ctl.signal.aborted)showComparison(u,target,offer)
    })
   }
   if(seq!==serial)return;
   if(p){show("comparison",false);show("originalURL",false)}
   display(u,p||null);
   show("helper",!p?.sale&&gh&&!installed()&&Retail.host(u)!=="topzone.vn");
   if(!p&&!$("comparison").hidden){
    status("Nguồn ban đầu chưa trả về giá. Anh có thể chọn mức giá tham khảo bên dưới hoặc nhập tay.",true);
    $("copyPrice").open=false
   }
  }catch{if(seq===serial)display(u,null)}
  finally{clearTimeout(time);ctl.abort();if(seq===serial){request=null;get.disabled=false;get.innerHTML=ic("download")+"Lấy lại"}}
 }
 function changed(){
  clear();const u=Retail.fromShare(url.value);
  if(u){status("Đã nhận link "+Retail.store(u)+". Đang chuẩn bị lấy dữ liệu…");timer=setTimeout(load,480)}
  else if(url.value.trim())status("Dùng link sản phẩm của Điện Máy Xanh, Thế Giới Di Động hoặc TopZone.",true)
 }
 $("link").onclick=()=>open(controls.hidden);
 $("closeLink").onclick=()=>{open(false);focus($("link"))};
 get.onclick=()=>load(qty.value);url.oninput=changed;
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
   let p=row();item(p,getFormula());
   const photo=await photoJob;
   if(seq!==id||controls.hidden)return;
   p=row();item(p,getFormula());if(photo)p.photo=photo;add(p,!!info?.image&&!photo);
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
   return u?'<div class="origin"><a href="'+xml(u.href)+'" target="_blank" rel="noopener noreferrer">'+ic("link")+xml(Retail.store(u))+' ↗</a> '+[p.sku,p.region,stamp(p)&&"Tra lúc "+stamp(p)].filter(Boolean).map(xml).join(" · ")+'</div>':""
  }
 }
}
