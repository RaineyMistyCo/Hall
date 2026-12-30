(() => {
  'use strict';
  const roles={title:'标题',subtitle:'副标题',series:'眉题',body:'正文',link:'链接',
    folio:'编号',signature:'落款',machine:'机读区',field:'资料栏'};
  const $=id=>document.getElementById(id);
  const labels={...roles,company:'公司',name:'姓名',given:'名',surname:'姓',alias:'创作名',email:'邮箱',
    github:'GitHub',linkedin:'LinkedIn',vcard:'联系人文件',headline:'主标题',intro:'正文',closing:'结语',
    githubLabel:'GitHub 链接文字',linkedinLabel:'LinkedIn 链接文字',downloadLabel:'下载文字',
    heading:'页眉',number:'编号',surnameLabel:'姓氏栏',givenLabel:'名字栏',aliasLabel:'创作名栏',
    signatureLabel:'签名栏',label:'说明',text:'显示文字',directory:'目录',line:'线路',go:'入口文字',
    site:'站点',object:'物件',href:'链接地址',caption:'题注',captions:'链接说明',turn:'翻面提示',
    mailLabel:'来信提示',interests:'邀请语',footer:'页脚',tips:'使用提示',english:'英文标题',
    model:'图版标题',latin:'拉丁名',genre:'体裁',paragraphs:'正文',wing:'翼部图注',signature:'署名',
    left:'左页',right:'右页',leftPrompt:'左页题目',rightPrompt:'右页题目',next:'下一页',
    ports:'航点',places:'沿途各站',instructions:'地图用法',code:'编号',landmark:'地标',tip:'携带物',
    edition:'品名与批次',dedication:'题赠'};
  function add(parent,tag,text){
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  }
  function changes(detail,old,now){
    const targets=p=>p.links.map(l=>l.label+' → '+(l.href||l.to)).join('\n');
    function difference(label,from,to){
      if(from===to)return;
      add(detail,'h3',label+' · 旧样 → 当前稿');
      const a=Array.from(from),b=Array.from(to);
      let start=0,end=0;
      const limit=Math.min(a.length,b.length);
      while(start<limit&&a[start]===b[start])start++;
      while(end<limit-start&&a.at(-end-1)===b.at(-end-1))end++;
      const line=add(detail,'p',a.slice(0,start).join(''));
      if(a.length>start+end)add(line,'del',a.slice(start,a.length-end).join(''));
      if(b.length>start+end)add(line,'ins',b.slice(start,b.length-end).join(''));
      if(end)line.append(a.slice(-end).join(''));
    }
    difference(old.snapshot?'纸面内容':'印版摘要',old.description,now.description);
    difference('链接',targets(old),targets(now));
  }
  function original(detail,page,book,proof){
    const prior=$('stage').querySelector('.sample');
    if(prior?.dataset.commit){
      const version=PressEditions.short(prior.dataset.commit);
      if(prior.original){
        const old=add(detail,'details','');
        add(old,'summary','改版前原稿 · '+version);
        add(old,'pre',prior.original.trimEnd());
      }else add(detail,'small','改版前书桌 · '+version+' · 当时没有独立文字稿');
    }
    if(prior?.proof&&proof)changes(detail,prior.proof.imprint,proof.imprint);
    if(prior)add(detail,'h3','当前稿 · '+PressEditions.short(book.revision));
    const raw=book.originals?.[page.id];
    add(detail,'small','entities/'+page.entity+'/pages/'+page.source);
    if(!raw)add(detail,'p','此目录没有收录原稿。');
    else if(page.source.endsWith('.md'))add(detail,'pre',raw.trimEnd());
    else{
      const fields=(parent,object)=>{
        for(const [name,value] of Object.entries(object)){
          if(value&&typeof value==='object'){
            if(Object.keys(value).length)fields(add(parent,'section',''),value);
          }else{
            if(!Array.isArray(object))add(parent,'small',Object.hasOwn(labels,name)?labels[name]:name);
            const fallback=page.id==='card.front'&&{headline:book.shared.company,subtitle:book.shared.name}[name];
            add(parent,'p',value|| (fallback?fallback+'（沿用共用资料）':'—'));
          }
        }
      };
      fields(add(detail,'section',''),JSON.parse(raw));
      const details=add(detail,'details','');
      add(details,'summary','查看 JSON 原文');
      add(details,'pre',raw);
    }
    const shared=Object.entries(book.shared).filter(([,value])=>page.html.toLowerCase()
      .includes(String(value).toLowerCase().replaceAll('&','&amp;')));
    if(shared.length&&page.id!=='card.front'){
      add(detail,'h3','共用资料');
      for(const [field,value] of shared){
        add(detail,'small',labels[field]||field);add(detail,'p',value);
      }
    }
    if(proof?.imprint.links.length){
      add(detail,'h3','印版链接');
      for(const link of proof.imprint.links)add(detail,'p',link.label+' → '+(link.href||link.to));
    }
  }
  function measures(detail,page,proof,piece){
    const round=Math.round;
    const {width}=page,{previewHeight:height,regions}=proof;
    add(detail,'small','纸面 '+width+' × '+height+' px　·　'+page.layout);
    if(piece.offsetWidth!==width||piece.offsetHeight!==height)
      add(detail,'p','裁后 '+piece.offsetWidth+' × '+piece.offsetHeight+' px');
    add(detail,'p',proof.issues.join(' / ')||'未发现溢出');
    if(!regions.length)return;
    const boxes=regions.map(r=>r.rect);
    const x=Math.min(...boxes.map(r=>r[0])),y=Math.min(...boxes.map(r=>r[1]));
    const right=Math.max(...boxes.map(r=>r[0]+r[2])),bottom=Math.max(...boxes.map(r=>r[1]+r[3]));
    add(detail,'h3','版心 · 标注区域外框');
    add(detail,'p',round(right-x)+' × '+round(bottom-y)+' px');
    add(detail,'p','距纸边　上 '+round(y)+'　右 '+round(width-right)+'　下 '+round(height-bottom)+'　左 '+round(x));
    add(detail,'h3','文字与链接 · 纸面坐标');
    const areas=piece.querySelectorAll('.area');
    regions.forEach(({role,rect:[x,y,w,h]},i)=>{
      const row=add(detail,'button',roles[role]||role);
      add(row,'small',round(x)+', '+round(y)+'　·　'+round(w)+' × '+round(h));
      row.onclick=()=>{
        const active=areas[i]?.classList.contains('chosen');
        areas.forEach(a=>a.classList.remove('chosen'));
        if(!active)areas[i]?.classList.add('chosen');
        for(const b of detail.querySelectorAll('button'))b.setAttribute('aria-pressed',!active&&b===row);
      };
    });
  }
  window.PressInspection=(panel,book,piece)=>{
    const detail=$('detail');
    $('inspector').hidden=!panel;
    document.body.classList.toggle('inspecting',!!panel);
    detail.replaceChildren();
    if(!panel)return;
    const page=book.pages.find(p=>p.id===piece.dataset.print);
    $('panelTitle').textContent=(panel==='source'?'原稿':'版式')+' · '+page.title;
    if(panel==='source')original(detail,page,book,piece.proof);
    else if(piece.proof)measures(detail,page,piece.proof,piece);
    else add(detail,'p',piece.title);
    detail.scrollTop=0;
  };
})();
