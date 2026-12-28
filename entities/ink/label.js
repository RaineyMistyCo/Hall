// 修改这三项即可换成朋友的网站。null 沿用原画文字，空字符串留白。
(() => {
  'use strict';
  const site={
    title:null,       // 主标题，原画为 Black Ink
    subtitle:null,    // 副标题，原画为 RaineyMisty & Co.
    href:''           // 完整网页地址，留空不跳转
  };
  // Source pixels. The hit area includes the whole paper label. Its printed
  // content is clipped inside the double rule and travels with the bottle.
  const bounds={x:320,y:588,w:466,h:378};
  function paint(c,bottle){
    c.save();
    c.beginPath();c.rect(349,617,408,320);c.clip();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#412819';
    function line(text,y,height,font){
      if(text===null)return;
      // Extend the unprinted paper beside the cloud under the new lettering.
      for(let x=349;x<757;x+=90)
        c.drawImage(bottle,356,627,90,height,x,y,90,height);
      c.font=font+' Georgia,"Songti SC",SimSun,serif';
      c.fillText(text,553,y+height/2,378);
    }
    line(site.title,749,107,'italic 94px');
    line(site.subtitle,856,74,'36px');
    c.restore();
  }
  function destination(href){
    if(!href)return null;
    try{
      const url=new URL(href);
      return ['https:','http:'].includes(url.protocol)?url.href:null;
    }catch{return null;}
  }
  window.Hall.inkLabel={title:site.title || 'Black Ink',href:destination(site.href),bounds,paint};
})();
