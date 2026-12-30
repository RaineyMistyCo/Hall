// Bind the imposed sheet to a reading copy. The sheet owns the current proofs,
// so changing view never mutates the book, the desk or a published bitmap.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const pressed=(id,on)=>$(id).setAttribute('aria-pressed',on);
  function copy(source){
    const b=source.cloneNode(false);
    b.proof=source.proof;
    const trim=source.querySelector('.trim');
    if(!trim){b.textContent=source.textContent;return b;}
    b.append(trim.cloneNode(true));
    const originals=trim.querySelectorAll('canvas');
    b.querySelectorAll('canvas').forEach((canvas,i)=>{
      if(source.detail)source.detail(canvas);
      else canvas.getContext('2d').drawImage(originals[i],0,0);
    });
    const fold=b.querySelector('.fold');
    if(fold){
      const shadow=fold.attachShadow({mode:'open'});
      for(const child of trim.querySelector('.fold').shadowRoot.childNodes)shadow.append(child.cloneNode(true));
    }
    return b;
  }
  function frame(label,...items){
    const figure=document.createElement('figure');
    const mat=document.createElement('div');
    mat.className='mat';
    mat.append(...items);
    const caption=document.createElement('figcaption');
    caption.textContent=label;
    figure.append(mat,caption);
    $('stage').append(figure);
    return mat;
  }
  window.PressReview=({marks,reset,locate})=>{
    const stage=$('stage'),picker=$('page');
    let book,pieces,id,mode='overview',panel,layout='pair',note,reverse=false,showMarks=false;
    const layers=['blank','base','type'];
    let pending=0,old=false,layer='';
    const comparing=()=>mode==='compare'||mode==='recheck';
    const current=()=>pieces.get(id);
    function selectBook(next){
      book=next;
      pieces=new Map([...document.querySelectorAll('#prints .piece')].map(b=>[b.dataset.print,b]));
      if(!pieces.has(id)){id=pieces.keys().next().value;mode='overview';note=null;panel=null;reverse=false;}
      picker.replaceChildren();
      for(const [key,b] of pieces)picker.add(new Option(b.dataset.label,key));
      return render();
    }
    function inspect(){
      const guides=panel==='grid';
      $('sheet').classList.toggle('guides',guides);
      stage.classList.toggle('guides',guides);
      pressed('grid',guides);pressed('source',panel==='source');
      const active=[...stage.querySelectorAll('.piece')].find(b=>b.dataset.print===id);
      stage.querySelectorAll('.area').forEach(a=>a.classList.remove('chosen'));
      PressInspection(active?panel:null,book,active);
    }
    function flip(){
      if(id.startsWith('passport.'))return reverse?'展开':'封面';
      if(Hall.postcardPapers.some(p=>p.letter===id))return reverse?'信面':'画面';
      if(otherSide())return '翻面';
    }
    function otherSide(){
      if(id==='guide.cover')return 'guide.inside';
      if(id==='guide.inside')return 'guide.cover';
      const next=id.replace(/\.(front|back)$/,(_,side)=>side==='front'?'.back':'.front');
      if(next!==id&&pieces.has(next))return next;
    }
    function correction(){
      $('correction').hidden=!note;
      if(!note)return;
      $('feedback').textContent='#'+note.n+'　'+(note.text||'查看标记');
      $('feedback').title='定位批注 · '+note.text;
      $('resolve').textContent=note.resolved?'重新打开':'复校通过';
      $('prior').disabled=$('following').disabled=marks.all().filter(n=>pieces.has(n.id)).length<2;
    }
    function annotate(){
      pressed('annotations',showMarks);
      stage.classList.toggle('marked',showMarks);
      if(note){
        for(const b of stage.querySelectorAll('.piece,.sample')){
          b.querySelectorAll('.mark').forEach(el=>el.remove());
          marks.layer(b,note);
        }
      }
    }
    function alternate(){
      stage.classList.toggle('old',old);
      $('swap').textContent=old?'看新样':'看旧样';
      if(layout==='alternate'&&comparing()&&stage.querySelector('.sample')){
        const caption=stage.querySelector('figcaption');
        caption.textContent=old?caption.dataset.old:caption.dataset.fresh;
        $('pencil').disabled=old;
      }
    }
    async function render(){
      const token=++pending;
      const overview=mode==='overview',pair=comparing(),spread=mode==='read'&&!reverse&&
        id.startsWith('passport.')&&pieces.has('passport.visas')&&pieces.has('passport.identity');
      const b=current();
      document.body.dataset.mode=mode;
      document.body.classList.toggle('reading',!overview);
      document.body.dataset.layer=layer;
      for(const [key,piece] of pieces){
        if(overview||key===id||(spread&&key.startsWith('passport.')))piece.showLayer?.(layer);
      }
      for(const key of layers)pressed(key,layer===key);
      $('sheet').hidden=!overview;
      stage.hidden=$('pages').hidden=overview;
      stage.replaceChildren();
      for(const key of ['overview','read','compare','recheck'])pressed(key,!layer&&mode===key);
      picker.value=id;
      picker.disabled=$('prev').disabled=$('next').disabled=!!note;
      $('turn').hidden=mode!=='read'||!flip();
      $('turn').textContent=flip()||'';
      $('comparison').hidden=!pair;
      $('baseline').hidden=mode!=='compare'||!document.documentElement.hasAttribute('data-press-preview');
      $('source').disabled=reverse||!!layer&&layer!=='type';
      $('grid').disabled=$('annotations').disabled=!!layer||reverse;
      $('approve').disabled=!!layer;
      $('comment').disabled=$('reject').disabled=reverse||!!layer;
      $('pencil').disabled=!!layer||reverse||pair&&layout==='difference';
      if($('pencil').disabled)marks.choose(null);
      $('blend').hidden=layout!=='overlay';
      $('swap').hidden=layout!=='alternate';
      for(const btn of $('comparison').querySelectorAll('[data-layout]'))btn.setAttribute('aria-pressed',btn.dataset.layout===layout);
      stage.dataset.layout=pair?layout:'single';
      correction();
      if(overview){inspect();marks.draw();reset();return;}
      const fresh=copy(b);
      const stock=[b.dataset.stock,b.dataset.pattern].filter(Boolean).join(' · ');
      const suffix=layer?' · '+(layer==='type'?'白纸试印':stock):'';
      const title=b.getAttribute('aria-label')+suffix;
      const label=note?'当前稿 · '+PressEditions.short(book.revision):
        book.revision===window.PressBaseline?.revision?'当前版 · 未改稿':'新样 · 当前稿';
      if(reverse){
        const cover=id.startsWith('passport.');
        const side=cover?'护照 · 封面':b.getAttribute('aria-label')+' · 画面';
        frame(side+(layer==='type'?' · 无编辑文字':layer?' · 厚卡纸':''),PressEditions.artwork(id,layer));
      }else if(spread){
        const leaves=['passport.visas','passport.identity'].map(k=>k===id?fresh:copy(pieces.get(k)));
        frame('护照 · 签注页 / 资料页'+suffix,...leaves).classList.add('spread');
      }else if(!pair)frame(title+'　·　'+b.style.width.slice(0,-2)+' × '+b.style.height.slice(0,-2)+' px',fresh);
      else{
        frame(label,fresh);
        if(layout==='pair')frame('正在载入对照样…');
        inspect();reset();
        try{
          const ref=await PressEditions.reference(book,id,note,$('baseline').value==='desk');
          if(token!==pending)return;
          stage.replaceChildren();
          const sample=ref.sample;
          if(layout==='pair'){
            frame(label,fresh);
            frame(ref.label,sample);
          }else{
            const caption=layout==='difference'?'差异 · 变动处显色，相同处留白':label+'　/　'+ref.label;
            const mat=frame(caption,sample,fresh);
            const tag=mat.nextElementSibling;
            Object.assign(tag.dataset,{old:ref.label,fresh:label});
          }
        }catch(error){
          if(token!==pending)return;
          $('comparison').hidden=$('baseline').hidden;
          stage.dataset.layout='single';
          stage.replaceChildren();
          frame(label+'　·　'+error.message,fresh);
          $('pencil').disabled=false;
        }
      }
      old=false;alternate();
      inspect();marks.draw();annotate();reset();
    }
    function open(next,key=id,mark=null,reveal=false){
      if(!book||!pieces.has(key))return;
      // A review link identifies a manuscript, never a private note or a local approval.
      if(next==='read'||next==='overview'||next==='compare'){
        const url=new URL(location.href);
        url.hash=next==='compare'?'compare/'+key:next==='read'?key:'';
        if(url.href!==location.href)history.replaceState(null,'',url);
      }
      if(mark||reveal||next==='compare')layer='';
      if(mode!==next){
        panel=null;marks.choose(null);
        showMarks=next==='recheck';
      }
      mode=next;id=key;note=mark;reverse=false;
      if(reveal)showMarks=true;
      if(note)layout='pair';
      return render();
    }
    function jump(b){
      if(!b)return;
      if(mode==='overview')open('read',b.dataset.print);
      else if(b.dataset.print!==id){
        id=b.dataset.print;picker.value=id;
        inspect();
      }else if(mode==='read'&&flip())turn();
    }
    function turn(){
      if(mode!=='read'||!flip())return;
      if(otherSide())return open('read',otherSide());
      reverse=!reverse;
      render();
    }
    function step(direction){
      if(note){
        const list=marks.all().filter(n=>pieces.has(n.id));
        const i=list.findIndex(n=>n.n===note.n);
        const next=list[(i+direction+list.length)%list.length];
        if(next)open('recheck',next.id,next);
      }else{
        const index=(picker.selectedIndex+direction+picker.length)%picker.length;
        open(mode,picker.options[index].value);
      }
    }
    function toggle(next){
      if(!book)return;
      panel=panel===next?null:next;
      inspect();reset();
    }
    $('overview').onclick=()=>{layer='';open('overview');};
    $('read').onclick=()=>{layer='';open('read');};
    for(const key of layers)$(key).onclick=()=>{
      if(!book)return;
      layer=layer===key?'':key;
      marks.choose(null);panel=null;
      if(comparing())return open('read');
      render();
    };
    $('compare').onclick=()=>open('compare');
    $('baseline').onchange=render;
    $('approve').onclick=()=>book&&marks.approval(mode==='overview'||reverse?null:id);
    $('comment').onclick=()=>marks.write(id,false);
    $('confirm').onclick=()=>marks.confirm(id);
    $('reject').onclick=()=>marks.write(id,true);
    $('source').onclick=()=>toggle('source');
    $('grid').onclick=()=>toggle('grid');
    $('dismiss').onclick=()=>toggle(null);
    $('annotations').onclick=()=>{showMarks=!showMarks;annotate();};
    $('turn').onclick=turn;
    $('prior').onclick=$('prev').onclick=()=>step(-1);
    $('following').onclick=$('next').onclick=()=>step(1);
    picker.onchange=()=>open(mode,picker.value);
    $('resolve').onclick=()=>marks.resolve(note);
    $('feedback').onclick=()=>locate(note.points);
    $('comparison').onclick=e=>{
      if(e.target.dataset.layout){
        layout=e.target.dataset.layout;
        render();
      }
    };
    $('blend').oninput=()=>stage.style.setProperty('--opacity',$('blend').value/100);
    $('swap').onclick=()=>{old=!old;marks.choose(null);alternate();};
    addEventListener('keydown',e=>{
      if(!book||marks.busy()||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('select,input,textarea'))return;
      if(e.key==='Escape'){
        if(document.body.classList.contains('marking'))marks.choose(null);
        else if(panel)toggle(null);
        else if(mode==='overview'&&layer)$(layer).click();
        else open('overview');
      }else if(mode!=='overview'){
        if(e.key==='ArrowLeft')step(-1);
        if(e.key==='ArrowRight')step(1);
        if(e.key==='ArrowUp'||e.key==='ArrowDown')turn();
      }
    });
    function changed(){
      if(note){
        note=marks.all().find(n=>n.n===note.n);
        if(!note)return open('read');
        correction();annotate();
      }else if(document.body.classList.contains('marking')){
        showMarks=true;annotate();
      }
    }
    $('slip').addEventListener('close',()=>{if(note)changed();});
    return {selectBook,jump,changed,turn,open};
  };
})();
