// 바이옴 효과 30종 (FJ 요청: 처음 15개 → v1.1.0에서 나머지 15개도, 황금 금고는 보물 상자로). 어떤 바이옴에 어떤 효과가 붙는지는 levels.js의 BIOME_FX.
// game.js가 부르는 곳: fxPhys(물리 값), fxUpdate(매 프레임), fxDash(대시 시작), fxLanded(착지), fxWallBump(벽에 부딪힘),
//                       fxEnemyTime(적 시간 배율), fxDrawBack/fxDrawFront(그리기), fxEnter(방에 들어옴)
const FX_INFO = {
  heat:    { icon: '🔥', name: '열기',     desc: '오래 있으면 체력이 깎여요. 발판 그늘 밑은 괜찮아요' },
  lava:    { icon: '🌋', name: '용암 바닥', desc: '빛나는 바닥은 뜨거워요. 뛰어넘으세요' },
  slime:   { icon: '🟢', name: '끈적이 점액', desc: '바닥이 끈적여서 느려져요' },
  flesh:   { icon: '💓', name: '숨쉬는 벽', desc: '벽에 부딪히면 튕겨 나와요' },
  ice:     { icon: '🧊', name: '얼음 바닥', desc: '미끄러워요. 미리 멈추세요' },
  lowgrav: { icon: '🌌', name: '낮은 중력', desc: '점프가 높고 천천히 떨어져요' },
  station: { icon: '🛰', name: '중력 장치', desc: '중력이 약하고, 경보가 울리면 잠깐 무중력이 돼요' },
  swamp:   { icon: '🍄', name: '진흙 늪',   desc: '느려지지만 떠 있는 버섯 발판을 밟으면 높이 튀어요' },
  wind:    { icon: '🌬', name: '바람',     desc: '공중에 있으면 바람에 밀려요' },
  water:   { icon: '🌊', name: '물속',     desc: '느리지만 공중에서 점프를 계속 할 수 있어요(헤엄)' },
  dark:    { icon: '🌑', name: '어둠',     desc: '주인공 주변만 보여요' },
  flicker: { icon: '💡', name: '깜빡이는 조명', desc: '몇 초마다 잠깐 어두워져요' },
  slowmo:  { icon: '⏳', name: '느린 시간', desc: '적과 총알이 느려져요' },
  quantum: { icon: '⚛', name: '양자 공간', desc: '대시하면 순간이동! 적도 가끔 순간이동해요' },
  gold:    { icon: '💰', name: '황금 금고', desc: '적을 모두 쓰러뜨리면 보물 상자가 열려요 (+500점·체력 전부 회복)' },
  vines:   { icon: '🌿', name: '덩굴 벽',   desc: '공중에서 벽 쪽을 누르면 매달려 미끄러지고, 점프하면 벽 점프!' },
  spores:  { icon: '✨', name: '빛 포자',   desc: '떠다니는 빛 포자를 검으로 베면 하트 반 칸 회복' },
  flood:   { icon: '💧', name: '차오르는 물', desc: '물이 차올랐다 빠져요. 물에 잠기면 느려져요' },
  rockfall:{ icon: '🪨', name: '낙석',     desc: '천장에서 돌이 떨어져요. 바닥의 그림자를 피하세요' },
  harvest: { icon: '🍂', name: '수확',     desc: '이 방의 적을 모두 쓰러뜨리면 회복 아이템이 나와요' },
  thorns:  { icon: '🌵', name: '가시덤불', desc: '덤불이 문을 막고 있어요. 검으로 베어 길을 여세요' },
  roots:   { icon: '🌱', name: '뿌리',     desc: '바닥이 흔들리면 그 자리에서 뿌리가 솟구쳐요' },
  lasers:  { icon: '🔴', name: '네온 레이저', desc: '레이저가 깜빡이면 곧 켜져요. 켜졌을 땐 피하세요' },
  camera:  { icon: '📹', name: '감시 카메라', desc: '카메라 빛에 들키면 경보가 울리고 적이 나타나요' },
  conveyor:{ icon: '⏩', name: '컨베이어', desc: '바닥이 한쪽으로 움직여요' },
  nano:    { icon: '🧬', name: '나노 수리', desc: '적이 3초마다 체력을 1씩 회복해요. 빨리 쓰러뜨리세요' },
  magnet:  { icon: '🧲', name: '자석 크레인', desc: '자석이 켜지면 그쪽으로 끌려가요' },
  crystal: { icon: '💎', name: '반사 수정', desc: '총알이 벽에 한 번 튕겨요 (적 총알도)' },
  bell:    { icon: '🔔', name: '대성당 종', desc: '종이 울리면 적이 잠깐 기절해요' },
  alchemy: { icon: '⚗', name: '연금술 기운', desc: '' },
};
const ALCHEMY = { fast: '빨라졌어요!', jump: '점프가 높아졌어요!', tiny: '작아졌어요!', slow: '느려졌어요…' };
const CHEST = { x: 180, w: 34, h: 26 };       // = 4.5칸 (TS는 game.js에서 정해져서 숫자로 씀)   // 황금 금고 보물 상자 (왼쪽 바닥, 적은 4열 이후에 나옴)
const BEAM_Y = 360 - 62;                     // (바닥 윗면 360)          // 네온 레이저 높이: 서 있으면 머리 위, 바닥에서 점프하면 지나감
const fxData = id => ((level.fxData ||= {})[id] ||= {});   // 방마다 한 번만 일어나는 일 (포자·상자·경보 등)
const LAVA_COLS = [4, 5, 10, 11];   // 용암 바닥 칸 (바닥 구멍 7·8열, 아이템 자리 1·12열은 피함)
let fxState = {};
const roomFx = () => (level && BIOME_FX[level.biome[roomId]]?.id) || null;

