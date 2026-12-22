// Adapted from baogia's import.js. The client and the server share URL and price checks.
const Retail=(()=>{
 const stores={"dienmayxanh.com":"Điện Máy Xanh","thegioididong.com":"Thế Giới Di Động","topzone.vn":"TopZone"};
 const host=u=>u.hostname.replace(/^www\./,"");
 function productURL(input){
  let value=String(input||"").trim();
  if(!value||value.length>3500||/[\x00-\x1f\\]/.test(value))return null;
  if(!value.includes("://"))value="https://"+value;
  try{
   const u=new URL(value);
   if(!["https:","http:"].includes(u.protocol)||!Object.hasOwn(stores,host(u))||u.username||u.password||u.port)return null;
   const path=u.pathname.replace(/\/+$/,"");
   if(!/^\/[A-Za-z0-9-]+\/[A-Za-z0-9_-]+(?:\.html)?$/i.test(path)||path.length>500)return null;
   if(/^\/(?:hoi-dap|kinh-nghiem-hay|tin-tuc|tin-tuc-su-kien|game-app|khuyen-mai|tin-nhanh|lien-he|cart|gio-hang|user|api|dang-nhap)\//i.test(path))return null;
   const top=host(u)==="topzone.vn";
   if(top&&!/^\/(?:iphone|ipad|mac|macbook|imac|apple-watch|watch|am-thanh|tai-nghe|loa|airpods|phu-kien|adapter-sac|sac-du-phong|cap-sac|phim-but|op-lung-iphone|op-lung-ipad|mieng-dan-man-hinh|mieng-dan-camera|tui-chong-soc|day-apple-watch|tui-dung-airpods|chuot-may-tinh|ban-phim|airtag|hub-chuyen-doi|tv-box|tui-dung-phu-kien|mieng-phu-ban-phim|micro-thu-am|camera-hanh-trinh-hanh-dong|gay-tu-suong|flycam|but-cam-ung|apple-tv|micro-thu-am-podcast-livestream)\//i.test(path))return null;
   const out=new URL("https://"+(top?"www.topzone.vn":u.hostname)+path);
   for(const key of ["code","color","variant","sku","pid","productId"]){
    const id=u.searchParams.get(key);
    if(id&&/^[a-z0-9_-]{1,64}$/i.test(id))out.searchParams.set(key,id)
   }
   return out
  }catch{return null}
 }
 function fromShare(raw){
  const s=String(raw||"").trim();
  if(!/[\s]/.test(s))return productURL(s);
  const urls=s.match(/https?:\/\/[^\s<>"']+/gi)||[];
  return urls.length===1?productURL(urls[0].replace(/[),.!\]]+$/,"")):null
 }
 function amount(raw){
  const v=String(raw??"").trim().replace(/\s*(?:₫|đ|vnd|VNĐ)$/i,"").trim().replace(/^(\d+)\.0{1,2}$/,"$1");
  if(!/^(?:\d+|\d{1,3}(?:[.,\s]\d{3})+)$/.test(v))return null;
  const n=Number(v.replace(/[.,\s]/g,""));
  return Number.isSafeInteger(n)&&n>0&&n<=999999999999? n:null
 }
 function goodName(raw){
  const s=String(raw||"").replace(/\s+/g," ").trim();
  return s.length>=3&&s.length<=200&&!/banner top bar|access denied|just a moment|forbidden|captcha|trang không tồn tại|404 not found|không tìm thấy trang|xác minh bạn|không tìm thấy sản phẩm/i.test(s)?s:""
 }
 function linkName(u){
  return u.pathname.split("/").pop().replace(/\.html$/i,"").split("-").map(w=>/\d/.test(w)?w.toUpperCase():w.slice(0,1).toUpperCase()+w.slice(1)).join(" ").slice(0,200)
 }
 function fromBlock(raw){
  const lines=String(raw).slice(0,120000).split(/\r?\n/).map(s=>s.trim().replace(/~~/g,"").replace(/\s+/g," ")).filter(Boolean);
  const at=lines.findIndex(s=>/^giá (?:bán )?(?:tại|ở)(?:\s|:|$)/i.test(s));
  const part=lines.slice(Math.max(0,at),at<0?18:at+8);
  const pattern=/^(?:(giá(?: bán(?: lẻ)?| gốc| niêm yết| đã giảm| khuyến mãi| khuyến mại| online| sau giảm| hiện tại)?)\s*[:：]?\s*)?((?:\d{1,3}(?:[., ]\d{3})+|\d+)\s*(?:đ|₫|vnd))(.*)$/i;
  let region="",original=null,discount=null,prices=[];
  const add=m=>{
   const n=amount(m[2]);if(!n||/^\s*(?:\/|mỗi tháng|x\s*\d+\s*tháng|trả góp|điểm)/i.test(m[3]))return;
   prices.push(n);
   if(/gốc|niêm yết|bán lẻ/i.test(m[1]||""))original=n;
   if(/đã giảm|khuyến m|hiện tại|sau giảm/i.test(m[1]||""))discount=n
  };
  if(at>=0){
   region=part[0].replace(/^giá (?:bán )?(?:tại|ở)\s*:?/i,"").trim();
   if(!region&&part[1]&&!/\d/.test(part[1]))region=part[1];
   if(region.length>52||/[\d₫]/.test(region))region=""
  }
  for(const s of part){
   if(/^(?:trả góp|khuyến mãi|gói |mua kèm|phụ kiện|sản phẩm khác|giá thu cũ|đổi điểm|tặng |hết hàng|ngừng kinh doanh)/i.test(s))break;
   const m=pattern.exec(s);
   if(!m){if(prices.length)break;continue}
   add(m);const extra=pattern.exec(m[3].trim());if(extra)add(extra);
   if(prices.length>=2)break
  }
  const sale=discount??(prices.length&&(!original||prices.length>1)?Math.min(...prices):null);
  const price=original??(prices.length?Math.max(...prices):null);
  return {price,sale,region}
 }
 return {regions:{"1027": "Hồ Chí Minh", "1000": "Hà Nội", "1020": "Đà Nẵng", "1031": "An Giang", "1010": "Bắc Ninh", "1033": "Cà Mau", "1001": "Cao Bằng", "1032": "Cần Thơ", "1024": "Đắk Lắk", "1003": "Điện Biên", "1026": "Đồng Nai", "1029": "Đồng Tháp", "1022": "Gia Lai", "1017": "Hà Tĩnh", "1012": "Hải Phòng", "1019": "Huế", "1013": "Hưng Yên", "1023": "Khánh Hòa", "1004": "Lai Châu", "1008": "Lạng Sơn", "1006": "Lào Cai", "1025": "Lâm Đồng", "1016": "Nghệ An", "1014": "Ninh Bình", "1011": "Phú Thọ", "1021": "Quảng Ngãi", "1009": "Quảng Ninh", "1018": "Quảng Trị", "1005": "Sơn La", "1028": "Tây Ninh", "1007": "Thái Nguyên", "1015": "Thanh Hóa", "1002": "Tuyên Quang", "1030": "Vĩnh Long"},productURL,fromShare,amount,goodName,linkName,fromBlock,host,store:u=>stores[host(u)]}
})();
