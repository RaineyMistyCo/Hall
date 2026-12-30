// One persistent instance, one visual root and one serializable state per object.
// The desktop owns the transform outside the root. Views may move the root intact.
(() => {
  'use strict';
  const H=window.Hall={entities:new Map(), properties:Object.create(null)};
  H.entity=spec=>{
    if(!spec.id || H.entities.has(spec.id))throw Error('Duplicate or missing id: '+spec.id);
    const element=spec.element || document.createElement('div');
    element.dataset.entity=spec.id;
    const face=document.createElement('canvas');
    element.append(face);
    const initial=structuredClone(spec.state || {});
    // Independent providers contribute actions. Only an explicit refinement
    // may replace or withhold one (e.g. while a coin is airborne).
    const behaviors=[];
    const item={...spec,element,face,properties:{},revision:0,
      addBehavior(behavior){behaviors.push(behavior);},
      interact(point,ctx,intent='pointer'){
        let actions;
        for(const b of behaviors){
          const part=b.interact?.call(this,point,ctx,intent);
          if(!part)continue;
          if(!actions){actions=part;continue;}
          for(const key of Object.keys(part)){
            if(Object.hasOwn(actions,key))throw Error(this.id+': duplicate action '+key);
          }
          actions={...actions,...part};
        }
        actions??={};
        for(const b of behaviors){
          if(b.refine)actions=b.refine.call(this,actions,point,ctx,intent);
        }
        return actions;
      },
      // A semantic activation has no pointer hit (links have their own anchors).
      perform(intent,ctx,...args){
        const point=this.activationPoint?.() || {x:this.w/2,y:this.h/2};
        const actions=this.interact(point,ctx,intent);
        if(intent==='primary')return actions.tap?.();
        if(intent==='secondary')return (actions.secondary ?? actions.tap)?.();
        if(Object.hasOwn(actions,intent))return actions[intent]?.(...args);
      },
      // The entity owns its state. Only its behaviors know older wire fields.
      snapshot(){
        const state={...this.state},record={};
        for(const b of behaviors)b.serialize?.call(this,state,record);
        if(Object.keys(state).length)record.state=state;
        return record;
      },
      restore(record,data){
        const state={...this.legacy?.(data,record),...record.state};
        for(const b of behaviors)b.deserialize?.call(this,state,record);
        this.reset(state);
      },
      reset(state={}) {
        for(const b of behaviors)b.beforeReset?.call(this);
        this.state={...structuredClone(initial),...state};
        this.revision++;
        for(const b of behaviors)b.afterReset?.call(this);
      },
      invalidate(){this.revision++;},
      get surface(){return this.page?.() || this;}
    };
    item.reset();
    H.bind(item,spec.properties || {});
    item.addBehavior(spec);
    H.entities.set(item.id,item);
    return item;
  };
  H.bind=(target,properties)=>{
    for(const [key,option] of Object.entries(properties)){
      if(!option)continue;
      const apply=H.properties[key];
      if(!apply)throw Error('Unknown property: '+key);
      target.properties[key]=option;
      apply(target,option);
    }
    return target;
  };
  H.clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
})();
