// A view borrows the entity's existing element and canvas. The entity keeps
// ownership of its content and behavior on both sides of the transition.
(() => {
  'use strict';
  const H=window.Hall;
  // Both printed destinations and regular links use the same modal, even
  // above an open atlas. Only the second, deliberate click opens the URL.
  function confirmLink(a){
    if(document.getElementById('departure'))return;
    const dialog=document.createElement('dialog');
    dialog.id='departure';
    dialog.setAttribute('aria-labelledby','departure-title');
    dialog.setAttribute('aria-describedby','departure-address');
    dialog.innerHTML='<h2 id="departure-title"></h2><p id="departure-address"></p>'+
      '<div><button autofocus>取消</button><button></button></div>';
    const [cancel,go]=dialog.querySelectorAll('button');
    const site=[...document.querySelectorAll('#sites a')].find(link=>link.href===a.href);
    const name=site?.lastChild.textContent.trim()||a.textContent.trim()||a.hostname;
    const mail=a.protocol==='mailto:',download=a.hasAttribute('download');
    dialog.querySelector('h2').textContent=mail?'打开邮件应用？':download?'下载联系人名片？':'前往「'+name+'」？';
    dialog.querySelector('p').textContent=mail?a.pathname:download?a.pathname.split('/').pop():
      a.protocol==='file:'?a.getAttribute('href'):a.host+(a.pathname==='/'?'':a.pathname);
    go.textContent=mail?'打开邮件':download?'下载':'前往';
    const dismiss=()=>{dialog.close();dialog.remove();};
    dialog.oncancel=e=>{e.preventDefault();dismiss();};
    // A touch that opened the dialog can still deliver a trailing click.
    let pressed;
    dialog.onpointerdown=e=>{
      pressed=e.target;
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
        e.preventDefault();
        dismiss();
      }
    };
    dialog.onclick=e=>{
      if(e.detail&&pressed!==e.target)return;
      if(e.target===cancel||e.target===go)dismiss();
      if(e.target===go)a.click();
    };
    document.body.append(dialog);
    dialog.showModal();
  }
  H.followLink=({to,href,download,label},ctx)=>{
    const a=document.createElement('a');
    a.href=to?ctx.link(to):href;
    if(label)a.textContent=label;
    if(download)a.download='';
    confirmLink(a);
  };
  function requestDeparture(e){
    if(e.defaultPrevented)return;
    const link=e.composedPath().find(el=>el instanceof HTMLAnchorElement&&el.hasAttribute('href'));
    if(!link||!link.matches('#sites a, #inside a, header a, details a'))return;
    e.preventDefault();
    const copy=link.cloneNode(true);
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.button===1)copy.target='_blank';
    confirmLink(copy);
  }
  document.addEventListener('click',requestDeparture);
  document.addEventListener('auxclick',e=>{if(e.button===1)requestDeparture(e);});
  H.createView=viewer=>{
    const panel=viewer.querySelector('#inside');
    const closer=viewer.querySelector('#close');
    let release,close,pressedInside;
    viewer.addEventListener('pointerdown',()=>{pressedInside=true;},true);
    viewer.addEventListener('click',e=>{
      if(!pressedInside && e.detail){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    viewer.addEventListener('click',e=>{
      if([viewer,panel,closer].includes(e.target))close();
    });
    viewer.addEventListener('cancel',e=>{e.preventDefault();close();});
    viewer.addEventListener('close',()=>{if(!viewer.open)release?.();});
    function open(type,root,onRelease){
      release?.();
      viewer.className=type;
      panel.replaceChildren(root);
      close=()=>viewer.close();
      release=()=>{
        release=null;
        onRelease();
        panel.replaceChildren();
      };
      if(!viewer.open){
        pressedInside=false;
        viewer.showModal();
      }
      viewer.scrollTop=0;
    }
    function show(item,type,html,{redraw=()=>{}}={}){
      const {element,face}=item;
      const parent=element.parentNode;
      const events=new AbortController();
      const signal=events.signal;
      if(!item.content){
        const template=document.createElement('template');
        template.innerHTML=html;
        item.content=[...template.content.childNodes];
      }
      item.lifted=true;
      element.replaceChildren(...item.content);
      const figure=element.querySelector('figure');
      if(figure)figure.append(H.picture(item,face));
      open(type,element,()=>{
        events.abort();
        item.lifted=false;
        item.revision++;
        element.replaceChildren(face);
        if(parent)parent.append(element);
        redraw();
      });
      redraw();
      return {viewer,root:element,signal,onClose(fn){close=fn;}};
    }
    return {show};
  };
})();
