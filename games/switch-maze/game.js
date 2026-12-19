// 스위치 미로 – 뼈대 버전 (HTML canvas, 외부 라이브러리 없음)
// 옆에서 보는 화면(횡스크롤)에서 점프로 방과 방 사이를 오가요.
const TS = 40;              // 타일 크기(px)
const COLS = 16, ROWS = 10; // 방 하나의 타일 수
const HUD = 48;             // 위쪽 정보 표시줄 높이
const W = COLS * TS, RH = ROWS * TS, H = RH + HUD;

// 물리 값: 점프 한 번 ≈ 150px(3.7칸), 더블 점프 ≈ 300px
const GRAVITY = 1800, JUMP_V = 735, SPEED = 200, MAX_FALL = 900;

const COLORS = { red: '#e5484d', blue: '#3e8ef7', green: '#30a46c', yellow: '#f5d90a', jump: '#7ce0f0' };
const NAMES = { red: '빨강', blue: '파랑', green: '초록' };
const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
const OBJ = { x: 12.5 * TS, y: 8.5 * TS }; // 방 안의 스위치·아이템·별 위치 (오른쪽 바닥)

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

let state = 'menu'; // menu | play | clear | over
let result = null;   // 클리어 결과 { score, rank, time, kills }
let level, roomId, tiles, player, switchesOn, hasDoubleJump, visited, message, msgTimer;
const keys = {};
let jumpPressed = false, attackPressed = false;
const MAX_HP = 3;

// ---------- 레벨 시작 ----------
function startLevel(i) {
  if (!currentPlayer()) { window.uiMessage?.('먼저 아래에서 플레이어를 추가하세요.'); document.getElementById('new-name')?.focus(); return; }
  window.uiMessage?.('');
  level = generateLevel(LEVEL_CONFIG[i]);
  level.index = i;
  // doors[방][방향] = { to, lock, wall }  wall: 이 방 쪽에 높은 벽을 세울지(더블 점프 문)
  level.doors = {};
  for (const id in level.rooms) level.doors[id] = {};
  for (const [a, b, lock] of level.links) {
    const [ax, ay] = level.rooms[a], [bx, by] = level.rooms[b];
    const d = bx > ax ? 'E' : bx < ax ? 'W' : by > ay ? 'S' : 'N';
    level.doors[a][d] = { to: b, lock, wall: lock === 'jump' };
    level.doors[b][OPP[d]] = { to: a, lock, wall: false };
  }
  switchesOn = {};
  hasDoubleJump = false;
  level.time = 0;
  result = null;
  visited = new Set();
  player = { x: 3 * TS, y: RH - TS - 30, w: 24, h: 30, vy: 0, onGround: false, airJumps: 0,
            hp: MAX_HP, facing: 1, attack: 0, cooldown: 0, inv: 0, kb: 0, kbDir: 0 };
  enterRoom(level.start, null);
  message = `${level.name} – 스위치를 켜서 길을 열고 별까지 가세요!`; msgTimer = 3;
  state = 'play';
}

// ---------- 방 모양 만들기 ----------
// 0 = 빈칸, 1 = 벽, 2 = 높은 벽(더블 점프로 넘기), 'lock색' = 잠긴 문
function buildTiles(id) {
  const t = [];
  for (let r = 0; r < ROWS; r++) {
    t.push([]);
    for (let c = 0; c < COLS; c++) t[r].push(r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 ? 1 : 0);
  }
  const doors = level.doors[id];
  const wallOnLeft = doors.W && doors.W.wall;
  for (const d in doors) {
    const door = doors[d];
    const color = door.lock && door.lock !== 'jump' ? door.lock : null;
    const v = color && !switchesOn[color] ? 'lock' + color : 0;
    if (d === 'W') { t[7][0] = t[8][0] = v; if (door.wall) for (let r = 4; r <= 8; r++) t[r][2] = 2; }
    if (d === 'E') { t[7][COLS - 1] = t[8][COLS - 1] = v; if (door.wall) for (let r = 4; r <= 8; r++) t[r][13] = 2; }
    if (d === 'S') { t[ROWS - 1][7] = t[ROWS - 1][8] = v; }
    if (d === 'N') {
      t[0][7] = t[0][8] = v;
      // 천장 구멍까지 올라가는 발판
      if (level.hardRooms.includes(id)) {
        t[3][8] = 1; // 까다로운 방은 좁은 발판으로 올라감 (아래 참고)
      } else if (door.wall) {
        for (let c = 4; c <= 6; c++) t[6][c] = 1; // 발판 하나뿐 → 더블 점프가 있어야 천장에 닿음
      } else if (wallOnLeft) {
        for (let c = 12; c <= 14; c++) t[6][c] = 1;
        for (let c = 8; c <= 10; c++) t[3][c] = 1;
      } else {
        for (let c = 1; c <= 3; c++) t[6][c] = 1;
        for (let c = 5; c <= 7; c++) t[3][c] = 1;
      }
    }
  }
  // 까다로운 방: 가운데 바닥이 가시(3)이고, 좁은 발판 3개를 밟고 건너야 함
  if (level.hardRooms.includes(id)) {
    for (let c = 3; c <= 11; c++) t[ROWS - 1][c] = 3;
    t[7][4] = 1; t[6][7] = 1; t[7][10] = 1;
  }
  return t;
}

