// A view borrows the entity's existing element and canvas. The entity keeps
// ownership of its content and behavior on both sides of the transition.
(() => {
  'use strict';
  const H=window.Hall;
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
    function show(item,type,html,{dismissFace=false,redraw=()=>{},onReturn=redraw}={}){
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
      if(figure){
        figure.append(H.picture(item,face));
        if(dismissFace)face.addEventListener('click',()=>close(),{signal});
      }
      open(type,element,()=>{
        events.abort();
        item.lifted=false;
        item.revision++;
        element.replaceChildren(face);
        if(parent)parent.append(element);
        onReturn();
      });
      redraw();
      return {viewer,root:element,signal,onClose(fn){close=fn;}};
    }
    function directory(section){
      const parent=section.parentNode;
      section.hidden=false;
      section.querySelector('h2').id='title';
      open('directory',section,()=>{
        section.hidden=true;
        section.querySelector('h2').removeAttribute('id');
        parent.append(section);
      });
    }
    return {show,directory,get open(){return viewer.open;}};
  };
})();
