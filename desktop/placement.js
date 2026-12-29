(() => {
  'use strict';
  const H=window.Hall;
  H.placement=desk=>{
    const group=item=>desk.bundle.includes(item.id)
      ?desk.items.filter(i=>desk.bundle.includes(i.id)):[item,...desk.items.filter(i=>i.support===item)];
    // A loose object can be resting halfway down the stack. Only the first
    // physical surface BELOW each sample can support it.
    function settle(item,index,host){
      item.onLand(point=>{
        for(let j=index-1;j>=0;j--){
          const base=desk.items[j];
          if(base.lifted || !H.covers(base,point))continue;
          if(!host || base===host || base.support===host)return base;
          break;
        }
      });
    }
    // Resolve contacts before changing the order or lifting the carrier.
    // Work upwards so two overlapping loose objects can both come along.
    function collect(host){
      if(!host.collects || host.lifted)return false;
      const start=desk.items.indexOf(host);
      if(start<0)return false;
      let changed=false;
      for(let i=start+1;i<desk.items.length;i++){
        const item=desk.items[i];
        if(!item.onLand || item.lifted || item.support || item.under ||
           desk.bundle.includes(item.id) || !host.collects(item))continue;
        settle(item,i,host);
        if(item.support===host)changed=true;
      }
      return changed;
    }
    function pickup(item){
      collect(item);
      return group(item);
    }
    // A masked insert shows through part of its carrier, below loose contents.
    function stack(set){
      if(!set.some(i=>i.under))return set;
      const [base,...contents]=set;
      return [...contents.filter(i=>i.under && !i.visibleMask),base,
        ...contents.filter(i=>i.visibleMask),...contents.filter(i=>!i.under)];
    }
    function raise(item,set=pickup(item)){
      const ordered=stack(set);
      if(!ordered.every((i,n)=>i===desk.items[desk.items.length-ordered.length+n]))
        desk.items=[...desk.items.filter(i=>!set.includes(i)),...ordered];
      return set;
    }
    function join(item,others){
      // Preserve the stack order even when the two ends meet it in different orders.
      const selected=new Set([...group(item),...others]);
      const members=desk.items.filter(i=>i!==item && selected.has(i));
      for(const member of members)if(member.support)member.releaseSupport();
      members.push(item); // The joint anchor is always last.
      desk.bundle=members.map(i=>i.id);
      raise(item,members);
      return members.length-1;
    }
    function move(item,x,y,members=group(item)){item.move?.(x,y,members,desk.layout);}
    function turn(item,radians,members=group(item)){
      if(item.under)return;
      item.turn?.(radians,members);
      item.onTurn?.();
    }
    function take(members){
      if(members.some(i=>desk.bundle.includes(i.id))){
        desk.bundle=[];
        // The desk's composite hides the wire behind the sheets.
        for(const i of members)if(i.compose)i.composite=null;
      }
      desk.items=desk.items.filter(i=>!members.includes(i));
    }
    function place(members,point){
      desk.items=[...desk.items,...stack(members)];
      if(point)move(members[0],point.x,point.y,members);
      // Occupants already seated on a support make no new contact with it.
      for(const i of members)if(!members.includes(i.support))i.onPlaced?.(desk.items);
      land(members);
    }
    // Only a newly lowered object can receive a contact. The first physical
    // layer above each point blocks all higher layers, including in a stack.
    function land(members){
      if(members.length===1 && !desk.bundle.includes(members[0].id)){
        const item=members[0];
        if(item.onLand)settle(item,desk.items.indexOf(item));
      }
      if(!members.some(m=>m.absorb))return;
      const items=desk.items;
      for(let i=0;i<items.length;i++){
        const source=items[i];
        if((!source.regions && !source.transferTo) || source.lifted || members.includes(source))continue;
        const radius=Math.hypot(source.w,source.h)*source.size/2;
        if(!members.some(m=>Math.hypot(m.x-source.x,m.y-source.y)<=radius+Math.hypot(m.w,m.h)*m.size/2))continue;
        for(const {surface,path} of source.regions || [source]){
          if(!surface.transferTo)continue;
          surface.transferTo(source,path,point=>{
            for(let j=i+1;j<items.length;j++){
              const receiver=items[j];
              if(receiver.lifted || !H.covers(receiver,point))continue;
              return members.includes(receiver)?receiver:null;
            }
          });
        }
      }
    }
    function top(point,except,extra=0){
      return desk.items.findLast(i=>i!==except && !i.lifted && H.contains(i,point,extra));
    }
    function contact(item,point,surface){
      if(!item)return null;
      const local=H.localPoint(item,point);
      return {surface:surface || H.surfaceAt(item,local),point:local,angle:item.angle,targetSize:item.size,
        scale:(desk.layout.portrait ? .8 : 1)/item.size};
    }
    // Taps and drops share the same geometry. A moving group cannot hit itself.
    function probe(item,shape,members=group(item)){
      const candidates=desk.items.filter(i=>!i.lifted && !members.includes(i));
      function sample(part){
        const point=part?H.globalPoint(item,part):item;
        const points=part?.points?.map(p=>H.globalPoint(item,p)) || [point];
        const radius=(part?.radius??0)*item.size;
        const below=candidates.filter(i=>points.some(p=>H.contains(i,p,radius/i.size)));
        return {point,below,hit:contact(below.at(-1),point)};
      }
      return Array.isArray(shape)?shape.map(sample):sample(shape);
    }
    function disk(owner,point,radius,angle){
      const items=desk.items.filter(i=>i!==owner && !i.lifted);
      return H.diskContacts(items,point,radius,angle).map(({item,surface,mask,area})=>({...contact(item,point,surface),mask,area}));
    }
    return {group,collect,pickup,raise,join,move,turn,take,place,land,top,contact,probe,disk};
  };
})();
