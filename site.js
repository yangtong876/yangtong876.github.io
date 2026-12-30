'use strict';
(() => {
  const $ = (s, scope = document) => scope.querySelector(s);
  const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
  const nav = $('#nav'), menu = $('.menu'), modal = $('#modal'), content = $('#modal-content');
  const legacy = {
    'about-me': 'about', '-news': $('#news') ? 'news' : 'talks', '-publications': 'publications',
    '-honors-and-awards': 'background', '-educations': 'background',
    '-invited-talks-and-lectures': 'talks', '-conference-presentations': 'talks'
  };
  const links = $$('a', nav);
  const sections = links.map(a => $(a.hash));
  function menuOpen(value) {
    menu.setAttribute('aria-expanded', value);
    menu.setAttribute('aria-label', value ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', value);
  }
  menu.onclick = () => menuOpen(!nav.classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menuOpen(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('header')) menuOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menuOpen(false); menu.focus();
    }
  });
  matchMedia('(max-width:1000px)').addEventListener('change', () => menuOpen(false));
  function highlight() {
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    let active = 0;
    sections.forEach((s,i) => {
      if (s.getBoundingClientRect().top <= innerHeight * .27 + 15) active = i;
    });
    if (bottom) active = sections.length - 1;
    links.forEach((a,i) => {
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('resize', highlight);
  const search = $('#query'), topic = $('#topic'), year = $('#year');
  const papers = $$('.paper'), modes = $$('[data-mode]');
  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‐‑–—-]/g,' ');
  const index = papers.map(p => fold(p.textContent + ' ' + $('template', p).content.firstChild.textContent));
  let selected = papers.some(p=>p.hasAttribute('data-selected'));
  if (!selected) modes[0].hidden = true;
  function render() {
    const words = fold(search.value).trim().split(/\s+/);
    let count = 0;
    papers.forEach((p,i) => {
      const match = (!selected || p.hasAttribute('data-selected')) &&
        (!topic.value || p.dataset.topics.split(' ').includes(topic.value)) &&
        (!year.value || p.dataset.year === year.value) && words.every(word => index[i].includes(word));
      p.hidden = !match;
      if (match) count++;
    });
    modes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.mode === 'selected') === selected));
    $('#clear').hidden = !topic.value && !year.value && !search.value;
    $('#count').textContent = count ? count + (selected ? ' selected' : '') + (count === 1 ? ' publication' : ' publications') : 'No matching papers. Try a different term or year.';
    $('#show-all').hidden = !selected;
  }
  function reset(onlySelected, area = '') {
    search.value = year.value = '';
    topic.value = area; selected = onlySelected; render();
  }
  function goToPapers() {
    if (location.hash !== '#publications') location.hash = 'publications';
    else $('#publications').scrollIntoView();
    modes[1].focus({preventScroll:true});
  }
  modes.forEach(b => b.onclick = () => reset(b.dataset.mode === 'selected'));
  $('#clear').onclick = () => { reset(false); search.focus(); };
  $('#show-all').onclick = () => { reset(false); goToPapers(); };
  [year, topic, search].forEach(input => input.addEventListener('input', () => {selected = false; render();}));
  function activateAnchor() {
    const hash = location.hash.slice(1);
    const target = Object.hasOwn(legacy, hash) ? legacy[hash] : '';
    if (target) {
      history.replaceState(null, '', '#' + target);
      document.getElementById(target).scrollIntoView({behavior:'instant'});
    }
    if (/^paper-\d+$/.test(hash) && document.getElementById(hash)) {
      reset(false); document.getElementById(hash).scrollIntoView({behavior:'instant'});
    }
    highlight();
  }
  window.addEventListener('hashchange', activateAnchor);
  function show(template) {
    content.replaceChildren(template.content.cloneNode(true));
    modal.showModal();
    modal.scrollTop = 0;
  }
  $('#dismiss').onclick = () => modal.close();
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close();
  });
  modal.onclose = () => {
    modal.onkeydown = null;
    content.replaceChildren();
  };
  $$('.paper-graphic').forEach(link => link.onclick = event => {
    if (!modal.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const gallery = $$('.paper:not([hidden]) .paper-graphic');
    let position = gallery.indexOf(link);
    const view = document.createElement('div');
    view.className = 'graphic-view';
    view.innerHTML = `<div class="graphic-top"><strong></strong><div>
      <button aria-label="Previous image">←</button><span></span><button aria-label="Next image">→</button>
      </div></div><div aria-live="polite">
      <a class="full-image" target="_blank" rel="noopener" title="Open full-size image"><img alt=""></a>
      <h2 id="dialog-title"></h2><p></p></div>`;
    const [previous,next] = $$('button',view);
    $('.graphic-top div',view).hidden = gallery.length < 2;
    function change(step) {
      position = (position + step + gallery.length) % gallery.length;
      const current = gallery[position], paper = current.closest('.paper');
      const {kind,credit,license} = current.dataset;
      $('strong',view).textContent = kind;
      $('span',view).textContent = (position+1) + ' / ' + gallery.length;
      const original = $('img',current);
      $('.full-image',view).href = $('img',view).src = original.src;
      $('img',view).alt = original.alt;
      $('h2',view).replaceChildren(...Array.from($('h3',paper).childNodes, n=>n.cloneNode(true)));
      const info = $('p',view);
      info.textContent = credit || $('.journal',paper).innerText;
      if (license === 'CC BY 4.0') {
        const a = document.createElement('a');
        a.href = 'https://creativecommons.org/licenses/by/4.0/';
        a.target = '_blank';a.rel = 'noopener';a.textContent = license;
        info.append(' · ',a);
      }
      modal.scrollTop = 0;
    }
    previous.onclick = () => change(-1);
    next.onclick = () => change(1);
    modal.onkeydown = ev => {
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault(); change(ev.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    content.replaceChildren(view);change(0);modal.showModal();
  });
  $$('[data-topic]').forEach(link => link.onclick = e => {
    if (!modal.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const area = link.dataset.topic;
    show($('#detail-' + area));
    $('[data-find]', content).onclick = () => {modal.close(); reset(false, area); goToPapers();};
  });
  async function copy(text, status, field) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch {
      const range = document.createRange();
      if (field instanceof HTMLTextAreaElement) {field.focus();field.select();}
      else {
        range.selectNodeContents(field);
        getSelection().removeAllRanges();getSelection().addRange(range);
      }
      try {ok = document.execCommand('copy');} catch {}
      if (ok) getSelection().removeAllRanges();
    }
    status.textContent = ok ? 'Copied to clipboard' : 'Text selected. Use your device’s Copy command.';
    setTimeout(() => {status.textContent = '';}, 4000);
  }
  $('#copy-email').onclick = () => copy($('.address').textContent.trim(), $('footer .copy-status'), $('.address'));
  $$('.cite').forEach(button => button.onclick = () => {
    const paper = button.closest('.paper');
    const texts = $$('pre', $('.formats',paper).content).map(t => t.textContent);
    show($('#citation'));
    const field = $('textarea',content), status = $('.copy-status',content), formatButtons = $$('[data-format]',content);
    function format(n) {
      formatButtons.forEach((b,i) => b.setAttribute('aria-pressed', n === i));
      field.value = texts[n];field.scrollTop = 0;
      status.textContent = '';
    }
    formatButtons.forEach((b,i) => b.onclick = () => format(i));
    $('#copy').onclick = () => copy(field.value, status, field);
    $('#bibfile').href = 'data:application/x-bibtex;charset=utf-8,' + encodeURIComponent(texts[1]);
    $('#bibfile').download = texts[1].split('{')[1].split(',')[0] + '.bib';
    format(0);
  });
  document.body.classList.add('js');
  render();activateAnchor();
})();

// Lightweight illustration of fibers dispersing in water. The flow follows the pointer.
(() => {
  const canvas = document.getElementById('current'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const hero = canvas.parentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, mobile, seed, x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  function rand() {seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;return seed / 4294967296;}
  function dot(a,b,r,color) {
    ctx.fillStyle = color;ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill();
  }
  function draw() {
    seed = 20472;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    const box = hero.querySelector('.portrait').getBoundingClientRect();
    const cx = box.left + box.width / 2, cy = box.top - hero.getBoundingClientRect().top + box.height / 2;
    const ratio = mobile ? Math.max(w/840,.51) : Math.max(.76,Math.min(1.6,w/1440));
    ctx.translate(cx,cy);
    ctx.scale(ratio,mobile ? box.width/350 : h/534);
    const left = -cx / ratio, right = (w-cx) / ratio;
    const flow = ctx.createLinearGradient(left,0,right,0);
    const tint = mobile ? [0,.17,.5,.82,1] : [0,.33,.48,.71,1];
    ['#5798de08','#5899d925','#478cda9c','#146dc8e6','#217bdfee'].forEach((color,i) => flow.addColorStop(tint[i],color));
    ctx.lineWidth = .8;
    ctx.strokeStyle = flow;
    // Three superimposed families of smooth curves.
    for(let band=0;band<3;band++){
      const n = [59,33,27][band];
      for(let i=0;i<n;i++){
        const t = i/(n-1), k = Math.sin(t*3.14);
        ctx.globalAlpha = [.34,.24,.18][band] * (.48 + rand()*.63);
        ctx.beginPath();
        ctx.moveTo(left-200,192 + t*84);
        ctx.bezierCurveTo(-730, 142+t*70, -605, 330-33*t, -414, 173+76*t-9*k);
        if(band===0){
          ctx.bezierCurveTo(-255,42+170*t+y,-150,168+97*t,37,124+49*t+y);
          ctx.bezierCurveTo(178+x,88-10*t,249+x,-121+192*t+y,423,-71+134*t-40*k+y);
          ctx.bezierCurveTo(580, -33+98*t, 649,173*t-24, Math.max(right+100,850), 32+78*t);
        } else if(band===1){
          ctx.bezierCurveTo(-191,44+t*56+y,-182,241+t*108,70,188-22*t+y);
          ctx.bezierCurveTo(249+x,145-53*t+y,321+x,-23-65*t,Math.max(right+100,660),-170+315*t-62*k+y);
        } else {
          ctx.bezierCurveTo(-210,21-121*t,-63,41+268*t+y,100,110+92*t);
          ctx.bezierCurveTo(308+x,199-24*t,413,-51+154*t+y,Math.max(right+100,700),-140+175*t);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Airy clusters and fine particles, deterministic at every screen size.
    for(let i=0;i<1690;i++){
      const a = rand()*1120-547, s = Math.min(1,Math.max(0,(a+533)/350));
      const b = 100 - Math.sin(a/210)*62 - a*.13 + (rand()+rand()+rand()-1.5)*(i%3?132:318);
      const size = .38+Math.pow(rand(),5)*2.55;
      dot(a+x*(size/4),b+y*(size/4),size,'rgba(45,129,214,'+s*(.08+rand()*.44)+')');
    }
    const chains=[
      [[-345,-123],[-306,-92],[-311,-44],[-265,-19],[-223,-42],[-219,-91],[-263,-118],[-306,-92]],
      [[-265,-19],[-265,25],[-219,53],[-211,111]],
      [[176,-164],[222,-141],[266,-171],[312,-146],[310,-96],[266,-69],[222,-95],[222,-141]],
      [[310,-96],[355,-72],[405,-93],[447,-67]],
      [[266,-69],[266,-16],[218,8]],[[168,130],[218,166],[268,144],[311,177],[308,222]]
    ];
    ctx.translate(6+x*.55,y*.55);
    for(const chain of chains){
      ctx.lineWidth=1.25;ctx.strokeStyle='#4997d844';ctx.beginPath();
      for(const [a,b] of chain)ctx.lineTo(a,b);
      ctx.stroke();
      for(const [a,b] of chain){
        const size = 2.2+rand()*4.6;
        dot(a,b,size+2,'#ffffff55');dot(a,b,size,'#549bde73');
      }
    }
    ctx.restore();
  }
  function resize(){
    w = hero.clientWidth;h = hero.clientHeight;mobile = w<=730;
    const d = Math.min(devicePixelRatio || 1,2);
    canvas.width = w*d;canvas.height = h*d;ctx.setTransform(d,0,0,d,0,0);draw();
  }
  function tick(){
    raf=0;x+=(tx-x)*.13;y+=(ty-y)*.13;draw();
    if (Math.abs(tx-x)+Math.abs(ty-y)>.35) raf=requestAnimationFrame(tick);
  }
  function move(a,b) {
    if (reduce.matches || mobile) return;
    tx=a;ty=b;if (!raf) raf=requestAnimationFrame(tick);
  }
  hero.addEventListener('pointermove',e => move(34*(e.clientX/w-.5),29*((e.clientY-hero.getBoundingClientRect().top)/h-.5)),{passive:true});
  hero.addEventListener('pointerleave',()=>move(0,0));
  new ResizeObserver(resize).observe(hero);
  resize();
})();
