// A pocket foldout. With no authored desk pose it starts in the drawer.
(() => {
  'use strict';
  const H=window.Hall,w=172,h=246;
  const destinations=[
    ['profile','Profile','护照','个人档案'],
    ['museum','Museum','山城列车','私人馆藏'],
    ['world','World','雾中湖','万象之书'],
    ['guest','Guest','风车明信片','风车岛'],
    ['play','Play','车票','游戏室'],
    ['contact','Contact','名片','写一封信']
  ];
  function cover(c){
    const green='#244a42',gold='#dcbb76',cream='#f9e9c4';
    c.fillStyle=cream;c.fillRect(0,0,w,h);
    c.fillStyle=green;c.fillRect(5,3,w-7,h-6);
    c.strokeStyle=gold;
    for(const m of [10,13])c.strokeRect(m,m,w-2*m,h-2*m);
    c.textAlign='center';c.fillStyle=gold;
    c.font='12px Georgia';c.fillText('RaineyMisty & Co.',w/2,37);
    c.save();c.translate(w/2,99);
    for(const r of [34,39]){
      c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();
    }
    for(let i=0;i<8;i++){
      const r=i%2?24:44;
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,-r);c.lineTo(6,0);
      c.fillStyle=i%2?gold:cream;c.fill();
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.lineTo(6,0);
      c.fillStyle='#b68049';c.fill();
      c.rotate(Math.PI/4);
    }
    c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fillStyle='#922f21';c.fill();c.stroke();
    c.restore();
    c.fillStyle=cream;c.font='bold 27px "Songti SC",SimSun,serif';c.fillText('书桌导览',w/2,180);
    c.fillStyle=gold;c.font='italic 16px Georgia';c.fillText('A Visitor’s Guide',w/2,207);
    const fold=c.createLinearGradient(4,0,20,0);
    fold.addColorStop(0,'#090d0a96');fold.addColorStop(.32,'#fff3c32b');fold.addColorStop(1,'transparent');
    c.fillStyle=fold;c.fillRect(4,0,16,h);
  }
  const entries=destinations.map(([id,title,object,label])=>
    '<a data-site="'+id+'"><em>'+title+'</em><span>'+label+'</span><small>'+object+' ↗</small></a>').join('');
  const pages='<article class="itinerary">'+
    '<section><small>RAINEYMISTY &amp; CO.</small><h2 id="title">书桌导览</h2>'+
    '<p>初次来访，可以先翻开护照。想保存联系方式，就把名片翻过来。</p>'+
    '<p>拖动物件，给自己腾块空地。双指可以转动物件，鼠标滚轮也可以。</p>'+
    '<p>拿起铅笔，在纸上写几笔。点空桌面放下。收拾好以后，打开抽屉就能保存布局。</p>'+
    '<i>请随意翻阅。</i></section><nav aria-label="群岛索引"><small>ISLAND INDEX</small>'+entries+'</nav></article>';
  H.shapes.piece('guide','书桌导览 · 展开折页',w,h,H.shapes.deckle(w,h),cover,{
    properties:{...H.portable,flat:true},
    interact(p,ctx){
      return {tap(){
        const {root}=ctx.show('foldout',pages);
        for(const a of root.querySelectorAll('[data-site]'))a.href=ctx.link(a.dataset.site);
      }};
    }
  });
})();
