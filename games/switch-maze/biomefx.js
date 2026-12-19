// 바이옴 효과 15종 (FJ 요청: 30개 바이옴 중 15개에 특징). 어떤 바이옴에 어떤 효과가 붙는지는 levels.js의 BIOME_FX.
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
  gold:    { icon: '💰', name: '황금 금고', desc: '적 점수 2배, 회복 아이템이 2배 잘 나와요' },
};
const LAVA_COLS = [4, 5, 10, 11];   // 용암 바닥 칸 (바닥 구멍 7·8열, 아이템 자리 1·12열은 피함)
let fxState = {};
const roomFx = () => (level && BIOME_FX[level.biome[roomId]]?.id) || null;

function fxEnter(id) {
  const fx = BIOME_FX[level.biome[id]]?.id;
  fxState = { heat: 0, heatTick: 0, blinkT: 2 + Math.random() * 2,
              wind: (id.charCodeAt(0) + id.length) % 2 ? 1 : -1, mush: fx === 'swamp' ? floatingRuns() : [] };
  return fx ? `${FX_INFO[fx].icon} ${FX_INFO[fx].name}: ${FX_INFO[fx].desc}` : '';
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
  }
  return P;
}
const fxEnemyTime = () => roomFx() === 'slowmo' ? 0.7 : 1;

// 주인공 바로 위(3칸 안)에 벽·발판이 있으면 그늘
function inShade() {
  const p = player, c1 = Math.floor((p.x + 2) / TS), c2 = Math.floor((p.x + p.w - 3) / TS), r0 = Math.floor(p.y / TS);
  for (let r = r0 - 1; r >= Math.max(1, r0 - 3); r--) for (const c of [c1, c2]) if (tiles[r]?.[c] === 1) return true;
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
  const p = player, r = Math.floor((p.y + p.h + 1) / TS), cx = p.x + p.w / 2;
  if (fxState.mush.some(m => m.r === r && cx >= m.c0 * TS && cx <= (m.c1 + 1) * TS)) {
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
        if (tiles[r][c - 1] !== 1 && tiles[r][e + 1] !== 1) runs.push({ r, c0: c, c1: e });
        c = e + 1;
      } else c++;
    }
  }
  return runs;
}

// 그리기: 방 타일 위 (용암·버섯·벽 맥박)
function fxDrawBack() {
  const fx = roomFx(); if (!fx) return;
  const t = roomT;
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
      const x = (m.c0 + m.c1 + 1) * TS / 2, y = m.r * TS;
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
