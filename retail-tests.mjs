import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={URL,TextDecoder,AbortController,Response,Request,Blob,atob,DecompressionStream,clearTimeout,setTimeout};
const code=['src/retail.js','worker/product.mjs'].map(s=>fs.readFileSync(s,'utf8')).join('\n');
const {Retail:R,parser,readProduct,parseCatalog,catalogQuery}=vm.runInNewContext(code+'\n;({Retail,parser,readProduct,parseCatalog,catalogQuery})',context);
const url='https://www.dienmayxanh.com/tivi/may-thu?code=00123';
const u=R.productURL(url+'&utm_source=shop#share');
assert.equal(u.href,url);
assert.equal(R.fromShare('Xem trên ĐMX '+url+' nhé').href,url);
assert.equal(R.productURL('thegioididong.com/dtdd/abc').href,'https://thegioididong.com/dtdd/abc');
for(const bad of ['invalid','https://www.dienmayxanh.com/','https://www.dienmayxanh.com/tivi','https://www.thegioididong.com/not%2Fa-product/sku','https://example.net/tivi/may-thu','https://www.thegioididong.com/hoi-dap/tin-tuc','javascript:','https://thegioididong.com/gio-hang/abc','https://www.thegioididong.com:8415/dtdd/iphone-16'])assert.equal(R.productURL(bad),null,bad);
const html='<h1>Máy thử &amp; loa</h1><div class="price"><span>Giá tại</span><span>Đà Nẵng</span><span class="font-700 text-red-5">1.990.000 đ</span><del>2.490.000 đ</del><div>Trả góp</div><div>100.000đ</div></div>';
const parse=html=>parser(html,u);
const a=parse(html);assert.equal(a.price,2490000);assert.equal(a.sale,1990000);assert.equal(a.region,'Đà Nẵng');assert.equal(a.name,'Máy thử & loa');
assert.equal(parse('<h1>Banner Top Bar</h1><a>1.000.000đ</a>'),null);
assert.equal(parse('<h1>Máy thử</h1><div class="product-detail">Chưa có giá</div><div class="listproduct"><span class="box-price-present">999.000đ</span></div>').sale,null);
assert.equal(parse('<h1>Máy thử</h1><p class="box-price-present">3.500.000₫</p><p class="box-price-old">4.600.000₫</p>').price,4600000);
const json=data=>'<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
const product=(sku,price,color)=>({"@type":"Product",sku,name:"Sản phẩm thử",color,offers:{price,priceCurrency:'VND'}});
const group={"@type":"ProductGroup",hasVariant:[product('00122',1234000,'Đen'),product('00123',4512000,'Xanh')]};
assert.equal(parse(json(group)).sale,4512000);assert.equal(parse(json(group)).color,'Xanh');
assert.equal(parse(json(product('11111',1200000,'Đỏ'))).sale,null);
assert.equal(parse(json({...product('00123',1500000),offers:{price:1500000,availability:'https://schema.org/OutOfStock'}})).sale,null);
assert.equal(parse(json({...product('00123',1500000),offers:{price:5,priceCurrency:'USD'}})).sale,null);
assert.equal(R.fromBlock('Giá tại Hà Nội\n1.234.000đ 1.950.000đ\nƯu đãi').price,1950000);
assert.equal(R.fromBlock('Giá tại Hà Nội\n1.234.000đ\nTrả góp 100.000đ/tháng').sale,1234000);
assert.equal(R.fromBlock('500.000₫/tháng').sale,null);
let calls=0;
context.fetch=async link=>{calls++;assert.equal(link,url);return Response.redirect('https://example.org/tivi/may-thu',302)};
assert.equal(await readProduct(u),null);assert.equal(calls,1);
context.fetch=async link=>new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
assert.equal((await readProduct(new URL(url.split("?")[0]))).price,a.price);
assert.equal((await readProduct(u)).price,null,"a variant URL must have a matching SKU, even in HTML fallback");
context.fetch=async link=>new Response('',{status:403});
assert.equal(await readProduct(u),null);
console.log('OK: links, price pairs, regions, SKU variants, missing prices and redirects');
if(process.argv[2]){
 for(const [file,target] of [['page0.html','https://www.dienmayxanh.com/tai-nghe/tai-nghe-bluetooth-true-wireless-oppo-enco-air-5-pro-etel1?code=0164540000400'],['page1.html','https://www.thegioididong.com/dtdd/iphone-16']]){
  const r=parser(fs.readFileSync(process.argv[2]+'/'+file,'utf8'),new URL(target));
  assert(r.name&&r.sale&&r.price>=r.sale);
  console.log(r.name,r.color,r.sku,r.price,r.sale,r.image)
 }
}
const province="1020";
const regular={productPEId:"00123",saleProgramTypeId:0,scenario:0,price:1990000,sysPrice:2490000,isCanBuy:true};
const fixture={name:"Sản phẩm thử",productCode:"00123",url:"tivi/may-thu",productPrices:[regular],avatar:"https://cdn.tgdd.vn/Products/demo.jpg",
 filter:[{label:"Màu sắc master",values:[{name:"Xanh",productCodes:["00123"]},{name:"Đỏ",productCodes:["00124"]},{name:"Bạc",productCodes:["00999"]}]}],
 lstUrlMapProductCode:[{productCode:"00123",url:"tivi/may-thu"},{productCode:"00124",url:"tivi/may-thu"},{productCode:"00999",url:"tivi/may-thu-khac"}]};
