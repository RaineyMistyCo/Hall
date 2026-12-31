// Use the actual desk objects, with their links, surfaces and marks.
(() => {
  'use strict';
  const H=window.Hall;
  const postcards=['train','lake','mill'];
  const letters=[...postcards,'ticket','card'];
  const shown=['passport',...letters];
  H.upgradeVisit=(data,records,entities)=>{
    // Upgrade only the untouched five-piece preset. Respect custom arrangements
    // and tickets deliberately put away after this version.
    if(data?.visit && !data.visitVersion && records.filter(r=>r && !r.stored && r.id!=='book').length===5 &&
        ['card','passport','train','lake','mill'].every(id=>records.some(r=>
          r?.id===id && !r.stored && !r.dx && !r.dy && !r.turn))){
      const ticket=records.find(r=>r?.id==='ticket');
      if(ticket?.stored && !ticket.dx && !ticket.dy && !ticket.turn){
        ticket.stored=false;
        ticket.reverse=true;
        entities.get('ticket')?.setSide(true);
      }
    }
  };
  H.visitPreset=(entities,open=true)=>({
    visit:true,
    items:[
      {id:'passport',state:{open}},
      ...letters.map(id=>({id,reverse:open})),
      ...[...entities.keys()].filter(id=>!shown.includes(id)).map(id=>({id,stored:true}))
    ]
  });
  // Store the side, not a copy of any writing, page marks or ink.
  H.visitFaces=entities=>[...shown,'book'].filter(id=>entities.has(id)).map(id=>{
    const {state}=entities.get(id);
    if(id==='passport')return {id,state:{open:state.open}};
    if(id==='book')return {id,state:{cover:state.cover,page:state.page}};
    return {id,reverse:state.reverse};
  });
  H.present=(entities,faces)=>{
    if(!Array.isArray(faces))return;
    for(const {id,state,reverse} of faces){
      const item=entities.get(id);
      if(!item)continue;
      if(letters.includes(id)&&typeof reverse==='boolean')item.setSide(reverse);
      if(id==='passport'&&typeof state?.open==='boolean')item.reset({...item.state,open:state.open});
      if(id==='book'&&state)item.reset({...item.state,page:state.page,cover:state.cover});
    }
  };

  H.visitLayout=({width:w,height:h,scale,base})=>{
    // Work in the same desk coordinates as normal dragging. Keep the lower
    // edge clear of the drawer even on a small landscape phone.
    const bottom=h-60/scale;
    const gap=Math.min(w,bottom)*.037;
    const across=w/bottom>1.05;
    const place=(id,x,y,size,angle=0)=>{
      base[id]={x,y,size,angle:angle*Math.PI/180};
    };
    function passport(x,y,width){
      // The hinge is half a leaf to the left of the closed cover's centre.
      place('passport',x+width/4,y,width/610,12.65);
    }
    function mail(y,width,space){
      postcards.forEach((id,i)=>place(id,w/2+(i-1)*(width+space),y,width/266));
    }
    // Unmoved books from the first visiting layout also start in the drawer.
    base.book.initial={stored:true};
    if(across){
      const unit=Math.min((w-3*gap)/2.22,(bottom-3*gap)/1.44);
      const y=(bottom-gap-1.44*unit)/2+.35*unit;
      passport(w/2-.61*unit-gap/2,y,unit);
      place('card',w/2+.5*unit+gap/2,y,1.22*unit/638,-1.8);
      const width=(2.22*unit-2*gap)/4;
      [...postcards,'ticket'].forEach((id,i)=>
        place(id,w/2+(i-1.5)*(width+gap),y+gap+.72*unit,width/(id==='ticket'?206:266)));
    }else{
      const unit=Math.min(w-2*gap,(bottom-5*gap)/1.83);
      const space=Math.min(.15*unit,(bottom-1.83*unit)/5);
      const y=(bottom-3*space-1.83*unit)/2;
      place('card',w/2,y+.29*unit,unit/638,-1.8);
      passport(w/2,y+.89*unit+space,.91*unit);
      mail(y+1.38*unit+2*space,(unit-2*gap)/3,gap);
      place('ticket',w/2,y+1.695*unit+3*space,.51*unit/206);
    }
  };

  // Move the old faces out of the way without delaying the saved layout.
  // Copies are short-lived and never take part in hit testing or persistence.
  H.tidy=(desk,storage)=>{
    if(desk.reduced.matches||!Element.prototype.animate)return storage.tidy();
    const before=new Map(),animations=[];
    const dock=document.getElementById('inventory-toggle').getBoundingClientRect();
    for(const item of desk.items){
      const node=item.element.parentElement;
      if(!node||node.hidden)continue;
      const x=item.x*desk.layout.scale,y=item.y*desk.layout.scale;
      const flip=letters.includes(item.id)&&!item.state.reverse;
      before.set(item.id,{x,y,angle:item.angle,width:item.size*desk.layout.scale,flip});
      if(shown.includes(item.id)&&!flip)continue;
      const ghost=node.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      ghost.setAttribute('aria-hidden','true');
      ghost.querySelectorAll('[data-entity]').forEach(el=>el.removeAttribute('data-entity'));
      const sources=node.querySelectorAll('canvas');
      ghost.querySelectorAll('canvas').forEach((c,i)=>c.getContext('2d').drawImage(sources[i],0,0));
      node.after(ghost);
      const end=flip?node.style.transform+' perspective(1000px) rotateY(90deg)':
        'translate('+(dock.left+dock.width/2-x)+'px,'+(dock.top-y)+'px) '+node.style.transform+' scale(.06)';
      const anim=ghost.animate([{transform:node.style.transform},{transform:end,opacity:flip?1:0}],
        {delay:flip?180:before.size*9,duration:flip?215:340,easing:'ease-in',fill:'both'});
      anim.onfinish=anim.oncancel=()=>ghost.remove();
      animations.push(anim);
    }
    const passport=H.entities.get('passport');
    const unfold=passport&&!passport.state.open;
    storage.tidy();
    if(unfold)passport.unfold(desk.redraw);
    requestAnimationFrame(()=>{
      for(const item of desk.items){
        const node=item.element.parentElement,old=before.get(item.id);
        if(!node||node.hidden)continue;
        const factor=item.size*desk.layout.scale;
        const x=old?old.x:dock.left+dock.width/2,y=old?old.y:dock.top;
        const start='translate('+(x-item.w*factor/2)+'px,'+(y-item.h*factor/2)+'px) rotate('+
          (old?.angle||0)+'rad) scale('+(old?old.width/factor:.05)+')'+
          (old?.flip?' perspective(1000px) rotateY(-90deg)':'');
        animations.push(node.animate([{transform:start},{transform:node.style.transform}],
          {duration:435,delay:old?.flip?395:90,easing:'cubic-bezier(.2,.75,.22,1)',fill:'backwards'}));
      }
      const stop=()=>animations.forEach(a=>a.cancel());
      addEventListener('pointerdown',stop,{once:true,capture:true});
      Promise.allSettled(animations.map(a=>a.finished)).then(()=>removeEventListener('pointerdown',stop,true));
    });
  };
})();
