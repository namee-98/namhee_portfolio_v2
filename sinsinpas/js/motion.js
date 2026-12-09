/* 항상 맨 위에서 시작 (새로고침·재진입 시 스크롤 위치 복원 안 함) */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
/* SINSINPAS portfolio — motion + responsive */
(function () {
  var BP_PC = 1440; // 이 너비 이상: 1920 시안(.pcv) / 미만: 반응형 레이아웃(.m)
  var page = document.querySelector('.page');

  /* 1) PC(1440~1919): 1920 시안을 화면 너비에 맞춰 비율 축소 */
  function fitPage() {
    var w = document.documentElement.clientWidth;
    page.style.zoom = (w >= BP_PC && w < 1920) ? (w / 1920) : 1;
  }

  /* 2) 반응형 .fit 박스: 시안 노드 복제본(natural W) → 박스 너비에 맞춰 scale */
  var fits = [].slice.call(document.querySelectorAll('.fit'));
  function scaleFit(el) {
    var s = el.clientWidth / parseFloat(el.getAttribute('data-w'));
    if (s > 0) el.style.setProperty('--s', s.toFixed(5));
  }
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { scaleFit(e.target); }); });
    fits.forEach(function (el) { ro.observe(el); });
  }
  function onResize() { fitPage(); fits.forEach(scaleFit); }
  onResize();
  window.addEventListener('resize', onResize);

  /* WBS 마스크(PC 시안 + 반응형 복제본 모두) */
  var wbsList = [].slice.call(document.querySelectorAll('.n257_164'));
  var items = [].slice.call(document.querySelectorAll('[data-a]'));
  function inWbs(el) { for (var i = 0; i < wbsList.length; i++) if (wbsList[i] !== el && wbsList[i].contains(el)) return true; return false; }
  var general = items.filter(function (el) { return !inWbs(el); });
  function setWbs(w, on) {
    [].forEach.call(w.querySelectorAll('[data-a]'), function (el) { el.classList.toggle('in', on); });
    var t = w.querySelector('.n241_511'); if (t) t.classList.toggle('go', on);
  }

  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  /* 3) 들어올 때 재생 (하단 10% 여유) */
  var enter = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (e.target.hasAttribute('data-a')) e.target.classList.add('in');
      toggleProxied(e.target, true);
      if (wbsList.indexOf(e.target) > -1) setWbs(e.target, true);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

  /* 4) 화면 밖으로 완전히 나가면 초기화 → 다시 보면 재생 */
  var leave = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) return;
      if (e.target.hasAttribute('data-a')) e.target.classList.remove('in');
      toggleProxied(e.target, false);
      if (wbsList.indexOf(e.target) > -1) setWbs(e.target, false);
    });
  }, { threshold: 0 });

  /* 크기가 0으로 접혀 있는 모션(선 그리기·와이프)은 부모 영역으로 감지 */
  var PROXY = { draw: 1, line: 1, vline: 1, wipe: 1, bar: 1 };
  var proxied = new Map();
  general.forEach(function (el) {
    var t = el;
    if ((PROXY[el.getAttribute('data-a')] || el.hasAttribute('data-proxy')) && el.parentElement) {
      t = el.parentElement;
      if (!proxied.has(t)) proxied.set(t, []);
      proxied.get(t).push(el);
      if (t.hasAttribute('data-a')) return; // 부모가 이미 관찰 대상
    }
    enter.observe(t); leave.observe(t);
  });
  function toggleProxied(t, on) { (proxied.get(t) || []).forEach(function (c) { c.classList.toggle('in', on); }); }

  /* 5) 마스크 안 긴 화면 이미지 자동 스크롤 (Usage Guide PC 화면 — PC 시안 + 반응형 복제본) */
  [].forEach.call(document.querySelectorAll('.n317_58'), function (frame) {
    var img = frame.querySelector('.n317_57');
    if (!img) return;
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) img.classList.add('go'); }); }, { rootMargin: '0px 0px -25% 0px' }).observe(frame);
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) img.classList.remove('go'); }); }).observe(frame);
  });

  /* 6) 큰 배경 타이포 가로 패럴랙스 (Since, 1959) */
  var px = [].slice.call(document.querySelectorAll('[data-px]'));
  var ticking = false;
  function parallax() {
    var vh = window.innerHeight;
    px.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.height || r.bottom < -200 || r.top > vh + 200) return;
      var mid = r.top + r.height / 2 - vh / 2;
      el.style.translate = (mid * parseFloat(el.getAttribute('data-px'))).toFixed(1) + 'px 0';
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
  window.addEventListener('resize', parallax);
  parallax();
})();
