// A press resolves exactly one local interaction. Custom gestures get first
// refusal. Otherwise movable/rotatable provide the default spatial behavior.
(() => {
  'use strict';
  const H=window.Hall;
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  H.input=(canvas,desk,transfer)=>{
    const {top,redraw,point,context,interact}=desk;
    const label=document.getElementById('hover');
    const touches=new Map();
    let gesture,twist,stroke,tipTimer,holdTimer,wheelTurn,lastTap;
    function hideTip(){
      clearTimeout(tipTimer);label.hidden=true;delete label.dataset.item;
    }
    function hover(e,p){
      if(e.pointerType==='touch')return;
      const i=top(p);
      const action=i && interact(i,p);
      canvas.style.cursor=desk.tool?'crosshair':action?.cursor || (i?'grab':'default');
      const hint=action?.hint || i?.name;
      if(label.dataset.item===hint)return;
      hideTip();
      if(!hint || desk.tool)return;
      label.dataset.item=hint;
      tipTimer=setTimeout(()=>{
        label.textContent=hint;label.hidden=false;
        label.style.left=H.clamp(e.clientX+15,6,innerWidth-label.offsetWidth-8)+'px';
        label.style.top=H.clamp(e.clientY+21,6,innerHeight-label.offsetHeight-6)+'px';
      },550);
    }
    function clear(){
      clearTimeout(holdTimer);
      touches.clear();
      canvas.style.cursor='';
      gesture=twist=stroke=desk.grab=desk.target=null;
      transfer.highlight(false);
      redraw();
    }
    function cancel(){
      if(gesture?.custom)gesture.custom.cancel?.();
      else if(gesture?.started || stroke)desk.rollback();
      clear();
    }
    function begin(){
      const {item,action}=gesture;
      clearTimeout(holdTimer);
      desk.remember();
      gesture.positions=desk.items.map(i=>[i,i.x,i.y]);
      action.grab?.();
      gesture.started=true;
      desk.grab=item;
      desk.raise(item);
      canvas.style.cursor='grabbing';
      redraw();
    }
    function down(e){
      if(e.button!==0 && e.button!==2)return;
      hideTip();desk.focus=null;wheelTurn=null;
      const p=point(e);
      if(gesture && e.pointerType==='touch' && !twist && !gesture.custom && gesture.item.turn){
        const first=touches.get(gesture.id);
        if(!first)return;
        canvas.setPointerCapture(e.pointerId);
        if(!gesture.started)begin();
        touches.set(e.pointerId,p);
        gesture.twisted=true;twist={id:e.pointerId,last:angle(first,p)};
        return;
      }
      if(!e.isPrimary || gesture || stroke || transfer.busy())return;
      canvas.setPointerCapture(e.pointerId);
      if(desk.tool){
        const item=top(p),move=desk.applyTool(item,p);
        if(move)stroke={id:e.pointerId,item,move};
        return;
      }
      const item=top(p) || (e.pointerType==='touch' && top(p,null,8/desk.layout.scale));
      if(!item){transfer.close();return;}
      touches.set(e.pointerId,p);
      const action=interact(item,p);
      gesture={id:e.pointerId,item,action,p,dx:p.x-item.x,dy:p.y-item.y,
        rotation:e.shiftKey||e.button===2,last:angle(item,p)};
      if(action.hold)holdTimer=setTimeout(()=>{clear();action.hold();},500);
    }
    function motion(e){
      const p=point(e);
      if(stroke){
        if(stroke.id===e.pointerId){
          stroke.move(top(p)===stroke.item?H.localPoint(stroke.item,p):null);
          redraw();
        }
        return;
      }
      if(!gesture){
        if(desk.tool){
          if(desk.tool.follow)desk.tool.follow(p,context(desk.tool.owner));
          else desk.pointer=p;
          redraw();
        }
        hover(e,p);return;
      }
      if(!touches.has(e.pointerId))return;
      touches.set(e.pointerId,p);
      const {item,action,rotation}=gesture;
      if(twist){
        const now=angle(touches.get(gesture.id),touches.get(twist.id));
        desk.turn(item,now-twist.last);twist.last=now;redraw();return;
      }
      if(!gesture.started){
        if(distance(p,gesture.p)*desk.layout.scale<(e.pointerType==='touch'?10:4))return;
        clearTimeout(holdTimer);
        if(!rotation && action.drag && action.drag.start?.(H.localPoint(item,p),e)!==false){
          // A local view may take over pointer capture during start().
          if(!canvas.hasPointerCapture(e.pointerId)){transfer.close();clear();return;}
          gesture.custom=action.drag;
          gesture.started=true;
        }else{
          if(rotation?!item.turn:!item.move){clear();return;}
          begin();
        }
      }
      if(gesture.custom){gesture.custom.move?.(H.localPoint(item,p),e);return;}
      if(rotation){
        const a=angle(item,p);
        desk.turn(item,a-gesture.last);gesture.last=a;
      }else{
        desk.move(item,p.x-gesture.dx,p.y-gesture.dy);
        transfer.highlight(!!item.thumbnail && transfer.over(e));
        if(action.accepts){
          const target=top(item,item);
          desk.target=action.accepts(desk.contact(target,item))?target:null;
        }
      }
      redraw();
    }
    function end(e){
      if(stroke?.id===e.pointerId){stroke=null;desk.save();return;}
      if(!gesture || !touches.has(e.pointerId))return;
      touches.delete(e.pointerId);
      if(twist){
        const [id,p]=touches.entries().next().value;
        gesture.id=id;
        gesture.dx=p.x-gesture.item.x;
        gesture.dy=p.y-gesture.item.y;
        twist=null;return;
      }
      const {item,action,started,rotation,twisted,custom,positions}=gesture;
      clear();
      if(custom){custom.end?.(H.localPoint(item,point(e)),e);return;}
      if(!started){
        transfer.close();
        if(rotation)return;
        if(action.doubleTap && lastTap?.item===item && e.timeStamp-lastTap.time<330){
          clearTimeout(lastTap.timer);lastTap=null;action.doubleTap();
        }else if(action.doubleTap){
          lastTap={item,time:e.timeStamp,timer:setTimeout(()=>action.tap?.(),330)};
        }else action.tap?.();
        return;
      }
      if(!rotation && !twisted){
        if(item.thumbnail && transfer.over(e)){
          // The throw into storage must not overwrite anyone's last desk pose.
          for(const [i,x,y] of positions){i.x=x;i.y=y;}
          transfer.store(item);
        }else if(action.drop){
          const below=desk.items.filter(i=>i!==item && H.contains(i,item));
          action.drop({below,hit:desk.contact(below.at(-1),item)});
        }
      }
      desk.save();
    }
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',motion);
    canvas.addEventListener('pointerup',end);
    for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
      if(touches.has(e.pointerId) || stroke?.id===e.pointerId)cancel();
    });
    canvas.addEventListener('pointerleave',()=>{hideTip();desk.pointer=null;redraw();});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||gesture||stroke||desk.tool||!e.deltaY)return;
      const item=top(point(e));
      if(!item?.turn)return;
      e.preventDefault();
      if(wheelTurn?.item!==item || e.timeStamp-wheelTurn.time>250){
        desk.remember();desk.raise(item);
      }
      wheelTurn={item,time:e.timeStamp};
      const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);
      desk.turn(item,H.clamp(pixels*.0009,-.15,.15));desk.save();
    },{passive:false});
    desk.hideTip=hideTip;
    return {cancel,busy:()=>!!(gesture||stroke),breakWheel:()=>{wheelTurn=null;}};
  };
})();