function fxEnter(id) {
  const fx = BIOME_FX[level.biome[id]]?.id;
  fxState = { heat: 0, heatTick: 0, blinkT: 2 + Math.random() * 2,
              wind: (id.charCodeAt(0) + id.length) % 2 ? 1 : -1, mush: fx === 'swamp' ? floatingRuns() : [],
              rocks: [], rockT: 2, roots: [], rootT: 2.5, nanoT: 3, bellK: 0, flash: 0,
              belt: (id.charCodeAt(0) + id.length) % 2 ? 1 : -1, magX: (3 + Math.floor(Math.random() * 10)) * TS + TS / 2 };
  const d = fxData(id);
  if (d.hadEnemies === undefined) d.hadEnemies = (level.enemies[id] || []).some(e => !e.dead);
  if (fx === 'spores' && !d.spores) d.spores = [0, 1, 2].map(i => ({ x: (2.5 + i * 4 + Math.random() * 2.5) * TS, y: RH - TS - 55 - Math.random() * 60, taken: false }));
  if (fx === 'alchemy') {
    const k = ['fast', 'jump', 'tiny', 'slow'][Math.floor(Math.random() * 4)];
    fxState.buff = k;
    if (k === 'tiny') { player.x += 4; player.y += 10; player.w = 16; player.h = 20; }
    return `⚗ 연금술 기운: ${ALCHEMY[k]} (이 방에서만)`;
  }
  return fx ? `${FX_INFO[fx].icon} ${FX_INFO[fx].name}: ${FX_INFO[fx].desc}` : '';
}
// 방을 나갈 때: 연금술로 작아졌던 몸을 원래대로
function fxLeave() {
  const p = player;
  if (p && p.h !== 30) { p.x -= 4; p.y -= 10; p.w = 24; p.h = 30; }
}
const floorTop = () => (ROWS - 1) * TS;
// 차오르는 물: 14초 주기로 바닥에서 3칸 높이까지
const waterTop = () => floorTop() - 3 * TS * (0.5 - 0.5 * Math.cos(roomT * Math.PI * 2 / 14));
const underwater = () => roomFx() === 'flood' && player.y + player.h / 2 > waterTop();
const laserPhase = () => { const t = roomT % 4.5; return t >= 3.2 ? 'on' : t >= 2.5 ? 'warn' : 'off'; };
const magnetPhase = () => { const t = roomT % 6; return t >= 4 ? 'on' : t >= 3.3 ? 'warn' : 'off'; };
function cameraAngle() { return Math.PI / 2 + Math.sin(roomT * 0.9) * 0.95; }
// 바닥(또는 발판) 높이: x 위치에서 아래로 처음 밟히는 곳
function groundBelow(x, y0 = TS) {
  for (let r = Math.max(2, Math.floor(y0 / FT)); r < FR; r++) {   // 작은 타일(20px) 단위로 내려가며
    if (solidAt(x, r * FT + 1) || (r % 2 === 0 && oneWayAt(r / 2, Math.floor(x / TS))) || fineOneWay(x, r * FT + 1)) return r * FT;
  }
  return RH + 40;
}
const playerSafe = () => player.inv > 0 || player.dashT > 0;
function heal(n, x, y) {
  const p = player;
  p.hp = Math.min(MAX_HP, p.hp + n);
  burst(x, y, '#9dffb0', 14, 160); floatText(x, y - 8, n >= MAX_HP ? '체력 전부 회복!' : '+♥½', '#9dffb0'); sfx('potion');
}

// 궤도 정거장: 12초마다 8.5초에 경보, 9~11.5초 무중력
function stationPhase() { const t = roomT % 12; return t >= 9 && t < 11.5 ? 'zero' : t >= 8.3 && t < 9 ? 'alarm' : 'normal'; }

