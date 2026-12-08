'use strict';
const $=id=>document.getElementById(id), money=n=>n.toLocaleString('vi-VN'), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()), key='so-bao-gia-v2';
const fields=['client','phone','company','ctax','caddr','issued','expiry','branch','address','hotline','tax','contact','terms','note','title','thanks'];
const blank=()=>({...DEFAULTS,issued:today,items:[]});let state=blank(),book,rows=[],catalog=[],tab='manual',image='',lookupSeq=0;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&Array.isArray(saved.items))state={...state,...saved}}catch{}
if(state.branch==="CHI NHÁNH CÔNG TY CỔ PHẦN THẾ GIỚI DI ĐỘNG")state.branch=DEFAULTS.branch;
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
function date(v){return v?v.split('-').reverse().join('/'):''}
function number(v){if(typeof v==='number')return Number.isSafeInteger(v)&&v>=0?v:NaN;let s=String(v??'').trim().replace(/\s*(?:₫|đ|VND)$/i,'').trim();if(!/^(?:\d+|\d{1,3}(?:[., ]\d{3})+)$/.test(s))return NaN;let n=Number(s.replace(/[., ]/g,''));return Number.isSafeInteger(n)?n:NaN}
function sync(){$("lineFormula").value=state.lineFormula;$("totalFormula").value=state.totalFormula;for(const k of fields)$(k).value=state[k]||'';$('date').textContent=date(state.issued);render()}
for(const k of fields)$(k).oninput=()=>{state[k]=$(k).value;save();$('date').textContent=date(state.issued)};
const total=()=>state.items.length?grand().n:0;
function render(){const box=$('items');box.replaceChildren();if(!state.items.length)box.innerHTML='<div class="empty">Chưa có sản phẩm trong báo giá.</div>';
state.items.forEach((p,i)=>{const div=document.createElement('div');div.className='item';
for(const [k,title] of [['name','Tên hàng hoá'],['qty','SL'],['price','Giá bán lẻ'],['sale','Giá đã giảm']]){const lab=document.createElement('label'),input=document.createElement('input');lab.textContent=title;input.value=k==='name'?p[k]:money(p[k]);if(k!=='name')input.inputMode='numeric';input.onchange=()=>{let v=k==='name'?input.value.trim():number(input.value);if(k==='name'?!v:!Number.isFinite(v)||(k==='qty'&&v<1)){alert('Vui lòng kiểm tra lại giá trị vừa nhập.');render();return}const candidate={...p,[k]:v};try{grand(state.items.map((item,j)=>j===i?candidate:item))}catch(e){alert(e.message);render();return}p[k]=v;save();render()};lab.append(input);div.append(lab)}
const del=document.createElement('button');del.textContent='Xóa';del.onclick=()=>{state.items.splice(i,1);save();render()};div.append(del);const sub=document.createElement('small');sub.textContent='Thành tiền '+money(lineCalc(p).n)+' ₫';div.append(sub);box.append(div)});
$('count').textContent=state.items.length+' dòng sản phẩm';$('total').textContent=money(total())+' ₫'}
function resetEntry(){image='';$('name').value=$('price').value=$('sale').value='';$('qty').value=1}
function say(v){$('msg').textContent=v}
function setTab(t){tab=t;lookupSeq++;$('lookup').disabled=false;resetEntry();say('');$('linkpane').hidden=t!=='linkpane';$('excel').hidden=t!=='excel';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));if(t==='excel')choose()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$('add').onsubmit=e=>{e.preventDefault();let name=$('name').value.trim(),price=number($('price').value),sale=$('sale').value.trim()?number($('sale').value):price,qty=number($('qty').value);if(!name||![price,sale,qty].every(Number.isFinite)||qty<1||!Number.isSafeInteger(total()+sale*qty)){say('Kiểm tra lại tên, giá và số lượng.');return}try{grand([...state.items,{name,price,sale,qty}])}catch(err){say(err.message);return}state.items.push({name,price,sale,qty,image});save();render();resetEntry();if(tab==='excel')$('catalog').value='';say('Đã thêm '+name+'.')};
function options(el,pairs){el.replaceChildren(...pairs.map(([v,l])=>new Option(l,v)))}
function norm(s){return String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
const matchName=s=>/ten.*(hang|san pham)|ten sp|product name|^name$/.test(norm(s));
function sheet(){const ws=book.Sheets[$('sheet').value];rows=XLSX.utils.sheet_to_json(ws,{header:1,range:0,blankrows:true,defval:''});let n=rows.findIndex(r=>r.some(matchName));$('hdr').value=n+1||1;columns()}
function columns(){const r=rows[Number($('hdr').value)-1]||[],pairs=r.map((v,i)=>[i,v||XLSX.utils.encode_col(i)]);for(const k of ['nc','pc','dc'])options($(k),k==='dc'?[['','Dùng giá bán lẻ'],...pairs]:pairs);let name=r.findIndex(matchName),ret=r.findIndex(s=>/gia ban le|don gia|retail|^gia$|price/.test(norm(s))),sale=r.findIndex(s=>/gia da giam|gia khuyen mai|gia sau giam/.test(norm(s)));$('nc').value=Math.max(0,name);$('pc').value=ret>=0?ret:Math.min(1,r.length-1);$('dc').value=sale>=0?sale:'';list()}
function list(){resetEntry();let start=Number($('hdr').value);catalog=rows.slice(start).map(r=>({name:String(r[$('nc').value]??'').trim(),price:number(r[$('pc').value]),sale:$('dc').value===''?NaN:number(r[$('dc').value])})).filter(p=>p.name&&(Number.isFinite(p.price)||Number.isFinite(p.sale)));options($('catalog'),[['','Chọn sản phẩm ('+catalog.length+')'],...catalog.map((p,i)=>[i,p.name])]);say(catalog.length?'':'Chưa tìm thấy sản phẩm. Kiểm tra dòng tiêu đề và các cột giá.')}
function choose(){let p=$('catalog').value!==''&&catalog[$('catalog').value];if(!p)return;resetEntry();$('name').value=p.name;$('price').value=money(Number.isFinite(p.price)?p.price:p.sale);$('sale').value=Number.isFinite(p.sale)?money(p.sale):''}
$('file').onchange=async()=>{let f=$('file').files[0];if(!f)return;try{book=XLSX.read(await f.arrayBuffer(),{type:'array'});options($('sheet'),book.SheetNames.map(n=>[n,n]));$('map').hidden=false;sheet()}catch{resetEntry();$('map').hidden=true;catalog=[];say('Không đọc được file. Anh thử lưu lại dưới dạng .xlsx.')}};
$('sheet').onchange=sheet;$('hdr').onchange=columns;for(const k of ['nc','pc','dc'])$(k).onchange=list;$('catalog').onchange=choose;
let retailTab=null, pendingRetail=null;
function sourceKey(u){return u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')+'?'+(u.searchParams.get('code')||'')}
function fillProduct(p){
  if(p.name)$('name').value=p.name;
  $('price').value=Number.isSafeInteger(p.price)&&p.price>0?money(p.price):'';
  $('sale').value=Number.isSafeInteger(p.sale)&&p.sale>0?money(p.sale):'';
  image=typeof p.image==='string'&&p.image.startsWith('https://')?p.image:'';
}
function resetLink(){
  lookupSeq++;pendingRetail=null;retailTab=null;$('lookup').disabled=false;resetEntry();say('');
  $('pasteProduct').value='';$('copyPanel').hidden=true;
  const u=retailUrl($('url').value.trim());
  $('storePage').hidden=!u;if(u)$('storePage').href=u.href;else $('storePage').removeAttribute('href');
}
$('url').oninput=resetLink;
function importCopy(){
  const text=$('pasteProduct').value.trim(),p=copiedProduct(text);
  if(!p.price){say('Chưa tìm thấy giá. Hãy sao chép cả số tiền và ký hiệu đ hoặc ₫ từ trang sản phẩm.');return}
  lookupSeq++;pendingRetail=null;$('lookup').disabled=false;
  const u=retailUrl($('url').value.trim());
  if(!p.name)p.name=$('name').value||(u?linkName(u):'');
  fillProduct(p);say('Đã đọc giá từ nội dung anh dán.'+(p.region?' '+p.region+'.':'')+' Anh kiểm tra lại trước khi thêm.');
}
$('readCopy').onclick=importCopy;
$('pasteProduct').addEventListener('paste',()=>setTimeout(importCopy,0));
window.addEventListener('message',e=>{
  if(!pendingRetail||e.source!==retailTab||tab!=='linkpane'||e.data?.type!=='baogia-item')return;
  const u=retailUrl(e.data.url),p=e.data.item;
  if(!u||u.origin!==e.origin||sourceKey(u)!==sourceKey(pendingRetail)||!p?.name||!Number.isSafeInteger(p.price)||p.price<1)return;
  lookupSeq++;pendingRetail=null;$('lookup').disabled=false;fillProduct(p);say('Đã lấy tên và giá từ trang sản phẩm trên máy anh. '+(p.region||''));
});
$('lookup').onclick=async()=>{
  const u=retailUrl($('url').value.trim());
  if(!u){say('Anh dán link HTTPS của một sản phẩm trên Điện Máy Xanh hoặc TGDD.');return}
  const id=++lookupSeq;pendingRetail=u;$('name').value||=linkName(u);
  $('storePage').href=u.href;$('storePage').hidden=false;$('copyPanel').hidden=false;
  if(document.documentElement.dataset.baogiaHelper==='1'){
    retailTab=window.open(u.href,'_blank');
    if(retailTab){say('Đang chờ trang sản phẩm hiển thị giá. Nếu trang không có giá, anh có thể dán phần thông tin bên dưới.');return}
  }
  say('Đang đọc trang sản phẩm…');$('lookup').disabled=true;
  try{
    const r=await fetch('/product?url='+encodeURIComponent(u.href)),p=await r.json();
    if(id!==lookupSeq)return;
    if(!r.ok||!p.price)throw Error();
    fillProduct(p);say('Đã lấy thông tin. Anh kiểm tra giá theo khu vực trước khi thêm.');
  }catch{if(id===lookupSeq)say('Chưa đọc được giá trực tiếp. Bấm “Mở trang sản phẩm”, sao chép cụm giá rồi dán bên dưới. Tên tạm lấy từ đường dẫn và có thể sửa.')}
  finally{if(id===lookupSeq)$('lookup').disabled=false}
};
function makePaper(){const s=state;const row=(label,k)=>'<p>'+label+' '+esc(s[k])+'</p>';return '<div class="brandrow"><div><strong>'+esc(s.branch)+'</strong>'+row('Địa chỉ:', 'address')+row('Điện thoại:', 'hotline')+row('Mã số thuế:', 'tax')+row('Điện thoại:', 'contact')+'</div><img src="/logo0.jpeg" alt=""><img src="/logo1.png" alt=""></div><h1>'+esc(s.title)+'</h1><strong>Kính gởi Quý khách</strong><div class="info"><div>'+row('Anh / Chị:', 'client')+row('Điện thoại:', 'phone')+row('Tên công ty:', 'company')+row('Mã số thuế:', 'ctax')+row('Địa chỉ:', 'caddr')+'</div><div><p>Ngày báo giá: '+date(s.issued)+'</p><p>Hiệu lực đến: '+date(s.expiry)+'</p></div></div><div class="scroll"><table><thead><tr>'+['STT','Tên hàng hoá','SL','Giá bán lẻ','Giá đã giảm','Thành tiền'].map((v,i)=>'<th class="'+(i>=2?'num':'')+'">'+v+'</th>').join('')+'</tr></thead><tbody>'+s.items.map((p,i)=>'<tr><td>'+(i+1)+'</td><td>'+(p.image?'<img src="'+esc(p.image)+'" alt="">':'')+esc(p.name)+'</td>'+[p.qty,p.price,p.sale,lineCalc(p).n].map(x=>'<td class="num">'+money(x)+'</td>').join('')+'</tr>').join('')+'</tbody><tfoot><tr><th colspan="5" class="num">Tổng cộng (VND)</th><th class="num">'+money(total())+'</th></tr></tfoot></table></div><h3>Các điều khoản lưu ý</h3><p>'+esc(s.terms)+'</p><p>'+esc(s.note)+'</p><p>Nếu quý khách cần hỗ trợ thêm thông tin, vui lòng liên hệ với:</p>'+row('Siêu thị:', 'address')+'<p class="end">'+esc(s.thanks)+'</p>'}
function prepare(){if(!state.items.length){alert('Anh thêm ít nhất một sản phẩm trước khi xuất báo giá.');return false}if(!state.issued||(state.expiry&&state.expiry<state.issued)){alert('Kiểm tra lại ngày báo giá và ngày hết hiệu lực.');return false}return true}
$('preview').onclick=()=>{if(prepare()){$('previewbody').innerHTML=makePaper();$('dlg').showModal()}};$('close').onclick=()=>$('dlg').close();$('print').onclick=$('print2').onclick=async()=>{if(!prepare())return;if($('dlg').open)$('dlg').close();$('paper').innerHTML=makePaper();await Promise.race([Promise.all([...$('paper').querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]);window.print()};window.onbeforeprint=()=>{$('paper').innerHTML=makePaper()};
$('fresh').onclick=()=>{if(confirm('Tạo báo giá trống và thay bản nháp hiện tại?')){const prev=state;state=blank();for(const k of Object.keys(DEFAULTS))state[k]=prev[k];save();sync();setTab('manual');$('url').value=''}};sync();

$('apply').onclick=()=>{const a=$('lineFormula').value,b=$('totalFormula').value;try{grand(state.items.length?state.items:[{qty:1,price:100,sale:90}],a,b);state.lineFormula=a;state.totalFormula=b;save();render();$('formulaMsg').textContent='Đã áp dụng công thức.'}catch(e){$('formulaMsg').textContent=e.message}};
document.querySelectorAll('[data-export]').forEach(btn=>btn.onclick=async()=>{if(!prepare())return;btn.disabled=true;try{await exportQuote(btn.dataset.export);$('exportMsg').textContent='Đã tạo file '+btn.dataset.export.toUpperCase()+'.'}catch(err){alert('Chưa thể xuất file. '+err.message)}finally{btn.disabled=false}});