function enterRoom(id, exitDir) {
  roomId = id;
  visited.add(id);
  tiles = buildTiles(id);
  spawnEnemies(id);
  if (!exitDir) { player.spawn = { x: player.x, y: player.y }; return; }
  if (exitDir === 'E') player.x = 4;
  if (exitDir === 'W') player.x = W - player.w - 4;
  if (exitDir === 'S') {                                   // 위에서 떨어져 들어옴
    player.y = 2;
    if (level.hardRooms.includes(id)) { player.x = 8 * TS + 8; player.y = 3 * TS - player.h; player.vy = 0; } // 가시 위로 떨어지지 않게 발판 위에
  }
  if (exitDir === 'N') {                                   // 아래에서 올라옴 → 구멍 옆 바닥에 세우기
    player.x = 10 * TS + 8; player.y = RH - TS - player.h - 1; player.vy = 0;
  }
  player.spawn = { x: player.x, y: player.y }; // 가시에 닿으면 여기서 다시 시작
}

// ---------- 충돌 ----------
function solidAt(px, py) {
  const c = Math.floor(px / TS), r = Math.floor(py / TS);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false; // 방 밖 = 다음 방으로 가는 길
  return tiles[r][c] !== 0 && tiles[r][c] !== 3; // 3(가시)은 통과하지만 닿으면 아웃
}
function onSpikes() {
  const { x, y, w, h } = player;
  for (const px of [x + 2, x + w - 3]) {
    const r = Math.floor((y + h - 1) / TS), c = Math.floor(px / TS);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS && tiles[r][c] === 3) return true;
  }
  return false;
}
function hits(x, y) {
  const { w, h } = player;
  for (const px of [x, x + w / 2, x + w - 1]) for (const py of [y, y + h / 2, y + h - 1]) if (solidAt(px, py)) return true;
  return false;
}
function moveAxis(axis, amount) {
  const steps = Math.ceil(Math.abs(amount) / 4);
  for (let i = 0; i < steps; i++) {
    const s = amount / steps;
    const nx = axis === 'x' ? player.x + s : player.x, ny = axis === 'y' ? player.y + s : player.y;
    if (hits(nx, ny)) return true;
    player.x = nx; player.y = ny;
  }
  return false;
}
function touching(o) {
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  return Math.abs(cx - o.x) < 26 && Math.abs(cy - o.y) < 26;
}