// 주인공 물리 값 (보통 방은 기본 값 그대로)
function fxPhys() {
  const P = { grav: GRAVITY, speed: SPEED, accGround: ACC_GROUND, maxFall: MAX_FALL, jumpV: JUMP_V, swim: false };
  switch (roomFx()) {
    case 'slime':   P.speed *= 0.6; break;
    case 'ice':     P.accGround = 450; break;
    case 'lowgrav': P.grav *= 0.5; P.maxFall *= 0.6; break;
    case 'station': if (stationPhase() === 'zero') { P.grav *= 0.05; P.maxFall = 120; } else { P.grav *= 0.7; P.maxFall *= 0.8; } break;
    case 'swamp':   P.speed *= 0.7; break;
    case 'water':   P.grav *= 0.45; P.maxFall = 230; P.speed *= 0.8; P.jumpV *= 0.8; P.swim = true; break;
    case 'flood':   if (underwater()) { P.speed *= 0.65; P.grav *= 0.7; P.jumpV *= 0.84; P.maxFall = 260; } break;
    case 'alchemy':
      if (fxState.buff === 'fast') P.speed *= 1.3;
      if (fxState.buff === 'jump') P.jumpV *= 1.12;
      if (fxState.buff === 'slow') P.speed *= 0.75;
      break;
  }
  return P;
}
const fxEnemyTime = () => roomFx() === 'slowmo' ? 0.7 : 1;

// 주인공 바로 위(3칸 안)에 벽·발판이 있으면 그늘
function inShade() {
  const p = player, c1 = Math.floor((p.x + 2) / TS), c2 = Math.floor((p.x + p.w - 3) / TS), r0 = Math.floor(p.y / TS);
  for (let r = r0 - 1; r >= Math.max(1, r0 - 3); r--) for (const c of [c1, c2]) if (tiles[r]?.[c] === 1) return true;
  for (let y = p.y - FT; y >= Math.max(TS, p.y - 3 * TS); y -= FT) for (const x of [p.x + 2, p.x + p.w - 3]) if (fineOneWay(x, y)) return true;   // 작은 발판 그늘
  return false;
}
function onLava() {
  const p = player;
  if (!p.onGround || Math.abs(p.y + p.h - (ROWS - 1) * TS) > 2) return false;
  const cx = Math.floor((p.x + p.w / 2) / TS);
  return LAVA_COLS.includes(cx);
}

// 매 프레임: 피해가 나는 효과는 true를 돌려주면 game.js가 그 프레임을 멈춤(쓰러짐)
function fxUpdate(dt) {
  const fx = roomFx(), p = player;
  if (!fx) return false;
  if (fx === 'heat') {
    if (inShade()) fxState.heat = Math.max(0, fxState.heat - dt * 2);
    else fxState.heat += dt;
    if (fxState.heat > 8) {
      fxState.heatTick += dt;
      if (fxState.heatTick >= 4) { fxState.heatTick = 0; say('🔥 너무 더워요! 그늘로 가거나 빨리 지나가세요.', 1.6); if (hurtPlayer(null, 1)) return true; }
    } else fxState.heatTick = 0;
  }
  if (fx === 'lava' && onLava() && p.inv <= 0) {
    burst(p.x + p.w / 2, p.y + p.h, '#ff8a1b', 14, 200);
    if (hurtPlayer(null, 1)) return true;
    p.vy = -520; p.onGround = false;
  }
  if (fx === 'wind' && !p.onGround && !(p.dashT > 0)) moveAxis('x', fxState.wind * 110 * dt);
  if (fx === 'station' && stationPhase() === 'alarm' && !fxState.alarmed) { fxState.alarmed = true; sfx('locked'); say('🛰 경보! 곧 무중력이 돼요.', 1.2); }
  if (fx === 'station' && stationPhase() === 'normal') fxState.alarmed = false;
  if (fxUpdateNew(fx, dt)) return true;
  if (fx === 'quantum' && (fxState.blinkT -= dt) <= 0) {   // 적 하나가 순간이동
    fxState.blinkT = 3 + Math.random() * 2;
    const list = enemies.filter(e => !e.T.heavy && !e.exiting);
    const e = list[Math.floor(Math.random() * list.length)];
    if (e) {
      const pcx = p.x + p.w / 2;
      for (let k = 0; k < 6; k++) {
        const nx = Math.max(TS, Math.min(W - TS - e.w, e.x + (Math.random() < 0.5 ? -1 : 1) * (80 + Math.random() * 60)));
        if (Math.abs(nx + e.w / 2 - pcx) > 120) { burst(e.x + e.w / 2, e.y + e.h / 2, '#50d3ff', 10, 160); e.x = nx; burst(e.x + e.w / 2, e.y + e.h / 2, '#50d3ff', 10, 160); break; }
      }
    }
  }
  return false;
}

