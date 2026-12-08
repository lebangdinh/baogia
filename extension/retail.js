(() => {
  const target='https://bao-gia-cua-hang-dinh-819.topzone-8858.chatgpt.site';
  if(!window.opener||!retailUrl(location.href))return;
  let timer;
  function send(){let item=visibleProduct(document);if(!item?.name||!item.price)return false;
    window.opener.postMessage({type:'baogia-item',url:location.href,item},target);return true}
  let attempts=0;timer=setInterval(()=>{if(send()||++attempts>=35)clearInterval(timer)},400);
})();
