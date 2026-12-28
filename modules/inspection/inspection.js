(() => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  const panel=el('inside'), viewer=el('viewer'), directory=el('directory');
  const linkFor=id=>el('links').querySelector('[data-id="'+id+'"]');
  const chapters={
    train:['山城来信','Museum','铁轨越过山谷，沿途的作品都收在馆里。','进入馆藏'],
    lake:['雾中的湖','World','翻开《万象之书》，从王都西门外走进这个世界。','翻开万象之书'],
    mill:['风车岛','Guest','沿着小路走过桥，去看看海上的风车。','登岛']
  };
  const ports=[
    ['profile','Profile',34,30],['museum','Museum',63,65],['guest','Guest',88,24],
    ['play','Play',17,70],['world','World',13,12]
  ];
  function mount(desk) {
    directory.hidden=true;
    el('help').hidden=false;
    el('drawer').hidden=false;
    // Opening a view on pointerup must not also click the link or backdrop
    // that appeared under the same finger. Keyboard clicks have detail 0.
    let pressedInside=false;
    viewer.addEventListener('pointerdown',()=>{pressedInside=true;},true);
    viewer.addEventListener('click',e=>{
      if(!pressedInside && e.detail){
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },true);
    const open=(type,html,item)=>{
      desk.toolOff();
      viewer.className=type;
      if(directory.parentNode===panel)document.querySelector('main').append(directory);
      directory.hidden=true;
      panel.innerHTML=html;
      if(item)panel.querySelector('figure').append(desk.preview(item));
      if(type==='directory'){
        panel.append(directory);
        directory.hidden=false;
        directory.querySelector('h2').id='title';
      }else directory.querySelector('h2').removeAttribute('id');
      if(!viewer.open){
        pressedInside=false;
        viewer.showModal();
      }
      viewer.scrollTop=0;
    };
    function directoryView(){open('directory','');}
    function atlas(item) {
      const labels=ports.map(([id,label,x,y])=>
        '<a style="left:'+x+'%;top:'+y+'%" href="'+linkFor(id).href+'">'+label+'</a>').join('');
      open('atlas','<h2 class="sr" id="title">群岛地图</h2><figure>'+labels+'</figure>',item);
    }
    function contact() {
      open('calling',`
        <div class="card-back">
          <div class="kicker">RaineyMisty &amp; Co.</div>
          <h2 id="title">Tingxu Chen</h2>
          <a class="email" href="mailto:tic128@pitt.edu">tic128@pitt.edu</a>
          <div class="contact-row">
            <a href="https://github.com/RaineyMisty">GitHub</a>
            <a href="https://www.linkedin.com/in/tingxu-chen-cs/">LinkedIn</a>
            <a href="Tingxu-Chen.vcf" download>保存联系人</a>
          </div>
        </div>`);
    }
    let foldPassport;
    desk.inspect=(item,turn)=>{
      switch(item.id){
        case 'map': atlas(item); break;
        case 'card': contact(); break;
        case 'passport':
          foldPassport=H.openPassport({desk,viewer,open,turn,href:linkFor('profile').href});
          break;
        case 'ticket':
          open('rail',`<div class="ticket-face">
            <div class="kicker">RaineyMisty &amp; Co. Railway</div>
            <h2 id="title">Hall <span>→</span> Play</h2>
            <div class="rail-foot"><span>单程 · No. 001</span>
            <a class="go" href="${linkFor('play').href}">前往游戏室</a></div>
          </div>`);
          break;
        case 'book':
          open('sketch','<h2 id="title" class="sr">机械鸟手稿</h2><figure></figure>',item);
          break;
        default: {
          const [title,site,text,go]=chapters[item.id];
          open('postcard',`<div class="post"><figure></figure>
            <article><div class="kicker">Postcard &nbsp; / &nbsp; ${site}</div>
            <h2 id="title">${title}</h2><p>${text}</p>
            <a class="go" href="${linkFor(item.to).href}">${go}</a></article></div>`,item);
        }
      }
    };
    viewer.addEventListener('click',e=>{
      if(viewer.className==='passport'){
        if([viewer,panel,el('close')].includes(e.target))foldPassport();
        return;
      }
      if(e.target===viewer || e.target===el('close') ||
         (['atlas','sketch'].includes(viewer.className) && e.target.tagName==='CANVAS'))viewer.close();
    });
    viewer.addEventListener('cancel',e=>{
      if(viewer.className==='passport'){
        e.preventDefault();
        foldPassport();
      }
    });
    viewer.addEventListener('close',()=>{if(!viewer.open)directory.hidden=true;});
    el('drawer').onclick=directoryView;
    el('contact').onclick=e=>{e.preventDefault();contact();};
    el('reset').onclick=()=>{viewer.close();desk.reset();};
    el('undo').onclick=()=>{viewer.close();desk.undo();};
  }
  H.mountInspector=mount;
})();
