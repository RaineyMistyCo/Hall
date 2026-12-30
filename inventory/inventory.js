(() => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  const label=item=>item.name.split(' · ')[0];
  const describe=members=>members.length===1?label(members[0]):members[0].setName || members.length+' 件';
  const inside=(e,r,pad=0)=>{
    return e.clientX>=r.left-pad && e.clientX<=r.right+pad && e.clientY>=r.top-pad && e.clientY<=r.bottom+pad;
  };
  H.createInventory=({available,store,place})=>{
    const inventory={items:[]};
    const panel=el('inventory'),toggle=el('inventory-toggle'),body=el('pockets');
    const back=el('pocket-back'),info=el('shelf-hint');
    let browse=false,group,detail,drag;
    const thumbnails=new WeakMap();
    function thumbnail(item){
      // Only materialize visible icons. Invalidate on return from the desk.
      const cached=thumbnails.get(item);
      if(cached?.version===item.revision){
        // A picture can move from detail view back into a group. Only its
        // current parent should decide whether to open or drag that group.
        const node=cached.node;
        node.onpointerdown=node.onpointermove=node.onpointerup=null;
        node.onpointercancel=node.onlostpointercapture=null;
        return node;
      }
      const node=item.thumbnail();
      thumbnails.set(item,{version:item.revision,node});
      return node;
    }
    const contents=base=>H.contents(base,inventory.items);
    function setPicture(members){
      const base=members[0],canvas=document.createElement('canvas');
      if(members.some(i=>i.under))return base.thumbnail();
      canvas.width=2*base.w;canvas.height=2*base.h;
      const c=canvas.getContext('2d');
      c.translate(base.w,base.h);
      for(const i of members){
        const scale=2*i.size/base.size;
        c.save();
        c.rotate(i.angle);c.scale(scale,scale);c.translate(-i.w/2,-i.h/2);
        H.drawFace(c,i,i.angle);
        c.restore();
      }
      return canvas;
    }
    function tile(name,members,shape,picture){
      const button=document.createElement('button');
      button.className='slot';
      const icon=document.createElement('span');
      icon.className='icon '+(shape||'');
      if(picture)icon.append(picture);
      else for(const item of members.slice(-3))icon.append(thumbnail(item));
      const text=document.createElement('span');
      text.textContent=name;
      button.append(icon,text);
      body.append(button);
      return button;
    }
    function select(newGroup,item){
      group=newGroup;detail=item;
      render();
      (body.querySelector('button')||back).focus({preventScroll:true});
    }
    function member(item,choose){
      const members=browse?[item]:contents(item);
      const set=members.length>1;
      const name=describe(members);
      const button=tile(name,members,'',set?setPicture(members):null);
      if(browse){
        button.dataset.store=item.id;
        button.setAttribute('aria-label','收起'+label(item));
        button.onclick=()=>store(item);
      }else{
        button.dataset.take=item.id;
        button.setAttribute('aria-label',(choose?'查看':'取出')+(set?members.map(label).join('和'):name));
        button.onclick=()=>choose?select(group,item):place(item);
        draggable(button,item,set?()=>setPicture(members):undefined);
      }
    }
    function render(){
      const total=inventory.items.length;
      el('tally').textContent=total||'';
      toggle.setAttribute('aria-label','抽屉，已收纳 '+total+' 件');
      if(panel.hidden)return;
      const focus=body.contains(document.activeElement);
      const index=[...body.children].indexOf(document.activeElement);
      const scroll=body.scrollTop;
      const pockets=H.pockets(inventory.items.filter(i=>!i.support));
      const pocket=pockets.find(entry=>entry.key===group);
      if(!pocket)group=null;
      if(!inventory.items.includes(detail))detail=null;
      const items=available().filter(i=>i.thumbnail && !i.under);
      el('stored-count').textContent=total;
      el('desk-count').textContent=items.length;
      el('shelf-tab').setAttribute('aria-pressed',!browse);
      el('table-tab').setAttribute('aria-pressed',browse);
      back.hidden=!group;
      el('shelf-tabs').hidden=!!group;
      back.textContent=detail?'‹  '+pocket.name:'‹  全部物品';
      body.replaceChildren();
      body.className='';
      el('empty').hidden=true;
      if(browse){
        info.textContent=items.length?'轻点一件物品，收入抽屉':'桌面已经收干净了';
        for(const item of items)member(item);
      }else if(detail){
        body.className='detail';
        const picture=thumbnail(detail);
        const text=document.createElement('div');
        const title=document.createElement('strong');
        title.textContent=detail.name;
        const put=document.createElement('button');
        put.textContent='放回桌面';
        put.dataset.take=detail.id;
        put.onclick=()=>place(detail);
        text.append(title,put);
        body.append(picture,text);
        draggable(picture,detail);
        info.textContent='拖出图像，自由选择摆放位置';
      }else if(pocket){
        body.className='collection '+(pocket.shape||'');
        for(const item of pocket.members)member(item,true);
        info.textContent=pocket.name+'  ·  '+pocket.members.length+' 件　轻点查看，向上拖出摆放';
      }else if(total){
        for(const entry of pockets){
          const {members,name,shape,display,key}=entry;
          if(!display){member(members[0]);continue;}
          const button=tile(name,members,shape);
          button.dataset.group=key;
          const count=document.createElement('b');
          count.textContent=members.length;
          button.append(count);
          button.setAttribute('aria-label',name+'，'+members.length+' 件');
          if(display==='collection'){
            button.onclick=()=>select(key);
          }else{
            const item=members.at(-1);
            button.onclick=()=>place(item);
            draggable(button,item);
          }
        }
        info.textContent='轻点取出或展开收藏，也可以直接拖回桌面';
      }else{
        el('empty').hidden=false;
        info.textContent='也可以把物品拖到下方的背包图标';
      }
      body.scrollTop=scroll;
      if(focus)(body.children[Math.min(index,body.children.length-1)]?.closest('button')||el('shelf-tab')).focus({preventScroll:true});
    }
    function show(tab=false){
      if(drag)return;
      browse=tab;detail=group=null;
      toggle.setAttribute('aria-expanded','true');
      panel.hidden=false;
      render();
      body.scrollTop=0;
    }
    function close(){
      finish();
      if(panel.hidden)return;
      if(panel.contains(document.activeElement))toggle.focus({preventScroll:true});
      panel.hidden=true;
      toggle.setAttribute('aria-expanded','false');
    }
    // Measure once per drag. The highlights don't change either box.
    function dropZone(){
      const handle=toggle.getBoundingClientRect();
      const shelf=panel.hidden?null:panel.getBoundingClientRect();
      return e=>inside(e,handle,12) || !!(shelf && inside(e,shelf));
    }
    let highlighted=false;
    function highlight(on){
      if(highlighted===on)return;
      highlighted=on;
      document.getElementById('dock').classList.toggle('receiving',on);
      panel.classList.toggle('receiving',on);
    }
    function finish(){
      if(!drag)return;
      drag.ghost?.remove();
      panel.classList.remove('unpacking');
      drag=null;
    }
    function draggable(node,item,picture=()=>item.thumbnail()){
      node.onpointerdown=e=>{
        if(e.button!==0 || !e.isPrimary || drag)return;
        node.setPointerCapture(e.pointerId);
        drag={item,id:e.pointerId,x:e.clientX,y:e.clientY};
      };
      node.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        if(!drag.ghost){
          const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
          if(Math.hypot(dx,dy)<8)return;
          drag.over=dropZone();
          drag.ghost=picture();
          drag.ghost.className='unpack-preview';
          document.body.append(drag.ghost);
        }
        panel.classList.toggle('unpacking',!drag.over(e));
        drag.ghost.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
      };
      node.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        const over=drag.over;
        finish();
        if(!over)return;
        // Swallow the click synthesized after a captured drag, even on cancel.
        const suppress=ev=>ev.stopImmediatePropagation();
        node.addEventListener('click',suppress,{capture:true,once:true});
        setTimeout(()=>node.removeEventListener('click',suppress,true),0);
        if(!over(e) && e.clientY>=0 && e.clientX>=0 && e.clientX<innerWidth && e.clientY<innerHeight)
          place(item,e);
      };
      node.onpointercancel=node.onlostpointercapture=e=>{if(drag?.id===e.pointerId)finish();};
    }
    function repack(){
      for(const item of inventory.items)item.onPacked?.(inventory.items);
    }
    function add(members){
      for(const item of members){
        item.onStored?.(members);
        thumbnails.delete(item);
        inventory.items.push(item);
      }
      repack();
    }
    function remove(item){
      const members=contents(item.support || item);
      for(const i of members)thumbnails.delete(i);
      inventory.items=inventory.items.filter(i=>!members.includes(i));
      return members;
    }
    function backToShelf(){
      if(drag){finish();render();}
      else if(detail)select(group);
      else if(group)select(null);
      else close();
    }
    function bindLayouts(actions,blocked){
      for(const [id,run] of Object.entries(actions)){
        el(id).onclick=()=>{
          if(drag || blocked())return;
          close();
          run();
        };
      }
    }
    toggle.onclick=()=>panel.hidden?show():close();
    el('shelf-tab').onclick=()=>show();
    el('table-tab').onclick=el('pick-items').onclick=()=>show(true);
    back.onclick=backToShelf;
    el('shelf-close').onclick=close;
    window.addEventListener('resize',finish);
    return Object.assign(inventory,{add,remove,repack,describe,render,close,bindLayouts,highlight,dropZone,
      busy:()=>!!drag});
  };
})();
