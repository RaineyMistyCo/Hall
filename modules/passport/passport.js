(() => {
  'use strict';
  const H=window.Hall;
  const unit=n=>H.clamp(n,0,1);
  const smooth=n=>n*n*(3-2*n);

  // Work in the cover's own axes. The spine moves when the visitor rotates the passport.
  H.passportEdge=(item,p,scale)=>{
    const angle=item.angle-item.straighten*Math.PI/180;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const across=(dx,dy)=>dx*cos+dy*sin;
    const width=305*item.size;
    const offset=across(p.x-item.x,p.y-item.y);
    if(width/2-offset>Math.min(width*.24,Math.max(width*.16,26/scale)))return null;
    return {
      grip:(width/2+offset)*scale,
      opening(q){
        const dx=p.x-q.x,dy=p.y-q.y;
        return across(dx,dy)>Math.abs(dx*sin-dy*cos);
      },
      travel(e){return across(p.x*scale-e.clientX,p.y*scale-e.clientY);}
    };
  };

  H.openPassport=({desk,viewer,open,turn:gesture,href})=>{
    const now=new Date();
    const date=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(now);
    open('passport',`
      <div class="pass-book">
        <article class="pass-record">
          <div class="pass-head"><span>护照</span><span>Passport</span></div>
          <h2 id="title">Profile</h2>
          <dl>
            <dt>姓名 · Name</dt><dd>Tingxu Chen</dd>
            <dt>创作名 · Alias</dt><dd>Rainey Misty</dd>
          </dl>
          <a class="go" href="${href}">翻阅个人档案</a>
          <span class="pass-number" aria-hidden="true">— &nbsp; 01 &nbsp; —</span>
        </article>
        <div class="pass-leaf">
          <figure aria-hidden="true"></figure>
          <button type="button" class="pass-lining" aria-label="合上护照">
            <span class="pass-brand">RaineyMisty &amp; Co.</span>
            <span class="pass-mountain"></span>
            <span class="pass-entry" aria-hidden="true">
              <img src="art/mark.svg" width="50" height="50" alt="">
              <span>Hall · Entry<time>${date}</time></span>
            </span>
            <span class="pass-fold">合上护照 &nbsp;→</span>
          </button>
        </div>
      </div>`,desk.find('passport'));
    const book=viewer.querySelector('.pass-book');
    const leaf=book.querySelector('.pass-leaf');
    const coverWidth=leaf.querySelector('canvas').width/2;
    const lining=book.querySelector('.pass-lining');
    const record=book.querySelector('.pass-record');
    const events=new AbortController();
    const options={signal:events.signal};
    let frame,drag,width,height,span,lift=0,turn=0;
    const turnAt=x=>Math.acos(1-2*unit(x/2))/Math.PI;

    function measure(){
      width=viewer.clientWidth;
      height=viewer.clientHeight;
      span=book.offsetWidth/2;
      paint(lift,turn);
    }
    // The preview straightens the original illustration. Undo that angle at the desk.
    // The cover can turn on the desk before the book moves into reading position.
    function paint(heightFraction,angleFraction){
      lift=heightFraction;
      turn=angleFraction;
      const item=desk.find('passport');
      const scale=desk.layout.scale;
      const rotation=item.angle-item.straighten*Math.PI/180;
      const angle=Math.atan2(Math.sin(rotation),Math.cos(rotation));
      const startWidth=coverWidth*scale*item.size;
      const x=(item.x*scale-width/2-span/2)*(1-lift);
      const y=(item.y*scale-height/2)*(1-lift);
      book.style.transform=`translate(${x}px,${y}px) rotate(${angle*(1-lift)}rad) scale(${1+(startWidth/span-1)*(1-lift)})`;
      leaf.style.transform=`rotateY(${-180*turn}deg)`;
      viewer.style.setProperty('--lift',lift);
      book.style.setProperty('--shade', Math.sin(turn*Math.PI));
      // Leave the visible stack of paper on the desk side of the hinge.
      leaf.style.setProperty('--page-edge',unit(turn*8));
      record.style.visibility=turn===0?'hidden':'visible';
      record.inert=turn<.52;
      lining.tabIndex=turn<.52?-1:0;
    }
    function release(){
      cancelAnimationFrame(frame);
      events.abort();
      delete viewer.dataset.fold;
      viewer.style.removeProperty('--lift');
      desk.lift?.(null);
    }
    function settle(target){
      cancelAnimationFrame(frame);
      drag=null;
      const startLift=lift,startTurn=turn;
      const distance=Math.max(Math.abs(target-startLift),Math.abs(target-startTurn));
      const duration=desk.reduced.matches?0:Math.sqrt(distance)*(target?490:340);
      const start=performance.now();
      viewer.dataset.fold=target?'opening':'closing';
      function step(time){
        const t=duration?unit((time-start)/duration):1;
        const rise=target?1-(1-t)**3:smooth(unit((t-.14)/.86));
        const flip=target?smooth(t):smooth(unit(t/.9));
        paint(startLift+(target-startLift)*rise,startTurn+(target-startTurn)*flip);
        if(t<1)frame=requestAnimationFrame(step);
        else if(target)viewer.dataset.fold='open';
        else {
          release();
          requestAnimationFrame(()=>viewer.close());
        }
      }
      step(start);
    }
    function close(){
      if(viewer.dataset.fold!=='closing')settle(0);
    }
    function begin(e,edge){
      cancelAnimationFrame(frame);
      drag={id:e.pointerId,x:e.clientX,edge,from:turn,at:e.timeStamp,record:record.contains(e.target),
        grip:edge?edge.grip:H.clamp(width/2-e.clientX,span*.65,span)};
      book.setPointerCapture(e.pointerId);
    }
    function follow(e){
      if(drag?.id!==e.pointerId)return;
      const {edge,grip,x,from}=drag;
      const travel=edge?edge.travel(e):e.clientX-x;
      if(!edge && Math.abs(travel)<(e.pointerType==='touch'?9:4) && !drag.moved)return;
      drag.moved=true;
      drag.travel=travel;
      viewer.dataset.fold='dragging';
      // Keep the grabbed point under the pointer. Reversing direction unwinds the same turn.
      const offset=(edge?1:-1)*travel/grip;
      paint(lift,turnAt(1-Math.cos(from*Math.PI)+offset));
    }
    function finish(e){
      if(drag?.id!==e.pointerId)return;
      follow(e);
      const {travel=0,grip,at,edge,moved}=drag;
      const swipe=travel>grip*.32 && travel/Math.max(1,e.timeStamp-at)>.6;
      const commit=(!moved && !drag.record) || travel>grip*.55 || swipe;
      settle(edge?Number(commit):Number(!commit));
    }
    function cancel(e){
      if(drag?.id===e.pointerId)settle(drag.edge?0:1);
    }
    book.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || drag || turn<.52 || viewer.dataset.fold==='closing')return;
      if(e.target.closest('a'))return;
      // A tap on the right page keeps it open. A swipe across either page closes it.
      begin(e);
    });
    book.addEventListener('pointermove',follow);
    book.addEventListener('pointerup',finish);
    book.addEventListener('pointercancel',cancel);
    book.addEventListener('lostpointercapture',cancel);
    lining.addEventListener('click',e=>{ if(!e.detail)close(); });
    viewer.addEventListener('close',()=>{ if(!viewer.open)release(); },options);
    window.addEventListener('resize',measure,options);
    desk.lift?.('passport');
    measure();
    if(gesture){
      begin(gesture.event,gesture.edge);
      follow(gesture.event);
    } else settle(1);
    return close;
  };
})();
