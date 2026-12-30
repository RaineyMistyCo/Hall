(() => {
  'use strict';
  const $=id=>document.getElementById(id),sheet=$('sheet'),view=document.querySelector('main');
  const local=document.documentElement.hasAttribute('data-press-preview');
  const marks=ProofNotes({local,focus,revision:()=>book.revision});
  let book,zoom=1,x=0,y=0,fit=1,drag,selected;
  function paint(){
    const w=sheet.offsetWidth,h=sheet.offsetHeight;
    if(!w||!h)return;
    fit=Math.min(view.clientWidth/w,view.clientHeight/h);
    const bound=(d,size,limit)=>Math.sign(d)*Math.min(Math.abs(d),Math.max(0,(size*fit*zoom-limit)/2+32));
    if(zoom===1)x=y=0;
    x=bound(x,w,view.clientWidth);y=bound(y,h,view.clientHeight);
    sheet.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+fit*zoom+')';
    sheet.style.setProperty('--badge',Math.max(9,19/(fit*zoom))+'px');
    sheet.classList.add('ready');
    view.classList.toggle('enlarged',zoom>1);
    $('less').disabled=zoom<=1;$('more').disabled=zoom>=9;
    $('fit').textContent=zoom===1?'整张':Math.round(zoom*100)+'%';
  }
  function reset(){
    zoom=1;selected=null;paint();
  }
  function focus(b,force=false){
    if(!b||!force&&selected===b.dataset.print)return reset();
    selected=b.dataset.print;
    const r=b.getBoundingClientRect(),s=sheet.getBoundingClientRect(),scale=fit*zoom;
    zoom=Math.max(1,Math.min(9,.88*zoom*Math.min(view.clientWidth/r.width,view.clientHeight/r.height)));
    x=(s.left+s.width/2-r.left-r.width/2)*fit*zoom/scale;
    y=(s.top+s.height/2-r.top-r.height/2)*fit*zoom/scale;
    paint();
  }
  function magnify(factor,px=0,py=0){
    const next=Math.max(1,Math.min(9,zoom*factor));
    x=px+(x-px)*next/zoom;y=py+(y-py)*next/zoom;
    zoom=next;selected=null;paint();
  }
  $('fit').onclick=reset;
  $('more').onclick=()=>magnify(1.4);
  $('less').onclick=()=>magnify(1/1.4);
  $('grid').onclick=()=>$('grid').setAttribute('aria-pressed',sheet.classList.toggle('guides'));
  sheet.addEventListener('click',e=>{
    if(e.detail===0)focus(e.target.closest('.piece'));
  });
  view.onwheel=e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    const r=view.getBoundingClientRect();
    magnify(Math.exp(-Math.sign(e.deltaY)*.18),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  };
  view.onpointerdown=e=>{
    if(drag||e.button!==0||!book)return;
    if(marks.begin(e))return;
    drag={id:e.pointerId,x,y,px:e.clientX,py:e.clientY,piece:e.target.closest('.piece')};
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove=e=>{
    if(marks.move(e)||drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
    if(Math.abs(dx)+Math.abs(dy)>6)drag.moved=true;
    if(drag.moved&&zoom>1){
      x=drag.x+dx;y=drag.y+dy;paint();
    }
  };
  view.onpointerup=e=>{
    if(marks.end(e))return;
    if(drag?.id===e.pointerId&&!drag.moved)focus(drag.piece);
  };
  view.onlostpointercapture=()=>{drag=null;marks.cancel();};
  addEventListener('resize',reset);
  function status(message){
    $('notice').hidden=!message;
    $('notice').textContent=message;
  }
  async function show(next){
    const issues=await PressProof(next,book);
    book=next;status(issues.join('　/　'));paint();marks.draw();
  }
  async function refresh(){
    try{
      if(!document.hidden&&!drag&&!marks.busy()){
        const res=await fetch('/__press/catalog?revision='+encodeURIComponent(book.revision),{cache:'no-store'});
        const next=await res.json();
        if(!res.ok)throw Error(next.error);
        if(next&&!marks.busy())await show(next);
        else if($('notice').textContent.startsWith('保留上次'))status('');
      }
    }catch(error){status('保留上次校样　·　'+error.message);}
    setTimeout(refresh,1600);
  }
  async function start(){
    await document.fonts.ready;
    await show(PressBook);
    if(local)refresh();
    await marks.load();
  }
  start().catch(error=>status(error.message));
})();
