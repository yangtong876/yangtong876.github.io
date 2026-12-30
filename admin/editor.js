'use strict';
(async()=>{
  const {build,validate,escape:h,lists,required,url, safeLink}=SiteBuilder;
  const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
  if(self!==top){document.body.replaceChildren();return;}
  const local=location.hostname==='127.0.0.1', apiKey='ty-admin-session';
  let gate='';
  if(local){
    if(location.hash.startsWith('#open=')){sessionStorage.setItem(apiKey,location.hash.slice(6));history.replaceState(null,'',location.pathname);}
    gate=sessionStorage.getItem(apiKey)||'';
    if(!gate){document.body.innerHTML='<div id="wrap"><h1>从本机启动程序进入</h1><p>请双击 Open-Tong-Yang-Admin.cmd 重新打开管理页面。</p></div>';return;}
  }
  const paths={
    home:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',profile:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 6 0 1 1 16 0',
    topics:'M10 3h4m-4 0v7L4 19q-1 2 1 2h14q2 0 1-2l-6-9V3M8 14h8',
    papers:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    news:'M4 5h13v14q0 2 2 2H5q-2 0-2-2V5ZM17 9h4v10q0 2-2 2M7 9h6m-6 4h6m-6 4h3',
    talks:'M5 4h14v11H5ZM2 4h20M12 15v6M7 21l5-5 5 5M9 8l2 2 4-3',
    conferences:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
    positions:'m2 9 10-5 10 5-10 5ZM6 12v5q6 4 12 0v-5m4-3v8',
    awards:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15 6 22l6-3 6 3-2-7',
    service:'m12 3 9 5H3Zm-7 8v7m5-7v7m4-7v7m5-7v7M2 21h20',
    cv:'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4',
    external:'M13 4h7v7m0-7-10 10m-1-9H4v15h15v-5',check:'m4 12 5 5L20 6',plus:'M5 12h14M12 5v14',
    eye:'M2 12S5 5 12 5s10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    send:'m3 10 18-7-7 18-3-8-8-3ZM11 13 21 3',menu:'M3 6h18M3 12h18M3 18h18',
    edit:'m15 5 4 4M4 16 17 3q1-1 4 2 1 1 0 2L8 20l-5 1Z',
    right:'M5 12h14M13 6l6 6-6 6',close:'M5 5l14 14M19 5 5 19',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',upload:'M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5',
    up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    desktop:'M2 4h20v13H2ZM8 21h8m-4-4v4',phone:'M6 2h12v20H6ZM11 19h2',
    history:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2',lock:'M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3M12 14v3',
    file:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5'
  };
  const icon=name=>`<svg aria-hidden="true" class="ico ${name}" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  const button=(action,label,glyph,css='btn',extra='')=>`<button type="button" data-act="${action}" class="${css}" ${extra}>${glyph?icon(glyph):''}${label}</button>`;
  const small=(a,title,glyph,extra='')=>button(a,'',glyph,'tool',`aria-label="${title}" title="${title}" ${extra}`);
  const labels={home:'网站概览',profile:'个人资料',...lists,papers:'论文管理',news:'新闻动态',conferences:'会议报告',cv:'简历与头像',history:'草稿与版本'};
  const nouns={topics:'研究方向',papers:'论文',talks:'报告',conferences:'会议记录',news:'新闻',positions:'经历',awards:'荣誉',service:'服务记录'};
  const groups=[['',['home']],['网站内容',['profile','topics','papers','news','talks','conferences','positions','awards','service']],['管理',['cv','history']]];
  const edit=$('#edit'),notice=$('#notice'),screen=$('#screen');
  const endpoint=(name,body={})=>fetch('/api/'+name,{method:'POST',headers:{'Content-Type':'application/json','X-Site-Session':gate},body:JSON.stringify(body),credentials:'omit'}).then(async r=>{const payload=await r.json();if(!r.ok)throw Error(payload.message||'请从电脑上的启动程序重新打开后台。');return payload;});
  let active='home',data,base,media={},sha='',connection=null,stale=false,db,lock=false,draftRev='',aligned=true,staged={},writing=Promise.resolve(),saved=true,updateMessage='',toastTime,conflicting=null;
  const snapshot=()=>({data,media,base:JSON.stringify(base),draftRev:sha,time:Date.now()});
  const awaiting={};
  const imageKinds={abstract:'图形摘要',figure:'论文插图',diagram:'网站示意图'};
  const imagePath=label=>'assets/'+label+'-'+crypto.randomUUID()+'.webp';
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const dirty=()=>data&&!same(data,base)||Object.keys(media).length>0;
  const title=v=>v.title||v.name||v.place;
  const correctError=err=>/Failed to fetch|fetch failed|timed out/i.test(err.message)?'网络连接失败，请检查网络后重试。发布时如遇超时，请先核对线上版本。':err.message;
  function toast(msg){clearTimeout(toastTime);$('#toast').textContent=msg;$('#toast').hidden=false;toastTime=setTimeout(()=>$('#toast').hidden=true,3400);}
  function openBox(node,title,html,foot='',css=''){
    node.className=css;
    node.innerHTML=`<div class="dialog-top"><h2>${h(title)}</h2>${small('close','关闭','close')}</div><div class="dialog-body">${html}<div class="error" role="alert"></div></div>${foot?'<div class="dialog-bottom">'+foot+'</div>':''}`;
    node.setAttribute('aria-label',title);
    if(!node.open)node.showModal();
    node.scrollTop=0;
  }
  function error(node,msg){const f=$('.error',node);if(f){f.textContent=msg;f.scrollIntoView({block:'nearest'});}else toast(msg);}
  function confirmBox(title,body,go,fn,danger=false){
    openBox(notice,title,body,button('close','取消')+button('yes',go,null,danger?'btn danger':'btn primary'));
    $('[data-act=yes]',notice).onclick=async ev=>{
      const b=ev.currentTarget; b.disabled=true;
      try{await fn();}catch(err){error(notice,correctError(err));}finally{b.disabled=false;}
    };
  }
  async function storage(){
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open('tong-yang-cms',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('drafts');
      r.onerror=()=>reject(r.error);
      r.onsuccess=()=>{db=r.result; const get=db.transaction('drafts').objectStore('drafts').get('main');get.onsuccess=()=>resolve(get.result);get.onerror=()=>reject(get.error);};
    });
  }
  function save(){
    const snap=dirty()?structuredClone(snapshot()):null;
    saved=false;
    writing=writing.then(()=>new Promise((resolve,reject)=>{
      if(!db){reject();return;}
      const tx=db.transaction('drafts','readwrite'),s=tx.objectStore('drafts');
      if(snap)s.put(snap,'main');else s.delete('main');
      tx.oncomplete=()=>{saved=true;status();resolve();};tx.onabort=()=>reject();
    })).catch(()=>{saved=false;status();});
  }
  function changes(){
    const list=Object.keys(data).filter(k=>labels[k]&&!same(data[k],base[k])).map(k=>labels[k]);
    if(media[data.cv])list.push('公开版 CV');
    if(media[data.profile.portrait])list.push('头像');
    for(const k of ['topics','news','papers'])if(data[k].some(row=>media[row.image])&&!list.includes(labels[k]))list.push(labels[k]);
    return list;
  }
  function status(){
    const activeChanges=dirty();
    $('#save-state').innerHTML=saved?icon('check')+(activeChanges?'草稿已保存在本机':'无待发布更改'):'草稿未保存，请导出备份';
    $('#save-state').classList.toggle('warn',!saved);
    $('#publish').disabled=!!(lock||stale||!aligned||!activeChanges);
    const banner=$('#banner');
    banner.hidden=!(stale||!aligned||updateMessage);
    banner.textContent=stale?'草稿基于另一版本，已阻止覆盖。请到「草稿与版本」导出草稿，重新载入线上内容后再编辑。':!aligned?'线上页面与当前后台版本不一致。请刷新后台并核对，已暂停发布。':updateMessage;
    $('#account').innerHTML=`<img src="${pic(data.profile.portrait)}" alt=""><span>${connection?'yangtong876':'连接 GitHub'}<small>${connection?'已连接 · 管理员':'授权后可发布'}</small></span>${icon('right')}`;
  }
  function cleanMedia(){
    const allowed=[data.cv,data.profile.portrait,...[...data.topics,...data.papers,...data.news].map(t=>t.image)];
    for(const k of Object.keys(media))if(!allowed.includes(k))delete media[k];
  }
  function changed(msg){
    cleanMedia();save();paint();if(msg)toast(msg);
  }
  const asset=v=>local?url+v:'../'+v;
  const pic=v=>media[v]||awaiting[v]||asset(v);
  const headline=(text,tools='')=>`<div class="headline"><h1>${h(text)}</h1><div>${tools}</div></div>`;
  function paint(){
    $('#menu').innerHTML=groups.map(([name,keys])=>`${name?'<div class="group">'+name+'</div>':''}${keys.map(k=>button('nav',labels[k]+(k==='papers'?'<small>'+data.papers.length+'</small>':''),k,'nav-item'+(k===active?' current':''),`data-key="${k}" ${active===k?'aria-current="page"':''}`)).join('')}`).join('');
    $('#where').textContent=labels[active];
    status();
    const main=$('#page');
    if(active==='home')main.innerHTML=overview();
    else if(active==='profile')main.innerHTML=profileView();
    else if(active==='cv')main.innerHTML=filesView();
    else if(active==='history')main.innerHTML=historyView();
    else{
      main.innerHTML=headline(labels[active],button('new','新增'+nouns[active],'plus','btn primary'))+
        `<section class="panel"><div class="rowbar"><label class="searchbox">${icon('search')}<input id="filter" type="search" placeholder="搜索${labels[active]}" aria-label="搜索${labels[active]}"></label>${active==='papers'?'<select id="which" aria-label="筛选论文"><option value="all">全部论文</option><option value="top">首页精选</option><option value="no-image">未配图</option>'+data.topics.map(t=>'<option value="'+h(t.key)+'">'+h(t.label)+'</option>').join('')+'</select>':''}<span id="total"></span></div><div id="rows"></div></section>`;
      $('#filter').oninput=rows;if($('#which'))$('#which').onchange=rows;
      rows();
    }
  }
  function go(k){active=k;document.body.classList.remove('drawer');paint();window.scrollTo(0,0);}
  function overview(){
    const p=data.profile, featured=data.papers.filter(t=>t.selected);
    const shortcuts=[['papers','新增论文','支持 DOI 一键导入','papers'],['news','发布新闻','更新主页动态','news'],['cv','更换简历','上传公开版 PDF','upload']];
    return headline('网站概览',`<a class="link" href="${url}" target="_blank" rel="noopener">yangtong876.github.io ${icon('external')}</a>`)+
    `<section class="introcard"><img src="${pic(p.portrait)}" alt=""><div><h2>${h([p.name,p.degree].filter(Boolean).join(', '))}</h2><strong>${h(p.position)}</strong><p>${h(p.school)}</p></div>${button('profile','编辑资料','edit')}</section>
    <div class="shorts">${shortcuts.map(([key,label,desc,ic])=>`<button data-act="quick" data-key="${key}"><em>${icon(ic)}</em><span>${label}<small>${desc}</small></span>${icon('right')}</button>`).join('')}</div>
    <div class="split"><section class="panel"><div class="panelhead"><h2>精选论文 <small>${featured.length}</small></h2>${button('nav','查看全部 '+data.papers.length,'','link','data-key="papers"')}</div>
    ${featured.length?featured.slice(0,5).map(v=>`<button class="featured" data-act="item" data-key="papers" data-idx="${data.papers.indexOf(v)}">${v.image?'<img src="'+pic(v.image)+'" alt="">':icon('star')}<span>${h(v.title)}<small>${h(v.journal)} · ${h(v.year)}</small></span>${icon('edit')}</button>`).join(''):'<p class="empty">在论文管理中点亮星标，选择首页精选。</p>'}</section>
    <section class="panel"><div class="panelhead"><h2>研究方向</h2>${button('nav','管理','','link','data-key="topics"')}</div>
    ${data.topics.map((v,i)=>`<button class="research" data-act="item" data-key="topics" data-idx="${i}"><img src="${pic(v.image)}" alt=""><span>${h(v.name)}<small>${data.papers.filter(x=>x.topics.includes(v.key)).length} 篇相关论文</small></span></button>`).join('')}</section></div>`;
  }
  function rows(){
    const q=$('#filter').value.trim().toLowerCase(),sel=$('#which')?.value||'all';
    const k=active,arr=data[k];
    let count=0;
    $('#rows').innerHTML=arr.map((v,i)=>{
      if(!JSON.stringify(Object.values(v)).toLowerCase().includes(q)||(sel==='top'&&!v.selected)||(sel==='no-image'&&v.image)||(!['all','top','no-image'].includes(sel)&&!v.topics.includes(sel)))return '';
      count++;
      const info=k==='papers'?[v.year,v.journal,v.image?imageKinds[v.imageKind]:'未配图']:k==='topics'?[v.brief]:[v.date,v.role||v.place||v.info];
      const attr=`data-key="${k}" data-idx="${i}"`;
      const thumb=k==='papers'?button('graphic',v.image?'<img loading="lazy" src="'+pic(v.image)+'" alt="">':icon('upload'),null,'thumb','aria-label="编辑论文配图" title="编辑论文配图"'):v.image?'<img src="'+pic(v.image)+'" alt="">':'';
      return `<article class="row" ${attr}>${thumb}${k==='papers'?button('star','','star',v.selected?'tool pinned':'tool',`aria-label="首页精选" aria-pressed="${v.selected}" title="设为或取消首页精选"`):''}
        <button data-act="item" class="row-title"><b>${h(title(v))}</b><small>${h(info.filter(Boolean).join(' · '))}</small></button>
        <div class="tools">${small('up','上移','up',i===0?'disabled':'')}${small('down','下移','down',i===arr.length-1?'disabled':'')}${small('item','编辑','edit')}${small('remove','删除','trash')}</div></article>`;
    }).join('')||`<div class="empty">${q||sel!=='all'?'没有匹配的记录。':'还没有'+nouns[k]+'，点击上方按钮添加。'}</div>`;
    $('#total').textContent='共 '+count+' 条';
  }
  function profileView(){
    return headline('个人资料',button('profile','编辑资料','edit','btn primary'))+`<div class="panel profile"><div class="identity"><img src="${pic(data.profile.portrait)}" alt=""><div><h2>${h(data.profile.name)}</h2><small>${h(data.profile.position)}</small></div>${button('nav','更换头像','','link','data-key="cv"')}</div>
    ${fields.profile.map(([k,label])=>`<div class="pair"><span>${label}</span><p>${h(data.profile[k]||'未填写')}</p></div>`).join('')}</div>`;
  }
  function filesView(){
    return headline('简历与头像')+`<div class="split equal">
      <section class="panel asset"><div class="pdf">PDF</div><h2>公开版 CV</h2><p>Tong-Yang-CV.pdf · ${media[data.cv]?'待发布':'线上文件'}</p><small>只上传适合公开的 PDF，最大 10 MB。更新网站文字不会改动这份简历。</small>
      <div>${button('cvfile','上传 PDF','upload','btn primary')}${button('viewcv','查看简历','eye')}</div></section>
      <section class="panel asset"><img src="${pic(data.profile.portrait)}" alt="当前头像"><h2>个人头像</h2><p>${media[data.profile.portrait]?'待发布':'首页头像'}</p><small>建议使用正方形照片。自动居中裁剪，支持 JPG、PNG 和 WebP。</small><div>${button('portrait','更换头像','upload','btn primary')}</div></section>
    </div>`;
  }
  function historyView(){
    return headline('草稿与版本')+`<section class="panel history">
      <h2>本机草稿</h2><p>${dirty()?'待发布内容包括 '+h(changes().join('、')):'当前没有待发布的更改。'}</p><small>草稿只保存在当前浏览器。清理浏览数据前，请先导出备份，包含尚未发布的图片和简历。</small><div class="actions">${button('export','导出草稿','file')}${button('import','导入草稿','upload')}${button('discard','放弃草稿',null,'btn subtle',dirty()||stale?'':'disabled')}</div>
      <hr><h2>线上版本</h2><p>${sha?'main · '+h(sha.slice(0,7)):'尚未连接 GitHub'}</p><div class="actions">${button('reload','重新载入线上内容','history')}<a class="link" href="https://github.com/yangtong876/yangtong876.github.io/commits/main/" rel="noopener" target="_blank">查看发布历史 ${icon('external')}</a></div></section>`;
  }

  const long='textarea';
  const talkFields=[['date','日期'],['kind','类型'],['place','主办单位或地点','wide'],['title','标题',long],['link','录像链接','url']];
  const honorFields=[['date','年份或时间段'],['title','名称','wide'],['info','单位或说明',long]];
  const fields={
    profile:[['name','英文姓名'],['degree','学位后缀'],['position','职位'],['field','网页标题中的研究领域'],['school','学校或研究机构','wide'],['department','院系'],['location','所在城市'],['bio','个人简介',long],['email','联系邮箱','email'],['scholar','Google Scholar','url'],['orcid','ORCID','url'],['rg','ResearchGate','url'],['linkedin','LinkedIn','url'],['mentoring','学生指导简介',long]],
    topics:[['name','研究方向名称'],['label','筛选器简称'],['brief','卡片简介',long],['one','详情第一段',long],['two','详情第二段',long]],
    papers:[['doi','DOI 或 DOI 链接','doi'],['title','论文标题',long],['authors','作者全名，按署名顺序用逗号分隔',long],['journal','期刊'],['year','发表年份'],['volume','卷号'],['issue','期号'],['pages','页码或文章编号'],['link','原文链接（无 DOI 时）','url']],
    talks:talkFields,conferences:talkFields,positions:[['date','任职时间或毕业年月'],['role','职位或学位'],['place','单位或学校','wide'],['info','补充说明',long]],
    news:[['date','日期'],['title','新闻标题','wide'],['info','正文',long],['link','相关链接','url']],awards:honorFields,service:honorFields
  };
  let occupied=false;
  async function importDoi(form,btn){
    const doi=stripDoi(form.elements.doi.value);
    if(!/^10\.\d{4,9}\/\S+$/i.test(doi))throw Error('请先填写完整的 DOI 或 doi.org 链接。');
    btn.disabled=true;btn.textContent='导入中…';
    try{
      const response=await fetch('https://api.crossref.org/works/'+encodeURIComponent(doi),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000)});
      if(!response.ok)throw Error();
      const {message:m}=await response.json();
      const authors=(m.author||[]).map(a=>a.name||[a.given,a.family].filter(Boolean).join(' ')).join(', ');
      const value={title:m.title?.[0],journal:m['container-title']?.[0],doi:m.DOI,authors,volume:m.volume,issue:m.issue,pages:m.page||m['article-number'],year:(m['published-print']||m.published||m['published-online'])?.['date-parts']?.[0]?.[0]};
      if(!value.title)throw Error();
      for(const k of Object.keys(value))form.elements[k].value=String(value[k]||'').replace(/<[^>]+>/g,'').replaceAll('&amp;','&');
      $('.error',edit).textContent='';
      if(!$('.hint',form))$('.lookup',form).insertAdjacentHTML('afterend','<small class="hint">已导入，请核对作者、年份和研究方向。</small>');
    }catch{throw Error('未能从 Crossref 导入。请核对 DOI，或手动填写。');}
    finally{btn.disabled=false;btn.textContent='导入信息';}
  }
  const stripDoi=s=>s.trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i,'');
  function openForm(k,i=-1){
    const creating=i<0&&k!=='profile';
    const original=k==='profile'?data.profile:creating?{}:data[k][i];
    const req=required[k]||['name','position','school','bio','email'];
    const record=structuredClone(original);staged={};
    let formHtml=fields[k].map(([key,label,type])=>{
      const must=req.includes(key),params=`name="${key}" maxlength="${type===long?4500:500}" ${must?'required':''}`;
      const attr=`value="${h(record[key])}" ${params}`,id='field-'+key;
      const input=type===long?`<textarea id="${id}" rows="${key==='bio'||key==='one'?5:3}" ${params}>${h(record[key])}</textarea>`:`<input id="${id}" type="${['url','email'].includes(type)?type:'text'}" ${attr} ${key==='year'?'pattern="[0-9]{4}" inputmode="numeric"':''}>`;
      return `<div class="field ${[long,'wide','doi'].includes(type)?'wide':''}"><label for="${id}">${label}${must?'<sup>*</sup>':''}</label>${type==='doi'?'<div class="lookup">'+input+button('doi','导入信息')+'</div>':input}</div>`;
    }).join('');
    if(k==='papers')formHtml+=`<div class="field wide"><span>关联研究方向</span><div class="choices">${data.topics.map(t=>`<label><input type="checkbox" name="topics" value="${h(t.key)}" ${record.topics?.includes(t.key)?'checked':''}>${h(t.label)}</label>`).join('')}</div></div>
      <div class="choices wide"><label><input type="checkbox" name="selected" ${record.selected?'checked':''}>首页精选</label><label><input type="checkbox" name="corresponding" ${record.corresponding?'checked':''}>通讯作者</label></div>`;
    if(k==='papers')formHtml+=`<section class="wide artwork" id="artwork">
      <h3>论文配图 · Graphical abstract</h3>
      <small>支持 JPG、PNG、WebP，单张最多 15 MB。保留整张图片的比例。请上传可公开使用的图片。</small>
      <div class="inline-file"><img id="form-image" ${record.image?'src="'+pic(record.image)+'"':'hidden'} alt="论文配图预览">
        ${button('image',record.image?'更换配图':'上传配图','upload')}${button('noimage','移除图片','','link',record.image?'':'hidden')}</div>
      <div id="image-details" ${record.image?'':'hidden'}>
        <div class="field"><label for="image-kind">图片类型</label><select id="image-kind" name="imageKind">${Object.entries(imageKinds).map(([key,name])=>`<option value="${key}" ${record.imageKind===key?'selected':''}>${name}</option>`).join('')}</select></div>
        <div class="field"><label for="image-license">开放许可</label><select id="image-license" name="imageLicense"><option value="">不附许可链接</option><option ${record.imageLicense==='CC BY 4.0'?'selected':''}>CC BY 4.0</option></select></div>
        <div class="field wide"><label for="credit">图片来源或署名（英文）</label><input id="credit" name="imageCredit" maxlength="500" placeholder="默认显示期刊和年份" value="${h(record.imageCredit)}"></div>
        <div class="field wide"><label for="alt">图片描述（供屏幕阅读器使用，英文）</label><textarea id="alt" name="imageAlt" rows="2" maxlength="750">${h(record.imageAlt)}</textarea></div>
      </div></section>`;
    if(k==='topics'||k==='news')formHtml+=`<div class="wide inline-file"><img id="form-image" ${record.image?'src="'+pic(record.image)+'"':'hidden'} alt="配图预览">${button('image','上传配图','upload')}${k==='news'?button('noimage','移除图片','','link'):''}</div>`;
    openBox(edit,(creating?'新增':'编辑')+(nouns[k]||labels[k]),`<form id="fields" autocomplete="off">${formHtml}</form>`,button('close','取消')+button('save','保存到草稿','check','btn primary'),'wide-modal');
    const form=$('#fields');
    form.onsubmit=event=>{event.preventDefault();$('[data-act=save]',edit).click();};
    const upload=$('[data-act=image]',edit);
    function refreshArtwork(){
      if(k!=='papers')return;
      $('#image-details').hidden=$('[data-act=noimage]',form).hidden=!record.image;
      upload.innerHTML=icon('upload')+(record.image?'更换配图':'上传配图');
      form.elements.imageKind.value='abstract';
      form.elements.imageLicense.value=form.elements.imageAlt.value=form.elements.imageCredit.value='';
    }
    if(upload)upload.onclick=()=>selectFile('image/jpeg,image/png,image/webp',async file=>{
      const id=imagePath(k);
      const src=await photo(file,k==='papers'?1800:k==='topics'?1500:1440,false);
      if(!form.isConnected||!edit.open)return;
      record.image=id;staged={[id]:src};$('#form-image').hidden=false;$('#form-image').src=src;
      refreshArtwork();
    });
    if(k==='news'||k==='papers')$('[data-act=noimage]',edit).onclick=()=>{delete record.image;staged={};$('#form-image').hidden=true;refreshArtwork();};
    $('[data-act=save]',edit).onclick=()=>{
      if(!form.reportValidity()||occupied||$('[data-act=doi]:disabled',form))return;
      try{
        for(const [key] of fields[k])record[key]=form.elements[key].value.trim();
        if(k==='papers'){
          record.id=original.id||Math.max(0,...data.papers.map(p=>p.id))+1;
          record.topics=new FormData(form).getAll('topics');
          record.doi=stripDoi(record.doi);
          record.corresponding=form.elements.corresponding.checked;
          record.selected=form.elements.selected.checked;
          for(const key of ['imageKind','imageAlt','imageCredit','imageLicense']){
            if(record.image)record[key]=form.elements[key].value.trim();
            else delete record[key];
          }
          if(!record.doi&&!record.link)throw Error('请填写 DOI 或文章链接。');
        }
        if(k==='topics'){
          record.key=original.key||'t-'+crypto.randomUUID();
          if(!record.image)throw Error('请上传一个研究方向配图。');
        }
        const next=structuredClone(data);
        if(k==='profile')next.profile=record;
        else if(creating)next[k].unshift(record);else next[k][i]=record;
        validate(next);
        data=next;Object.assign(media,staged);staged={};edit.close();
        if(creating)active=k;
        changed('修改已保存到草稿。');
      }catch(err){error(edit,err.message);}
    };
  }
  function selectFile(accept,fn){
    const input=document.createElement('input');input.type='file';input.accept=accept;
    input.onchange=async()=>{
      if(!input.files[0]||occupied)return;
      occupied=true;
      try{await fn(input.files[0]);}
      catch(err){if(edit.open)error(edit,err.message);else toast(err.message);}
      finally{occupied=false;}
    };
    input.click();
  }
  function read64(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(Error('无法读取文件。'));r.readAsDataURL(file);});}
  async function photo(file,max,square){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000)throw Error('请选择 15 MB 以内的 JPG、PNG 或 WebP 图片。');
    const img=await createImageBitmap(file);
    const canvas=document.createElement('canvas');
    let w=img.width,ht=img.height;if(square)w=ht=Math.min(w,ht);
    const scale=Math.min(1,max/Math.max(w,ht));
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(ht*scale));
    canvas.getContext('2d').drawImage(img,(img.width-w)/2,(img.height-ht)/2,w,ht,0,0,canvas.width,canvas.height);img.close();
    const target=canvas.toDataURL('image/webp',.91);
    if(!target.startsWith('data:image/webp;'))throw Error('请用新版 Chrome 或 Edge 上传图片。');
    return target;
  }
  function download(blob,name){
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  function preview(){
    const folder=local?location.origin+'/':url;
    const html=build(data).replace(/\b(src|href)="(assets\/[a-z0-9-]+\.(?:webp|svg)|site\.(?:js|css)(?:\?v=[a-z0-9-]+)?|Tong-Yang-CV\.pdf)"/g,(match,prop,path)=>`${prop}="${media[path]||awaiting[path]||(path.endsWith('.webp')?url:folder)+path}"`);
    const view=`<div class="dialog-top"><h2>网站预览</h2><div class="actions">${small('desktop','电脑','desktop')}${small('phone','手机','phone')}${small('close','关闭','close')}</div></div><div class="viewport"><iframe title="网站预览" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe></div>`;
    screen.innerHTML=view;
    $('iframe',screen).srcdoc=html;screen.showModal();
  }
  function identity(res,client){
    connection=client;aligned=res.aligned;sha=res.sha;
    if(!data||!dirty()){base=res.data;data=structuredClone(base);media={};stale=false;}
    else if(!same(res.data,base)||draftRev&&draftRev!==sha)stale=true;
    else base=res.data;
    draftRev=sha;
    updateMessage='';
    paint();
  }
  function signIn(publishing=false){
    if(local){connectLocal().then(()=>{if(publishing&&connection)review();});return;}
    openBox(notice,'连接 GitHub',`<p>仅限站点所有者 <b>yangtong876</b>。授权信息只在当前页面内存中使用，刷新后需要重新授权。</p>
      <ol><li>打开 <a class="link" target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new?name=Tong%20Yang%20site&amp;contents=write&amp;target_name=yangtong876">GitHub 创建访问令牌 ${icon('external')}</a>。</li>
      <li>选择 <b>Only select repositories</b>，仅勾选 <b>yangtong876.github.io</b>。</li>
      <li>将 <b>Contents</b> 设为 <b>Read and write</b>，选择有效期并生成令牌。</li></ol>
      <div class="field"><label for="token">GitHub 细粒度访问令牌</label><input type="password" autocomplete="off" placeholder="github_pat_…" id="token" spellcheck="false"></div>
      <small>令牌仅发送到 GitHub API。请勿将令牌发给他人。使用本机启动程序时无需填写。</small>`,
      button('close','取消')+button('connect','连接账号','lock','btn primary'));
    $('#token').onkeydown=ev=>{if(ev.key==='Enter')$('[data-act=connect]',notice).click();};
    $('[data-act=connect]',notice).onclick=async ev=>{
      const b=ev.currentTarget,t=$('#token').value.trim();$('#token').value='';
      if(!/^github_pat_[A-Za-z0-9_]+$/.test(t))return error(notice,'请使用 GitHub 细粒度访问令牌。');
      try{
        b.disabled=true;const c=AcademicRepo.client(t);identity(await c.load(),c);notice.close();
        if(publishing)review();
      }catch(err){error(notice,correctError(err));}finally{b.disabled=false;}
    };
  }
  const native={load:()=>endpoint('load'),publish:args=>endpoint('publish',args)};
  async function connectLocal(){
    try{identity(await native.load(),native);}
    catch(err){updateMessage='未连接 GitHub。'+correctError(err);if(data)paint();}
  }
  function review(){
    if(stale||!aligned||!dirty()||lock)return;
    AcademicRepo.files(data,media);
    if(!connection)return signIn(true);
    confirmBox('确认发布到个人网站',`<p>以下更改将公开显示在 <b>yangtong876.github.io</b>，并保留在 GitHub 历史中。</p>
      <ul>${changes().map(k=>'<li>'+h(k)+'</li>').join('')}</ul>
      <small>${Object.keys(media).length?'请确认新上传的文件适合公开分享。':''}请检查预览。发布后，GitHub Pages 可能需要几分钟更新。</small>`,'确认发布',async()=>{
      const payload={data,sha,media};
      lock=true;status();
      notice.innerHTML='<div class="dialog-body"><h2>正在提交更改…</h2><p>请保持此页面打开。</p></div>';
      try{
        payload.data={...data,revision:crypto.randomUUID(),copyright:String(new Date().getFullYear())};
        const result=await connection.publish(payload);
        Object.assign(awaiting,payload.media);
        sha=result.sha;draftRev=sha;data=payload.data;base=structuredClone(data);media={};save();
        updateMessage='已提交 '+sha.slice(0,7)+'，等待 GitHub Pages 更新。';
        notice.close();paint();
        checkOnline(sha,build(data),payload.media);
      }catch(err){
        if(err.message.includes('远端已有'))stale=true;
        openBox(notice,'尚未确认发布',`<p>${h(correctError(err))}</p><small>草稿已保留。可先检查发布历史，核对后重试。</small>`,button('close','知道了'));
      }finally{lock=false;status();}
    });
  }
  async function checkOnline(id,expected,uploads){
    const remaining=new Set(Object.keys(uploads));
    const options=()=>({cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
    const digest=async bytes=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)).join(',');
    for(let i=0;i<30&&sha===id;i++){
      await new Promise(r=>setTimeout(r,6000));
      try{
        if(sha!==id)return;
        const html=local?(await endpoint('live',{sha:id})).html:await fetch(url+'?verify='+id,options()).then(r=>r.text());
        if(html.replace(/\r\n/g,'\n').trim()!==expected.trim())continue;
        for(const path of remaining){
          if(sha!==id)return;
          const response=await fetch(url+path+'?verify='+id,options());
          if(!response.ok)continue;
          const bytes=Uint8Array.from(atob(uploads[path].split(',')[1]),c=>c.charCodeAt(0));
          if(await digest(await response.arrayBuffer())===await digest(bytes))remaining.delete(path);
        }
        if(!remaining.size&&sha===id){
          for(const key of Object.keys(awaiting))delete awaiting[key];
          updateMessage='已上线 · '+id.slice(0,7)+'，已核对首页'+(Object.keys(uploads).length?'及所有新上传的文件':'')+'。';status();return;
        }
      }catch{}
    }
    if(sha===id){updateMessage='GitHub 已收到提交，暂未确认'+(remaining.size?'页面及上传文件':'页面')+'全部生效。请稍后查看网站。';status();}
  }

  function restore(other){
    const draft=validate(other.data);
    const pending={};
    for(const item of AcademicRepo.files(draft,other.media||{}))if(item.b64)pending[item.path]=other.media[item.path];
    data=draft;media=pending;draftRev=other.draftRev||'';
    stale=Boolean((sha&&draftRev&&draftRev!==sha)||(other.base&&other.base!==JSON.stringify(base)));
  }
  function reset(){
    confirmBox('重新载入线上内容','<p>会丢弃本机草稿和待上传文件，已发布的网站不受影响。重要修改请先导出。</p>','确认载入',async()=>{
      const remote=connection?await connection.load():{data:await publicData(),sha:'',aligned:true};
      base=remote.data;data=structuredClone(base);sha=remote.sha;draftRev=sha;media={};aligned=remote.aligned;stale=false;
      notice.close();changed('已载入线上版本。');
    },true);
  }
  async function action(b){
    const a=b.dataset.act, row=b.closest('[data-idx]'),k=b.dataset.key||row?.dataset.key||active,i=Number(row?.dataset.idx);
    if(a==='close'){b.closest('dialog').close();return;}
    if(a==='nav')go(k);
    if(a==='profile')openForm('profile');
    if(a==='quick'||a==='new')k==='cv'?go('cv'):openForm(k);
    if(a==='item')openForm(k,i);
    if(a==='graphic'){openForm(k,i);$('#artwork').scrollIntoView({block:'start'});}
    if(a==='doi')await importDoi($('#fields'),b);
    if(a==='phone'||a==='desktop')$('.viewport').classList.toggle('compact',a==='phone');
    if(a==='star'||a==='up'||a==='down'){
      if(a==='star')data.papers[i].selected=!data.papers[i].selected;
      else{const target=i+(a==='up'?-1:1);if(target>=0&&target<data[k].length)data[k].splice(target,0,...data[k].splice(i,1));}
      save();rows();status();
    }
    if(a==='remove'){
      const v=data[k][i];
      if(k==='topics'&&data.topics.length===1)throw Error('至少保留一个研究方向。');
      if(k==='topics'&&data.papers.some(p=>p.topics.includes(v.key)))throw Error('请先解除该方向与论文的关联。');
      confirmBox('从草稿中删除',`<p>${h(title(v))}</p><small>确认发布后，公开网站才会移除此条内容。</small>`,'删除条目',()=>{data[k].splice(i,1);notice.close();changed('已从草稿中删除。');},true);
    }
    if(a==='cvfile')selectFile('application/pdf',async file=>{
      if(file.size>10*1024*1024||!(await file.slice(0,5).text()).startsWith('%PDF-'))throw Error('请选择 10 MB 以内的 PDF。');
      media[data.cv]=await read64(file);changed('简历已加入草稿，发布前请核对内容。');
    });
    if(a==='viewcv'){
      if(media[data.cv])download(new Blob([Uint8Array.from(atob(media[data.cv].split(',')[1]),c=>c.charCodeAt(0))],{type:'application/pdf'}),data.cv);
      else window.open(url+data.cv,'_blank','noopener');
    }
    if(a==='portrait')selectFile('image/jpeg,image/png,image/webp',async file=>{
      const src=await photo(file,1000,true);
      data.profile.portrait=imagePath('portrait');media[data.profile.portrait]=src;
      changed('新头像已加入草稿，点击「发布更改」后更新首页。');
    });
    if(a==='reload'||a==='discard')reset();
    if(a==='export')download(new Blob([JSON.stringify(snapshot())],{type:'application/json'}),'Tong-Yang-draft.json');
    if(a==='import')selectFile('.json',async file=>{
      if(file.size>27000000)throw Error('草稿文件过大。');
      const next=JSON.parse(await file.text());
      confirmBox('导入已备份的草稿','<p>导入会替换当前草稿。请仅使用自己导出的文件。</p>','导入',()=>{restore(next);notice.close();changed('草稿已导入。');});
    });
  }
  function setup(){
    $('#preview').innerHTML=icon('eye')+'预览';$('#publish').innerHTML=icon('send')+'发布更改';
    $('#toggle').innerHTML=icon('menu');$('#public').innerHTML=icon('external')+'访问网站';
    $('#preview').onclick=()=>{try{preview();}catch(err){toast(err.message);}};
    $('#publish').onclick=()=>{try{review();}catch(err){toast(err.message);}};
    $('#account').onclick=()=>{
      if(!connection){signIn();return;}
      confirmBox('已连接 GitHub','<p>当前管理员为 yangtong876。退出后会断开此页面的登录，已保存的本机草稿仍会保留。</p>','退出后台',()=>{
        connection=null;notice.close();
        if(local){sessionStorage.removeItem(apiKey);gate='';document.body.innerHTML='<main><div id="wrap"><h1>已退出后台</h1><p>请双击启动程序重新打开。</p></div></main>';}
        else{paint();toast('已退出。');}
      });
    };
    $('#toggle').onclick=()=>document.body.classList.toggle('drawer');
    $('#veil').onclick=()=>document.body.classList.remove('drawer');
    notice.oncancel=ev=>{if(lock)ev.preventDefault();};
    document.addEventListener('click',ev=>{
      const b=ev.target.closest('button[data-act]');if(!b||lock)return;
      action(b).catch(err=>{if(edit.open)error(edit,correctError(err));else toast(correctError(err));});
    });
    window.addEventListener('beforeunload',ev=>{if(lock||dirty()&&!saved||edit.open){ev.preventDefault();ev.returnValue='';}});
  }
  async function publicData(){
    const r=await fetch('./content.json',{cache:'no-store',credentials:'omit'});
    if(!r.ok)throw Error('无法读取站点数据。请检查网络后刷新。');
    return validate(await r.json());
  }
  try{
    const draft=await storage().catch(()=>{saved=false;return null;});
    if(local&&gate)await connectLocal();
    if(!data){base=await publicData();data=structuredClone(base);}
    if(draft)try{restore(draft);}catch{updateMessage='未能恢复旧草稿，已加载当前站点数据。';}
    setup();paint();
  }catch(err){$('#page').textContent=correctError(err);}
})();
