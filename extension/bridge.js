document.documentElement.dataset.baogiaHelper='2';
let current;
window.addEventListener('baogia-lookup',()=>{
  const el=document.getElementById('url');
  if(!el)return;
  if(current)current.disconnect();
  const port=chrome.runtime.connect({name:'retail-lookup'});current=port;
  const url=el.value.trim();
  function deliver(data){if(current!==port)return;current=null;window.postMessage({type:'baogia-result',url,...data},location.origin)}
  port.onMessage.addListener(result=>{deliver(result);port.disconnect()});
  port.onDisconnect.addListener(()=>deliver({error:'Mất kết nối với tiện ích. Anh tải lại trang rồi thử lại.'}));
  port.postMessage(url);
});
