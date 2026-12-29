// A press resolves exactly one local interaction. Custom gestures get first
// refusal. Otherwise movable/rotatable provide the default spatial behavior.
(() => {
  'use strict';
  const H=window.Hall;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const sample=e=>({
    time:e.timeStamp,
    // Mouse buttons report a synthetic 0.5. Use only a stylus's contact force.
    pressure:e.pointerType==='pen' && e.type!=='pointerup'?e.pressure:undefined
  });
  H.input=(canvas,desk,transfer)=>{
    const {top,redraw,point,context,interact}=desk;
    const label=document.getElementById('hover');
    // Exactly one operation owns the active pointer(s), or null while idle.
    let active,tipTimer,holdTimer,lastTap;
    function hideTip(){
      clearTimeout(tipTimer);label.hidden=true;delete label.dataset.item;
      label.style.transform='';
    }
    function hover(e,p){
      if(e.pointerType==='touch')return;
      if(desk.tool)return;
      const i=top(p);
      const action=i && interact(i,p);
      canvas.style.cursor=action?.cursor || (i?'grab':'default');
      const hint=action?.hint || i?.name;
      if(label.dataset.item===hint)return;
      hideTip();
      if(!hint)return;
      label.dataset.item=hint;
      tipTimer=setTimeout(()=>{
        label.textContent=hint;label.hidden=false;
        label.style.left=H.clamp(e.clientX+15,6,innerWidth-label.offsetWidth-8)+'px';
        label.style.top=H.clamp(e.clientY+21,6,innerHeight-label.offsetHeight-6)+'px';
      },550);
    }
    function clear(){
      clearTimeout(holdTimer);
      hideTip();
      if(!desk.tool)canvas.style.cursor='';
      if(active?.resize)requestAnimationFrame(active.resize);
      active=desk.grab=desk.target=null;
      transfer.highlight(false);
      redraw();
    }
    function cancel(){
      if(active?.mode==='custom')active.action.drag.cancel?.();
      else if(active?.mode==='stroke')active.stroke.cancel();
      else if(active && active.mode!=='pressed' && active.mode!=='toolTap')desk.rollback();
      clear();
    }
    // A phone's browser chrome can resize the viewport just as a stroke starts.
    // Use one paper transform for that whole stroke and reflow once it ends.
    function deferResize(resize){
      if(active?.mode!=='stroke')return false;
      active.resize=resize;
      return true;
    }
    function finishStroke(){
      const {stroke}=active;
      clear();
      stroke.end();
    }
    function begin(g,mode){
      clearTimeout(holdTimer);
      lastTap=null;
      desk.remember();
      g.action.grab?.();
      g.members=desk.raise(g.item);
      // Keep the grip on the pressed member, but use the anchor's drop behavior.
      g.source=desk.relations.anchor(g.item) || g.item;
      if(g.source!==g.item)g.action=interact(g.source,g.source);
      g.mode=mode;
      if(mode!=='turn' && g.members.every(i=>i.thumbnail)){
        g.over=transfer.dropZone();
        g.origins=g.members.map(i=>[i,i.x,i.y,i.angle]);
      }
      // The renderer only needs the item and the offset to its visual pivot.
      desk.grab=mode==='drag'?{item:g.item,dx:g.dx,dy:g.dy,tool:g.action.carry}:{item:g.item};
      canvas.style.cursor='grabbing';
      redraw();
    }
    function grip(g,id,p){
      g.id=id;
      g.p=p;
      g.dx=p.x-g.item.x;
      g.dy=p.y-g.item.y;
    }
    function useTool(e,p){
      if(desk.tool.held){desk.pointer=p;redraw([]);}
      const item=top(p),stroke=desk.applyTool(item,p,e.button===2,sample(e));
      if(stroke)active={mode:'stroke',id:e.pointerId,item,stroke,p};
    }
    function down(e){
      if(e.button!==0 && e.button!==2)return;
      hideTip();desk.focus=null;
      const p=point(e);
      if(active){
        const g=active;
        if(e.pointerType!=='touch' || !g.touch || !g.item.turn ||
          !['pressed','drag','resume'].includes(g.mode))return;
        canvas.setPointerCapture(e.pointerId);
        if(g.mode==='pressed')begin(g,'twist');
        else{g.mode='twist';desk.grab={item:g.item};}
        g.second={id:e.pointerId,p};
        hideTip();
        desk.target=null;
        transfer.highlight(false);
        redraw();
        return;
      }
      if(!e.isPrimary || transfer.busy())return;
      canvas.setPointerCapture(e.pointerId);
      const touch=e.pointerType==='touch';
      if(desk.tool){
        // Test the held artwork before moving its contact to the new finger.
        const tool=desk.tool;
        const tap=touch && desk.pointer && tool.held?.touchTap?.(p,desk.pointer,desk.layout.scale,tool);
        if(tap)active={mode:'toolTap',id:e.pointerId,p,tap,tool,down:e};
        else useTool(e,p);
        return;
      }
      const item=top(p) || (touch && top(p,null,8/desk.layout.scale));
      if(!item){lastTap=null;transfer.close();return;}
      const action=interact(item,p);
      active={mode:'pressed',item,action,touch,rotate:e.shiftKey||e.button===2};
      grip(active,e.pointerId,p);
      if(action.hold)holdTimer=setTimeout(()=>{clear();action.hold();},500);
    }
    function owns(e){
      return active && (active.id===e.pointerId || active.second?.id===e.pointerId);
    }
    // Use a signed incremental angle. A path through the pivot has no reliable
    // direction, so re-anchor there instead of adding a half turn.
    function turn(g,center,from,to){
      const x=from.x-center.x,y=from.y-center.y;
      const dx=to.x-from.x,dy=to.y-from.y;
      const t=H.clamp(-(x*dx+y*dy)/(dx*dx+dy*dy || 1),0,1);
      if(Math.hypot(x+t*dx,y+t*dy)*desk.layout.scale<4)return;
      desk.turn(g.item,Math.atan2(x*dy-y*dx,x*(x+dx)+y*(y+dy)),g.members);
    }
    function contact({source,action,members}){
      return desk.probe(source,action.probe,members);
    }
    function travel(g,p,e){
      const {item,source,action}=g;
      if(g.mode==='twist'){
        const second=e.pointerId===g.second.id;
        const pivot=second?g.p:g.second.p;
        turn(g,pivot,second?g.second.p:g.p,p);
        if(second)g.second.p=p;else g.p=p;
      }else if(g.mode==='turn'){
        turn(g,item,g.p,p);
        g.p=p;
      }else{
        desk.move(item,p.x-g.dx,p.y-g.dy,g.members);
        g.p=p;
        const storing=!!g.over?.(e);
        transfer.highlight(storing);
        if(action.preview){
          const text=!storing && action.preview(contact(g));
          label.hidden=!text;
          if(text){
            label.textContent=text;
            const x=source.x*desk.layout.scale,y=source.y*desk.layout.scale;
            label.style.left=H.clamp(x,78,innerWidth-78)+'px';
            label.style.top=(y<100?y+68:y-68)+'px';
            label.style.transform='translate(-50%,-50%)';
          }
        }
        if(action.accepts){
          const target=top(source,source);
          const next=action.accepts(desk.contact(target,source))?target:null;
          if(next!==desk.target){desk.target=next;redraw();}
        }
      }
      redraw(g.members);
    }
    function advance(g,e,p){
      const {item,mode,action}=g;
      if(mode==='toolTap'){
        if(distance(p,g.p)*desk.layout.scale<10)return;
        // A stroke starting under a control still gets its original first sample.
        active=null;
        if(desk.tool!==g.tool)return;
        useTool(g.down,g.p);
        if(active)advance(active,e,p);
        return;
      }
      if(mode==='stroke'){
        if(desk.tool?.held)desk.pointer=p;
        const trace=(q,event)=>{
          if(g.p.x===q.x && g.p.y===q.y && event.pointerType!=='pen')return;
          g.stroke.update(top(q)===item?H.localPoint(item,q):null,sample(event));
          g.p=q;
        };
        // Retain the samples merged by the browser between display frames.
        const batch=e.type==='pointermove' && e.getCoalescedEvents?.();
        if(batch?.length)for(const raw of batch)trace(point(raw),raw);
        else trace(p,e);
        redraw([item]);return;
      }
      if(mode==='pressed' || mode==='resume'){
        if(distance(p,g.p)*desk.layout.scale<(g.touch?10:4))return;
        if(mode==='resume'){
          if(!item.move)return;
          g.mode='drag';
          desk.grab={item,dx:g.dx,dy:g.dy,tool:action.carry};
        }else{
          clearTimeout(holdTimer);
          if(!g.rotate && action.drag && e.type==='pointermove' &&
             action.drag.start?.(H.localPoint(item,p),e)!==false){
            // A local view may take over pointer capture during start().
            if(!canvas.hasPointerCapture(e.pointerId)){transfer.close();clear();return;}
            g.mode='custom';
          }else{
            if(g.rotate ? !item.turn : !item.move){clear();return;}
            begin(g,g.rotate?'turn':'drag');
          }
        }
      }
      if(g.mode==='custom'){action.drag.move?.(H.localPoint(item,p),e);return;}
      travel(g,p,e);
    }
    function motion(e){
      const p=point(e);
      if(active){
        if(owns(e))advance(active,e,p);
        return;
      }
      if(desk.tool){
        if(desk.tool.hover){
          desk.tool.hover(p,context(desk.tool.owner));
          redraw([desk.tool.owner]);
        }else{desk.pointer=p;redraw([]);}
      }
      hover(e,p);
    }
    function tap({item,action,rotate},e){
      transfer.close();
      const previous=lastTap;
      lastTap=null;
      if(rotate)return;
      // A second tap continues the first action. Never delay a single tap
      // or leave a timer that could run after the item has been put away.
      if(action.doubleTap && previous?.item===item && previous.revision===item.revision &&
        previous.type===e.pointerType && e.timeStamp-previous.time<330 &&
        Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<(e.pointerType==='touch'?28:16)){
        action.doubleTap();return;
      }
      action.tap?.(e.pointerType);
      if(action.doubleTap)lastTap={item,revision:item.revision,type:e.pointerType,
        x:e.clientX,y:e.clientY,time:e.timeStamp};
    }
    function drop(g,e){
      const {item,action}=g;
      if(g.over?.(e)){
        // Keep every member's original return position, not the drawer's location.
        for(const [i,x,y,angle] of g.origins){i.x=x;i.y=y;i.angle=angle;}
        transfer.store(item);
      }else{
        desk.land(g.members);
        if(action.drop)action.drop(contact(g));
      }
    }
    function end(e){
      if(!owns(e))return;
      const g=active,p=point(e);
      const last=g.second?.id===e.pointerId?g.second.p:g.p;
      // The final pointer sample can arrive only on pointerup.
      if(g.mode!=='custom' && (p.x!==last.x || p.y!==last.y))advance(g,e,p);
      if(!active)return;
      if(active.mode==='stroke'){finishStroke();return;}
      if(g.mode==='toolTap'){
        clear();
        if(desk.tool===g.tool)g.tap(context(g.tool.owner));
        return;
      }
      if(g.mode==='twist'){
        const survivor=g.id===e.pointerId?g.second:g;
        grip(g,survivor.id,survivor.p);
        g.second=null;
        // Two releases alone must not stamp. Continuing the drag enables drop.
        g.mode='resume';
        return;
      }
      clear();
      if(g.mode==='custom'){g.action.drag.end?.(H.localPoint(g.item,p),e);return;}
      if(g.mode==='pressed'){tap(g,e);return;}
      if(g.mode==='drag')drop(g,e);
      else if(g.item.onLand)desk.land(g.members);
      desk.save();
    }
    const forgetTap=()=>{lastTap=null;};
    document.addEventListener('pointerdown',e=>{if(e.target!==canvas)forgetTap();},true);
    document.addEventListener('keydown',forgetTap);
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',motion);
    canvas.addEventListener('pointerup',end);
    for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
      if(!owns(e))return;
      // Only an explicit cancel (Esc) should discard a stroke already on paper.
      if(active.mode==='stroke')finishStroke();
      else cancel();
    });
    canvas.addEventListener('pointerleave',e=>{
      hideTip();
      // Touch devices emit leave after every tap. Keep a held tool visible.
      if(e.pointerType==='touch' && desk.tool?.held)return;
      desk.pointer=null;redraw([]);
    });
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{
      forgetTap();
      if(e.ctrlKey||e.metaKey||transfer.busy()||!e.deltaY)return;
      const tool=desk.tool || desk.grab?.tool;
      // A held gesture is transient. It must not change the stored desk pose
      // or split a captured stroke into two different tools.
      if(tool?.held?.wheel){
        e.preventDefault();
        if(active)return;
        desk.pointer=point(e);
        tool.held.wheel(H.wheelPixels(e),tool,context(tool.owner));
        redraw([]);
        return;
      }
      const delta=H.wheelAngle(e);
      if(tool?.rotate){
        e.preventDefault();
        if(active)tool.rotate(delta);
        else{
          desk.pointer=point(e);
          desk.coalesce(tool.owner,250,()=>tool.rotate(delta));
        }
        redraw([]);
        return;
      }
      if(active || desk.tool)return;
      const item=top(point(e));
      if(!item?.turn)return;
      e.preventDefault();
      desk.coalesce(item,250,first=>{
        const members=first?desk.pickup(item):desk.group(item);
        desk.turn(item,delta,members);
        if(!first)redraw(members);
      });
    },{passive:false});
    desk.hideTip=hideTip;
    return {cancel,deferResize,busy:()=>!!active};
  };
})();
