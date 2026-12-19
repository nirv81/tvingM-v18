// 폰·태블릿용 화면 터치 버튼 (가상 패드). 조이패드가 연결되어 있으면 숨김.
// 버튼을 누르면 키보드 키를 누른 것처럼 게임에 전달함 (game.js의 keyDown / keyUp).
{
  const touchDevice = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const pad = document.getElementById('touch');
  // [버튼 id, 보내는 키, 글자]
  const BTN = [
    ['t-left', 'ArrowLeft', '◀'], ['t-right', 'ArrowRight', '▶'], ['t-down', 'ArrowDown', '▼'],
    ['t-jump', 'Space', 'A<small>점프</small>'], ['t-sword', 'KeyJ', 'X<small>검</small>'],
    ['t-gun', 'KeyK', 'B<small>총</small>'], ['t-dash', 'ShiftLeft', 'RT<small>대시</small>'],
    ['t-half', 'KeyQ', 'LB<small>50%</small>'], ['t-full', 'KeyE', 'RB<small>100%</small>'],
    ['t-map', 'KeyM', '지도'], ['t-menu', 'Escape', 'Ⅱ'],
  ];
  // ---- 가로 화면 버튼 배치: 묶음 4개의 위치(화면 비율 %)·크기·진하기. ✥ 버튼으로 바꾸고 이 기기에 저장 ----
  const LAYOUT_KEY = 'mecha-labyrinth-touch-layout';
  const DEFAULT_LAYOUT = { size: 1, alpha: 0.45, pos: { dpad: [13, 76], acts: [87, 74], heal: [11, 33], sys: [86, 30] } };
  let layout;
  try { layout = JSON.parse(localStorage.getItem(LAYOUT_KEY)); } catch (_) { layout = null; }
  if (!layout?.pos) layout = structuredClone(DEFAULT_LAYOUT);
  const groups = [...pad.querySelectorAll('.grp')];
  let editing = false;
  const landscapeTouch = () => document.body.classList.contains('touch') && matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
  function applyLayout() {
    pad.style.setProperty('--s', layout.size);
    pad.style.setProperty('--a', layout.alpha);
    const on = landscapeTouch();
    for (const g of groups) {
      const [x, y] = layout.pos[g.dataset.g] || DEFAULT_LAYOUT.pos[g.dataset.g];
      g.style.left = on ? x + '%' : ''; g.style.top = on ? y + '%' : '';
    }
    if (on) keepInside();
    const se = document.getElementById('te-size'), ae = document.getElementById('te-alpha');
    if (se) se.textContent = Math.round(layout.size * 100) + '%';
    if (ae) ae.textContent = Math.round(layout.alpha * 100) + '%';
  }
  // 묶음이 화면 밖으로 나가지 않게 (크기를 키웠거나 화면이 작은 폰)
  function keepInside() {
    for (const g of groups) {
      const r = g.getBoundingClientRect(), p = layout.pos[g.dataset.g];
      let dx = 0, dy = 0;
      if (r.left < 4) dx = 4 - r.left; else if (r.right > innerWidth - 4) dx = innerWidth - 4 - r.right;
      if (r.top < 4) dy = 4 - r.top; else if (r.bottom > innerHeight - 4) dy = innerHeight - 4 - r.bottom;
      if (dx || dy) { p[0] += dx / innerWidth * 100; p[1] += dy / innerHeight * 100; g.style.left = p[0] + '%'; g.style.top = p[1] + '%'; }
    }
  }
  const saveLayout = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (_) { /* 저장 못 해도 이번 판은 그대로 */ } };
  const editBox = document.getElementById('touch-edit');
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('touch-editing', on);
    editBox.hidden = !on;
    if (on && state === 'play') keyDown('Escape'), keyUp('Escape');   // 바꾸는 동안 게임은 일시정지
    if (!on) saveLayout();
    applyLayout();
  }
  document.getElementById('t-edit')?.addEventListener('click', () => { if (landscapeTouch()) setEditing(!editing); });
  editBox?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'te-done') return setEditing(false);
    if (b.id === 'te-reset') { layout = structuredClone(DEFAULT_LAYOUT); applyLayout(); return; }
    const d = +b.dataset.d;
    if (b.dataset.k === 'size') layout.size = Math.max(0.7, Math.min(1.5, Math.round((layout.size + d * 0.1) * 10) / 10));
    if (b.dataset.k === 'alpha') layout.alpha = Math.max(0.15, Math.min(1, Math.round((layout.alpha + d * 0.1) * 100) / 100));
    applyLayout();
  });
  // 고치는 중에는 묶음을 끌어서 옮김
  for (const g of groups) {
    let drag = null;
    g.addEventListener('pointerdown', e => {
      if (!editing) return;
      e.preventDefault(); e.stopPropagation();
      const p = layout.pos[g.dataset.g];
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: p[0], py: p[1] };
      try { g.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ }
    }, true);
    g.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = layout.pos[g.dataset.g];
      p[0] = Math.max(0, Math.min(100, drag.px + (e.clientX - drag.sx) / innerWidth * 100));
      p[1] = Math.max(0, Math.min(100, drag.py + (e.clientY - drag.sy) / innerHeight * 100));
      g.style.left = p[0] + '%'; g.style.top = p[1] + '%';
    });
    for (const ev of ['pointerup', 'pointercancel']) g.addEventListener(ev, () => { if (drag) { drag = null; keepInside(); } });
  }
  for (const [id, code, label] of BTN) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.innerHTML = label;
    const held = new Set();
    if (id === 't-edit') continue;
    const down = e => {
      if (editing) return;
      e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* 손가락이 이미 떨어짐 */ } held.add(e.pointerId);
      b.classList.add('on');
      // 조이패드와 같은 규칙: 첫 화면·일시정지에서 A = 고르기, 클리어·게임 오버에서 A = 다시, Ⅱ = 단계 선택
      const ended = state === 'clear' || state === 'over';
      const c = code === 'Space' ? (state === 'menu' || state === 'pause' || state === 'quit' ? 'Enter' : ended ? 'KeyR' : 'Space')
              : code === 'Escape' && ended ? 'Enter' : code;
      b.dataset.sent = c; keyDown(c);
      navigator.vibrate?.(8);
    };
    const up = e => {
      if (!held.delete(e.pointerId) || held.size) return;
      b.classList.remove('on'); keyUp(b.dataset.sent || code);
    };
    b.addEventListener('pointerdown', down);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  // 조이패드가 연결되면 숨기고, 빠지면 다시 보여 줌
  const padConnected = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []).some(g => g && g.connected);
  function refresh() {
    const show = touchDevice && !padConnected();
    pad.hidden = !show;
    document.body.classList.toggle('touch', show);
    if (!landscapeTouch() && editing) setEditing(false);
    applyLayout();
  }
  addEventListener('resize', applyLayout);
  // 폰 가로 화면: 주소창에 가려지지 않게, 실제로 보이는 높이를 CSS 변수(--app-h)로 계속 알려 줌
  const vv = window.visualViewport;
  const fitHeight = () => document.documentElement.style.setProperty('--app-h', Math.round(vv ? vv.height : innerHeight) + 'px');
  (vv || window).addEventListener('resize', fitHeight);
  addEventListener('orientationchange', () => setTimeout(fitHeight, 300));
  fitHeight();
  // 가로 화면에서 처음 터치하면 전체 화면으로 (주소창이 아예 사라짐, 안드로이드 크롬 등 지원하는 브라우저만)
  addEventListener('pointerdown', () => {
    if (!touchDevice || document.fullscreenElement || !matchMedia('(orientation: landscape)').matches) return;
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch (_) { /* 미리보기 창 등에서는 막힘 */ }
  }, { passive: true });
  addEventListener('gamepadconnected', refresh);
  addEventListener('gamepaddisconnected', refresh);
  setInterval(refresh, 1000);
  refresh();
}

// 홈 화면에 앱처럼 설치 (PWA). claude.ai 미리보기 안에서는 브라우저가 막아서, 일반 웹 주소에 올렸을 때만 동작함.
{
  let deferred = null;
  const btn = document.getElementById('install-btn');
  try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* 미리보기 창에서는 무시 */ }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (btn) btn.hidden = false; });
  btn?.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; btn.hidden = true; });
  addEventListener('appinstalled', () => { if (btn) btn.hidden = true; });
}
