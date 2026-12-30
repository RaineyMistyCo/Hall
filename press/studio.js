(() => {
  'use strict';
  const $=id=>document.getElementById(id),sheet=$('sheet'),view=document.querySelector('main');
  const local=document.documentElement.hasAttribute('data-press-preview');
  let book,zoom=1,x=0,y=0,fit=1,drag,actual=false;
  const marks=ProofNotes({local,focus:(b,note)=>review.open('read',b.dataset.print,null,!!note),revision:()=>book?.revision,
    recheck:note=>review.open('recheck',note.id,note),changed:()=>review.changed()});
  const review=PressReview({marks,reset,locate});
  const targets=()=>sheet.hidden?[...view.querySelectorAll('.mat')]:[sheet];
  function paint(){
    const mats=targets();
    if(!mats.length)return;
    const w=Math.max(...mats.map(m=>m.offsetWidth)),h=Math.max(...mats.map(m=>m.offsetHeight));
    if(!w||!h)return;
    const port=mats[0].parentElement;
    const width=port.clientWidth,height=port.clientHeight;
    fit=sheet.hidden?Math.min(3,(width-26)/w,(height-60)/h):Math.min(width/w,height/h);
    fit=Math.max(.01,fit);
    if(actual)zoom=1/fit;
    const scale=fit*zoom;
    const bound=(d,size,limit)=>Math.sign(d)*Math.min(Math.abs(d),Math.max(0,(size*scale-limit)/2+36));
    if(zoom<=1)x=y=0;
    x=bound(x,w,width);y=bound(y,h,height);
    for(const mat of mats){
      mat.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+scale+')';
      mat.style.setProperty('--badge',Math.max(7,19/scale)+'px');
    }
    sheet.classList.add('ready');
    view.classList.toggle('enlarged',zoom>1);
    $('less').disabled=zoom<=Math.min(1,1/fit);$('more').disabled=zoom>=Math.max(9,1/fit);
    $('actual').setAttribute('aria-pressed',actual);
    $('fit').textContent=zoom===1?'适应':Math.round(scale*100)+'%';
  }
  function reset(){
    actual=false;zoom=1;x=y=0;paint();
  }
  function locate(points){
    const b=$('stage').querySelector('.piece');
    if(!b||zoom>1)return reset();
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const centre=values=>(Math.min(...values)+Math.max(...values))/2;
    const span=values=>Math.max(...values)-Math.min(...values);
    actual=false;zoom=Math.min(3,.85/Math.max(.01,span(xs),span(ys)));
    x=(.5-centre(xs))*b.offsetWidth*fit*zoom;
    y=(.5-centre(ys))*b.offsetHeight*fit*zoom;
    paint();
  }
  function magnify(factor,px=0,py=0){
    actual=false;
    const next=Math.max(Math.min(1,1/fit),Math.min(Math.max(9,1/fit),zoom*factor));
    x=px+(x-px)*next/zoom;y=py+(y-py)*next/zoom;
    zoom=next;paint();
  }
  $('fit').onclick=reset;
  $('actual').onclick=()=>{actual=true;x=y=0;paint();};
  $('more').onclick=()=>magnify(1.4);
  $('less').onclick=()=>magnify(1/1.4);
  view.addEventListener('click',e=>{
    if(e.detail===0)review.jump(e.target.closest('.piece'));
  });
  view.onwheel=e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    const r=(e.target.closest('figure')||view).getBoundingClientRect();
    magnify(Math.exp(-Math.sign(e.deltaY)*.18),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  };
  view.onpointerdown=e=>{
    if(drag||e.button!==0||!book)return;
    if(marks.begin(e))return;
    drag={id:e.pointerId,x,y,px:e.clientX,py:e.clientY,piece:e.target.closest('.piece'),art:e.target.closest('.mat>img,.mat>canvas')};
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
    if(drag?.id===e.pointerId&&!drag.moved){
      if(drag.art)review.turn();
      else review.jump(drag.piece);
    }
  };
  view.onlostpointercapture=()=>{drag=null;marks.cancel();};
  // Foldouts use media queries. Re-measure the HTML and its hit boxes together.
  let resizeTimer,refreshing=false;
  function reflow(){
    if(!book)return;
    if(refreshing||drag||marks.busy()){resizeTimer=setTimeout(reflow,200);return;}
    show(book).catch(error=>status(error.message));
  }
  addEventListener('resize',()=>{
    reset();
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(reflow,180);
  });
  function status(message){
    $('notice').hidden=!message;
    $('notice').textContent=message;
  }
  async function show(next){
    refreshing=true;
    try{
      const issues=await PressProof(next,book);
      book=next;status(issues.join('　/　'));await review.selectBook(book);
    }finally{refreshing=false;}
  }
  async function refresh(){
    try{
      if(!document.hidden&&!refreshing&&!drag&&!marks.busy()){
        const res=await fetch('/__press/catalog?revision='+encodeURIComponent(book.revision),{cache:'no-store'});
        const next=await res.json();
        if(!res.ok)throw Error(next.error);
        if(next&&!refreshing&&!marks.busy()&&!drag)await show(next);
        else if($('notice').textContent.startsWith('保留上次'))status('');
      }
    }catch(error){status('保留上次校样　·　'+error.message);}
    setTimeout(refresh,1600);
  }
  async function start(){
    await document.fonts.ready;
    await show(PressBook);
    await marks.load();
    const fromLink=()=>{
      const hash=location.hash.slice(1),compare=hash.startsWith('compare/');
      const id=compare?hash.slice('compare/'.length):hash;
      if(book.pages.some(p=>p.id===id))review.open(compare?'compare':'read',id);
      else if(!id)review.open('overview');
    };
    if(location.hash)fromLink();
    addEventListener('hashchange',fromLink);
    if(local)refresh();
  }
  start().catch(error=>status(error.message));
})();
