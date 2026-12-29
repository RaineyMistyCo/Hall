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
    const initial=structuredClone({marks:[],...spec.state});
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
      perform(intent,ctx){
        const point=this.activationPoint?.(null,intent==='secondary') || {x:this.w/2,y:this.h/2};
        const actions=this.interact(point,ctx,intent);
        if(intent==='primary')return actions.tap?.();
        if(intent==='secondary')return (actions.secondary ?? actions.tap)?.();
        return actions[intent]?.();
      },
      // Keep the v1 envelope: these two fields were top-level in early saves.
      // Behaviors can migrate and validate their own fields without a new storage key.
      snapshot(){
        const {marks,reverse,...state}=this.state;
        for(const b of behaviors)b.serialize?.call(this,state);
        return {marks,reverse,state:Object.keys(state).length?state:undefined};
      },
      restore(record,data){
        const state={...this.legacy?.(data,record),...record.state};
        delete state.marks;
        if(typeof state.reverse!=='boolean')delete state.reverse;
        if(!state.pages || typeof state.pages!=='object' || Array.isArray(state.pages) ||
           !H.validMarks || !Object.values(state.pages).every(H.validMarks))delete state.pages;
        if(H.validMarks?.(record.marks))state.marks=record.marks;
        if(typeof record.reverse==='boolean')state.reverse=record.reverse;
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
      get marks(){return this.state.marks;},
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
  // A bound page keeps its identity across undo, which replaces only the data.
  H.page=(owner,key,properties)=>H.bind({
    properties:{},
    invalidate:()=>owner.invalidate(),
    get marks(){
      const pages=owner.state.pages??={};
      return pages[key]??=[];
    }
  },properties);
  H.clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
})();
