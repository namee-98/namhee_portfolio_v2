/* =========================================================
   Hero mug — real 3D (three.js), spun by scroll (ref. atolldigital.com)
   Look & size follow Figma "cup 3". Glaze / beads / coffee are drawn on canvas
   (js/cup-tex.js) so the surface stays crisp and seamless while it spins.
   cover.js writes window.__cupPose = { ry, rz, rx } (deg) every frame.
   If WebGL or the CDN is unavailable the original cup.webp stays visible.

   일반 스크립트(모듈 아님) : 사이트 파일을 내려받아 file:// 로 열면 브라우저가 로컬 모듈 파일(import './x.js')을
   CORS로 막아 3D가 안 뜨고 사진 컵으로 대체됨 → 로컬 파일은 일반 <script>로 읽고, three.js만 CDN에서 import()
   (CDN은 CORS 허용이라 file:// 에서도 로드됨). 모바일(~767px)은 기존처럼 3D를 불러오지 않음.
   ========================================================= */
(function () {
'use strict';
if (matchMedia('(max-width: 767px)').matches) return;
var tex = window.CupTex;
if (!tex) return;
var glazeCanvas = tex.glazeCanvas, beadCanvas = tex.beadCanvas, coffeeCanvas = tex.coffeeCanvas;
Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]).then(function (mods) {
const THREE = mods[0], RoomEnvironment = mods[1].RoomEnvironment;


const canvas = document.getElementById('cup3d');

let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  // Neutral : ACES보다 하이라이트 색이 덜 빠져서 사진의 웜 크림 톤이 유지됨
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .97;
  // 그림자 : 손잡이 구슬과 몸통이 서로 빛을 가려 붙어 있는 느낌이 나도록 (부드러운 VSM)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .4;

  // Figma cup 3 : body 346px wide in a 654px box → canvas (150% of box) shows 5.67 units
  const camera = new THREE.PerspectiveCamera(20, 1, .1, 100);
  const VIEW = 5.67;
  camera.position.set(0, 0, VIEW / (2 * Math.tan(THREE.MathUtils.degToRad(10))));

  const key = new THREE.DirectionalLight(0xffeedd, 1.5); key.position.set(-4, 6, 5); scene.add(key);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 });
  key.shadow.radius = 7; key.shadow.blurSamples = 16; key.shadow.bias = -.0006;
  const rim = new THREE.DirectionalLight(0xd6e4ff, .7); rim.position.set(5, 2, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff0de, 0x2a2420, .45));

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const canvasTex = (cv, wrapS) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
    if (wrapS) t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  const glazeMap = canvasTex(glazeCanvas(), true);
  // 몸통 AO : 손잡이가 붙는 자리(u .25 = +x 방향)에 접촉 그림자, 손잡이 안쪽 몸통은 은은하게 어둡게
  const aoCanvas = (() => {
    const W = 1024, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh);
    const vOf = y => 1 - y / (2.39 - .07);          // canvas y (위가 0) ← 몸통 높이
    const blob = (u, y, rx, ry, a) => {
      const cx = u * W, cy = vOf(y) * Hh;
      g.save(); g.translate(cx, cy); g.scale(rx * W, ry * Hh);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.45, `rgba(0,0,0,${a * .55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    };
    blob(.25, 2.02, .075, .16, .75);   // 위 구슬 접합부
    blob(.25, .5, .075, .16, .75);     // 아래 구슬 접합부
    blob(.25, 1.26, .07, .42, .32);    // 손잡이 안쪽 고리 영역
    return c;
  })();
  const aoMap = new THREE.CanvasTexture(aoCanvas); aoMap.wrapS = THREE.RepeatWrapping;
  const innerMap = canvasTex(glazeCanvas({ w: 1024, h: 512, drips: false, fine: 1600, mid: 50, stars: 14, seed: 41 }), true);
  const beadMap = canvasTex(beadCanvas(), true);
  const coffeeMap = canvasTex(coffeeCanvas());

  // glossy glazed ceramic : 맑은 클리어코트 + 약한 자체광으로 사진처럼 밝은 크림색 유지
  const ceramic = map => new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .06,
    roughness: .4, clearcoat: .7, clearcoatRoughness: .08, specularIntensity: .4 });
  const glaze = ceramic(glazeMap), bead = ceramic(beadMap);
  let coffeeEnv = null;

  // 몸통 광택 : 손잡이 구슬처럼 반짝이도록 세로로 긴 소프트박스(스튜디오 조명) 반사를 몸통에만 입힘
  // 카메라 기준으로 고정된 반사라 컵이 돌아도 하이라이트 띠는 제자리에 남아 유약 광택처럼 보임
  {
    const studio = new THREE.Scene();
    studio.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x1c1b1a, side: THREE.BackSide })));
    const panel = (w, h, x, y, z, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * .98, k * .94), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    };
    // 사진 광택 : 몸통은 넓고 부드러운 반사(큰 소프트박스), 구슬·입구에는 작고 쨍한 하이라이트(작은 창)
    panel(3.2, 10, -4.6, 1, 4.6, 5);      // 왼쪽 앞 : 넓은 소프트박스 → 몸통의 은은한 세로 광
    panel(.9, 2.2, -3.2, 3.6, 5.8, 40);   // 왼쪽 위 작은 창 : 구슬/입구에 맺히는 흰 핫스팟
    panel(.6, 8, 5.6, .5, 3.4, 6);        // 오른쪽 : 가는 보조 하이라이트(몸통 오른쪽 가장자리)
    panel(8, 2.4, 0, 8, 1, 5);            // 위 : 입구 테두리 반짝임
    panel(6, 4, 0, -2, -8, .8);           // 뒤 : 은은한 림
    const studioEnv = pmrem.fromScene(studio, .02).texture;
    glaze.envMap = studioEnv; glaze.envMapIntensity = 1;
    glaze.roughness = .3; glaze.clearcoat = 1; glaze.clearcoatRoughness = .1; glaze.specularIntensity = .6;
    // 구슬 : 곡률이 커서 작은 창이 또렷한 흰 점으로 맺히도록 매끈하게
    bead.envMap = studioEnv; bead.envMapIntensity = 1.3;
    bead.roughness = .22; bead.clearcoat = 1; bead.clearcoatRoughness = .025; bead.specularIntensity = .8;
    coffeeEnv = studioEnv;
    bead.envMapIntensity = 1.05;   // 구슬만 따로 번쩍이지 않도록 몸통과 비슷한 반사
  }
  // 몸통 AO는 간접광·반사만 가리므로, 직접광에도 같은 접촉 그림자를 곱해 줌
  glaze.aoMap = aoMap; glaze.aoMapIntensity = 1;
  glaze.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight *= mix(1.0, texture2D(aoMap, vAoMapUv).r, .55);\n#include <opaque_fragment>');
  };
  // 안쪽 벽 : 입구 테두리(glaze)와 같은 재질·광택으로 맞춰 경계에 생기던 회색 띠/선 제거
  const inner = glaze.clone(); inner.map = innerMap; inner.emissiveMap = innerMap; inner.aoMap = null; inner.onBeforeCompile = () => {};
  inner.side = THREE.DoubleSide; inner.emissiveIntensity = .3; inner.envMapIntensity = .6;
  // 커피 : 짙은 에스프레소 + 크레마. 아주 매끈한 수면(낮은 거칠기)에 환경 반사는 은은하게
  // 조명에 뿌옇게 뜨지 않도록 확산광은 줄이고(color) 텍스처 색을 자체광으로 유지, 하이라이트만 작게 맺힘
  // 크레마 텍스처 색을 그대로 살리도록 자체광 비중을 높이고, 젖은 수면 느낌은 얇은 클리어코트 반사로만
  // 톤매핑을 끄고 자체광 위주로 → 텍스처의 크레마 금갈색(사진 실측값)이 어둡게 눌리지 않고 그대로 보임
  const coffee = new THREE.MeshPhysicalMaterial({ map: coffeeMap, color: 0x262626, emissiveMap: coffeeMap, emissive: 0xffffff, emissiveIntensity: .9,
    roughness: .35, metalness: 0, specularIntensity: .2, clearcoat: .5, clearcoatRoughness: .12,
    envMap: coffeeEnv, envMapIntensity: .1 });
  coffee.toneMapped = false;
  coffeeMap.anisotropy = Math.min(16, maxAniso);

  // proportions measured on the photo (radius 1 = 173px)
  const H = 2.39, RO = 1, RI = .93;
  const outerPts = [[0, 0], [.86, 0], [.95, .03], [.99, .1], [RO, .2], [RO, H - .07], [.997, H - .025], [.982, H - .004], [.965, H], [.947, H - .008], [RI + .003, H - .04], [RI, H - .07]]
    .map(p => new THREE.Vector2(p[0], p[1]));
  const outerGeo = new THREE.LatheGeometry(outerPts, 180);
  { const pos = outerGeo.attributes.position, uv = outerGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(1, pos.getY(i) / (H - .07))); }
  const innerGeo = new THREE.LatheGeometry([[RI, H - .07], [RI, .28], [.88, .21], [0, .2]].map(p => new THREE.Vector2(p[0], p[1])), 180);

  const body = new THREE.Group(); body.position.y = -H / 2;
  const outerMesh = new THREE.Mesh(outerGeo, glaze); outerMesh.castShadow = outerMesh.receiveShadow = true;
  const innerMesh = new THREE.Mesh(innerGeo, inner); innerMesh.receiveShadow = true;
  body.add(outerMesh, innerMesh);
  // 수면 : 방사형으로 잘게 나눈 원판 → 정점을 움직여 찰랑임 표현
  const surfGeo = new THREE.RingGeometry(0, RI - .001, 128, 18);
  const surfPos = surfGeo.attributes.position;
  const surfR = new Float32Array(surfPos.count), surfA = new Float32Array(surfPos.count);
  for (let i = 0; i < surfPos.count; i++) { const x = surfPos.getX(i), y = surfPos.getY(i); surfR[i] = Math.hypot(x, y) / RI; surfA[i] = Math.atan2(y, x); }
  coffeeMap.center.set(.5, .5);
  const surf = new THREE.Mesh(surfGeo, coffee);
  surf.rotation.x = -Math.PI / 2; surf.position.y = H - .14; body.add(surf);   // 수면을 입구에서 살짝 내려 잔 안쪽 벽이 얇게 보이도록
  // bead handle — centres measured on the photo
  const BR = .285;
  const beadGeo = new THREE.SphereGeometry(BR, 48, 32);
  const beadPts = [[1.2, 2.02], [1.68, 1.78], [1.8, 1.25], [1.67, .76], [1.19, .5]];
  // 구슬 AO : 몸통 쪽을 향한 면, 이웃 구슬과 맞닿는 면을 어둡게 → 손잡이가 몸통에 붙어 하나로 보이게
  const beadMat = bead;
  beadMat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float ao;\nvarying float vAo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao;');
    sh.fragmentShader = 'varying float vAo;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= vAo;\n#include <opaque_fragment>');
  };
  const sat = v => Math.min(1, Math.max(0, v));
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpD = new THREE.Vector3();
  beadPts.forEach((p, i, a) => {
    const geo = beadGeo.clone();
    const m = new THREE.Mesh(geo, beadMat);
    m.position.set(p[0], p[1], 0);
    const n = a[Math.min(i + 1, a.length - 1)], q = a[Math.max(i - 1, 0)];
    m.rotation.set(0, i * 1.3, Math.atan2(n[1] - q[1], n[0] - q[0]) - Math.PI / 2);   // UV poles hidden inside the neighbours
    m.updateMatrix();
    const pos = geo.attributes.position, nor = geo.attributes.normal, ao = new Float32Array(pos.count);
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrix);
    for (let k = 0; k < pos.count; k++) {
      tmpV.fromBufferAttribute(pos, k).applyMatrix4(m.matrix);           // 몸통 좌표
      tmpN.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      // 몸통(반지름 1 원기둥)까지 거리와 그쪽을 향하는 정도
      const rr = Math.hypot(tmpV.x, tmpV.z), dBody = rr - 1;
      const toAxis = -(tmpN.x * tmpV.x + tmpN.z * tmpV.z) / (rr || 1);
      let occ = sat(1 - dBody / .55) * sat(toAxis * .7 + .3) * .9;
      // 이웃 구슬
      a.forEach((o, j) => {
        if (j === i) return;
        tmpD.set(o[0] - tmpV.x, o[1] - tmpV.y, -tmpV.z);
        const dist = tmpD.length() - BR; tmpD.normalize();
        occ += sat(1 - dist / .22) * sat(tmpN.dot(tmpD) * .8 + .2) * .8;
      });
      ao[k] = 1 - .6 * sat(occ);
    }
    geo.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    m.castShadow = m.receiveShadow = true;
    body.add(m);
  });

  const spin = new THREE.Group(); spin.add(body);
  const pitch = new THREE.Group(); pitch.add(spin);
  const off = new THREE.Group(); off.add(pitch); off.position.set(-.546, .04, 0);   // body axis sits left of the box centre (photo)
  const roll = new THREE.Group(); roll.add(off); scene.add(roll);                   // roll turns around the box centre, like the photo

  // 찰랑임 : 기본 잔물결 + 컵이 기울거나 돌 때 생기는 흔들림(감쇠 스프링)
  let sx = 0, sz = 0, vx = 0, vz = 0, prev = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function slosh(t, dt, p) {
    if (prev) {
      const dRz = p.rz - prev.rz, dRx = p.rx - prev.rx, dRy = p.ry - prev.ry;
      vx += (-dRz * .008 + dRy * .0008); vz += (dRx * .008 + dRy * .0005);
    }
    prev = { rz: p.rz, rx: p.rx, ry: p.ry };
    const K = 60, C = 1.6;
    vx += (-K * sx - C * vx) * dt; vz += (-K * sz - C * vz) * dt;
    sx += vx * dt; sz += vz * dt;
    sx = THREE.MathUtils.clamp(sx, -.03, .03); sz = THREE.MathUtils.clamp(sz, -.03, .03);
    const ix = .007 * Math.sin(t * 2.3) + .003 * Math.sin(t * 3.7 + 1.3);
    const iz = .006 * Math.sin(t * 1.9 + .8) + .003 * Math.sin(t * 4.1);
    const ax = sx + ix, az = sz + iz;
    // 수면 전체가 한 평면으로 기울며 출렁임 → 법선도 하나로 계산(이음매·동심원 하이라이트로 생기던 회색 선 제거)
    for (let i = 0; i < surfPos.count; i++) {
      const r = surfR[i], a = surfA[i];
      surfPos.setZ(i, ax * r * Math.cos(a) + az * r * Math.sin(a));
    }
    surfPos.needsUpdate = true;
    const nl = Math.hypot(ax / RI, az / RI, 1), nx = -ax / RI / nl, ny = -az / RI / nl, nz = 1 / nl;
    const nrm = surfGeo.attributes.normal;
    for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, nx, ny, nz);
    nrm.needsUpdate = true;
    coffeeMap.rotation = .03 * Math.sin(t * .9);
  }

  let w0 = 0, h0 = 0, last = '', dirty = true, tPrev = performance.now();
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === w0 && h === h0)) return false;
    w0 = w; h0 = h; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    return true;
  }
  const D = THREE.MathUtils.degToRad;
  (function frame(now) {
    now = now || performance.now();
    const dt = Math.min(.05, (now - tPrev) / 1000); tPrev = now;
    const p = window.__cupPose || { ry: 0, rz: -14, rx: 19 };
    const k = p.ry.toFixed(2) + '|' + p.rz.toFixed(2) + '|' + p.rx.toFixed(2);
    const live = !reduce && window.__cupVisible !== false && !document.hidden;   // 화면에 보일 때만 매 프레임 렌더
    if (live) slosh(now / 1000, dt, p);
    if (resize() || dirty || live || k !== last) {
      last = k; dirty = false;
      spin.rotation.y = D(p.ry); pitch.rotation.x = D(p.rx); roll.rotation.z = D(p.rz);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  })();
  document.body.classList.add('cup-3d');
}

}).catch(function () { /* 3D 불가(오프라인·WebGL 없음) → cover.js 가 4초 뒤 사진 컵으로 대체 */ });
})();
