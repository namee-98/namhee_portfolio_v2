/* 항상 맨 위에서 시작 (새로고침·재진입 시 스크롤 위치 복원 안 함) */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
/* Saem. portfolio — scale & scroll motion */
(function () {
  var doc = document.documentElement;
  var page = document.getElementById('page');
  var BASE = 1920;

  // 1) 1920 시안을 뷰포트 너비에 맞춰 비율 조정
  // 태블릿·모바일(.rwd): 고정 폭 데모(data-fit=시안 폭)를 부모 폭에 맞춰 비율 축소
  var fits = [].slice.call(document.querySelectorAll('[data-fit]'));
  function fit() {
    var w = doc.clientWidth || window.innerWidth;
    page.style.setProperty('--z', (w / BASE).toFixed(4));
    fits.forEach(function (el) {
      var dw = parseFloat(el.getAttribute('data-fit'));
      var pw = el.parentElement.clientWidth;
      if (!pw) return; // PC 구간(숨김)에서는 계산하지 않음
      el.style.width = dw + 'px';
      el.style.zoom = Math.min(1, pw / dw).toFixed(4);
    });
  }
  fit();
  window.addEventListener('resize', fit);

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  doc.classList.add('js');

  // 2) 줄 단위 텍스트 / 로고 글자 순번
  document.querySelectorAll('.fx-lines').forEach(function (el) {
    el.querySelectorAll('.ln').forEach(function (ln, i) { ln.style.setProperty('--i', i); });
  });
  document.querySelectorAll('.fx-logo').forEach(function (el) {
    el.querySelectorAll('.v').forEach(function (v, i) { v.style.setProperty('--i', i); });
  });

  var targets = [].slice.call(document.querySelectorAll('[class*="fx-"]')).filter(function (el) {
    var c = typeof el.className === 'string' ? el.className : el.className.baseVal;
    return !/^(fx-float|fx-blink)$/.test(c.replace(/\b(?:r|g|t|v|m|fr|o)\b/g, '').trim()); // 무한 루프 전용은 감시 불필요
  });
  function cls(el) { return typeof el.className === 'string' ? el.className : el.className.baseVal; }

  // 3) 지연 압축 — 첫 화면(히어로)은 연출 순서를 그대로 두고,
  //    스크롤로 만나는 요소는 지연을 절반·최대 0.6s 로 줄여 스크롤 속도에 뒤처지지 않게
  var vh0 = window.innerHeight;
  targets.forEach(function (el) {
    if (el.closest('.nx')) return; // 새 섹션은 그룹 단위로 이미 짧게 설계
    var d = parseFloat(el.style.getPropertyValue('--d'));
    if (!d) return;
    if (el.getBoundingClientRect().top < vh0) return; // 히어로
    el.style.setProperty('--d', Math.min(d * 0.5, 0.6).toFixed(2) + 's');
  });

  if (!('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  // 4) 감시 대상 결정
  //   - fx-bar: 시작 상태가 scale 0 이라 면적이 없으므로 부모로 감지
  //   - [data-io-group] 안의 요소: 그룹이 들어올 때 한꺼번에(지연 순서대로) 재생
  var watch = new Map();
  targets.forEach(function (el) {
    var t = el;
    var g = el.closest('[data-io-group]');
    if (g && !el.hasAttribute('data-io-self')) t = g;
    else if (/\bfx-bar\b/.test(cls(el))) t = el.parentElement;
    if (!watch.has(t)) watch.set(t, []);
    watch.get(t).push(el);
  });

  // 화면 하단 12% 지점에 닿으면 재생.
  // 초기화는 요소가 "화면 아래로" 완전히 빠졌을 때만 → 다시 내려올 때 재생되고,
  // 위로 스크롤해 되돌아볼 때는 이미 본 콘텐츠가 사라졌다 나타나지 않음.
  var ioIn = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      (watch.get(e.target) || []).forEach(function (el) { el.classList.add('in'); releaseLater(el); });
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
  var ioOut = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) return;
      var rb = e.rootBounds ? e.rootBounds.bottom : window.innerHeight;
      if (e.boundingClientRect.top < rb) return; // 위로 지나간 경우는 유지
      (watch.get(e.target) || []).forEach(function (el) { el.classList.remove('in'); });
    });
  }, { rootMargin: '0px', threshold: 0 });

  // 화면 아래 300px 전부터 레이어를 미리 준비하고, 모션이 끝나면 해제 (GPU 메모리 낭비 방지)
  var ioPre = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      (watch.get(e.target) || []).forEach(function (el) {
        if (el.classList.contains('in') || el.classList.contains('wc')) return;
        if (/fx-(draw|bar)\b/.test(cls(el))) return; // clip-path·scale 선 요소는 승격 불필요
        el.classList.add('wc');
      });
    });
  }, { rootMargin: '0px 0px 300px 0px', threshold: 0 });
  // 모션이 완전히 끝난 뒤(지연 + 최장 동작 시간 이후)에만 해제 → 도중 해제로 인한 튐 방지
  function releaseLater(el) {
    if (!el.classList.contains('wc')) return;
    clearTimeout(el._wcT);
    var d = (parseFloat(el.style.getPropertyValue('--d')) || 0) * 1000;
    el._wcT = setTimeout(function () { if (el.classList.contains('in')) el.classList.remove('wc'); }, d + 2200);
  }

  // 이미 지나온 위치에서 새로고침한 경우: 뷰포트 위쪽 요소는 바로 완료 상태로
  watch.forEach(function (list, t) {
    if (t.getBoundingClientRect().bottom < 0) list.forEach(function (el) { el.classList.add('in'); });
  });

  // 첫 화면(히어로)도 모션이 확실히 재생되도록: 숨김 상태가 한 번 그려진 뒤(2프레임 후) 감지 시작
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      watch.forEach(function (_, t) { ioPre.observe(t); ioIn.observe(t); ioOut.observe(t); });
    });
  });

  // 5) 패럴랙스 — data-px 값(속도 계수)에 따라 스크롤 시 천천히 이동
  var pxEls = [].slice.call(document.querySelectorAll('[data-px]'));
  var ticking = false;
  function parallax() {
    if (!page.offsetParent) { ticking = false; return; } // 태블릿·모바일: PC 캔버스 숨김 상태
    var vh = window.innerHeight;
    var z = (doc.clientWidth || window.innerWidth) / BASE; // 매 프레임 getComputedStyle 호출 제거
    pxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var center = (r.top + r.height / 2 - vh / 2) / z; // 시안 기준 px
      el.style.setProperty('--py', (center * parseFloat(el.dataset.px)).toFixed(1) + 'px');
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
  }, { passive: true });
  parallax();
})();
