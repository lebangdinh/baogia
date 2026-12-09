importScripts('import.js');
const origin='https://bao-gia-cua-hang-dinh-819.topzone-8858.chatgpt.site';
function isQuotePage(sender){
  if(sender?.frameId!==0)return false;
  if(sender.origin===origin)return true;
  return sender.origin==='https://lebangdinh.github.io' &&
    Boolean(sender.url?.startsWith('https://lebangdinh.github.io/baogia/'));
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function sameProduct(a,b){return a&&b&&a.hostname.replace(/^www\./,'')===b.hostname.replace(/^www\./,'')&&a.pathname.replace(/\/$/,'')===b.pathname.replace(/\/$/,'')&&a.searchParams.get('code')===b.searchParams.get('code')}
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='retail-lookup'||!isQuotePage(port.sender))return;
  let closed=false,started=false;
  port.onDisconnect.addListener(()=>{closed=true});
  port.onMessage.addListener(async raw=>{
    if(started)return;started=true;
    const target=retailUrl(raw);
    if(!target){port.postMessage({error:'Đường dẫn sản phẩm không hợp lệ.'});return}
    let id;
    try{
      const tab=await chrome.tabs.create({url:target.href,active:false});
      id=tab.id;
      for(let attempt=0;attempt<50&&!closed;attempt++){
        await wait(500);
        let result;
        try{result=await chrome.tabs.sendMessage(id,{type:'read-visible-product'},{frameId:0})}catch{continue}
        if(!sameProduct(target,retailUrl(result?.url)))continue;
        const p=result.item;
        if(!p?.name||!Number.isSafeInteger(p.sale)||p.sale<=0)continue;
        if(!closed)port.postMessage({item:p});return;
      }
      if(!closed)port.postMessage({error:'Trang sản phẩm chưa hiển thị giá hoặc đã chuyển sang sản phẩm khác. Anh có thể thử lại.'});
    }catch{if(!closed)port.postMessage({error:'Trình duyệt chưa mở được trang sản phẩm.'})}
    finally{if(id!==undefined){try{const t=await chrome.tabs.get(id);if(!t.active)await chrome.tabs.remove(id)}catch{}}}
  });
});