const fromCatalog=(overrides={})=>parseCatalog({code:0,data:{...fixture,...overrides}},u,province);
const c=fromCatalog();
assert.equal(c.price,a.price);assert.equal(c.sale,a.sale);assert.equal(c.region,"Đà Nẵng");assert.equal(c.color,"Xanh");assert.equal(c.variants.length,2);
assert.equal(c.sku,"00123");assert.equal(fromCatalog({provinceId:1000}).sale,null);
assert.equal(fromCatalog({productCode:"00999"}).sale,null);
assert.equal(fromCatalog({url:"tivi/san-pham-khac"}),null);
assert.equal(fromCatalog({hiddenPrice:true}).sale,null);
assert.equal(fromCatalog({productPrices:[{...regular,isCanBuy:false}]}).soldOut,true);
assert.equal(fromCatalog({productPrices:[{...regular,productPEId:"00888"}]}).sale,null);
assert.equal(fromCatalog({productPrices:[{...regular,isSpecialPolicy:true}]}).sale,null);
assert.equal(fromCatalog({productPrices:[regular,{...regular,price:100}]}).sale,null);
assert.equal(fromCatalog({productPrices:[regular,{...regular,price:100,isSpecialPolicy:true}]}).sale,regular.price);
assert.equal(fromCatalog({avatar:"https://example.org/other.jpg"}).image,"");
const query=catalogQuery(u,province);
assert.equal(query.api.hostname,"api.dienmayxanh.com");assert.equal(query.api.searchParams.get("productCode"),"00123");assert.equal(query.api.searchParams.get("provinceId"),province);assert.equal(query.headers.provinceid,province);
const simple=catalogQuery(new URL("https://www.thegioididong.com/dtdd/may-thu"),"1000");
assert.equal(simple.api.hostname,"api.thegioididong.com");assert.equal(simple.api.searchParams.get("url"),"dtdd/may-thu");
assert.equal(await readProduct(u,"0000"),null);
context.fetch=async(link,init)=>{assert.equal(link,query.api.href);assert.equal(init.headers.siteid,"2");return Response.json({code:0,data:fixture})};
assert.equal((await readProduct(u,province)).sale,regular.price);
context.fetch=async link=>link===query.api.href?new Response(null,{status:503}):new Response(html+json(product("00123",regular.price,"Xanh")),{headers:{"Content-Type":"text/html"}});
assert.equal((await readProduct(u,province)).via,"page");
assert.equal((await readProduct(u,province)).price,2490000);
assert.equal((await readProduct(u,"1000")).sale,null);
console.log("OK: public catalogue, regional and SKU checks, colors, special offers, unavailable stock, fallback");
const lookups=vm.runInContext('\n'+fs.readFileSync("src/link-panel.js","utf8")+'\n;({otherMarket,acceptableOther,lookupMarkets,compareURL})',context);
const phone=new URL('https://www.thegioididong.com/dtdd/may-thu?code=00123');
const secondary=lookups.otherMarket(phone);
assert.equal(secondary.href,'https://www.dienmayxanh.com/dien-thoai/may-thu?code=00123');
const ref={...c,source:secondary.href};
assert(lookups.acceptableOther(phone,ref,province));
for(const invalid of [{province:"1019"},{region:"Hà Nội"},{sku:"00222"},{source:url},{via:"page"},{soldOut:true},{ambiguous:true},{sale:null},{mismatched:true}])
 assert(!lookups.acceptableOther(phone,{...ref,...invalid},province));
assert.equal(lookups.otherMarket(new URL("https://www.thegioididong.com/dtdd/may-thu?color=2")),null);
let offered=0;
const signal=new AbortController().signal;
const alternative=()=>offered++;
assert.equal(await lookups.lookupMarkets(phone,province,signal,alternative,async target=>target===phone?c:ref),c);
assert.equal(offered,0);
assert.equal(await lookups.lookupMarkets(phone,province,signal,alternative,async target=>target===phone?null:ref),null);
assert.equal(offered,1);
const aborter=new AbortController();
await lookups.lookupMarkets(phone,province,aborter.signal,alternative,async target=>{if(target===phone){aborter.abort();return null}return ref});
assert.equal(offered,1);
console.log("OK: separate optional second retailer, no automatic substitution, cancellation");