// ---------- 업데이트 ----------
function update(dt) {
  if (msgTimer > 0) msgTimer -= dt;
  if (state !== 'play') { jumpPressed = false; attackPressed = false; return; }
  const p = player;
  level.time += dt;

  let vx = 0;
  if (keys.ArrowLeft || keys.KeyA) vx -= SPEED;
  if (keys.ArrowRight || keys.KeyD) vx += SPEED;
  if (vx) p.facing = Math.sign(vx);
  if (p.kb > 0) { p.kb -= dt; vx = p.kbDir * 220; } // 맞았을 때 뒤로 밀림
  if (p.inv > 0) p.inv -= dt;
  if (p.cooldown > 0) p.cooldown -= dt;
  if (p.attack > 0) p.attack -= dt;
  if (attackPressed && p.cooldown <= 0) { p.attack = 0.18; p.cooldown = 0.35; }
  attackPressed = false;

  if (p.onGround) p.airJumps = hasDoubleJump ? 1 : 0;
  if (jumpPressed) {
    if (p.onGround) { p.vy = -JUMP_V; p.onGround = false; }
    else if (p.airJumps > 0) { p.vy = -JUMP_V; p.airJumps--; }
  }
  jumpPressed = false;
  p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);

  moveAxis('x', vx * dt);
  const blocked = moveAxis('y', p.vy * dt);
  p.onGround = blocked && p.vy > 0;
  if (blocked) p.vy = 0;

  if (onSpikes()) {
    p.hp--; p.inv = 1;
    if (p.hp <= 0) { state = 'over'; return; }
    p.x = p.spawn.x; p.y = p.spawn.y; p.vy = 0;
    message = '앗, 가시! 체력 -1, 방 입구로 돌아가요.'; msgTimer = 2;
    return;
  }

  // 적·검·피해
  updateEnemies(dt);
  if (p.attack > 0) swordHit(swordBox());
  if (p.inv <= 0) {
    const src = touchingDanger();
    if (src !== null) {
      p.hp--; p.inv = 1; p.kb = 0.18; p.kbDir = Math.sign(p.x + p.w / 2 - src) || -p.facing; p.vy = -300;
      if (p.hp <= 0) { state = 'over'; return; } // 쓰러지면 기록 없이 끝
    }
  }

  // 방 밖으로 나가면 옆 방으로
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  const exit = cx < 0 ? 'W' : cx > W ? 'E' : cy < 0 ? 'N' : cy > RH ? 'S' : null;
  if (exit) { enterRoom(level.doors[roomId][exit].to, exit); return; }

  // 방 안의 물건 줍기
  if (touching(OBJ)) {
    for (const color in level.switches) {
      if (level.switches[color] === roomId && !switchesOn[color]) {
        switchesOn[color] = true;
        tiles = buildTiles(roomId);
        message = `${NAMES[color]} 스위치 ON! 어딘가의 ${NAMES[color]} 문이 열렸어요.`; msgTimer = 3;
      }
    }
    if (level.doubleJumpItem === roomId && !hasDoubleJump) {
      hasDoubleJump = true;
      message = '더블 점프를 얻었어요! 공중에서 한 번 더 점프할 수 있어요.'; msgTimer = 3;
    }
    if (roomId === level.goal) {
      const kills = killCount();
      result = { ...addScore(level.index, level.time, kills), time: level.time, kills };
      state = 'clear';
    }
  }
}

function killCount() { return Object.values(level.enemies).flat().filter(e => e.dead).length; }

function swordBox() {
  const p = player;
  return { x: p.facing > 0 ? p.x + p.w : p.x - 34, y: p.y - 4, w: 34, h: p.h + 4 };
}