// 양자 공간: 대시 = 짧은 순간이동 (벽은 못 뚫음)
function fxDash(dir) {
  if (roomFx() !== 'quantum') return false;
  const p = player;
  burst(p.x + p.w / 2, p.y + p.h / 2, '#50d3ff', 14, 200);
  moveAxis('x', dir * 120);
  burst(p.x + p.w / 2, p.y + p.h / 2, '#50d3ff', 14, 200);
  p.dashT = 0.05;
  return true;
}
// 진흙 늪: 떠 있는 발판(버섯)에 내려앉으면 높이 튀어 오름
function fxLanded() {
  if (roomFx() !== 'swamp') return;
  const p = player, feet = p.y + p.h, cx = p.x + p.w / 2;
  if (fxState.mush.some(m => Math.abs(m.y - feet) < 2 && cx >= m.x0 && cx <= m.x1)) {
    p.vy = -JUMP_V * 1.3; p.onGround = false; sfx('jump'); burst(cx, p.y + p.h, '#b98fd0', 12, 180);
  }
}
// 살덩이 미궁: 벽에 세게 부딪히면 튕겨 나옴
function fxWallBump(vx) {
  if (roomFx() !== 'flesh' || Math.abs(vx) < 120) return;
  const p = player; p.kb = 0.14; p.kbDir = -Math.sign(vx); p.vy = Math.min(p.vy, -160);
  burst(vx > 0 ? p.x + p.w : p.x, p.y + p.h / 2, '#e08a77', 8, 140); sfx('land');
}

// 떠 있는 발판 줄 (buildBackground와 같은 기준)
function floatingRuns() {
  const runs = [];
  for (let r = 1; r < ROWS - 1; r++) {
    let c = 1;
    while (c < COLS - 1) {
      if (tiles[r][c] === 1 && !isWall(r - 1, c) && !isWall(r + 1, c)) {
        let e = c; while (e + 1 < COLS - 1 && tiles[r][e + 1] === 1 && !isWall(r - 1, e + 1) && !isWall(r + 1, e + 1)) e++;
        if (tiles[r][c - 1] !== 1 && tiles[r][e + 1] !== 1) runs.push({ y: r * TS, x0: c * TS, x1: (e + 1) * TS });
        c = e + 1;
      } else c++;
    }
  }
  for (const pl of roomLayout(roomId)) runs.push({ y: pl.r * FT, x0: pl.c0 * FT, x1: (pl.c1 + 1) * FT });   // 작은 타일 발판
  return runs;
}

// 그리기: 방 타일 위 (용암·버섯·벽 맥박)
function fxDrawBack() {
  const fx = roomFx(); if (!fx) return;
  const t = roomT;
  fxDrawNew(fx, t);
  if (fx === 'lava') {
    const y = (ROWS - 1) * TS;
    for (const c of LAVA_COLS) {
      const g = ctx.createLinearGradient(0, y - 6, 0, y + 14);
      g.addColorStop(0, 'rgba(255,200,60,.95)'); g.addColorStop(0.4, 'rgba(255,110,20,.95)'); g.addColorStop(1, 'rgba(160,30,10,.9)');
      ctx.fillStyle = g; ctx.fillRect(c * TS, y - 4, TS, 18);
      ctx.fillStyle = `rgba(255,240,160,${0.5 + Math.sin(t * 6 + c) * 0.3})`; ctx.fillRect(c * TS + ((t * 30 + c * 13) % 34), y - 3, 6, 2);
      if (Math.random() < 0.04) parts.push({ x: c * TS + Math.random() * TS, y: y - 4, vx: 0, vy: -80 - Math.random() * 60, life: 0.5, color: '#ffb347', size: 2 });
    }
  }
  if (fx === 'swamp') {
    for (const m of fxState.mush) {
      const x = (m.x0 + m.x1) / 2, y = m.y;
      ctx.fillStyle = '#7d4fa0'; ctx.beginPath(); ctx.ellipse(x, y - 2, 16, 9 + Math.sin(t * 4) * 1.5, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#f3d7ff'; for (const dx of [-8, 0, 7]) ctx.fillRect(x + dx - 1, y - 8 + (dx === 0 ? -2 : 0), 3, 3);
    }
  }
  if (fx === 'flesh') {
    const a = 0.18 + Math.sin(t * 2.4) * 0.1;
    ctx.fillStyle = `rgba(224,90,90,${a})`;
    ctx.fillRect(0, 0, TS, RH); ctx.fillRect(W - TS, 0, TS, RH); ctx.fillRect(0, 0, W, TS * 0.6);
  }
}
// 그리기: 맨 위 (어둠·깜빡임·열기·바람·무중력)
function fxDrawFront() {
  const fx = roomFx(); if (!fx) return;
  fxDrawFrontNew(fx);
  const p = player, px = p.x + p.w / 2, py = p.y + p.h / 2, t = roomT;
  if (fx === 'dark') {
    const g = ctx.createRadialGradient(px, py, 70, px, py, 220);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,2,8,.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, RH);
  }
  if (fx === 'flicker') {
    const ph = (t + 1) % 4.5;
    if (ph > 3.6) { ctx.fillStyle = `rgba(2,3,10,${ph > 3.75 && ph < 4.3 ? 0.88 : 0.5 + Math.random() * 0.3})`; ctx.fillRect(0, 0, W, RH); }
  }
  if (fx === 'heat' && fxState.heat > 3) {
    const k = Math.min(1, (fxState.heat - 3) / 5);
    ctx.fillStyle = `rgba(255,140,40,${0.05 + k * 0.15 + (fxState.heat > 8 ? Math.sin(t * 8) * 0.04 : 0)})`; ctx.fillRect(0, 0, W, RH);
    // 열기 게이지
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(px - 16, p.y - 12, 32, 4);
    ctx.fillStyle = fxState.heat > 8 ? '#ff4d4d' : '#ffb347'; ctx.fillRect(px - 16, p.y - 12, 32 * Math.min(1, fxState.heat / 8), 4);
  }
  if (fx === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const y = 50 + i * 37, x = ((t * 260 * fxState.wind + i * 173) % (W + 80) + W + 80) % (W + 80) - 40;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - fxState.wind * 34, y); ctx.stroke();
    }
  }
  if (fx === 'station') {
    const ph = stationPhase();
    if (ph === 'alarm') { ctx.fillStyle = `rgba(255,40,40,${0.12 + Math.sin(t * 20) * 0.08})`; ctx.fillRect(0, 0, W, RH); }
    if (ph === 'zero') { ctx.fillStyle = 'rgba(120,180,255,.08)'; ctx.fillRect(0, 0, W, RH); }
  }
  if (fx === 'water') { ctx.fillStyle = 'rgba(40,140,200,.12)'; ctx.fillRect(0, 0, W, RH); }
  if (fx === 'slowmo') { ctx.fillStyle = 'rgba(214,169,94,.08)'; ctx.fillRect(0, 0, W, RH); }
}

