import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={URL,TextDecoder,AbortController,Response,Request,Blob,atob,DecompressionStream,clearTimeout,setTimeout};
const code=['src/retail.js','worker/product.mjs'].map(s=>fs.readFileSync(s,'utf8')).join('\n');
const {Retail:R,parser,readProduct}=vm.runInNewContext(code+'\n;({Retail,parser,readProduct})',context);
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
assert.equal((await readProduct(u)).price,a.price);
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
