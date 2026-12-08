chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||message?.type!=='read-visible-product')return;
  reply({url:location.href,item:visibleProduct(document)});
});