// ---------- v1.1.0 바이옴 효과 15종 + 황금 금고 ----------
function fxUpdateNew(fx, dt) {
  const p = player, pcx = p.x + p.w / 2, pcy = p.y + p.h / 2, d = fxData(roomId);
  const roomClear = () => d.hadEnemies && enemies.length === 0 && !(level.enemies[roomId] || []).some(e => !e.dead);
  if (fxState.flash > 0) fxState.flash -= dt;
  switch (fx) {
    case 'vines': {   // 벽에 매달려 천천히 미끄러짐
      const dir = (keys.ArrowLeft || keys.KeyA) ? -1 : (keys.ArrowRight || keys.KeyD) ? 1 : 0;
      fxState.cling = 0;
      if (!p.onGround && dir && p.vy > 0 && hits(p.x + dir * 2, p.y)) {
        fxState.cling = dir; p.vy = Math.min(p.vy, 70);
        if (Math.random() < 0.15) burst(dir > 0 ? p.x + p.w : p.x, p.y + p.h / 2, '#9fb270', 2, 40);
      }
      break;
    }
    case 'spores':
      for (const sp of d.spores || []) {
        if (sp.taken) continue;
        const sy = sp.y + Math.sin(roomT * 2 + sp.x) * 6;
        const box = { x: sp.x - 10, y: sy - 10, w: 20, h: 20 };
        if (p.attack > 0 && overlap(swordBox(), box)) { sp.taken = true; heal(1, sp.x, sy); }
      }
      break;
    case 'rockfall':
      if ((fxState.rockT -= dt) <= 0) {
        fxState.rockT = 2.2 + Math.random() * 1.5;
        const x = Math.max(TS + 10, Math.min(W - TS - 10, pcx + (Math.random() - 0.5) * 120));
        fxState.rocks.push({ x, y: TS, vy: 0, warn: 0.9, gy: groundBelow(x) });
      }
      for (const r of fxState.rocks) {
        if (r.warn > 0) { r.warn -= dt; continue; }
        r.vy = Math.min(r.vy + GRAVITY * dt, MAX_FALL); r.y += r.vy * dt;
        if (r.y + 7 >= r.gy) { r.dead = true; burst(r.x, r.gy, '#8a8f7a', 10, 140); sfx('crumble'); continue; }
        if (!playerSafe() && overlap(p, { x: r.x - 8, y: r.y - 8, w: 16, h: 16 })) { r.dead = true; if (hurtPlayer(r.x, 1)) return true; }
      }
      fxState.rocks = fxState.rocks.filter(r => !r.dead);
      break;
    case 'harvest':
      if (!d.harvested && roomClear()) {
        d.harvested = true;
        (level.drops[roomId] ||= []).push({ x: W / 2 + (W / 2 - pcx > 0 ? 60 : -60), y: 2 * TS, vy: 0, kind: Math.random() < 0.5 ? 'half' : 'full', taken: false });
        say('🍂 수확! 회복 아이템이 떨어졌어요.', 2);
      }
      break;
    case 'roots':
      if ((fxState.rootT -= dt) <= 0) {
        fxState.rootT = 2.6 + Math.random() * 1.4;
        const x = Math.max(TS + 14, Math.min(W - TS - 14, pcx));
        if (solidAt(x, floorTop() + 2)) fxState.roots.push({ x, t: 0 });   // 바닥 구멍 위에서는 안 솟음
      }
      for (const r of fxState.roots) {
        r.t += dt;
        if (r.t < 0.8) { if (Math.random() < 0.4) burst(r.x + (Math.random() - 0.5) * 20, floorTop(), '#7a5230', 1, 60); continue; }
        if (r.t > 1.7) { r.dead = true; continue; }
        const hgt = Math.min(1, (r.t - 0.8) / 0.12) * 70;
        if (r.t < 0.95) addShake(2);
        if (!playerSafe() && overlap(p, { x: r.x - 11, y: floorTop() - hgt, w: 22, h: hgt })) { if (hurtPlayer(r.x, 1)) return true; }
      }
      fxState.roots = fxState.roots.filter(r => !r.dead);
      break;
    case 'lasers':
      if (laserPhase() === 'on' && !playerSafe() && p.y < BEAM_Y + 3 && p.y + p.h > BEAM_Y - 3 && p.x + p.w > TS && p.x < W - TS) {
        if (hurtPlayer(pcx - p.facing * 10, 1)) return true;
      }
      break;
    case 'camera': {
      if (d.alarmed) break;
      const dx = pcx - W / 2, dy = pcy - (TS + 6), a = Math.atan2(dy, dx), dist = Math.hypot(dx, dy);
      if (dist < 360 && Math.abs(a - cameraAngle()) < 0.2) {
        d.alarmed = true; fxState.flash = 1; sfx('locked'); addShake(4);
        say('📹 들켰어요! 경보가 울리고 적이 나타났어요!', 2.2);
        const kinds = Object.keys(ENEMY_TYPES).filter(k => ['crawl', 'hop', 'roll'].includes(ENEMY_TYPES[k].ai));
        const col = pcx < W / 2 ? 11 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 2);
        const info = { kind: kinds[Math.floor(Math.random() * kinds.length)], col, alarm: true };
        (level.enemies[roomId] ||= []).push(info);
        const e = makeEnemy(info, 0); enemies.push(e);
        burst(e.x + e.w / 2, e.y + e.h / 2, '#ff4d4d', 16, 200);
      }
      break;
    }
    case 'conveyor':
      if (p.onGround && Math.abs(p.y + p.h - floorTop()) < 2 && !(p.dashT > 0)) moveAxis('x', fxState.belt * 80 * dt);
      break;
    case 'nano':
      if ((fxState.nanoT -= dt) <= 0) {
        fxState.nanoT = 3;
        for (const e of enemies) if (e.hp > 0 && e.hp < e.T.hp) { e.hp++; burst(e.x + e.w / 2, e.y, '#4ade80', 8, 90); floatText(e.x + e.w / 2, e.y - 4, '+1', '#4ade80'); }
      }
      break;
    case 'magnet': {
      const ph = magnetPhase();
      if (ph === 'warn' && !fxState.magWarned) { fxState.magWarned = true; sfx('charge'); }
      if (ph === 'off') fxState.magWarned = false;
      if (ph === 'on' && !(p.dashT > 0)) { const dx = fxState.magX - pcx; if (Math.abs(dx) > 6) moveAxis('x', Math.sign(dx) * 95 * dt); }
      break;
    }
    case 'bell': {
      const k = Math.floor(roomT / 8);
      if (k > fxState.bellK) {
        fxState.bellK = k; fxState.flash = 0.6; sfx('clank'); addShake(6);
        for (const e of enemies) { e.stun = 1.2; e.kbx = 0; }
        say('🔔 댕~ 적이 기절했어요!', 1.2);
      }
      break;
    }
    case 'gold':
      if (!d.opened && roomClear()) {
        d.opened = true; level.bonus = (level.bonus || 0) + 500; p.hp = MAX_HP;
        burst(CHEST.x, floorTop() - 14, '#f5cf5b', 30, 260); burst(CHEST.x, floorTop() - 14, '#fff3b0', 14, 180);
        floatText(CHEST.x, floorTop() - 40, '+500', '#f5d90a'); sfx('item'); addShake(5);
        say('💰 보물 상자가 열렸어요! +500점, 체력 전부 회복!', 2.6);
      }
      break;
  }
  return false;
}

