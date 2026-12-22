// Read public product metadata on supported retailer sites, with no account or customer data.
const {productURL,amount,goodName,fromBlock}=Retail;
function decode(v){
 const names={amp:"&",quot:'"',apos:"'",nbsp:" ",lt:"<",gt:">",ndash:"–",times:"×",reg:"®"};
 return String(v??"").replace(/&(#x[\da-f]+|#\d+|\w{2,10});/gi,(whole,name)=>{
  if(name[0]!=="#")return names[name.toLowerCase()]||whole;
  const n=name[1].toLowerCase()==="x"?parseInt(name.slice(2),16):Number(name.slice(1));
  return n>0&&n<0x110000?String.fromCodePoint(n):""
 }).replace(/\s+/g," ").trim()
}
function strip(value){return decode(String(value||"").replace(/<[^>]*>/g," "))}
function specs(html){
 const meta=Object.create(null),products=[];
 for(const m of html.matchAll(/<meta\b[^>]{1,4000}>/ig)){
  const attrs=Object.create(null);
  for(const v of m[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs))attrs[v[1].toLowerCase()]=decode(v[3]);
  const key=attrs.property||attrs.name||attrs.itemprop;
  if(key&&attrs.content)meta[key.toLowerCase()]??=attrs.content
 }
 function visit(node,depth=0){
  if(!node||depth>6||products.length>20)return;
  if(Array.isArray(node)){node.slice(0,40).forEach(x=>visit(x,depth+1));return}
  if(typeof node!=="object")return;
  if([node["@type"]].flat().some(v=>/(^|\/)Product$/i.test(v)))products.push(node);
  for(const k of ["@graph","mainEntity","hasVariant"])visit(node[k],depth+1)
 }
 for(const s of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){
  try{visit(JSON.parse(s[1]))}catch{}
 }
 return {meta,products}
}
function parser(html,u){
 const {meta,products}=specs(html),code=u.searchParams.get("code");
 const idMatch=x=>code&&[x?.sku,x?.mpn,x?.gtin13,x?.gtin,x?.productID].some(v=>String(v)===code);
 const record=products.find(idMatch)??(products.length===1?products[0]:products.find(p=>p.url?.split?.("?")[0]===u.origin+u.pathname));
 const offers=[record?.offers].flat().filter(v=>v&&(!v.priceCurrency||/^vnd$/i.test(v.priceCurrency)));
 const offer=offers.find(idMatch)??offers.find(o=>code&&o.url?.includes?.("code="+code))??(offers.length===1?offers[0]:null);
 const clean=html.replace(/<!--[\s\S]*?-->|<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
 const heads=Array.from(clean.matchAll(/<h1\b[^>]*>([\s\S]{1,1500}?)<\/h1>/gi),m=>goodName(strip(m[1]))).filter(Boolean);
 const name=heads[0]||goodName(strip(record?.name))||goodName(meta["og:title"]);
 if(!name)return null;
 const sku=String(record?.sku||meta["product:retailer_item_id"]||"");
 const canonical=meta["og:url"]&&productURL(meta["og:url"]);
 if(canonical&&canonical.pathname!==u.pathname&&canonical.pathname.split("/").pop()!==u.pathname.split("/").pop())return null;
 const parts=clean.split(/<h1\b/i);
 let main=(parts.length>1?parts.slice(1).join("<h1"):clean).split(/<(?:section|ul|div)\b[^>]*class=["'][^"']*(?:related-products|product-related|listproduct|suggest-product|product-similar|box-same-product)\b/i)[0];
 const lines=main.replace(/<(?:br|\/?(?:p|span|div|small|li|section|del|strong|b|h\d|a))\b[^>]*>/gi,"\n").replace(/<[^>]*>/g," ").split(/\n+/).map(decode).filter(Boolean);
 const idx=lines.findIndex(x=>/^giá (?:bán )?(?:tại|ở)(?:\s|:|$)/i.test(x));
 const block=idx<0?{}:fromBlock(lines.slice(idx,idx+9).join("\n"));
 function marked(src,cls){
  const tag=new RegExp('<(?:p|span|div|del|strong|b|s)\\b[^>]*class=["\\x27][^"\\x27]*\\b(?:'+cls+')\\b[^"\\x27]*["\\x27][^>]*>\\s*(?:<(?:strong|b|span)[^>]*>\\s*)?([\\d.,\\s]+(?:đ|₫|vnd))\\s*<','ig');
  for(const m of src.matchAll(tag)){
   const sum=amount(m[1]);if(sum)return {sum,idx:m.index,end:m.index+m[0].length-1}
  }
 }
 const now=marked(main,"box-price-present|price-present|box-price-current|price-current|price-sale");
 const schema=amount(offer?.price??offer?.priceSpecification?.price??meta["product:price:amount"]??meta.price);
 let current=now;
 if(!current){
  const red=marked(main,"text-red-5");
  if(red&&(red.sum===schema||red.sum===block.sale||(!schema&&!block.sale&&main.slice(Math.max(0,red.idx-2500),red.idx).match(/giá (?:bán )?tại|price-present|box-price|detail-price|bs_price/i))))current=red
 }
 let sale=now?.sum??block.sale??current?.sum??schema;
 const soldOut=/OutOfStock|Discontinued|SoldOut/i.test(offer?.availability||"")||/^(?:ngừng kinh doanh|tạm hết hàng|sản phẩm ngừng kinh doanh|hàng sắp về|chưa có giá)$/i.test(lines.slice(idx<0?0:idx,idx<0?12:idx+5).find(l=>/hết hàng|ngừng kinh doanh|hàng sắp về|chưa có giá/i.test(l))||"");
 if(soldOut)sale=null;
 let price=null;
 if(current&&current.sum===sale){
  const near=main.slice(current.end,current.end+1100).split(/<(?:section|article|h[1-6]|button)\b/i)[0];
  price=marked(near,"box-price-old|price-old|old-price")?.sum??amount(near.match(/<del\b[^>]*>\s*([\d.,\s]+(?:đ|₫|vnd))\s*<\/del>/i)?.[1])
 }
 if(!price&&block.sale===sale)price=block.price;
 if(!price||price<sale)price=sale;
 const mismatched=!!(code&&((sku&&sku!==code&&sku.length===code.length)||(canonical?.searchParams.get("code")&&canonical.searchParams.get("code")!==code)));
 if(mismatched){sale=null;price=null}
 let color="";
 if(!mismatched&&(code||sku)){
  for(const m of clean.matchAll(/<a\b[^>]{0,1600}\bhref=["']([^"']*\?[^"']*code=[^"']*)["'][^>]*>([\s\S]{0,1200}?)<\/a>/gi)){
   let link;try{link=new URL(decode(m[1]),u)}catch{continue}
   if(link.pathname!==u.pathname||link.searchParams.get("code")!==(code||sku)||!/background-color|rounded-full|swatch/i.test(m[2]))continue;
   const label=strip(m[2]);if(label.length<=42&&/^[\p{L} .()0-9-]+$/u.test(label))color=label;
   break
  }
 }
 const schemaColor=typeof record?.color==="string"?decode(record.color):"";
 if(!mismatched&&!color&&schemaColor.length<=42)color=schemaColor;
 const selected=[record?.image].flat()[0],variantImage=typeof selected==="string"?selected:selected?.url||selected?.contentUrl;
 const thumbnail=variantImage||(!color&&!code?meta["og:image"]:"");
 const image=!mismatched&&/^https:\/\/(?:cdn|cdnv2)\.tgdd\.vn\//i.test(thumbnail||"")?thumbnail:"";
 const signature=record||meta["product:price:amount"]||/product/i.test(meta["og:type"]||"")||current||block.sale||/box-price|product-detail|detail-price/i.test(main);
 if(!signature)return null;
 return {name,color,image,mismatched,price:sale?price:null,sale,region:block.region||"",sku:/^[\w.-]{1,48}$/.test(sku)?sku:"",soldOut,
   inconsistent:!!(sale&&schema&&schema!==sale&&schema!==price),variant:!!code,source:u.href}
}
async function limitedHTML(response){
 if(!response.body||Number(response.headers.get("content-length"))>6000000)throw Error();
 const reader=response.body.getReader(),decoder=new TextDecoder();
 let size=0,html="";
 while(true){
  const {done,value}=await reader.read();if(done)break;
  if((size+=value.byteLength)>6000000){await reader.cancel();throw Error()}
  html+=decoder.decode(value,{stream:true})
 }
 return html+decoder.decode()
}
// The storefront embeds regional product data in JSON. Parse only the product object, never scripts.
function topZonePage(html,u,province){
 const chunks=[];
 for(const m of html.matchAll(/<script\b[^>]*>\s*self\.__next_f\.push\((\[[\s\S]*?\])\)\s*;?\s*<\/script>/gi)){
  try{const part=JSON.parse(m[1]);if(part[0]===1&&typeof part[1]==="string")chunks.push(part[1])}catch{}
 }
 const raw=chunks.join("");
 const area=/"province":\{"provinceId":(\d{4})\b/.exec(raw)?.[1];
 if(!area||!Object.hasOwn(Retail.regions,area))return null;
 const fragment=/"product":\s*(?=\{)/.exec(raw);
 if(!fragment)return null;
 const begin=fragment.index+fragment[0].length;
 let depth=0,quoted=false;
 for(let i=begin;i<raw.length;i++){
  const c=raw[i];
  if(quoted&&c==="\\"){i++;continue}
  if(c==='"'){quoted=!quoted;continue}
  if(quoted)continue;
  if(c==="{")depth++;
  if(c==="}"&&--depth===0){
   try{return parseCatalog({code:0,provinceId:area,data:JSON.parse(raw.slice(begin,i+1))},u,province||area)}
   catch{return null}
  }
 }
 return null
}
async function readProductPage(start,province,reason={}){
 const chosen=Object.hasOwn(Retail.regions,province)&&Retail.regions[province];
 const top=Retail.host(start)==="topzone.vn";
 const prefix=top?"tz":Retail.host(start)==="dienmayxanh.com"?"dmx":"tgdd";
 const locationHeaders=chosen?{Cookie:prefix+"_provinceId="+province+"; "+prefix+"_provinceName="+encodeURIComponent(chosen)}:{};
 let u=start;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7500);
 try{
  for(let count=0;count<4;count++){
   const res=await fetch(u.href,{redirect:"manual",signal:controller.signal,headers:{...locationHeaders,"Accept":"text/html","Accept-Language":"vi-VN,vi;q=0.9"}});
   reason.status=res.status;
   if([301,302,303,307,308].includes(res.status)){
    const location=res.headers.get("location");
    await res.body?.cancel();
    if(!location)return null;
    const target=productURL(new URL(location,u).href);
    if(!target||Retail.host(target)!==Retail.host(start)||target.pathname.split("/").at(-1)!==start.pathname.split("/").at(-1))return null;
    if(start.searchParams.has("code")&&start.searchParams.get("code")!==target.searchParams.get("code"))return null;
    u=target;continue
   }
   if(!res.ok||!res.headers.get("content-type")?.includes("text/html")){await res.body?.cancel();return null}
   const html=await limitedHTML(res),product=top?topZonePage(html,u,province):parser(html,u);
   if(!product)reason.invalidPage=true;
   if(product&&chosen){
    const actual=/defaultProvince[^}]{0,30}provinceId\D{1,8}(\d{4})/.exec(html)?.[1];
    const label=product.region.trim().normalize("NFC").toLocaleLowerCase("vi");
    if(label!==chosen.toLocaleLowerCase("vi") || (actual&&actual!==String(province))){
     product.sale=product.price=null;product.wrongRegion=true
    }
   }
   return product
  }
  return null
 }finally{clearTimeout(timeout)}
}

// The same public catalogue used by the product pages. Never send customer data or browser cookies.
function catalogQuery(u,province){
 const mobile=Retail.host(u)==="thegioididong.com";
 const top=Retail.host(u)==="topzone.vn";
 const api=new URL(top?"https://api.topzone.vn/gw/bus-topzone-tmdt/api/Product/GetProductDetail":mobile?"https://api.thegioididong.com/gw/bus-tgdd-tmdt/api/Product/GetProductDetail":"https://api.dienmayxanh.com/gw/bus-dmx-tmdt/api/Product/GetProductDetail");
 const code=u.searchParams.get("code")||u.searchParams.get("sku");
 if(code){api.searchParams.set("productCode",code);if(!top)api.searchParams.set("modelCode","0")}
 else api.searchParams.set("url",u.pathname.slice(1));
 api.searchParams.set("provinceId",province);
 return {api,headers:{Accept:"application/json",siteid:top?"16":mobile?"1":"2",provinceid:String(province),os:top?"WebTZ":mobile?"WebTGDD":"WebDMX","Accept-Language":"vi-VN,vi;q=0.9"}}
}
function parseCatalog(json,u,province){
 const data=json?.data;
 if(json?.code!==0||!data||!Object.hasOwn(Retail.regions,province))return null;
 if(Retail.host(u)==="topzone.vn"&&String(data.sellerId)!=="16")return null;
 const name=goodName(data.name),sku=String(data.productCode||"");
 const code=u.searchParams.get("code")||u.searchParams.get("sku");
 const cleanPath=v=>typeof v==="string"?v.split(/[?#]/)[0].replace(/^\/|\/$/g,"").toLowerCase():"";
 const path=cleanPath(u.pathname);
 if(!name||!sku||!/^[\w.-]{1,48}$/.test(sku)||data.redirectUrl)return null;
 if(![data.url,data.urlByIdRef].some(v=>cleanPath(v)===path))return null;
 const mismatch=!!(code&&sku!==code);
 const wrongRegion=[data.provinceId,json.provinceId].some(id=>id!=null&&String(id)!==String(province));
 const colorGroup=(Array.isArray(data.filter)?data.filter:[]).find(f=>/màu sắc|^màu\b|color/i.test(f?.label));
 const variants=[],map=Array.isArray(data.lstUrlMapProductCode)?data.lstUrlMapProductCode:[];
 let color="";
 for(const c of (Array.isArray(colorGroup?.values)?colorGroup.values:[]).slice(0,32)){
  const label=String(c?.name||"").trim();
  if(!label||label.length>50||!Array.isArray(c.productCodes))continue;
  const codes=c.productCodes.map(String);
  if(codes.includes(sku))color=label;
  const matches=map.filter(v=>cleanPath(v?.url)===path&&codes.includes(String(v?.productCode)));
  if(matches.length===1&&/^[\w-]{1,48}$/.test(matches[0].productCode))variants.push({name:label,code:String(matches[0].productCode)})
 }
 const versions=[];
 const group=(Array.isArray(data.filter)?data.filter:[]).find(f=>/phiên bản|dung lượng/i.test(f?.label));
 for(const v of (Array.isArray(group?.values)?group.values:[]).slice(0,24)){
  const label=String(v?.name||"").trim(),dest=cleanPath(v?.url);
  if(!label||label.length>60||!dest||dest.split("/")[0]!==path.split("/")[0]||!Array.isArray(v.productCodes))continue;
  const link=productURL(u.origin+"/"+dest);
  if(!link||versions.some(x=>x.url===link.href))continue;
  if(!map.some(x=>cleanPath(x?.url)===dest&&v.productCodes.some(code=>String(code)===String(x.productCode))))continue;
  versions.push({name:label,url:link.href})
 }
 const prices=Array.isArray(data.productPrices)?data.productPrices:[];
 const offers=prices.filter(p=>p&&(!p.productPEId||[sku,String(data.productPEId||"")].includes(String(p.productPEId))));
 const viable=offers.filter(p=>p.isCanBuy===true&&amount(p.price)&&!p.isSpecialPolicy&&(!p.provinceId||String(p.provinceId)===String(province)));
 const standard=viable.filter(p=>p.saleProgramTypeId===0&&p.scenario===0);
 const options=standard.length?standard:viable;
 const ambiguous=new Set(options.map(p=>String(p.price)+"|"+p.sysPrice)).size>1;
 const soldOut=!!offers.length&&offers.every(p=>p.isCanBuy===false);
 const best=options[0];
 const unavailable=data.hiddenPrice||mismatch||wrongRegion||soldOut||!best||ambiguous;
 const sale=unavailable?null:amount(best.price);
 const price=sale?Math.max(sale,best.isHideSysPrice?0:amount(best.sysPrice)||0):null;
 const image=!mismatch&&/^https:\/\/(?:cdn|cdnv2)\.tgdd\.vn\//i.test(data.avatar||"")?data.avatar:"";
 return {name,color,image,sku,variants,versions,variant:!!code,mismatched:mismatch,wrongRegion,region:wrongRegion?"":Retail.regions[province],province:String(province),
  source:u.href,price,sale,soldOut,ambiguous,inconsistent:!ambiguous&&offers.length>1,online:!!(best?.isOnline||data.isOnlineOnly),storeOnly:!!data.isOnlyAtStore,
  via:"catalog",checkedAt:Date.now()}
}
async function readCatalog(u,province,reason){
 const {api,headers}=catalogQuery(u,province);
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),11000);
 try{
  const res=await fetch(api.href,{method:"GET",redirect:"error",signal:ctl.signal,headers});
  reason.catalog=res.status;
  if(!res.ok||!res.headers.get("content-type")?.toLowerCase().includes("application/json")){
   await res.body?.cancel();return null
  }
  return parseCatalog(JSON.parse(await limitedHTML(res)),u,province)
 }catch{reason.catalog??=0;return null}
 finally{clearTimeout(timeout)}
}
async function readProduct(start,province,reason={}){
 if(province&&!Object.hasOwn(Retail.regions,province))return null;
 const params=start.searchParams;
 const mixed=params.has("code")&&params.has("sku")&&params.get("sku")!==params.get("code");
 const unconfirmed=mixed||(!params.has("code")&&!params.has("sku")&&["color","variant","pid","productId"].some(k=>params.has(k)));
 if(province&&!unconfirmed){
  const item=await readCatalog(start,province,reason);
  if(item)return item
 }
 try{
  const item=await readProductPage(start,province,reason);
  if(!item)return null;
  const code=params.get("code")||params.get("sku");
  if(unconfirmed||(code&&item.sku!==code)){
   item.price=item.sale=null;item.image="";item.mismatched=true
  }
  return {...item,via:"page",checkedAt:Date.now()}
 }catch{return null}
}
