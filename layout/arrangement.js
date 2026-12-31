// Layouts describe the containers, stacking order, poses and attachments.
// Repositioning an object must never reset it or simulate a new contact.
(() => {
  'use strict';
  const H=window.Hall;
  H.arrangement=(desk,inventory,entities)=>{
    const origin=i=>desk.layout.base[i.id] || {
      x:desk.layout.width/2,y:desk.layout.height/2,angle:0,size:1
    };
    const placement=item=>({attachment:item.capturePlacement?.()});
    const reposition=(item,record)=>item.applyPlacement?.(record.attachment);
    function capture(describe=placement){
      const {width,height}=desk.layout;
      const items=[...desk.items,...inventory.items].map((item,index)=>{
        const base=origin(item);
        const startsOnDesk=desk.layout.base[item.id] && !base.initial?.stored;
        return {...describe(item),id:item.id,stored:index>=desk.items.length || (startsOnDesk?undefined:false),
          dx:(item.x-base.x)/width,dy:(item.y-base.y)/height,turn:item.angle-base.angle,
          joint:desk.relations.joint(item)};
      });
      return {...desk.relations.snapshot(),items,visit:desk.layout.visit||undefined,
        visitVersion:desk.layout.visit?2:undefined};
    }
    function apply(data,restore=reposition){
      const {base,width,height}=desk.layout;
      const all=new Set(entities.keys());
      const records=Array.isArray(data?.items)?[...data.items]:[];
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
      // New objects get a default placement, or start in storage without a layout.
      for(const id of [...Object.keys(base),...all])records.push({id});
      desk.items=[];
      inventory.items=[];
      for(const record of records){
        if(!all.delete(record?.id))continue;
        const item=entities.get(record.id);
        const pos=origin(item);
        // Older saves omit "stored" for desk items. Only adopt a new
        // starting pose for an untouched item, never one a visitor placed.
        const initial=pos.initial && record.stored===undefined && !record.dx && !record.dy && !record.turn;
        const {dx=0,dy=0,turn=0,stored}=initial?pos.initial:record;
        const valid=[dx,dy,turn].every(Number.isFinite);
        item.size=pos.size;
        const bounds=H.positionBounds(item,desk.layout);
        item.x=H.clamp(pos.x+(valid?dx*width:0),bounds.left,bounds.right);
        item.y=H.clamp(pos.y+(valid?dy*height:0),bounds.top,bounds.bottom);
        item.angle=pos.angle+(valid?turn:0);
        restore(item,record);
        if(item.thumbnail && (stored ?? !base[item.id]))inventory.items.push(item);
        else desk.items.push(item);
      }
      desk.relations.restore(data,inventory);
    }
    return {capture,apply};
  };
})();