// 덩굴 벽: 벽에 매달린 채(또는 벽에 붙어) 점프하면 반대쪽으로 벽 점프
function fxWallJump() {
  if (roomFx() !== 'vines') return false;
  const p = player;
  if (p.onGround) return false;
  const s = hits(p.x - 2, p.y) ? -1 : hits(p.x + 2, p.y) ? 1 : 0;
  if (!s) return false;
  p.vy = -JUMP_V * 0.92; p.kb = 0.13; p.kbDir = -s; p.facing = -s;
  burst(s > 0 ? p.x + p.w : p.x, p.y + p.h / 2, '#9fb270', 8, 120); sfx('jump');
  return true;
}
// 반사 수정: 벽·바닥에 처음 닿은 탄은 튕겨 나옴. 튕겼으면 true
function fxBounce(b, dt) {
  if (roomFx() !== 'crystal' || b.bounced) return false;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  b.bounced = true;
  if (!solidAt(cx - b.vx * dt, cy)) b.vx = -b.vx; else b.vy = -(b.vy || 0);
  b.x += b.vx * dt * 2; b.y += (b.vy || 0) * dt * 2;
  burst(cx, cy, '#9fd2ff', 5, 90);
  return true;
}

function fxDrawNew(fx, t) {
  const d = fxData(roomId), ft = floorTop();
  if (fx === 'spores') for (const sp of d.spores || []) {
    if (sp.taken) continue;
    const y = sp.y + Math.sin(t * 2 + sp.x) * 6, r = 7 + Math.sin(t * 5 + sp.x) * 1.5;
    const g = ctx.createRadialGradient(sp.x, y, 1, sp.x, y, r * 2.6);
    g.addColorStop(0, 'rgba(220,255,240,.95)'); g.addColorStop(0.35, 'rgba(86,206,230,.7)'); g.addColorStop(1, 'rgba(86,206,230,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sp.x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  if (fx === 'rockfall') for (const r of fxState.rocks) {
    const k = r.warn > 0 ? 1 - r.warn / 0.9 : 1;
    ctx.fillStyle = `rgba(0,0,0,${0.25 + k * 0.3})`; ctx.beginPath(); ctx.ellipse(r.x, r.gy - 1, 6 + k * 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    if (r.warn <= 0) {
      ctx.fillStyle = '#7d7f70'; ctx.beginPath();
      ctx.moveTo(r.x - 9, r.y); ctx.lineTo(r.x - 4, r.y - 9); ctx.lineTo(r.x + 7, r.y - 7); ctx.lineTo(r.x + 9, r.y + 3); ctx.lineTo(r.x + 1, r.y + 9); ctx.lineTo(r.x - 7, r.y + 6); ctx.fill();
      ctx.fillStyle = '#a3a690'; ctx.fillRect(r.x - 4, r.y - 5, 5, 3);
    } else if (Math.random() < 0.3) parts.push({ x: r.x + (Math.random() - 0.5) * 16, y: TS + 2, vx: 0, vy: 60, life: 0.4, color: '#8a8f7a', size: 2 });
  }
  if (fx === 'roots') for (const r of fxState.roots) {
    if (r.t < 0.8) { ctx.fillStyle = `rgba(122,82,48,${0.4 + Math.sin(r.t * 40) * 0.3})`; ctx.fillRect(r.x - 14, ft - 3, 28, 3); continue; }
    const hgt = Math.min(1, (r.t - 0.8) / 0.12) * 70 * (r.t > 1.5 ? (1.7 - r.t) / 0.2 : 1);
    ctx.fillStyle = '#6b4526'; ctx.beginPath(); ctx.moveTo(r.x - 11, ft); ctx.lineTo(r.x - 4, ft - hgt + 10); ctx.lineTo(r.x, ft - hgt); ctx.lineTo(r.x + 5, ft - hgt + 12); ctx.lineTo(r.x + 11, ft); ctx.fill();
    ctx.strokeStyle = '#c87f2e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x - 2, ft); ctx.lineTo(r.x, ft - hgt + 4); ctx.stroke();
  }
  if (fx === 'lasers') {
    const ph = laserPhase();
    ctx.fillStyle = '#3a3150'; ctx.fillRect(TS - 8, BEAM_Y - 7, 10, 14); ctx.fillRect(W - TS - 2, BEAM_Y - 7, 10, 14);
    if (ph === 'warn' && Math.floor(t * 14) % 2) { ctx.fillStyle = 'rgba(255,95,210,.45)'; ctx.fillRect(TS, BEAM_Y - 1, W - 2 * TS, 2); }
    if (ph === 'on') {
      ctx.fillStyle = 'rgba(255,95,210,.25)'; ctx.fillRect(TS, BEAM_Y - 7, W - 2 * TS, 14);
      ctx.fillStyle = '#ff5fd2'; ctx.fillRect(TS, BEAM_Y - 3, W - 2 * TS, 6);
      ctx.fillStyle = '#fff'; ctx.fillRect(TS, BEAM_Y - 1, W - 2 * TS, 2);
    }
  }
  if (fx === 'camera') {
    const a = cameraAngle(), cx = W / 2, cy = TS + 6;
    if (!d.alarmed) {
      ctx.fillStyle = 'rgba(255,230,120,.13)'; ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - 0.2) * 360, cy + Math.sin(a - 0.2) * 360); ctx.lineTo(cx + Math.cos(a + 0.2) * 360, cy + Math.sin(a + 0.2) * 360); ctx.fill();
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = '#3c4a55'; ctx.fillRect(-6, -7, 20, 14); ctx.fillStyle = d.alarmed ? '#ff4d4d' : '#ffe07a'; ctx.fillRect(12, -3, 4, 6);
    ctx.restore();
    if (fxState.flash > 0) { ctx.fillStyle = `rgba(255,40,40,${fxState.flash * 0.25})`; ctx.fillRect(0, 0, W, RH); }
  }
  if (fx === 'conveyor') {
    ctx.fillStyle = 'rgba(30,30,40,.55)'; ctx.fillRect(0, ft, W, 7);
    ctx.fillStyle = '#e0913f';
    const off = ((t * 80 * fxState.belt) % 24 + 24) % 24;
    for (let x = -24 + off; x < W; x += 24) {
      if (!solidAt(x + 6, ft + 2)) continue;
      ctx.beginPath(); const s = fxState.belt;
      ctx.moveTo(x, ft + 1); ctx.lineTo(x + 6 * s + (s < 0 ? 12 : 0), ft + 3.5); ctx.lineTo(x, ft + 6); ctx.lineTo(x + 3, ft + 3.5); ctx.fill();
    }
  }
  if (fx === 'magnet') {
    const ph = magnetPhase(), x = fxState.magX;
    ctx.strokeStyle = '#6b6560'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TS + 6); ctx.stroke();
    ctx.fillStyle = ph === 'warn' && Math.floor(t * 10) % 2 ? '#ff6b6b' : '#b23a3a'; ctx.fillRect(x - 16, TS + 6, 32, 12);
    ctx.fillStyle = '#d9d9d9'; ctx.fillRect(x - 16, TS + 18, 8, 6); ctx.fillRect(x + 8, TS + 18, 8, 6);
    if (ph === 'on') {
      ctx.strokeStyle = 'rgba(160,200,255,.35)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { const r = ((t * 120 + i * 50) % 200); ctx.beginPath(); ctx.arc(x, TS + 20, 200 - r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    }
  }
  if (fx === 'bell' && fxState.flash > 0) { ctx.fillStyle = `rgba(232,200,143,${fxState.flash * 0.3})`; ctx.fillRect(0, 0, W, RH); }
  if (fx === 'gold') {
    const x = CHEST.x - CHEST.w / 2, y = ft - CHEST.h;
    if (d.opened) {
      const g = ctx.createRadialGradient(CHEST.x, y, 2, CHEST.x, y, 50);
      g.addColorStop(0, `rgba(255,230,120,${0.5 + Math.sin(t * 4) * 0.15})`); g.addColorStop(1, 'rgba(255,230,120,0)');
      ctx.fillStyle = g; ctx.fillRect(CHEST.x - 50, y - 50, 100, 80);
    }
    ctx.fillStyle = '#6b3f1d'; ctx.fillRect(x, y + 8, CHEST.w, CHEST.h - 8);
    ctx.fillStyle = '#f5cf5b'; ctx.fillRect(x, y + 14, CHEST.w, 3); ctx.fillRect(x + 4, y + 8, 3, CHEST.h - 8); ctx.fillRect(x + CHEST.w - 7, y + 8, 3, CHEST.h - 8);
    if (d.opened) { ctx.fillStyle = '#8a5428'; ctx.fillRect(x - 2, y - 6, CHEST.w + 4, 6); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x + 4, y + 6, CHEST.w - 8, 4); }
    else { ctx.fillStyle = '#8a5428'; ctx.fillRect(x - 1, y, CHEST.w + 2, 10); ctx.fillStyle = '#f5cf5b'; ctx.fillRect(x - 1, y, CHEST.w + 2, 2); ctx.fillRect(CHEST.x - 3, y + 6, 6, 7); }
  }
}
function fxDrawFrontNew(fx) {
  if (fx === 'flood') {
    const y = waterTop(), t = roomT;
    ctx.fillStyle = 'rgba(40,120,170,.32)';
    ctx.beginPath(); ctx.moveTo(0, RH);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(t * 2 + x / 30) * 3);
    ctx.lineTo(W, RH); ctx.fill();
    ctx.strokeStyle = 'rgba(180,230,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 16) ctx[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(t * 2 + x / 30) * 3);
    ctx.stroke();
  }
  if (fx === 'alchemy') {
    const c = { fast: '255,220,90', jump: '124,224,240', tiny: '194,125,240', slow: '120,140,120' }[fxState.buff];
    ctx.fillStyle = `rgba(${c},.07)`; ctx.fillRect(0, 0, W, RH);
  }
}
