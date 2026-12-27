/* OLIVE 動きのある図（2026.12 キックオフ資料に合わせて追加）
   ・数字のカウントアップ　・人口マップ（年スライダー）　・活動の広がりマップ
   ・タブ切り替え　・あゆみの横スクロール　・キックオフまでの日数
   地図は okayama-map.js の OKAYAMA_MAP を使います。 */
(function(){
  'use strict';
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, parent){ var e = document.createElementNS(NS, tag); for(var k in attrs) e.setAttribute(k, attrs[k]); if(parent) parent.appendChild(e); return e; }
  function fmt(n){ return Math.round(n).toLocaleString('ja-JP'); }

  /* 画面に入ったら1回だけ呼ぶ */
  function onSeen(node, fn, margin){
    if(!node) return;
    if(!('IntersectionObserver' in window)){ fn(); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ io.disconnect(); fn(); } }); }, { rootMargin: margin || '0px 0px -12% 0px' });
    io.observe(node);
  }
  /* 画面に入っているあいだだけ true */
  function watch(node, fn){
    if(!node || !('IntersectionObserver' in window)){ fn(true); return; }
    new IntersectionObserver(function(es){ es.forEach(function(e){ fn(e.isIntersecting); }); }, { threshold: 0.25 }).observe(node);
  }

  /* ---------- 1. 数字のカウントアップ ---------- */
  $$('[data-count]').forEach(function(n){
    var to = parseFloat(n.getAttribute('data-count')), dec = parseInt(n.getAttribute('data-dec') || '0', 10);
    function put(v){ n.textContent = dec ? v.toFixed(dec) : fmt(v); }
    if(REDUCE || isNaN(to)){ return; }
    put(0);
    onSeen(n, function(){
      var t0 = null, dur = 1100;
      function step(t){ if(t0 === null) t0 = t; var u = Math.min(1, (t - t0) / dur); put(to * (1 - Math.pow(1 - u, 3))); if(u < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  });

  /* ---------- 2. 画面に入ったら .lv-in .go を付ける（グラフが伸びる） ---------- */
  $$('.lv').forEach(function(n){ if(REDUCE){ n.classList.add('lv-in', 'go'); return; } onSeen(n, function(){ n.classList.add('lv-in', 'go'); }); });

  /* ---------- 3. タブ（data-auto="ミリ秒" で自動送り。操作したら止まる） ---------- */
  $$('[data-tabs]').forEach(function(box){
    var btns = $$('[data-tab]', box).filter(function(b){ return b.closest('[data-tabs]') === box; });
    var pans = $$('[data-panel]', box).filter(function(p){ return p.closest('[data-tabs]') === box; });
    var seen = REDUCE, cur = null, auto = REDUCE ? 0 : parseInt(box.getAttribute('data-auto') || '0', 10), timer = null, vis = false;
    function play(p){ p.classList.remove('lv-play', 'go'); void p.offsetWidth; p.classList.add('lv-play', 'go'); }
    function show(id, focus){
      cur = id; box.setAttribute('data-now', id);
      btns.forEach(function(b){ var on = b.getAttribute('data-tab') === id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if(on && focus) b.focus(); });
      pans.forEach(function(p){ var on = p.getAttribute('data-panel') === id; p.hidden = !on; if(on && seen) play(p); });
    }
    function next(){ var i = 0; btns.forEach(function(b, k){ if(b.getAttribute('data-tab') === cur) i = k; }); show(btns[(i + 1) % btns.length].getAttribute('data-tab')); }
    function tick(){ clearTimeout(timer); if(auto && vis) timer = setTimeout(function(){ next(); tick(); }, auto); }
    function stop(){ auto = 0; clearTimeout(timer); }
    btns.forEach(function(b, i){
      b.addEventListener('click', function(){ stop(); show(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function(ev){
        var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if(!d) return;
        ev.preventDefault(); stop(); show(btns[(i + d + btns.length) % btns.length].getAttribute('data-tab'), true);
      });
    });
    if(!btns[0]) return;
    show((btns.filter(function(b){ return b.getAttribute('aria-selected') === 'true'; })[0] || btns[0]).getAttribute('data-tab'));
    onSeen(box, function(){ seen = true; pans.forEach(function(p){ if(!p.hidden) play(p); }); });
    if(auto) watch(box, function(v){ vis = v; tick(); });
  });

  /* ---------- 4. キックオフまでの日数 ---------- */
  $$('[data-countdown]').forEach(function(n){
    var p = n.getAttribute('data-countdown').split('-');
    var target = new Date(+p[0], +p[1] - 1, +p[2]), now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var d = Math.round((target - today) / 86400000);
    n.textContent = d > 0 ? 'まで あと' + d + '日' : d === 0 ? '本日開催' : 'を開催しました';
  });

  /* ---------- 5. あゆみ（横スクロール） ---------- */
  $$('.tl').forEach(function(box){
    var track = $('.tl-track', box); if(!track) return;
    var items = $$('.tl-item', track), now = new Date(), next = null;
    items.forEach(function(it){
      var d = new Date(it.getAttribute('data-date') + 'T23:59:59');
      if(d < now) it.classList.add('is-done'); else if(!next){ next = it; it.classList.add('is-next'); }
    });
    function go(dir){ track.scrollBy({ left: dir * Math.max(240, track.clientWidth * 0.7), behavior: REDUCE ? 'auto' : 'smooth' }); }
    var pv = $('.tl-prev', box), nx = $('.tl-next', box);
    if(pv) pv.addEventListener('click', function(){ go(-1); });
    if(nx) nx.addEventListener('click', function(){ go(1); });
    function edges(){ if(pv) pv.disabled = track.scrollLeft < 4; if(nx) nx.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4; }
    track.addEventListener('scroll', edges, { passive: true }); edges();
    onSeen(box, function(){
      box.classList.add('lv-in');
      var focus = next || items[items.length - 1];
      if(focus){ var x = focus.offsetLeft - track.clientWidth / 2 + focus.offsetWidth / 2; setTimeout(function(){ track.scrollTo({ left: Math.max(0, x), behavior: REDUCE ? 'auto' : 'smooth' }); }, REDUCE ? 0 : 900); }
    });
  });

  var MAP = window.OKAYAMA_MAP;
  function drawMuni(svg, cls){
    var g = el('g', { 'class': cls || 'mu' }, svg), by = {};
    MAP.muni.forEach(function(m){ by[m.name] = { m: m, path: el('path', { d: m.d, 'data-name': m.name }, g) }; });
    return by;
  }

  /* ---------- 6. 人口マップ ---------- */
  (function(){
    var box = $('#popMap'); if(!box || !MAP) return;
    /* [2026（2025年国勢調査と2030年推計から概算）, 2030, 2040]  出典：国立社会保障・人口問題研究所（2023年） */
    var PD = {"岡山市":[707625,708576,680702],"倉敷市":[461395,459581,436212],"津山市":[91989,89772,80366],"玉野市":[51000,47362,39215],"笠岡市":[40723,38729,31762],"井原市":[34889,33205,28246],"総社市":[68531,67729,65056],"高梁市":[24912,22377,17937],"新見市":[24459,22850,18488],"備前市":[28175,26316,21085],"瀬戸内市":[34363,33200,29991],"赤磐市":[40764,40250,37265],"真庭市":[37884,35658,29821],"美作市":[22853,21839,18234],"浅口市":[30133,29199,25404],"和気町":[12226,11794,9991],"早島町":[12475,12095,11644],"里庄町":[10428,10442,9803],"矢掛町":[12234,11804,10304],"新庄村":[710,693,604],"鏡野町":[11052,10774,9569],"勝央町":[10335,10243,9577],"奈義町":[5056,4930,4285],"西粟倉村":[1243,1238,1132],"久米南町":[3984,3758,3111],"美咲町":[11425,10834,8936],"吉備中央町":[9749,9160,7620]};
    function popAt(n, y){ var p = PD[n]; return y < 2030 ? p[0] + (p[1] - p[0]) * (y - 2026) / 4 : p[1] + (p[2] - p[1]) * (y - 2030) / 10; }
    var names = Object.keys(PD), base = 0; names.forEach(function(n){ base += PD[n][0]; });
    var svg = $('svg', box), by = drawMuni(svg, 'pm-mu');
    var range = $('#popYear'), play = $('#popPlay'), yOut = $('#popYearOut'), tot = $('#popTotal'), dif = $('#popDiff');
    var rName = $('#popName'), rNow = $('#popNow'), rBase = $('#popBase'), rPct = $('#popPct'), rank = $('#popRank');
    var sel = null, year = 2026, timer = null;
    function col(p){ /* p: 0〜-0.3 の減少率 → 淡いオリーブから橙へ */
      var u = Math.max(0, Math.min(1, -p / 0.28)), a = [226,236,205], b = [196,92,38];
      return 'rgb(' + a.map(function(v, i){ return Math.round(v + (b[i] - v) * u); }).join(',') + ')';
    }
    function draw(){
      var sum = 0, rows = [];
      names.forEach(function(n){
        var v = popAt(n, year), p = v / PD[n][0] - 1; sum += v; rows.push([n, p]);
        if(by[n]) by[n].path.style.fill = col(p);
      });
      yOut.textContent = Math.round(year);
      tot.textContent = (sum / 10000).toFixed(1);
      var d = sum - base;
      dif.textContent = Math.round(year) === 2026 ? '2026年を基準に表示' : '2026年から ' + (d / 10000).toFixed(1).replace('-', '−') + '万人（' + (d / base * 100).toFixed(1).replace('-', '−') + '％）';
      var n = sel;
      if(n){
        var v = popAt(n, year);
        rName.textContent = n; rNow.textContent = fmt(v) + '人'; rBase.textContent = fmt(PD[n][0]) + '人';
        rPct.textContent = (((v / PD[n][0]) - 1) * 100).toFixed(1).replace('-', '−') + '％';
      } else {
        rName.textContent = '岡山県 全体'; rNow.textContent = fmt(sum) + '人'; rBase.textContent = fmt(base) + '人';
        rPct.textContent = (d / base * 100).toFixed(1).replace('-', '−') + '％';
      }
      rows.sort(function(a, b){ return a[1] - b[1]; });
      var top = rows.slice(0, 5), max = Math.max(0.01, -top[0][1]);
      rank.innerHTML = '';
      top.forEach(function(r){
        var li = document.createElement('li'), s = document.createElement('span'), t = document.createElement('i'), b = document.createElement('b');
        s.textContent = r[0]; t.style.setProperty('--w', (Math.max(0, -r[1]) / Math.max(max, 0.28) * 100).toFixed(1) + '%'); b.textContent = (r[1] * 100).toFixed(1).replace('-', '−') + '％';
        li.appendChild(s); li.appendChild(t); li.appendChild(b); rank.appendChild(li);
      });
    }
    function pick(n){ sel = sel === n ? null : n; names.forEach(function(k){ if(by[k]) by[k].path.classList.toggle('on', k === sel); }); draw(); }
    names.forEach(function(n){
      if(!by[n]) return; var p = by[n].path;
      p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', n + 'の人口を表示');
      p.addEventListener('click', function(){ pick(n); });
      p.addEventListener('keydown', function(ev){ if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); pick(n); } });
      p.addEventListener('mouseenter', function(){ if(!sel){ var v = popAt(n, year); rName.textContent = n; rNow.textContent = fmt(v) + '人'; rBase.textContent = fmt(PD[n][0]) + '人'; rPct.textContent = (((v / PD[n][0]) - 1) * 100).toFixed(1).replace('-', '−') + '％'; } });
      p.addEventListener('mouseleave', function(){ if(!sel) draw(); });
    });
    function stop(){ if(timer){ cancelAnimationFrame(timer); timer = null; } play.setAttribute('aria-pressed', 'false'); play.textContent = '▶ 2040年まで再生'; }
    function start(){
      if(year >= 2040) year = 2026;
      play.setAttribute('aria-pressed', 'true'); play.textContent = '■ 止める';
      var y0 = year, t0 = null, dur = (2040 - y0) * 420;
      (function step(t){ if(t0 === null) t0 = t; var u = Math.min(1, (t - t0) / dur); year = y0 + (2040 - y0) * u; range.value = year; draw(); if(u < 1) timer = requestAnimationFrame(step); else { year = 2040; stop(); draw(); } })(performance.now());
    }
    range.addEventListener('input', function(){ stop(); year = parseFloat(range.value); draw(); });
    play.addEventListener('click', function(){ if(timer) stop(); else start(); });
    draw();
    if(REDUCE){ year = 2040; range.value = 2040; draw(); }
    else onSeen(box, function(){ setTimeout(start, 500); }, '0px 0px -30% 0px');
  })();

  /* ---------- 7. 活動の広がりマップ ---------- */
  (function(){
    var box = $('#spreadMap'); if(!box || !MAP) return;
    var W0 = ['岡山市', '倉敷市', '総社市'], W1 = [['真庭市', '岡山市'], ['新見市', '総社市'], ['久米南町', '岡山市'], ['吉備中央町', '岡山市']];
    var svg = $('svg', box), by = drawMuni(svg, 'sp-mu'), gl = el('g', { 'class': 'sp-lines' }, svg), gd = el('g', { 'class': 'sp-dots' }, svg);
    var first = W0.concat(W1.map(function(w){ return w[0]; })), wave = {}, src = {};
    function c(n){ return [by[n].m.cx, by[n].m.cy]; }
    function dist(a, b){ var p = c(a), q = c(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
    W0.forEach(function(n){ wave[n] = 0; }); W1.forEach(function(w){ wave[w[0]] = 1; src[w[0]] = w[1]; });
    var rest = MAP.muni.map(function(m){ return m.name; }).filter(function(n){ return first.indexOf(n) < 0; }).sort(function(a, b){ return dist(a, '岡山市') - dist(b, '岡山市'); });
    rest.forEach(function(n){ wave[n] = 2; src[n] = first.slice().sort(function(a, b){ return dist(a, n) - dist(b, n); })[0]; });
    var order = W0.concat(W1.map(function(w){ return w[0]; }), rest), lines = {}, dots = {};
    order.forEach(function(n, i){
      var p = c(n), k = wave[n] === 2 ? rest.indexOf(n) : wave[n] === 1 ? i - 3 : i;
      var delay = (wave[n] === 2 ? k * 0.07 : k * 0.28);
      by[n].path.style.transitionDelay = delay + 's';
      if(src[n]){
        var q = c(src[n]), mx = (p[0] + q[0]) / 2 + (p[1] - q[1]) * 0.16, my = (p[1] + q[1]) / 2 - (p[0] - q[0]) * 0.16;
        lines[n] = el('path', { d: 'M' + q[0] + ' ' + q[1] + ' Q' + mx + ' ' + my + ' ' + p[0] + ' ' + p[1], pathLength: 1 }, gl);
        lines[n].style.transitionDelay = delay + 's';
      }
      dots[n] = el('circle', { cx: p[0], cy: p[1], r: wave[n] === 2 ? 9 : 14 }, gd);
      dots[n].style.transitionDelay = (delay + 0.35) + 's';
    });
    /* 世界へ：県の外へ伸びる線 */
    var far = [[-60, 120], [960, 60], [980, 520]], world = far.map(function(f, i){
      var p = c('岡山市'); return el('path', { 'class': 'sp-world', d: 'M' + p[0] + ' ' + p[1] + ' Q' + ((p[0] + f[0]) / 2) + ' ' + (Math.min(p[1], f[1]) - 260) + ' ' + f[0] + ' ' + f[1], pathLength: 1, style: 'transition-delay:' + (i * 0.25) + 's' }, gl);
    });
    var btns = $$('[data-stage]', box.parentNode.parentNode), caps = $$('[data-stage-cap]', box.parentNode.parentNode), stage = -1, timer = null, auto = !REDUCE, visible = false;
    function set(s){
      stage = s; box.setAttribute('data-stage-now', s);
      order.forEach(function(n){ var on = wave[n] <= s; by[n].path.classList.toggle('on', on); dots[n].classList.toggle('on', on); if(lines[n]) lines[n].classList.toggle('on', on); });
      world.forEach(function(w){ w.classList.toggle('on', s >= 3); });
      btns.forEach(function(b){ var on = +b.getAttribute('data-stage') === s; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('done', +b.getAttribute('data-stage') < s); });
      caps.forEach(function(p){ p.hidden = +p.getAttribute('data-stage-cap') !== s; });
    }
    function tick(){ clearTimeout(timer); if(!auto || !visible) return; timer = setTimeout(function(){ set((stage + 1) % 4); tick(); }, stage === 2 ? 5200 : 3600); }
    btns.forEach(function(b){ b.addEventListener('click', function(){ auto = false; clearTimeout(timer); set(+b.getAttribute('data-stage')); }); });
    set(REDUCE ? 2 : 0);
    watch(box, function(v){ visible = v; if(v) tick(); else clearTimeout(timer); });
  })();
})();
