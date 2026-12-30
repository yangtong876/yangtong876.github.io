'use strict';
(() => {
  const {icons:I,shell}=globalThis.SiteLayout, url='https://yangtong876.github.io/';
  const e=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  function safeLink(value){
    try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname ? u.href:'';}catch{return '';}
  }
  const link=(href,text,c='')=>safeLink(href)?`<a href="${e(safeLink(href))}" target="_blank" rel="noopener" class="${c}">${text}</a>`:text;
  const details=(label,body)=>body?`<details><summary>${label}${I.plus}</summary>${body}</details>`:'';
  const br=v=>e(v).replace(/\n/g,'<br>');
  const lists={topics:'研究方向',papers:'论文',talks:'教学与报告',conferences:'会议',news:'新闻',positions:'教育与任职',awards:'荣誉',service:'学术服务'};
  const required={topics:['key','name','label','brief','one'],papers:['authors','year','journal','title'],talks:['date','place','title','kind'],conferences:['date','place','title','kind'],news:['date','title'],positions:['date','role','place'],awards:['date','title'],service:['date','title']};
  function validate(d){
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const p=d.profile;
    check(d.schema===1 && p,'后台版本已更新，请刷新后重试。');
    check(['name','position','school','email','bio'].every(k=>p[k]?.trim()),'请补齐姓名、职位、单位、简介和邮箱。');
    check(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(p.email),'请检查邮箱地址。');
    for(const k of ['orcid','rg','scholar','linkedin'])check(!p[k]||safeLink(p[k]),'学术主页链接需要完整的网址。');
    const photo=/^assets\/[a-z0-9-]+\.webp$/;
    check(photo.test(p.portrait)&&d.cv==='Tong-Yang-CV.pdf','请重新选择头像或 CV。');
    for(const k of Object.keys(lists)){
      check(Array.isArray(d[k]),'缺少'+lists[k]);
      d[k].forEach((v,i)=>{
        const loc=lists[k]+'第 '+(i+1)+' 条';
        check(required[k].every(field=>String(v[field]??'').trim()),loc+'缺少必填信息。');
        if(v.link)check(safeLink(v.link),loc+'的网址格式有误。');
        if(v.image)check(photo.test(v.image),loc+'图片路径无效。');
        if(k==='topics')check(/^[a-z0-9-]+$/.test(v.key)&&photo.test(v.image),loc+'配图无效。');
        if(k==='papers'){
          if(v.image)check(['abstract','figure','diagram'].includes(v.imageKind),loc+'需要选择配图类型。');
          check(/^(19|20|21)\d\d$/.test(v.year),loc+'需要四位年份。');
          check(!v.doi||/^10\.\d{4,9}\/[^\s<>"]+$/i.test(v.doi),loc+'的 DOI 格式有误。');
          check(Number.isSafeInteger(v.id)&&v.id>0&&v.topics.every(t=>d.topics.some(a=>a.key===t)),loc+'的研究方向错误。');
        }
      });
    }
    check(d.topics.length,'至少保留一个研究方向。');
    const unique=a=>new Set(a).size===a.length;
    check(unique(d.topics.map(t=>t.key))&&unique(d.papers.map(t=>t.id)),'编号重复，请检查新增条目。');
    check(unique(d.papers.filter(t=>t.doi).map(t=>t.doi.toLowerCase())),'此 DOI 已在论文库中，请勿重复添加。');
    return d;
  }
  function references(p){
    const authors=p.authors.split(/[,;\n，；]+/).map(s=>s.trim()).filter(Boolean);
    const parts=authors.map(s=>{let a=s.split(/\s+/),last=a.pop();return {last,first:a.join(' '),initials:a.map(x=>x.split('-').map(t=>t[0]+'.').join('-')).join(' ')};});
    const doi=p.doi?'https://doi.org/'+p.doi:p.link||'';
    const issue=(p.volume||'')+(p.issue?'('+p.issue+')':'');
    const citation=parts.map(a=>[a.last,a.initials].filter(Boolean).join(', ')).join(', ')+' ('+p.year+'). '+p.title+'. '+[p.journal,issue,p.pages].filter(Boolean).join(', ')+'.'+(doi?' '+doi:'');
    const fields={author:parts.map(a=>[a.last,a.first].filter(Boolean).join(', ')).join(' and '),title:p.title,journal:p.journal,year:p.year,volume:p.volume,number:p.issue,pages:(p.pages||'').replace(/[–—]/g,'--').replace(/(\d)-(\d)/g,'$1--$2'),doi:p.doi,url:p.doi?'':p.link};
    const key=(parts[0]?.last||'Paper').replace(/[^a-z0-9]/gi,'')+p.year+p.title.split(' ')[0].replace(/[^a-z0-9]/gi,'');
    const bib='@article{'+key+',\n'+Object.entries(fields).filter(([,v])=>v).map(([k,v])=>{
      const text=String(v).replace(/[{}\\]/g,'').replace(/[&%#]/g,'\\$&');
      return '  '+k+' = {'+(k==='title'?'{'+text+'}':text)+'}';
    }).join(',\n')+'\n}';
    return {authors,citation,bib,doi,issue};
  }
  function paper(p,person){
    const {authors,citation,bib,doi,issue}=references(p);
    const kind={abstract:'Graphical abstract',figure:'Article figure',diagram:'Website illustration'}[p.imageKind];
    const graphic=p.image?`<a class="paper-graphic" href="${e(p.image)}" target="_blank" rel="noopener" aria-label="Enlarge ${e(kind.toLowerCase())} for ${e(p.title)}" data-kind="${kind}" data-credit="${e(p.imageCredit)}" data-license="${e(p.imageLicense)}">
          <img src="${e(p.image)}" loading="lazy" decoding="async" alt="${e(p.imageAlt||kind+' for '+p.title)}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5M7 10h6m-3-3v6"/></svg>
        </a>`:'';
    const auth=authors.map(a=>a===person?'<strong>'+e(a)+'</strong>':e(a)).join(', ')+(p.corresponding?' <span class="role">Corresponding author</span>':'');
    return `<article id="paper-${e(p.id)}" class="paper" data-topics="${e(p.topics.join(' '))}" data-year="${e(p.year)}"${p.selected?' data-selected':''}>
        ${graphic}<div class="paper-body">
          <p class="journal"><span class="year">${e(p.year)}</span><i>${e(p.journal)}</i> ${e([issue,p.pages].filter(Boolean).join(', '))}</p>
          <h3>${link(doi,e(p.title)+(doi?' '+I.external:''))}</h3>
          <p class="authors">${auth}</p>
        </div>
        <button class="cite enhanced" aria-haspopup="dialog" aria-label="Cite ${e(p.title)}">${I.cite}Cite</button>
        <template class="formats"><pre>${e(citation)}</pre><pre>${e(bib)}</pre></template>
      </article>`;
  }
  function card(t){
    const key=e(t.key),img=e(t.image);
    return `<article class="topic">
        <div class="cover"><img src="${img}" alt="" width="1254" height="412"></div>
        <div class="topic-body"><h3><a href="#publications" data-topic="${key}" aria-haspopup="dialog">${e(t.name)} ${I.external}</a></h3>
        <p>${e(t.brief)}</p></div>
        <template id="detail-${key}"><img src="${img}" alt=""><div class="dialog-body"><h2 id="dialog-title">${e(t.name)}</h2>
          <p>${br(t.one)}</p>${t.two?'<p>'+br(t.two)+'</p>':''}
          <button class="button" data-find="${key}">View related papers ${I.arrow}</button></div></template>
      </article>`;
  }
  function talk(v){
    return `<article class="event"><span class="date">${e(v.date)}</span><div><p class="event-meta">${e(v.kind)} <span>·</span> ${e(v.place)}</p><h3>${e(v.title)}</h3></div>${v.link?link(v.link,I.play+'Recording','recording'):''}</article>`;
  }
  const items=rows=>rows.length?'<ul class="mini-list">'+rows.map(v=>`<li><span class="date">${e(v.date)}</span><div><b>${e(v.title)}</b><small>${e(v.info)}</small></div></li>`).join('')+'</ul>':'';
  function build(d){
    validate(d);
    const p=d.profile, full=[p.name,p.degree].filter(Boolean).join(', '), heading=e(full+(p.field?' | '+p.field:''));
    const desc=e([p.name,p.position,p.school].join(' · ')+'. '+p.bio);
    const contacts=[['scholar','Google Scholar'],['orcid','ORCID'],['rg','ResearchGate'],['linkedin','LinkedIn']].filter(([k])=>p[k]);
    const social=contacts.map(([k,label])=>link(p[k],I[k==='linkedin'?'in':k]+label)).join(' ');
    const meta={'@context':'https://schema.org','@type':'Person',name:p.name,honorificSuffix:p.degree,url,image:url+p.portrait,email:p.email,jobTitle:p.position,affiliation:{'@type':'Organization',name:p.school},sameAs:contacts.map(([k])=>p[k]),knowsAbout:d.topics.map(t=>t.name)};
    const head=`
  <title>${heading}</title>
  <meta name="description" content="${desc}">
  <meta name="theme-color" content="#ffffff">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${heading}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="profile">
  <meta property="og:image" content="${url}${e(p.portrait)}">
  <meta property="og:image:alt" content="Portrait of ${e(p.name)}">
  <link rel="icon" href="assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="site.css?v=graphics1">${d.revision?'\n  <meta name="site-revision" content="'+e(d.revision)+'">':''}
  <script type="application/ld+json">${JSON.stringify(meta,null,2).replaceAll('<','\\u003c')}</script>
  `;
    const event=v=>`<article class="event"><span class="date">${e(v.date)}</span><div><h3>${link(v.link,e(v.title)+(v.link?' '+I.external:''))}</h3>${v.info?'<p class="event-meta">'+br(v.info)+'</p>':''}${v.image?'<img class="news-photo" src="'+e(v.image)+'" alt="">':''}</div></article>`;
    const content={
      head,brand:` aria-label="${e(p.name)}, home"><img src="assets/mark.svg" alt="" width="44" height="40">${e(p.name)}`,cv:e(d.cv),
      intro:`
          <h1 id="intro">${e(p.name)}<span>${p.degree?', '+e(p.degree):''}</span></h1>
          <p class="position">${e(p.position)}</p>
          <p class="school">${e(p.school)}</p>
          <p class="bio">${br(p.bio)}</p>
          <div class="social"><a href="mailto:${e(p.email)}">${I.mail}Email</a>${social}</div>
        </div>
        <div class="portrait"><img alt="${e(p.name)}" src="${e(p.portrait)}" width="960" height="960" fetchpriority="high"></div>`,
      topics:d.topics.map(card).join('\n'),
      news:d.news.length?`<section id="news" class="section wrap"><h2>News</h2>${d.news.slice(0,4).map(event).join('')}${details('Earlier news',d.news.slice(4).map(event).join(''))}</section>`:'',
      scholar:p.scholar?link(p.scholar,'Google Scholar '+I.external,'text-link'):'',
      total:d.papers.length,options:d.topics.map(t=>`<option value="${e(t.key)}">${e(t.label)}</option>`).join(''),
      years:[...new Set(d.papers.map(v=>v.year))].sort().reverse().map(y=>`<option>${e(y)}</option>`).join(''),
      papers:d.papers.map(v=>paper(v,p.name)).join('\n'),
      talks:d.talks.slice(0,5).map(talk).join('\n')+details('Earlier lectures and seminars',d.talks.slice(5).map(talk).join(''))+details('More conference presentations',d.conferences.map(talk).join(''))+details('Graduate mentoring',p.mentoring?'<p class="mentoring">'+br(p.mentoring)+'</p>':''),
      positions:d.positions.map(v=>`<li><span class="date">${e(v.date)}</span><h4>${e(v.place)}</h4><p>${e(v.role)}</p><small>${br(v.info)}</small></li>`).join('\n'),
      awards:items(d.awards.slice(0,5))+details('Earlier awards',items(d.awards.slice(5)))+details('Editorial and professional service',items(d.service)),
      contact:`<a class="address" href="mailto:${e(p.email)}">${e(p.email)} ${I.external}</a>`,
      department:[p.department,p.school,p.location].filter(Boolean).map(e).join('<br>'),social,copyright:'© '+e(d.copyright||'2026')+' '+e(p.name)
    };
    return shell.replace('src="site.js"','src="site.js?v=graphics1"').replace(/\{\{([a-z]+)\}\}/g,(_,k)=>content[k]).replace(/[ \t]+$/gm,'');
  }
  globalThis.SiteBuilder={url,build,validate,escape:e,lists,required,safeLink,references};
})();
