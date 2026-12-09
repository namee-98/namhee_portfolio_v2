/* =========================================================
   Kim Namhee Portfolio — Cover motion (vanilla JS, no dependency)
   반응형 : PC 1280~ / Tablet 768~1279 / Mobile ~767 (getMode)
   ========================================================= */
(function () {
  'use strict';

  var html = document.documentElement;
  var body = document.body;
  var hero = document.querySelector('.hero');
  var pf = document.getElementById('portfolio');
  var ft = document.getElementById('contact');
  var dim = document.querySelector('.hero__dim');
  var cup = document.getElementById('cup');
  var cupRot = cup.querySelector('.cup__rot');
  var cupImg = cup.querySelector('.cup__img');
  var cupStart = document.getElementById('cupStart');
  var cupEnd = document.getElementById('cupEnd');
  var aboutBox = document.getElementById('about');
  var fLevel = document.getElementById('fcupLevel');
  var fSteam = document.querySelector('.fcup__steam');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function rem() { return parseFloat(getComputedStyle(html).fontSize); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  // 'pc' 1280~ / 't' 768~1279 / 'm' ~767 (CSS 미디어쿼리와 같은 기준 : 스크롤바 제외 폭)
  function getMode() { var w = html.clientWidth || innerWidth; return w >= 1280 ? 'pc' : w >= 768 ? 't' : 'm'; }
  var mode = getMode();
  // 스크롤 연동 애니메이션(CSS animation-timeline) 지원 여부
  //   지원 브라우저(Chrome·Edge 115+, Safari 26+)는 태블릿·모바일에서 컵·포트폴리오 이동을 CSS가 스크롤과 같은 프레임에 처리 → 떨림 없음
  //   미지원 브라우저는 기존 JS 방식으로 대체
  var SDA = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
  var sdaStyle = document.createElement('style');
  sdaStyle.id = 'sdaStyle';
  document.head.appendChild(sdaStyle);
  function sdaOn() { return SDA && mode !== 'pc'; }

  // 모바일은 3D를 불러오지 않음 → 기다리지 않고 바로 사진 컵 표시
  if (mode === 'm') body.classList.add('cup-2d');

  /* ---------- 1. split text into chars ---------- */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var text = el.textContent;
    el.setAttribute('aria-label', text);
    el.innerHTML = '';
    var i = 0;
    text.split(' ').forEach(function (word, wi, arr) {
      var w = document.createElement('span');
      w.className = 'sp-w';
      w.setAttribute('aria-hidden', 'true');
      for (var c = 0; c < word.length; c++) {
        var s = document.createElement('span');
        s.className = 'sp-c';
        s.style.setProperty('--i', i++);
        s.textContent = word[c];
        w.appendChild(s);
      }
      el.appendChild(w);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  /* ---------- 1b. typing (data-type) & char reveal (data-chars) ---------- */
  function wrapChars(root, cls, list) {
    [].slice.call(root.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var f = document.createDocumentFragment();
        if (/^\s*$/.test(n.nodeValue) && /\n/.test(n.nodeValue)) { n.parentNode.removeChild(n); return; }   // indentation between tags
        // 단어(공백 없는 덩어리)는 span.wd(nowrap)로 묶어 단어 중간에서 줄이 바뀌지 않게, 공백에서만 줄바꿈
        n.nodeValue.split(/(\s+)/).forEach(function (tok) {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { f.appendChild(document.createTextNode(' ')); return; }   // 공백은 일반 텍스트로 (줄 첫머리 들여쓰기 방지)
          var box = document.createElement('span'); box.className = 'wd'; f.appendChild(box);
          for (var i = 0; i < tok.length; i++) {
            var sp = document.createElement('span'); sp.className = cls; sp.textContent = tok[i];
            box.appendChild(sp); list.push(sp);
          }
        });
        n.parentNode.replaceChild(f, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') wrapChars(n, cls, list);
    });
  }
  // gradient write : 줄(<br> 기준)마다 span.gw 로 감싸고, 그라데이션 경계가 왼쪽→오른쪽으로 지나가며 써짐
  document.querySelectorAll('[data-type]').forEach(function (el) {
    var parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(function (h) { return '<span class="gw">' + h.trim() + '</span>'; }).join('<br>');
    el._lines = [].slice.call(el.querySelectorAll('.gw'));
  });
  document.querySelectorAll('[data-chars]').forEach(function (el) {
    var list = []; wrapChars(el, 'ch', list);
    list.forEach(function (c, i) { c.style.setProperty('--ci', i); });
  });
  // 한 줄 소요시간 : 글자 수 x data-type(ms) x 1.6 (최소 .6s). 다음 줄은 앞 줄이 55% 진행됐을 때 시작
  function plan(el) {
    var ms = +el.getAttribute('data-type') || 35, d = +(el.getAttribute('data-type-delay') || 0) / 1000;
    var after = el.getAttribute('data-type-after');
    if (after) { var prev = document.querySelector(after); if (prev) d += plan(prev).end + .1; }
    var end = d;
    el._lines.forEach(function (ln) {
      var t = Math.max(.6, ln.textContent.length * ms * 1.6 / 1000);
      ln.style.setProperty('--d', d.toFixed(2) + 's'); ln.style.setProperty('--t', t.toFixed(2) + 's');
      end = d + t; d += t * .55;
    });
    return { end: end };
  }
  function playType(el) {
    if (!el || !el._lines) return;
    el._end = plan(el).end;
    el._t0 = performance.now();
    el.classList.remove('gw-on');
    void el.offsetWidth;
    el.classList.add('gw-on');
  }
  function resetType(el) { if (el && el._lines) { el.classList.remove('gw-on'); el._t0 = 0; } }
  // data-show-after : 지정한 타이핑 문장이 다 써진 뒤에 등장 (About 한글 카피)
  function showAfterDelay(el) {
    var prev = document.querySelector(el.getAttribute('data-show-after'));
    if (!prev || !prev._lines) return 0;
    if (prev._t0) return Math.max(0, prev._t0 + prev._end * 1000 - performance.now()) / 1000;
    return plan(prev).end;
  }

  /* ---------- 2. reveal (in → play / fully out → reset, so it replays both ways) ---------- */
  var revealSel = '.rv, .rv-ln, [data-split], .row, .board, .ft';
  var heroSel = '.hv';

  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach(function (n) {
      var to = +n.getAttribute('data-count');
      var pad = +(n.getAttribute('data-pad') || 0);
      var t0 = performance.now(), dur = 1400;
      function fmt(v) { var s = String(v); while (s.length < pad) s = '0' + s; return s; }
      if (reduce) { n.textContent = fmt(to); return; }
      (function tick(now) {
        var p = clamp((now - t0) / dur, 0, 1);
        n.textContent = fmt(Math.round(to * easeOut(p)));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  var ioIn = new IntersectionObserver(function (entries) {
    // 같은 프레임에 들어온 요소는 문서 순서대로 처리 (타이핑 문장이 먼저 시작돼야 뒤 요소 지연 계산이 맞음)
    entries.sort(function (a, b) { return a.target.compareDocumentPosition(b.target) & 4 ? -1 : 1; });
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      if (el.matches(heroSel) && !body.classList.contains('is-ready')) return;
      if (!el.classList.contains('is-in')) {
        if (el.hasAttribute('data-show-after') && !reduce) el.style.transitionDelay = (showAfterDelay(el) + .1).toFixed(2) + 's';
        el.classList.add('is-in');
        if (el.hasAttribute('data-type')) playType(el);
        if (el.querySelector('[data-count]') && !el.matches('.board')) countUp(el);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

  var ioOut = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) {
        e.target.classList.remove('is-in'); resetType(e.target);
        if (e.target.hasAttribute('data-show-after')) e.target.style.transitionDelay = '0s';
      }
    });
  }, { rootMargin: '10% 0px 10% 0px', threshold: 0 });

  function observe(list) {
    list.forEach(function (el) { ioIn.observe(el); ioOut.observe(el); });
  }
  // About 문구는 스크롤 진행에 따라 하나씩 뜨지 않고, 컵이 멈춘 About 화면에 도달했을 때 한 번에 재생
  var aboutEls = [].slice.call(document.querySelectorAll('.about .rv'));
  observe([].slice.call(document.querySelectorAll(revealSel)).filter(function (el) { return aboutEls.indexOf(el) < 0; }));
  var aboutOn = false;
  function aboutIn() {
    aboutEls.forEach(function (el) {
      // 한글 카피 : 영문 둘째 줄이 절반쯤 써졌을 때 함께 등장 (빠르게)
      if (el.hasAttribute('data-show-after') && !reduce) el.style.transitionDelay = (showAfterDelay(el) * .5).toFixed(2) + 's';
      el.classList.add('is-in');
      if (el.hasAttribute('data-type')) playType(el);
    });
  }
  function aboutOut() {
    aboutEls.forEach(function (el) { el.classList.remove('is-in'); resetType(el); el.style.transitionDelay = '0s'; });
  }

  // chart row : 그래프 행이 충분히 보일 때 막대가 올라감
  var ioYear = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !e.target.classList.contains('is-in')) { e.target.classList.add('is-in'); countUp(e.target); }
    });
  }, { rootMargin: '0px 0px -22% 0px', threshold: 0 });
  document.querySelectorAll('[data-year]').forEach(function (el) { ioYear.observe(el); ioOut.observe(el); });

  /* ---------- 3. intro (ref. madeinevolve) ---------- */
  var intro = document.getElementById('intro');
  // 새로고침·재방문 시 항상 첫 섹션(인트로)부터 시작
  // 메뉴 이동 때 붙은 해시(#about 등)가 claude.ai 주소에 남아 새로고침에도 따라오므로 로드 시 해시를 지우고 무시
  // 브라우저 기본 앵커 이동도 막기 위해 해당 id를 잠시 떼었다가 로드 후 되돌림
  if (location.hash) {
    var hashEl = null;
    try { hashEl = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (err) {}
    if (hashEl) {
      var hashId = hashEl.id; hashEl.removeAttribute('id');
      window.addEventListener('load', function () { setTimeout(function () { hashEl.id = hashId; }, 300); });
    }
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  }
  var hash = '';
  var viewHash = /^pf-/.test(hash) ? hash.slice(3) : '';
  if (viewHash) hash = 'portfolio';

  function heroReady() {
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
    playType(document.querySelector('.tit__sub'));
    // 첫 화면 안에 이미 보이는 히어로 요소(하단 10% 구간의 PDF 버튼 등)는 스크롤 없이 바로 등장
    var vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll(heroSel).forEach(function (el) {
      if (el.hasAttribute('data-type') || el.hasAttribute('data-show-after') || el.querySelector('[data-count]')) return; // 타이핑·카운트 요소는 기존 흐름 유지
      var r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) el.classList.add('is-in');
    });
    observe(document.querySelectorAll(heroSel));
  }

  if (hash || reduce) {
    intro.classList.add('is-done');
    heroReady();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        goTo(hash || 'top', true);
        if (viewHash) openPv(viewHash + '/index.html', true);
      });
    });
  } else {
    window.scrollTo(0, 0);
    window.addEventListener('load', function () { window.scrollTo(0, 0); setTimeout(function () { window.scrollTo(0, 0); }, 100); });
    setTimeout(function () { intro.classList.add('is-in'); }, 120);
    setTimeout(function () { intro.classList.add('is-out'); }, 1250);
    setTimeout(function () { intro.classList.add('is-up'); }, 1550);
    setTimeout(heroReady, 1750);
    setTimeout(function () { intro.classList.add('is-done'); }, 2500);
  }

  /* ---------- 4. anchor scroll ---------- */
  var scrollAnim = null;
  function targetY(id) {
    var y = 0;
    if (id === 'about') y = heroEnd;
    else if (id === 'portfolio' || id === 'awards') y = document.getElementById(id).offsetTop;
    else if (id === 'contact') y = document.documentElement.scrollHeight - innerHeight;
    return Math.max(0, y);
  }
  function goTo(id, instant) {
    var to = targetY(id);
    if (instant || reduce) { window.scrollTo(0, to); return; }
    var from = window.scrollY, d = to - from;
    var dur = clamp(Math.abs(d) / 3.2, 700, 1700), t0 = performance.now();
    if (scrollAnim) cancelAnimationFrame(scrollAnim);
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1);
      window.scrollTo(0, from + d * easeIO(p));
      if (p < 1) scrollAnim = requestAnimationFrame(step); else scrollAnim = null;
    })(t0);
  }
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } }, { passive: true });
  });
  document.querySelectorAll('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var id = a.getAttribute('data-go');
      goTo(id);
      if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
    });
  });

  /* ---------- 4b. mobile menu (~767px) ---------- */
  var mnav = document.getElementById('mnav');
  var mBtn = mnav.querySelector('.mnav__btn');
  var mPanel = document.getElementById('mnavPanel');
  function setMenu(open) {
    mnav.classList.toggle('is-open', open);
    html.classList.toggle('menu-open', open);
    mBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    if (open) { mPanel.removeAttribute('inert'); var f = mPanel.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
    else mPanel.setAttribute('inert', '');
  }
  mBtn.addEventListener('click', function () { setMenu(!mnav.classList.contains('is-open')); });
  mPanel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  mnav.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mnav.classList.contains('is-open')) { setMenu(false); mBtn.focus(); }
  });

  /* ---------- 5. hero : 3D mug spins on its vertical axis (same size) → about ---------- */
  // PC (rem, Figma): cup box (63.2825, 49.514) 65.443 x 65.054 → center (96.004, 82.041)
  //   끝 위치: 우측 (149, 165.1) = 스크롤 끝에서 화면 세로 중앙. 크기는 1 유지
  // Tablet·Mobile : 시작 = #cupStart 자리, 끝 = About 안 #cupEnd 자리 (레이아웃에서 실측)
  var R, VW, VH, heroEnd = 1, aboutC = 0;
  var END_X = 149, DX = 0, DY = 0;   // px
  var ROT_END = -380; // 이미지에 +15° 기울기가 있어 최종 -5°(살짝 왼쪽으로 기운 상태)

  var sub = document.querySelector('.tit__sub'), tit = document.querySelector('.tit');
  // "Brand into screen" : FORM의 'O' 글리프 가로 중앙에 맞춤 (자간 보정)
  function centerSub() {
    var o = document.querySelectorAll('.tit__form .sp-c')[1];
    if (!o) return;
    var r = o.getBoundingClientRect(), t = tit.getBoundingClientRect();
    var ls = parseFloat(getComputedStyle(o).letterSpacing) || 0;
    sub.style.left = ((r.left - t.left + (r.width - ls) / 2) / R).toFixed(3) + 'rem';
  }
  // hero 기준 좌표 (스크롤·transform 영향 없는 레이아웃 위치)
  function boxIn(el) {
    var r = el.getBoundingClientRect(), h = hero.getBoundingClientRect();
    return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2, h: r.height };
  }
  function measureCup() {
    if (mode === 'pc') {
      hero.style.removeProperty('--about-c');
      cup.style.left = cup.style.top = '';
      aboutC = 165.1 * R;
      DX = (END_X - 96.004) * R;
      // 창 세로가 980 기준보다 짧으면 CSS(--dv)가 컵 시작점을 올리므로 실제 위치에서 끝점까지 거리 계산
      DY = aboutC - (cup.offsetTop + cup.offsetHeight / 2);
    } else {
      var s = boxIn(cupStart), e = boxIn(cupEnd), a = boxIn(aboutBox);
      cup.style.left = (s.x - cup.offsetWidth / 2) + 'px';
      cup.style.top = (s.y - cup.offsetHeight / 2) + 'px';
      aboutC = a.y;
      hero.style.setProperty('--about-c', aboutC + 'px');   // sticky top = 50vh - about 중앙
      DX = e.x - s.x; DY = e.y - s.y;
    }
    heroEnd = Math.max(1, aboutC - VH / 2);
  }
  // 태블릿·모바일 : 주소창·인앱 브라우저 툴바가 접히고 펴질 때마다 화면 높이가 바뀌므로
  //   폭이 바뀔 때만 다시 계산하고, 화면 높이는 그때 값으로 고정(--vh) → 레이아웃·푸터 위치가 흔들리지 않음
  var lockW = -1;
  function measure(force) {
    var w = html.clientWidth || innerWidth;
    if (force !== true && getMode() !== 'pc' && w === lockW) return;
    lockW = w;
    if (window.__fitRem) window.__fitRem();   // 1rem 재계산 (모드별 기준)
    var m = getMode();
    if (m !== mode) { mode = m; if (mode !== 'm') setMenu(false); }
    R = rem(); VW = innerWidth; VH = innerHeight;
    html.style.setProperty('--vh', VH + 'px');
    centerSub();
    measureCup();
    measureList();
    buildSDA();
  }
  function remeasure() { measure(true); }

  var cur = 0, lastT = performance.now();
  var cup3dEl = document.getElementById('cup3d'), lastPh = -1;
  // 3D(WebGL·CDN)가 4초 안에 준비되지 않으면 원본 사진으로 대체
  setTimeout(function () { if (!body.classList.contains('cup-3d')) body.classList.add('cup-2d'); }, 4000);

  /* ---------- 5b. portfolio list : rows collapse while the list is pinned (ref. atolldigital featured) ---------- */
  var pfTrack = document.getElementById('pfTrack');
  var rws = [].slice.call(document.querySelectorAll('#pfList .rw'));
  var pfList = document.getElementById('pfList');
  // PC(rem) : RW_MIN = 접힌 뒤에도 남는 높이(선 + 타이틀 + 서브 줄) → 지나간 프로젝트 타이틀이 위에 쌓여 보임
  // Tablet·Mobile : 행마다 내용 높이가 달라 실측 (펼친 높이 = 행 전체, 접힌 높이 = 서브 줄 아래 + 여백)
  var RW_H = 66.1, RW_LAST = 61.1, RW_MIN = 19.5, RW_D = 1.15;
  var rowH = [], rowMin = [], rowD = [];
  function measureList() {
    var n = rws.length, total = 0;
    // 모바일 : PC 썸네일(108rem x 56rem)을 그대로 화면 폭에 맞춰 축소
    rws.forEach(function (rw) {
      var t = rw.querySelector('.thumb');
      t.style.zoom = mode === 'm' ? (rw.clientWidth / (108 * R)).toFixed(4) : '';
      // zoom 이 radius까지 줄이므로 역보정값 전달
      if (mode === 'm') t.style.setProperty('--z', t.style.zoom); else t.style.removeProperty('--z');
    });
    // 이전 모드에서 남은 스타일 정리
    rws.forEach(function (rw) { rw.style.height = ''; rw.style.minHeight = ''; rw.style.transform = ''; rw.style.clipPath = ''; rw.style.removeProperty('--lost'); rw._h = null; });
    pfList.style.height = '';
    if (mode === 'pc') {
      rws.forEach(function (rw, i) { rowH[i] = (i < n - 1 ? RW_H : RW_LAST) * R; rowMin[i] = RW_MIN * R; });
    } else {
      rws.forEach(function (rw, i) {
        var row = rw.querySelector('.row'), sub = row.querySelector('.row__s'), d = row.querySelector('.row__d');
        rowH[i] = rw.offsetHeight;
        // 접힌 높이 : 서브 줄과 설명 문단 사이 중간 (설명 글자가 잘려 보이지 않게)
        rowMin[i] = Math.min(rowH[i], Math.round((sub.offsetTop + sub.offsetHeight + d.offsetTop) / 2));
      });
      // CSS 방식은 잘라내기(clip) 없이 아래 행이 위 행을 덮음 → 다 접혔을 때 앞 행 아래쪽이 마지막 행보다 튀어나오지 않게 마지막 행 높이 보정
      if (sdaOn()) {
        var need = rowH[n - 1], stack = 0;
        for (var j = n - 2; j >= 0; j--) { stack += rowMin[j]; need = Math.max(need, rowH[j] - stack); }
        if (need > rowH[n - 1]) { rws[n - 1].style.minHeight = need + 'px'; rowH[n - 1] = need; }
      }
    }
    rws.forEach(function (rw, i) {
      rowD[i] = Math.max(1, (rowH[i] - rowMin[i]) * RW_D);
      if (i < n - 1) total += rowD[i] + rowMin[i]; else total += rowH[i];
      rw._h = null;
    });
    pfTrack.style.height = total + 'px';
    // 태블릿·모바일 : 리스트 박스는 '다 접힌 높이'로 고정 (펼쳐진 동안은 아래로 넘쳐 보임)
    if (mode !== 'pc') {
      var listH = rowH[n - 1];
      for (var k = 0; k < n - 1; k++) listH += rowMin[k];
      pfList.style.height = listH + 'px';
    }
    updateList();
  }
  function updateList() {
    var s = -pfTrack.getBoundingClientRect().top, acc = 0;   // px scrolled into the track
    // 태블릿·모바일 : 높이(레이아웃)를 바꾸지 않고 clip-path + transform만 사용 → 터치 스크롤에서 떨림 없음
    if (mode !== 'pc') {
      if (sdaOn()) return;   // CSS 스크롤 연동 애니메이션이 처리
      var off = 0;
      for (var j = 0; j < rws.length; j++) {
        var lost = 0;
        if (j < rws.length - 1) {
          var q = clamp((s - acc) / rowD[j], 0, 1);
          acc += rowD[j];
          q = q * q * (3 - 2 * q);
          lost = Math.round((rowH[j] - rowMin[j]) * q);
        }
        var key = off + '|' + lost;
        if (rws[j]._h !== key) {
          rws[j]._h = key;
          rws[j].style.transform = off ? 'translate3d(0,' + (-off) + 'px,0)' : '';
          rws[j].style.clipPath = lost ? 'inset(0 0 ' + lost + 'px 0)' : '';
        }
        off += lost;
      }
      return;
    }
    for (var i = 0; i < rws.length - 1; i++) {
      var p = clamp((s - acc) / rowD[i], 0, 1);
      acc += rowD[i];
      p = p * p * (3 - 2 * p);
      var h = rowMin[i] + (rowH[i] - rowMin[i]) * (1 - p);
      if (rws[i]._h !== h) {
        rws[i]._h = h;
        rws[i].style.height = h + 'px';
        rws[i].style.setProperty('--lost', (rowH[i] - h) + 'px');
      }
    }
  }

  /* ---------- 5c. 태블릿·모바일 : 스크롤 연동 CSS 애니메이션 생성 ----------
     스크롤 위치(px) 구간에 키프레임을 묶어서, 위치 계산을 JS 대신 브라우저가 스크롤과 같은 프레임에 처리
     (animation-range 를 px로 지정 → 툴바가 접히고 펴져 전체 스크롤 길이가 바뀌어도 위치가 어긋나지 않음) */
  function kfRule(name, sel, frames, from, to) {
    return '@keyframes ' + name + '{' + frames + '}' + sel + '{animation:' + name + ' linear both;animation-timeline:scroll(root block);animation-range:' +
      from.toFixed(1) + 'px ' + to.toFixed(1) + 'px}';
  }
  function buildSDA() {
    if (!sdaOn()) { sdaStyle.textContent = ''; return; }
    var css = '', i, e, N = 48;
    // 머그컵 : 시작 자리 → About 자리 (옆으로 살짝 비켜 지나감) + 사진 컵 기울기
    var fc = '', fr = '';
    for (i = 0; i <= N; i++) {
      e = i / N;
      var x = DX * easeIO(seg(e, 0, .9)) + VW * (mode === 'm' ? .2 : -.16) * Math.sin(Math.PI * seg(e, .05, 1));
      var sp = easeIO(seg(e, .03, .85));
      var rot = mode === 'm' ? lerp(-4, -18, sp) + 6 * Math.sin(Math.PI * sp) : ROT_END * sp;
      var pc = (e * 100).toFixed(3) + '%';
      fc += pc + '{transform:translate3d(' + x.toFixed(2) + 'px,' + (DY * e).toFixed(2) + 'px,0)}';
      fr += pc + '{transform:rotate(' + rot.toFixed(2) + 'deg)}';
    }
    css += kfRule('sdaCup', '#cup', fc, 0, heroEnd) + kfRule('sdaRot', '#cup .cup__rot', fr, 0, heroEnd);
    cup.style.transform = ''; cupRot.style.transform = '';
    // 포트폴리오 : 각 행이 앞 행들이 접힌 만큼 위로 이동 (아래 행이 위 행을 덮음)
    var n = rws.length, D = 0, k, pts = [0], acc = 0;
    for (k = 0; k < n - 1; k++) D += rowD[k];
    for (k = 0; k < n - 1; k++) { for (i = 1; i <= 24; i++) pts.push(acc + rowD[k] * i / 24); acc += rowD[k]; }
    var t0 = pfTrack.getBoundingClientRect().top + window.scrollY;
    for (var j = 1; j < n; j++) {
      var fw = '';
      pts.forEach(function (s) {
        var off = 0, a = 0;
        for (var m = 0; m < j; m++) {
          var q = clamp((s - a) / rowD[m], 0, 1); a += rowD[m];
          off += (rowH[m] - rowMin[m]) * q * q * (3 - 2 * q);
        }
        fw += (s / D * 100).toFixed(3) + '%{transform:translate3d(0,' + (-off).toFixed(2) + 'px,0)}';
      });
      css += kfRule('sdaRw' + j, '#pfList>.rw:nth-child(' + (j + 1) + ')', fw, t0, t0 + D);
    }
    sdaStyle.textContent = css;
  }

  measure();
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  // 스크롤바가 생기고/없어지며 폭이 바뀌는 경우(resize 이벤트 없음)도 rem 다시 계산
  if (window.ResizeObserver) { var lastCW = html.clientWidth; new ResizeObserver(function () { if (html.clientWidth !== lastCW) { lastCW = html.clientWidth; measure(true); } }).observe(html); }

  /* ---------- 6. footer cup : 커피가 차 있다가 마시듯 줄어듦 (푸터 진입 시 재생, 벗어나면 리셋) ---------- */
  var fCur = 0, fStart = 0, fOn = false;
  new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.intersectionRatio >= .5 && !fOn) { fOn = true; fStart = performance.now() + 700; }
      else if (!e.isIntersecting) fOn = false;
    });
  }, { threshold: [0, .5] }).observe(ft);
  function footerTarget(now) { return fOn ? easeIO(clamp((now - fStart) / 4200, 0, 1)) : 0; }

  /* ---------- 7. main loop ---------- */
  function loop(now) {
    var dt = clamp((now - lastT) / 16.667, .2, 3);
    lastT = now;
    var sy = window.scrollY;

    var target = clamp(sy / heroEnd, 0, 1);
    cur = reduce ? target : lerp(cur, target, 1 - Math.pow(1 - .11, dt));
    if (Math.abs(target - cur) < .0002) cur = target;

    var heroTop = hero.getBoundingClientRect().top;
    var heroVisible = heroTop + hero.offsetHeight > 0 && pf.getBoundingClientRect().top > 0;
    window.__cupVisible = heroVisible && !html.classList.contains('pv-open');

    if (heroVisible) {
      var sda = sdaOn();
      // 위치 : PC는 부드럽게 따라옴(cur) / 태블릿·모바일은 스크롤에 바로 고정(target) → 터치 관성 스크롤에서 출렁임 없음
      var e = mode === 'pc' ? cur : target;
      var sp = easeIO(seg(cur, .03, .85));
      if (!sda) {
        var x = DX * easeIO(seg(e, 0, .9)), y = DY * e;        // px, 크기 변화 없음
        // 태블릿·모바일 : 내려가는 동안 옆으로 살짝 비켜 지나감 → 역할·수상 문구를 덜 가림
        // (모바일은 문구가 왼쪽 정렬 → 오른쪽으로 / 태블릿은 오른쪽 정렬 → 왼쪽으로)
        if (mode !== 'pc') x += VW * (mode === 'm' ? .2 : -.16) * Math.sin(Math.PI * seg(e, .05, 1));
        cup.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
      }
      // 3D : 세로축(Y) 한 바퀴 회전 + 기울기(roll) -14° → +5° + 내려다보는 각도(pitch) 19° → 16° (중간 -8°). 끝 흔들림 없음
      window.__cupPose = {
        ry: -390 * sp,                         // 한 바퀴 + 30° : 끝에서 손잡이가 살짝 앞쪽(3/4 뷰)
        rz: lerp(-14, 5, sp),
        rx: lerp(19, 16, sp) - 8 * Math.sin(Math.PI * sp)
      };
      // 3D를 쓸 수 없을 때(원본 이미지) : 평면 회전. 모바일은 가볍게 기울기만 (-12° → -18°, 중간에 살짝 흔들림)
      if (!body.classList.contains('cup-3d')) {
        if (sda) { /* CSS(sdaRot)가 처리 */ }
        else {
        var se = mode === 'pc' ? sp : easeIO(seg(e, .03, .85));
        var rot = mode === 'm' ? lerp(-4, -18, se) + 6 * Math.sin(Math.PI * se) : ROT_END * se;
        cupRot.style.transform = 'rotate(' + rot.toFixed(2) + 'deg)';
        }
      }
      // 3D 사용 시 : 처음부터 3D만 표시(사진은 WebGL을 못 쓸 때만 보이는 대체 이미지)
      else if (lastPh !== 0) {
        lastPh = 0;
        cupRot.style.opacity = 0;
        cup3dEl.style.opacity = 1;
      }
    }

    // About 도달 : 스크롤이 히어로 끝(컵 정지 지점)의 82% 이상(섹션 접근 시 바로) → 재생 / 많이 되돌아가거나 완전히 지나치면 리셋
    var reachOn = sy >= heroEnd * .82 && sy < heroEnd + VH * .9;
    var reachOff = sy < heroEnd * .65 || sy >= heroEnd + VH;
    if (!aboutOn && reachOn && body.classList.contains('is-ready')) { aboutOn = true; aboutIn(); }
    else if (aboutOn && reachOff) { aboutOn = false; aboutOut(); }

    updateList();
    var pTop = pf.getBoundingClientRect().top;
    dim.style.opacity = clamp(1 - pTop / VH, 0, 1) * .55;

    var fTarget = reduce ? 0 : footerTarget(now);
    fCur = lerp(fCur, fTarget, 1 - Math.pow(1 - .2, dt));
    fLevel.setAttribute('transform', 'translate(0 ' + (fCur * 15).toFixed(2) + ')');
    fLevel.style.opacity = (1 - seg(fCur, .85, 1)).toFixed(3);
    fSteam.style.setProperty('--steam', (1 - fCur).toFixed(3));

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- 8. thumbnail cursor (마우스 기기만, 터치는 기본 탭) ---------- */
  var cursor = document.getElementById('cursor');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mx = -200, my = -200, cx = -200, cy = -200, cs = 0, ct = 0;
  if (finePointer) {
    window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.querySelectorAll('a.thumb').forEach(function (t) {
      t.addEventListener('mouseenter', function () { ct = 1; });
      t.addEventListener('mouseleave', function () { ct = 0; });
    });
    (function cloop() {
      cx = lerp(cx, mx, .18); cy = lerp(cy, my, .18); cs = lerp(cs, ct, .15);
      cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) scale(' + cs.toFixed(3) + ')';
      requestAnimationFrame(cloop);
    })();
  }

  /* ---------- 9. Client Voice popup ---------- */
  var lastFocus = null;
  function openCv(id) {
    var m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    body.classList.add('cv-open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('is-open'); }); });
    m.querySelector('.cv__x').focus({ preventScroll: true });
  }
  function closeCv(m) {
    m.classList.remove('is-open');
    body.classList.remove('cv-open');
    setTimeout(function () { m.hidden = true; }, 500);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-voice]').forEach(function (b) {
    b.addEventListener('click', function () { openCv(b.getAttribute('data-voice')); });
  });
  document.querySelectorAll('.cv').forEach(function (m) {
    m.querySelectorAll('[data-close]').forEach(function (c) { c.addEventListener('click', function () { closeCv(m); }); });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeCv(m);
      if (e.key === 'Tab') { // keep focus inside
        var f = m.querySelectorAll('button');
        if (f.length === 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  });

  /* ---------- 10. portfolio viewer (같은 화면에서 열기 + 하단 중앙 Back to List) ---------- */
  var pv = document.getElementById('pv');
  var pvFrame = pv.querySelector('.pv__frame');
  var pvBack = pv.querySelector('.pv__back');
  var pvTimer = null, pvFrom = null;

  function openPv(url, fromHash) {
    clearTimeout(pvTimer);
    pvFrom = document.activeElement;
    ct = 0;
    pv.classList.remove('is-loaded');
    // 상세 페이지는 항상 맨 위에서 시작 : 매번 새 주소로 열어 이전 스크롤 위치가 복원되지 않게 함
    url = url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now();
    pvFrame.src = url;
    pv.hidden = false;
    html.classList.add('pv-open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { pv.classList.add('is-open'); }); });
    if (!fromHash && history.replaceState) history.replaceState(null, '', '#pf-' + url.split('/')[0]);
    setTimeout(function () { pvBack.focus({ preventScroll: true }); }, 50);
  }
  function closePv(fromPop) {
    if (pv.hidden) return;
    // 커버는 뒤에서 portfolio 섹션으로 이동 → 상세 화면이 내려가며 드러남
    html.classList.remove('pv-open');
    window.scrollTo(0, targetY('portfolio'));
    pv.classList.remove('is-open');
    pvTimer = setTimeout(function () { pv.hidden = true; pvFrame.src = 'about:blank'; }, 950);
    if (!fromPop && history.replaceState) history.replaceState(null, '', '#portfolio');
    if (pvFrom) pvFrom.focus({ preventScroll: true });
  }
  pvFrame.addEventListener('load', function () {
    if (pvFrame.getAttribute('src') === 'about:blank') return;
    try {   // 같은 출처 : 스크롤 복원 끄고 맨 위로
      var w = pvFrame.contentWindow;
      if ('scrollRestoration' in w.history) w.history.scrollRestoration = 'manual';
      w.scrollTo(0, 0);
    } catch (err) {}
    pv.classList.add('is-loaded');
  });
  pvBack.addEventListener('click', function () { closePv(); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pv.hidden) closePv(); });
  window.addEventListener('hashchange', function () { if (!pv.hidden && !/^#pf-/.test(location.hash)) closePv(true); });
  document.querySelectorAll('a.thumb, a.btn--more').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // 새 탭 열기는 그대로 허용
      e.preventDefault();
      openPv(a.getAttribute('href'));
    });
  });

  window.addEventListener('load', remeasure);
  // 뒤로가기 캐시(bfcache)로 복원돼도 처음부터 다시 시작
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();

/* ---------- Awards : Winner 전체 목록 펼침/접힘 ---------- */
(function () {
  var board = document.querySelector('[data-board]');
  if (!board) return;
  var btn = board.querySelector('.awt__btn'), list = document.getElementById('awList');
  var lb = btn.querySelector('.awt__lb'), ar = btn.querySelector('.awt__ar');
  btn.addEventListener('click', function () {
    var open = !board.classList.contains('is-open');
    board.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    lb.textContent = open ? '전체 목록 닫기' : '전체 목록 보기';
    ar.textContent = open ? '↑' : '↓';
    if (open) list.removeAttribute('inert'); else list.setAttribute('inert', '');
  });
})();