// Synthetic fixtures. No catalogue values are bundled in the app.
const sample="https://www.topzone.vn/ipad/may-a?code=00123";
const top=R.fromShare("Xem "+sample+"&utm_source=ignored");
assert.equal(top.href,sample);assert.equal(R.store(top),"TopZone");
assert.equal(R.productURL("topzone.vn/ipad/may-a/?code=00123").href,sample);
for(const v of ["topzone.vn/tekzone/tin","topzone.vn/ipad","topzone.vn.invalid/ipad/test","https://topzone.vn@foo.bar/ipad/test","topzone.vn/api/list","topzone.vn/gio-hang/mua"])assert.equal(R.productURL(v),null);
const tq=catalogQuery(top,province);
assert.equal(tq.api.hostname,"api.topzone.vn");assert.equal(tq.headers.siteid,"16");assert.equal(tq.headers.os,"WebTZ");
assert.equal(tq.api.searchParams.get("productCode"),"00123");assert.equal(tq.api.searchParams.get("provinceId"),province);
assert.equal(catalogQuery(R.productURL("topzone.vn/ipad/may-a"),province).api.searchParams.get("url"),"ipad/may-a");
const apple={...fixture,sellerId:16,name:'iPad mẫu "A" {x}',url:"ipad/may-a",filter:[...fixture.filter,{label:"Phiên bản master",values:[
 {url:"ipad/may-a",name:"Nhỏ",productCodes:["00123"]},{url:"ipad/may-b",name:"Lớn",productCodes:["00999"]},{url:"https://example.org/other",name:"Sai",productCodes:["00123"]}]}],
 lstUrlMapProductCode:fixture.lstUrlMapProductCode.map((v,i)=>({...v,url:i===2?"ipad/may-b":"ipad/may-a"}))};
const tz=(o={})=>parseCatalog({code:0,data:{...apple,...o}},top,province);
assert.equal(tz().variants.length,2);assert.equal(tz().versions.length,2);
assert.equal(tz().versions[1].url,"https://www.topzone.vn/ipad/may-b");
assert.equal(tz().sale,regular.price);assert.equal(tz().price,regular.sysPrice);
assert.equal(tz({sellerId:2}),null);assert.equal(tz({provinceId:"1019"}).sale,null);
assert.equal(tz({productCode:"00423"}).sale,null);assert.equal(tz({productPrices:[{...regular,isCanBuy:false}]}).sale,null);
assert.equal(tz({url:"ipad/may-b"}),null);
const pageFor=area=>"<script>self.__next_f.push("+JSON.stringify([1,JSON.stringify({province:{provinceId:area},product:apple})])+")</script>";
context.fetch=async link=>link===tq.api.href?new Response(null,{status:502}):new Response(pageFor(1020),{headers:{"Content-Type":"text/html"}});
assert.equal((await readProduct(top,province)).sale,regular.price);
context.fetch=async link=>link===tq.api.href?new Response(null,{status:502}):new Response(pageFor(1027),{headers:{"Content-Type":"text/html"}});
assert.equal((await readProduct(top,province)).sale,null);
const topPhone=R.productURL("topzone.vn/iphone/may-thu"),sku="0000000000001";
const sameItem={...c,name:"iPhone thử",sku};
const target=lookups.compareURL(topPhone,sameItem);
assert.equal(target.href,"https://www.dienmayxanh.com/dien-thoai/may-thu?code="+sku);
assert.equal(lookups.compareURL(target,sameItem).href,topPhone.href+"?code="+sku);
const second={...sameItem,source:target.href};
assert(lookups.acceptableOther(topPhone,second,province,target));
for(const bad of [{sku:"0000000000002"},{province:"1019"},{source:sample},{soldOut:true},{sale:null}])
 assert(!lookups.acceptableOther(topPhone,{...second,...bad},province,target));
assert.equal(lookups.compareURL(target,{...sameItem,mismatched:true}),null);
console.log("OK: TopZone domain, catalogue, embedded detail, region, version, stock and exact-SKU comparison");

for(const [storeCat,topCat,name] of [["tai-nghe","tai-nghe","AirPods"],["dong-ho-thong-minh","apple-watch","Apple Watch"],["phu-kien-thong-minh","phim-but","Apple Pencil"],["adapter-sac","adapter-sac","Sạc Apple"]]){
 const tzUrl=R.productURL("topzone.vn/"+topCat+"/mau");
 const dmxUrl=R.productURL("dienmayxanh.com/"+storeCat+"/mau");
 const data={...sameItem,name};
 assert.equal(lookups.compareURL(tzUrl,data).pathname,dmxUrl.pathname);
 assert.equal(lookups.compareURL(dmxUrl,data).pathname,tzUrl.pathname);
}
console.log("OK: accessory comparison in both directions");
