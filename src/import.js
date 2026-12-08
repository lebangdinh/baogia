// Shared by the quotation page and the optional Chrome helper.
function retailUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password ||
      !/^(www\.)?(dienmayxanh|thegioididong)\.com$/i.test(u.hostname) ||
      u.pathname.split('/').filter(Boolean).length < 2) return null;
  u.hash = '';
  return u;
}
function linkName(u) {
  const slug = decodeURIComponent(u.pathname).split('/').filter(Boolean).pop();
  return slug.split('-').map(word => /\d/.test(word) ? word.toUpperCase() :
    word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
function priceValue(text) {
  const s = String(text || '').replace(/\s*(?:₫|đ|vnd)\s*$/i, '').trim();
  if (!/^(?:\d+|\d{1,3}(?:[.,\s]\d{3})+)$/.test(s)) return null;
  const n = Number(s.replace(/[.,\s]/g, ''));
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
// Read just the block containing the selling price. Promotions, installments and
// related products must never become quote prices.
function copiedProduct(text) {
  let lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const location = lines.findIndex(s => /^(?:giá tại|giá bán tại|giá ở)\b/i.test(s) || /^giá tại\s/i.test(s));
  const heading = '';
  const region = location >= 0 ? lines[location] : '';
  const possible = lines.slice(location<0?0:location+1).map(s=>s.replace(/~~/g,''));
  const first = possible.findIndex(s => /^(?:(?:giá bán(?: lẻ)?|giá gốc|giá niêm yết|giá đã giảm|giá khuyến mãi)\s*[:：]?\s*)?\d[\d.,\s]*(?:đ|₫|vnd)/i.test(s));
  if(first<0)return {name:heading||'',price:null,sale:null,region};
  const priceLine=/^(?:(giá bán(?: lẻ)?|giá gốc|giá niêm yết|giá đã giảm|giá khuyến mãi)\s*[:：]?\s*)?((?:\d{1,3}(?:[.,\s]\d{3})+|\d+)\s*(?:đ|₫|vnd))(.*)$/i;
  let prices=[],old=null,discount=null;
  function collect(line){const m=priceLine.exec(line);if(!m)return false;const n=priceValue(m[2]);if(!n)return false;prices.push(n);if(/gốc|niêm yết|bán lẻ/i.test(m[1]||''))old=n;if(/đã giảm|khuyến mãi/i.test(m[1]||''))discount=n;const next=priceLine.exec(m[3].trim());if(next&&priceValue(next[2]))prices.push(priceValue(next[2]));return true}
  collect(possible[first]);if(prices.length<2&&possible[first+1])collect(possible[first+1]);
  return {name:heading||'',price:old??Math.max(...prices),sale:discount??Math.min(...prices),region};
}
function visibleProduct(doc) {
  const txt = selector => {
    for(const el of doc.querySelectorAll(selector)) {
      if(!el.getClientRects().length) continue;
      const value=(el.innerText||el.textContent||'').trim();
      if(value)return value;
    }
    return '';
  };
  const name=txt('h1');if(!name || /banner top bar/i.test(name))return null;
  // Both retail sites use the current selling-price span next to a struck-through price.
  const current=[...doc.querySelectorAll('.box-price-present,.bs_price strong,.price-present,span.text-red-5')].find(el=>el.getClientRects().length&&priceValue(el.innerText));
  const present=current?priceValue(current.innerText):null;
  let old=null;
  for(let el=current,depth=0;el&&depth<5&&!old;el=el.parentElement,depth++){
    const amounts=[...el.querySelectorAll('del,.box-price-old,.price-old')].filter(v=>v.getClientRects().length).map(v=>priceValue(v.innerText)).filter(Boolean);
    if(amounts.length===1 && amounts[0]>=present)old=amounts[0];
  }
  const lines=(doc.body.innerText||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const at=lines.findIndex(s=>/^giá tại(?:\s|$)/i.test(s));
  const region=at<0?'':lines[at].replace(/^Giá tại$/i,'Giá tại '+(lines[at+1]||''));
  const block=at<0?null:copiedProduct(lines.slice(at,at+8).join('\n'));
  const sale=present??block?.sale??null;
  const price=old??(block?.sale===sale?block.price:null)??sale;
  const image=doc.querySelector('meta[property="og:image"]')?.content||'';
  return {name,price,sale,region,image:image.startsWith('https://')?image:''};
}
