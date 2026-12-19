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
  for (const [id, code, label] of BTN) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.innerHTML = label;
    const held = new Set();
    const down = e => {
      e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* 손가락이 이미 떨어짐 */ } held.add(e.pointerId);
      b.classList.add('on');
      // 조이패드와 같은 규칙: 첫 화면·일시정지에서 A = 고르기, 클리어·게임 오버에서 A = 다시, Ⅱ = 단계 선택
      const ended = state === 'clear' || state === 'over';
      const c = code === 'Space' ? (state === 'menu' || state === 'pause' ? 'Enter' : ended ? 'KeyR' : 'Space')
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
  }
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
