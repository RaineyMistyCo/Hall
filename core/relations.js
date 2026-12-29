// Per-desk links between live entities. Only the snapshot crosses into ID space.
(() => {
  'use strict';
  const H=window.Hall;
  H.contents=(base,items)=>[base,...items.filter(i=>i.support===base)];
  H.relations=desk=>{
    const membership=new Map();
    const bundle=item=>membership.get(item);
    const anchor=item=>bundle(item)?.at(-1);
    const joined=item=>membership.has(item);
    const loose=item=>!item.support && !item.under && !joined(item);
    const group=item=>bundle(item) || H.contents(item,desk.items);
    const canJoin=(item,other)=>!joined(other) || bundle(other)===bundle(item);
    function bind(members){
      for(const member of members)membership.set(member,members);
    }
    function detach(item){
      for(const member of bundle(item) || []){
        membership.delete(member);
        if(member.compose)member.composite=null;
      }
    }
    function join(item,others){
      // A new anchor cannot steal a member of another rigid group.
      const selected=new Set([...group(item),...others.filter(i=>canJoin(item,i))]);
      const members=desk.items.filter(i=>i!==item && selected.has(i));
      if(!members.length)return [item];
      for(const member of members)if(member.support)member.releaseSupport();
      members.push(item);
      bind(members);
      return members;
    }
    // A masked insert shows through part of its carrier, below loose contents.
    function stack(set){
      if(!set.some(i=>i.under))return set;
      const [base,...contents]=set;
      return [...contents.filter(i=>i.under && !i.visibleMask),base,
        ...contents.filter(i=>i.visibleMask),...contents.filter(i=>!i.under)];
    }
    function snapshot(){
      const sets=Array.from(new Set(membership.values()),members=>members.map(i=>i.id));
      // A single group still produces exactly the previous v1 representation.
      return {bundle:sets[0] || [],bundles:sets.length>1?sets:undefined};
    }
    function joint(item){
      const base=anchor(item);
      if(base && item!==base)return H.localPoint(item,base);
    }
    function restore(data,inventory){
      membership.clear();
      for(const items of [desk.items,inventory.items]){
        for(const item of items)item.restoreSupport?.(items);
      }
      inventory.repack();
      // An older save may predate a support, placing it after its occupant.
      for(const item of [...desk.items]){
        const support=item.support;
        // Earlier saves put the entire insert behind its carrier. Its mask
        // now exposes the part that lies over the lower layers of the carrier.
        if(item.visibleMask && support && desk.items.indexOf(item)<desk.items.indexOf(support)){
          desk.items.splice(desk.items.indexOf(item),1);
          desk.items.splice(desk.items.indexOf(support)+1,0,item);
        }
        if(!support || item.restoreSupport)continue;
        if(!desk.items.includes(support)){item.releaseSupport();continue;}
        item.x=support.x;item.y=support.y;
        if(desk.items.indexOf(support)>desk.items.indexOf(item)){
          desk.items.splice(desk.items.indexOf(support),1);
          desk.items.splice(desk.items.indexOf(item),0,support);
        }
      }
      const available=new Map(desk.items.map(i=>[i.id,i]));
      const groups=Array.isArray(data?.bundles)?data.bundles:[data?.bundle];
      for(const ids of groups){
        if(!Array.isArray(ids) || ids.length<2 || new Set(ids).size!==ids.length)continue;
        const members=ids.map(id=>available.get(id));
        if(members.every(i=>i && loose(i)))bind(members);
      }
      // Restore contact points after changing aspect ratio.
      if(!Array.isArray(data?.items))return;
      for(const record of data.items){
        const item=available.get(record?.id),base=anchor(item),joint=record?.joint;
        if(!base || item===base || ![joint?.x,joint?.y].every(Number.isFinite))continue;
        const p=H.globalPoint(item,joint);
        item.x+=base.x-p.x;item.y+=base.y-p.y;
      }
    }
    return {bundle,anchor,joined,loose,group,canJoin,join,detach,stack,snapshot,joint,restore};
  };
})();