// ---------- 그리기 ----------
// 3등신 로봇: 머리 10px · 몸통 12px · 다리 8px (몸 전체 30px = 머리 3개)
function drawRobot(p) {
  if (p.inv > 0 && Math.floor(p.inv * 15) % 2) return; // 맞은 뒤 깜빡임
  const { x, y, facing: f } = p;
  ctx.save();
  // 안테나
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(x + 11, y - 5, 2, 5);
  ctx.fillStyle = '#ff6b6b'; ctx.fillRect(x + 10, y - 7, 4, 3);
  // 머리
  ctx.fillStyle = '#dfe6ee'; ctx.fillRect(x + 2, y, 20, 10);
  ctx.fillStyle = '#1b2a3a'; ctx.fillRect(f > 0 ? x + 9 : x + 3, y + 3, 12, 4);   // 얼굴 화면
  ctx.fillStyle = '#7ce0f0'; ctx.fillRect(f > 0 ? x + 15 : x + 5, y + 4, 3, 2);   // 눈
  // 몸통
  ctx.fillStyle = '#5b7bb5'; ctx.fillRect(x + 4, y + 10, 16, 12);
  ctx.fillStyle = '#f5d90a'; ctx.fillRect(x + 10, y + 14, 4, 4);                 // 가슴 불빛
  // 다리
  ctx.fillStyle = '#3a4a6a'; ctx.fillRect(x + 5, y + 22, 5, 8); ctx.fillRect(x + 14, y + 22, 5, 8);
  // 검
  if (p.attack > 0) {
    const b = swordBox();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4;
    ctx.beginPath();
    const cx = f > 0 ? x + p.w : x, cy = y + p.h / 2;
    ctx.arc(cx, cy, 30, f > 0 ? -1.2 : Math.PI - 0.2, f > 0 ? 0.2 : Math.PI + 1.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c9d1d9'; ctx.fillRect(f > 0 ? x + 20 : x - 2, y + 8, 3, 14);  // 손에 든 검
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(f > 0 ? x + 19 : x - 3, y + 18, 5, 3);
  }
  ctx.restore();
}

function drawStar(x, y, r1, r2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r2 : r1;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.fill();
}

function drawRoom() {
  ctx.save();
  ctx.translate(0, HUD);
  ctx.fillStyle = '#1b1d2a'; ctx.fillRect(0, 0, W, RH);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = tiles[r][c];
    if (v === 1) { ctx.fillStyle = '#4a4f6a'; ctx.fillRect(c * TS, r * TS, TS, TS); }
    else if (v === 2) {
      ctx.fillStyle = '#5b4a6a'; ctx.fillRect(c * TS, r * TS, TS, TS);
      ctx.strokeStyle = COLORS.jump; ctx.lineWidth = 2; ctx.strokeRect(c * TS + 3, r * TS + 3, TS - 6, TS - 6);
    } else if (v === 3) {
      ctx.fillStyle = '#c9cbd6';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath(); ctx.moveTo(c * TS + k * 10, (r + 1) * TS); ctx.lineTo(c * TS + k * 10 + 5, r * TS + 12); ctx.lineTo(c * TS + k * 10 + 10, (r + 1) * TS); ctx.fill();
      }
    } else if (typeof v === 'string') {
      ctx.fillStyle = COLORS[v.slice(4)];
      ctx.fillRect(c * TS + 4, r * TS + 4, TS - 8, TS - 8);
    }
  }
  // 스위치
  for (const color in level.switches) {
    if (level.switches[color] !== roomId) continue;
    ctx.fillStyle = switchesOn[color] ? COLORS[color] : '#2a2d3d';
    ctx.strokeStyle = COLORS[color]; ctx.lineWidth = 4;
    ctx.fillRect(OBJ.x - 16, OBJ.y + 6, 32, 14); ctx.strokeRect(OBJ.x - 16, OBJ.y + 6, 32, 14);
  }
  // 더블 점프 아이템
  if (level.doubleJumpItem === roomId && !hasDoubleJump) {
    ctx.fillStyle = COLORS.jump;
    ctx.beginPath(); ctx.moveTo(OBJ.x, OBJ.y - 16); ctx.lineTo(OBJ.x + 14, OBJ.y); ctx.lineTo(OBJ.x, OBJ.y + 16); ctx.lineTo(OBJ.x - 14, OBJ.y); ctx.fill();
  }
  // 별(도착)
  if (roomId === level.goal) { ctx.fillStyle = COLORS.yellow; drawStar(OBJ.x, OBJ.y, 20, 8); }
  drawEnemies();
  drawRobot(player);
  ctx.restore();
}

function drawHud() {
  ctx.fillStyle = '#0e0f17'; ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = '#fff'; ctx.font = '15px sans-serif'; ctx.textBaseline = 'middle';
  for (let i = 0; i < MAX_HP; i++) { ctx.fillStyle = i < player.hp ? '#ff6b6b' : '#333'; ctx.beginPath(); ctx.arc(20 + i * 20, 34, 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.fillText(`${level.name}  ·  방 ${roomId}${level.hardRooms.includes(roomId) ? ' (가시 방)' : ''}`, 12, 14);
  let x = 250;
  for (const color in level.switches) {
    ctx.fillStyle = switchesOn[color] ? COLORS[color] : '#333';
    ctx.beginPath(); ctx.arc(x, HUD / 2, 8, 0, Math.PI * 2); ctx.fill();
    x += 24;
  }
  ctx.fillStyle = '#c9d1d9'; ctx.fillText(`시간 ${level.time.toFixed(1)}초 · 처치 ${killCount()}`, 90, 34);
  if (level.doubleJumpItem) {
    ctx.fillStyle = hasDoubleJump ? COLORS.jump : '#333';
    ctx.fillText('더블 점프', x, HUD / 2);
  }
  // 미니맵 (가본 방만)
  const cell = Math.floor(40 / level.mapH), g = 1, s = cell - g;
  const ox = W - 10 - level.mapW * cell, oy = (HUD - level.mapH * cell) / 2;
  ctx.fillStyle = '#1a1c28'; ctx.fillRect(ox - 2, oy - 2, level.mapW * cell + 3, level.mapH * cell + 3);
  for (const id of visited) {
    const [mx, my] = level.rooms[id];
    ctx.fillStyle = id === roomId ? '#fff' : '#6b7090';
    ctx.fillRect(ox + mx * (s + g), oy + my * (s + g), s, s);
  }
  if (msgTimer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, HUD + 44, W, 32);   // 방 위쪽에 안내 문구
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(message, W / 2, HUD + 60); ctx.textAlign = 'left';
  }
}

const buttons = LEVEL_CONFIG.map((cfg, i) => ({ x: W / 2 - 165 + i * 115, y: 220, w: 100, h: 70, i }));
function drawMenu() {
  ctx.fillStyle = '#12131c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 36px sans-serif'; ctx.fillText('스위치 미로', W / 2, 110);
  ctx.font = '16px sans-serif';
  ctx.fillText('단계를 고르세요 (클릭 또는 숫자키 1·2·3) · 매번 새 지도', W / 2, 170);
  for (const b of buttons) {
    const cfg = LEVEL_CONFIG[b.i];
    ctx.fillStyle = '#3a3f5c'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText(cfg.name, b.x + b.w / 2, b.y + 20);
    ctx.font = '13px sans-serif';
    ctx.fillText(`방 ${cfg.rooms}개`, b.x + b.w / 2, b.y + 42);
    ctx.fillText(cfg.doubleJump ? '+ 더블 점프' : '', b.x + b.w / 2, b.y + 58);
  }
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#7ce0f0';
  ctx.fillText(currentPlayer() ? `플레이어: ${currentPlayer().name}` : '아래에서 플레이어를 먼저 추가하세요', W / 2, 320);
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#9aa0c0';
  ctx.fillText('←→/AD 이동 · Space/↑/W 점프 · J/X 검 · R 새 지도 · Esc 단계 선택', W / 2, 360);
  ctx.textAlign = 'left';
}

function drawClear() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 32px sans-serif'; ctx.fillText(`${level.name} 클리어!`, W / 2, H / 2 - 70);
  ctx.font = 'bold 24px sans-serif'; ctx.fillStyle = COLORS.yellow; ctx.fillText(`점수 ${result.score}`, W / 2, H / 2 - 25);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(`시간 ${result.time.toFixed(1)}초 · 처치 ${result.kills}마리 · ${currentPlayer()?.name ?? ''} ${result.rank ? result.rank + '위' : ''}`, W / 2, H / 2 + 10);
  ctx.fillText('Enter 또는 클릭: 단계 선택 · L: 랭킹 보기', W / 2, H / 2 + 50);
  ctx.textAlign = 'left';
}

function drawOver() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(40,0,0,.8)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 32px sans-serif'; ctx.fillText('쓰러졌어요…', W / 2, H / 2 - 30);
  ctx.font = '16px sans-serif';
  ctx.fillText('쓰러지면 점수가 기록되지 않아요.', W / 2, H / 2 + 6);
  ctx.fillText('R: 같은 단계 새 지도로 다시 · Enter 또는 클릭: 단계 선택', W / 2, H / 2 + 40);
  ctx.textAlign = 'left';
}

// ---------- 입력 ----------
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
addEventListener('keydown', e => {
  if (e.target.matches?.('input, select') || document.getElementById('ranking')?.classList.contains('open')) return; // 입력창·랭킹 화면에서는 게임 조작 안 함
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (JUMP_KEYS.includes(e.code) && !keys[e.code]) jumpPressed = true;
  if ((e.code === 'KeyJ' || e.code === 'KeyX') && !keys[e.code]) attackPressed = true;
  keys[e.code] = true;
  if (state === 'menu' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) startLevel(+e.code.slice(5) - 1);
  else if ((state === 'clear' || state === 'over') && e.code === 'Enter') state = 'menu';
  else if (state === 'clear' && e.code === 'KeyL') window.openRanking?.(level.index);
  else if (state === 'over' && e.code === 'KeyR') startLevel(level.index);
  else if (state === 'play' && e.code === 'Escape') state = 'menu';
  else if (state === 'play' && e.code === 'KeyR') startLevel(level.index);
});
addEventListener('keyup', e => { keys[e.code] = false; });
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * W / rect.width, my = (e.clientY - rect.top) * H / rect.height;
  if (state === 'menu') {
    for (const b of buttons) if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) startLevel(b.i);
  } else if (state === 'clear' || state === 'over') state = 'menu';
});

// ---------- 메인 루프 ----------
let last = performance.now();
function frame(dt) {
  update(dt);
  if (state === 'menu') drawMenu();
  else if (state === 'play') { drawRoom(); drawHud(); }
  else if (state === 'clear') drawClear();
  else drawOver();
}
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
  frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 테스트용 훅
window.__game = {
  get state() { return state; }, get level() { return level; }, get roomId() { return roomId; },
  get player() { return player; }, startLevel, frame, enterRoom,
  setDoubleJump(v) { hasDoubleJump = v; }, setSwitch(c) { switchesOn[c] = true; tiles = buildTiles(roomId); },
  setLevel(lv) { level = lv; },
};
