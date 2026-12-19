// 스위치 미로 – 핵심 게임플레이 (HTML canvas, 외부 라이브러리 없음)
// 옆에서 보는 화면(횡스크롤)에서 점프로 방과 방 사이를 오가요.
const TS = 40;              // 타일 크기(px)
const COLS = 16, ROWS = 10; // 방 하나의 타일 수
const HUD = 48;             // 위쪽 정보 표시줄 높이
const W = COLS * TS, RH = ROWS * TS, H = RH + HUD;

// 물리 값: 점프 한 번 ≈ 150px(3.7칸), 더블 점프 ≈ 300px (levels.js의 지도 검사가 이 값을 기준으로 함)
const GRAVITY = 1800, JUMP_V = 735, SPEED = 200, MAX_FALL = 900;
const ACC_GROUND = 9000, ACC_AIR = 3600;   // 가속: 땅에서는 거의 바로 서고 바로 출발 (미끄러지지 않게)
const COYOTE = 0.09, JUMP_BUFFER = 0.12;   // 발판에서 막 떨어진 직후·착지 직전에 눌러도 점프됨
const JUMP_CUT = 260;                      // 점프 키를 일찍 떼면 낮게 뜀

const COLORS = { red: '#e5484d', blue: '#3e8ef7', green: '#30a46c', yellow: '#f5d90a', jump: '#7ce0f0' };
const NAMES = { red: '빨강', blue: '파랑', green: '초록' };
const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
const OBJ = { x: 12.5 * TS, y: 8.5 * TS };      // 방 안의 스위치·아이템·별 위치 (오른쪽 바닥)
const POTION_SPOT = { x: 1.5 * TS, y: 8.5 * TS }; // 보통 방에 놓인 회복 아이템 위치 (왼쪽 바닥)
// 가시 방의 회복 아이템: 가시 위 가운데 발판에 올라서야 닿는 자리 (발판을 건너야 하는 이유)
const HARD_POTION_SPOT = {
  stones:  { x: 7.5 * TS, y: 5.5 * TS },   // 가운데 높은 발판 위
  moving:  { x: 6.5 * TS, y: 6.5 * TS },   // 두 움직이는 발판 사이 위 (발판을 타고 지나가며)
  crumble: { x: 6.5 * TS, y: 6.5 * TS },   // 두 번째 무너지는 발판 위
  blink:   { x: 8 * TS,   y: 6.5 * TS },   // 가운데 파란 깜빡 발판 위
};
const potionSpot = id => (isHard(id) ? HARD_POTION_SPOT[level.hardType[id]] : POTION_SPOT);
const MAX_HP = 10;           // 체력 10 = 하트 5개 (하트 반 칸 = 1)
const HIT_DMG = 2;           // 적·가시에 닿으면 하트 1개
const POTION = { half: { name: '50% 회복', key: 'Q', color: '#4ade80', heal: MAX_HP / 2 },
                 full: { name: '100% 회복', key: 'E', color: '#f43f5e', heal: MAX_HP } };
const DROP_CHANCE = 0.2;     // 적이 회복 아이템을 떨어뜨릴 확률
const GUN = { cooldown: 0.35, speed: 520 };   // 총: 0.35초마다 한 발, 적에게 피해 1
const DASH = { time: 0.16, speed: 560, cooldown: 0.45 }; // 대시: 0.16초 동안 약 90px 돌진, 그동안 무적. 공중에서는 한 번

// ---------- 바이옴 20종: 방마다 랜덤으로 분위기가 달라짐 ----------
// bg: 배경 위·아래 색, wall/edge: 벽 색·윗면 색, motif: 배경 무늬, air: 떠다니는 효과
const BIOMES = [
  { name: '이끼 동굴',     bg: ['#13201a', '#0b130f'], wall: '#3b4a35', edge: '#6fae4f', motif: 'vines',     air: 'spores' },
  { name: '수정 동굴',     bg: ['#1a1430', '#0c0a1a'], wall: '#3f3760', edge: '#b89cff', motif: 'crystals',  air: null },
  { name: '용암 공장',     bg: ['#2a0f0a', '#120605'], wall: '#4a2a22', edge: '#ff6a2a', motif: 'pipes',     air: 'embers' },
  { name: '얼음 성채',     bg: ['#16263a', '#0b1420'], wall: '#4d6b85', edge: '#d8f3ff', motif: 'crystals',  air: 'snow' },
  { name: '버려진 연구소', bg: ['#141a1c', '#0a0d0e'], wall: '#3d4a4f', edge: '#9fd8c9', motif: 'grid',      air: null },
  { name: '녹슨 기계실',   bg: ['#22190f', '#110c07'], wall: '#5a4330', edge: '#c98b4a', motif: 'gears',     air: null },
  { name: '지하 하수도',   bg: ['#121a14', '#080d09'], wall: '#36443a', edge: '#7a9a6a', motif: 'pipes',     air: 'drip' },
  { name: '사막 유적',     bg: ['#3a2a18', '#1c140b'], wall: '#7a5c38', edge: '#e5c07b', motif: 'dunes',     air: null },
  { name: '버섯 숲',       bg: ['#1d1228', '#0d0814'], wall: '#43304f', edge: '#e879f9', motif: 'mushrooms', air: 'spores' },
  { name: '해저 기지',     bg: ['#0a2030', '#041018'], wall: '#1f4a5e', edge: '#5ee1f0', motif: 'grid',      air: 'bubbles' },
  { name: '별빛 탑',       bg: ['#0c0f2a', '#05060f'], wall: '#2e3466', edge: '#aab4ff', motif: 'stars',     air: null },
  { name: '네온 도시',     bg: ['#1a0a24', '#0a0410'], wall: '#2c1f3a', edge: '#ff3df0', motif: 'neon',      air: 'rain' },
  { name: '뼈 무덤',       bg: ['#1c1a17', '#0d0c0a'], wall: '#4a4540', edge: '#d6cbb5', motif: 'bones',     air: null },
  { name: '폭풍 첨탑',     bg: ['#1a1f29', '#0b0e13'], wall: '#3e4656', edge: '#9db4d6', motif: 'clouds',    air: 'rain' },
  { name: '오로라 설원',   bg: ['#0b1a22', '#050c10'], wall: '#55707f', edge: '#e6fbff', motif: 'aurora',    air: 'snow' },
  { name: '거대 뿌리',     bg: ['#1e160e', '#0e0a06'], wall: '#4f3a26', edge: '#8fbf5a', motif: 'roots',     air: 'spores' },
  { name: '회로 심장부',   bg: ['#071a12', '#030c08'], wall: '#1c3a2c', edge: '#3dff9a', motif: 'circuit',   air: null },
  { name: '구름 정원',     bg: ['#2a3a55', '#16203a'], wall: '#6b7da0', edge: '#ffffff', motif: 'clouds',    air: null },
  { name: '붉은 벽돌 감옥', bg: ['#22100f', '#100707'], wall: '#6a2f28', edge: '#d9826f', motif: 'bricks',   air: 'drip' },
  { name: '독 늪',         bg: ['#14200a', '#0a1005'], wall: '#3a4a22', edge: '#b5f23d', motif: 'roots',     air: 'bubbles' },
];

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

let state = 'menu'; // menu | play | pause | map | dying | clear | over
let pauseSel = 0;    // 일시정지 메뉴에서 고른 줄
const PAUSE_ITEMS = ['계속하기', '새 지도로 다시 하기', '첫 화면으로 (이번 판은 기록되지 않음)'];
let menuSel = 0;     // 단계 선택 화면에서 고른 단계 (키보드 ←→·조이패드)
let result = null;   // 클리어 결과
let level, roomId, tiles, player, switchesOn, hasDoubleJump, visited, message, msgTimer;
let inventory, hasDash, hasGun, pshots, gunCd, parts, texts, shake, freeze, fade, roomT, plats, crumbles, hinted, dyingT, bgCache, ambient;
const keys = {};
let jumpPressed = false, jumpReleased = false, attackPressed = false, shootPressed = false, dashPressed = false;

// ---------- 레벨 시작 ----------
function startLevel(i) {
  if (!currentPlayer()) { window.uiMessage?.('먼저 아래에서 플레이어를 추가하세요.'); document.getElementById('new-name')?.focus(); return; }
  window.uiMessage?.('');
  level = generateLevel(LEVEL_CONFIG[i]);
  level.index = i;
  level.drops = {};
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
  inventory = { half: 0, full: 0 };
  hasGun = false; gunCd = 0; hasDash = false;
  level.time = 0;
  result = null;
  visited = new Set();
  player = { x: 3 * TS, y: RH - TS - 30, w: 24, h: 30, vx: 0, vy: 0, onGround: false, airJumps: 0, coyote: 0, jumpBuf: 0,
             hp: MAX_HP, facing: 1, attack: 0, attackDown: false, cooldown: 0, inv: 0, kb: 0, kbDir: 0, plat: null, walkT: 0 };
  shake = 0; freeze = 0;
  enterRoom(level.start, null);
  message = `${level.name} – 스위치를 켜서 길을 열고 별까지 가세요!`; msgTimer = 3;
  state = 'play';
}

const isHard = id => level.hardRooms.includes(id);

// ---------- 방 모양 만들기 ----------
// 0 빈칸 · 1 벽 · 2 높은 벽(더블 점프로 넘기) · 3 가시 · 4 무너지는 발판 · 5/6 깜빡이는 발판(A/B) · 'lock색' 잠긴 문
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
      if (door.wall) {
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
  if (isHard(id)) {
    // 까다로운 방: 가운데 바닥이 가시. 모양 4가지 (모두 점프 한 번으로 건널 수 있음)
    for (let c = 3; c <= 11; c++) t[ROWS - 1][c] = 3;
    const type = level.hardType[id];
    if (type === 'stones') { t[7][4] = 1; t[6][7] = 1; t[7][10] = 1; }
    if (type === 'crumble') for (const c of [4, 6, 8, 10]) t[7][c] = 4;
    if (type === 'blink') { t[7][4] = t[7][5] = 5; t[7][7] = t[7][8] = 6; t[7][10] = t[7][11] = 5; }
  } else if (!doors.N && !Object.values(doors).some(d => d.wall)) {
    // 보통 방: 공중 발판으로 지형에 변화를 줌
    const layouts = [[], [[4, 6]], [[9, 11]], [[4, 5], [10, 11]], [[6, 9]]];
    for (const [a, b] of layouts[level.deco[id]]) for (let c = a; c <= b; c++) t[6][c] = 1;
  }
  return t;
}

function enterRoom(id, exitDir) {
  roomId = id;
  visited.add(id);
  tiles = buildTiles(id);
  roomT = 0; crumbles = {}; hinted = new Set(); fade = 0.18;
  plats = isHard(id) && level.hardType[id] === 'moving'
    ? [{ x0: 3 * TS, x1: 6 * TS, y: 7 * TS, w: 2 * TS, x: 3 * TS, dx: 0 }, { x0: 7 * TS, x1: 10 * TS, y: 7 * TS, w: 2 * TS, x: 7 * TS, dx: 0 }]
    : [];
  parts = []; texts = []; pshots = [];
  bgCache = null;
  ambient = [];
  spawnEnemies(id);
  const p = player;
  p.plat = null;
  if (exitDir === 'E') p.x = 4;
  if (exitDir === 'W') p.x = W - p.w - 4;
  // 위·아래 이동: 가로 위치와 속도를 그대로 이어서, 구멍(7·8열)으로 나간 그 자리로 들어옴
  const holeX = () => Math.max(7 * TS + 1, Math.min(9 * TS - p.w - 1, p.x));
  if (exitDir === 'S') { p.x = holeX(); p.y = -p.h / 2 + 1; }      // 위 방 바닥 구멍 → 이 방 천장 구멍으로 떨어지며 들어옴
  if (exitDir === 'N') {                                            // 아래 방 천장 구멍 → 이 방 바닥 구멍에서 솟아오름
    p.x = holeX(); p.y = RH - p.h / 2 - 1;
    p.vy = Math.min(p.vy, -560);   // 바닥 위로 올라설 만큼은 솟아오르게 (그대로 두면 구멍으로 다시 떨어짐)
  }
  p.spawn = { x: p.x, y: p.y }; // 가시에 닿으면 여기서 다시 시작
  if (exitDir) { message = BIOMES[level.biome[id]].name + (isHard(id) ? ' · 가시 방' : ''); msgTimer = 1.4; }
}

// ---------- 충돌 ----------
function solidAt(px, py) {
  const c = Math.floor(px / TS), r = Math.floor(py / TS);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false; // 방 밖 = 다음 방으로 가는 길
  const v = tiles[r][c];
  return v !== 0 && v !== 3 && v !== 4 && v !== 5 && v !== 6; // 가시·특수 발판은 벽이 아님
}
// 특수 발판(무너지는·깜빡이는)은 위에서 내려올 때만 밟힘
function blinkOn(v) { const ph = (roomT + (v === 6 ? 2 : 0)) % 4; return ph < 2.5; }
function oneWayAt(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  const v = tiles[r][c];
  if (v === 4) return !(crumbles[r + ',' + c]?.gone > 0);
  if (v === 5 || v === 6) return blinkOn(v);
  return false;
}
function landOneWay(prevBottom) {
  const p = player, bottom = p.y + p.h;
  if (p.vy < 0) return false;
  const r = Math.floor(bottom / TS), top = r * TS;
  if (top >= prevBottom - 0.5 && top <= bottom) {
    for (const px of [p.x + 2, p.x + p.w - 3]) {
      const c = Math.floor(px / TS);
      if (oneWayAt(r, c)) {
        p.y = top - p.h;
        if (tiles[r][c] === 4 && !crumbles[r + ',' + c]) crumbles[r + ',' + c] = { t: 0.45, gone: 0 };
        return true;
      }
    }
  }
  for (const pl of plats) {
    if (pl.y >= prevBottom - 0.5 && pl.y <= bottom && p.x + p.w > pl.x + 2 && p.x < pl.x + pl.w - 2) {
      p.y = pl.y - p.h; p.plat = pl; return true;
    }
  }
  return false;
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

// ---------- 효과: 파편·글자·화면 흔들림 ----------
function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.35 + Math.random() * 0.35, color, size: 2 + Math.random() * 3 });
  }
}
function floatText(x, y, text, color) { texts.push({ x, y, text, color, life: 0.9 }); }
function addShake(m) { shake = Math.max(shake, m); }
function say(t, s = 2.5) { message = t; msgTimer = s; }

// 적을 쓰러뜨리면 20% 확률로 회복 아이템 (이 방에 남아 있음)
function maybeDrop(x, y) {
  if (Math.random() >= DROP_CHANCE) return;
  (level.drops[roomId] ||= []).push({ x, y: y - 10, vy: -250, kind: Math.random() < 0.7 ? 'half' : 'full', taken: false });
}
function usePotion(kind) {
  const p = player;
  if (!inventory[kind]) { say(`${POTION[kind].name} 아이템이 없어요.`, 1.5); return; }
  if (p.hp >= MAX_HP) { say('체력이 이미 가득해요.', 1.5); return; }
  inventory[kind]--;
  p.hp = Math.min(MAX_HP, p.hp + POTION[kind].heal);
  burst(p.x + p.w / 2, p.y + p.h / 2, POTION[kind].color, 18, 160);
  floatText(p.x + p.w / 2, p.y - 8, POTION[kind].name, POTION[kind].color);
}

function hurtPlayer(srcX, dmg) {
  const p = player;
  p.hp -= dmg; p.inv = 1; freeze = 0.07; addShake(7);
  burst(p.x + p.w / 2, p.y + p.h / 2, '#ff6b6b', 12, 200);
  if (srcX !== null) { p.kb = 0.18; p.kbDir = Math.sign(p.x + p.w / 2 - srcX) || -p.facing; p.vy = -300; }
  if (p.hp <= 0) {
    // 쓰러지는 연출 뒤 게임 오버 (기록 없음)
    state = 'dying'; dyingT = 1.2;
    for (const c of ['#dfe6ee', '#5b7bb5', '#3a4a6a', '#c9d1d9', '#f5d90a']) burst(p.x + p.w / 2, p.y + p.h / 2, c, 8, 320);
    addShake(12);
    return true;
  }
  return false;
}

// ---------- 업데이트 ----------
function update(dt) {
  if (msgTimer > 0) msgTimer -= dt;
  if (state === 'pause') { jumpPressed = attackPressed = jumpReleased = shootPressed = dashPressed = false; return; } // 일시정지: 시간도 멈춤
  if (state === 'map') { level.time += dt; jumpPressed = attackPressed = jumpReleased = false; return; } // 지도를 보는 동안에도 시간은 흐름
  if (state === 'dying') { level.time += dt; dyingT -= dt; updateFx(dt); if (dyingT <= 0) state = 'over'; return; }
  if (state !== 'play') { jumpPressed = attackPressed = jumpReleased = false; return; }
  level.time += dt;
  if (freeze > 0) { freeze -= dt; return; }   // 타격 순간 아주 짧게 멈춤(손맛)
  roomT += dt;
  if (fade > 0) fade -= dt;
  const p = player;

  // 움직이는 발판·무너지는 발판
  for (const pl of plats) {
    const nx = pl.x0 + (pl.x1 - pl.x0) * (0.5 - 0.5 * Math.cos(roomT * Math.PI * 2 / 3.2));
    pl.dx = nx - pl.x; pl.x = nx;
  }
  for (const k in crumbles) {
    const cr = crumbles[k];
    if (cr.gone > 0) { cr.gone -= dt; if (cr.gone <= 0) delete crumbles[k]; }
    else if ((cr.t -= dt) <= 0) { cr.gone = 2.5; const [r, c] = k.split(',').map(Number); burst(c * TS + 20, r * TS + 10, '#a8a29e', 10, 120); }
  }
  if (p.plat) moveAxis('x', p.plat.dx);   // 발판을 타고 같이 움직임

  // 대시
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.onGround) p.airDash = true;
  if (dashPressed && hasDash && !(p.dashCd > 0) && (p.onGround || p.airDash) && !(p.kb > 0)) {
    const dir = (keys.ArrowLeft || keys.KeyA) ? -1 : (keys.ArrowRight || keys.KeyD) ? 1 : p.facing;
    p.facing = dir; p.dashT = DASH.time; p.dashCd = DASH.cooldown; p.dashDir = dir;
    if (!p.onGround) p.airDash = false;
    burst(p.x + p.w / 2, p.y + p.h / 2, '#7ce0f0', 10, 160); addShake(2);
  }
  dashPressed = false;
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.dashDir * DASH.speed; p.vy = 0;
    p.inv = Math.max(p.inv, 0.05);                       // 대시 중에는 무적
    if (Math.random() < 0.6) parts.push({ x: p.x + p.w / 2 - p.dashDir * 10, y: p.y + 4 + Math.random() * 22, vx: -p.dashDir * 40, vy: 0, life: 0.2, color: '#bff4ff', size: 3 });
    if (p.dashT <= 0) p.vx = p.dashDir * SPEED;
  }

  // 좌우 이동 (가속)
  let target = 0;
  if (keys.ArrowLeft || keys.KeyA) target -= SPEED;
  if (keys.ArrowRight || keys.KeyD) target += SPEED;
  if (target) p.facing = Math.sign(target);
  const acc = p.onGround ? ACC_GROUND : ACC_AIR;
  if (p.dashT > 0) { /* 대시 속도 유지 */ }
  else if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt); else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);
  if (p.kb > 0) { p.kb -= dt; p.vx = p.kbDir * 220; } // 맞았을 때 뒤로 밀림
  if (p.inv > 0) p.inv -= dt;
  if (p.cooldown > 0) p.cooldown -= dt;
  if (p.attack > 0) p.attack -= dt;
  const down = keys.ArrowDown || keys.KeyS;
  if (attackPressed && p.cooldown <= 0) { p.attack = 0.16; p.cooldown = 0.3; p.attackDown = !p.onGround && down; p.swingHit = false; }
  attackPressed = false;
  if (gunCd > 0) gunCd -= dt;
  if (p.shootT > 0) p.shootT -= dt;
  if (shootPressed && hasGun && gunCd <= 0) {
    gunCd = GUN.cooldown; p.shootT = 0.3;
    pshots.push({ x: p.facing > 0 ? p.x + p.w + 8 : p.x - 20, y: p.y + 13, w: 12, h: 5, vx: p.facing * GUN.speed });
    burst(p.facing > 0 ? p.x + p.w + 4 : p.x - 4, p.y + 15, '#7ce0f0', 4, 90);
    p.vx -= p.facing * 40;   // 살짝 반동
  }
  shootPressed = false;

  // 점프: 코요테 타임 + 입력 버퍼 + 짧게 누르면 낮은 점프
  if (p.onGround) { p.airJumps = hasDoubleJump ? 1 : 0; p.coyote = COYOTE; } else if (p.coyote > 0) p.coyote -= dt;
  if (jumpPressed) p.jumpBuf = JUMP_BUFFER; else if (p.jumpBuf > 0) p.jumpBuf -= dt;
  if (p.jumpBuf > 0) {
    if (p.onGround || p.coyote > 0) { p.vy = -JUMP_V; p.onGround = false; p.coyote = 0; p.jumpBuf = 0; p.plat = null; }
    else if (jumpPressed && p.airJumps > 0) {
      p.vy = -JUMP_V; p.airJumps--; p.jumpBuf = 0;
      burst(p.x + p.w / 2, p.y + p.h, COLORS.jump, 8, 120);
    }
  }
  if (jumpReleased && p.vy < -JUMP_CUT) p.vy = -JUMP_CUT;
  jumpPressed = false; jumpReleased = false;
  if (!(p.dashT > 0)) p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);

  if (moveAxis('x', p.vx * dt)) { p.vx = 0; p.dashT = 0; }
  const prevBottom = p.y + p.h, wasGround = p.onGround;
  const blocked = moveAxis('y', p.vy * dt);
  p.plat = null;
  let landed = blocked && p.vy > 0;
  if (!blocked && landOneWay(prevBottom)) landed = true;
  p.onGround = landed;
  if (blocked || landed) p.vy = 0;
  if (landed && !wasGround) burst(p.x + p.w / 2, p.y + p.h, '#9aa0b5', 4, 60);
  p.walkT = p.onGround && Math.abs(p.vx) > 10 ? p.walkT + dt : 0;

  if (onSpikes()) {
    if (hurtPlayer(null, HIT_DMG)) return;
    p.x = p.spawn.x; p.y = p.spawn.y; p.vy = 0; p.vx = 0; p.kb = 0;
    say('앗, 가시! 하트 -1, 방 입구로 돌아가요.', 2);
    return;
  }

  // 적·검·피해
  updateEnemies(dt);
  if (p.attack > 0) {
    const r = swordHit(swordBox(), p.attackDown);
    if (r.hit) { freeze = 0.08; addShake(4); }
    if (r.bounce && !p.swingHit) {       // 내려찍기 성공 → 위로 튕기고 공중 점프 회복
      p.vy = -JUMP_V * 0.8; p.airJumps = hasDoubleJump ? 1 : 0; p.attack = 0; p.swingHit = true;
    }
  }
  for (const sh of pshots) {
    sh.x += sh.vx * dt;
    if (solidAt(sh.x + sh.w / 2, sh.y + 2) || sh.x < -20 || sh.x > W + 20) { sh.dead = true; burst(sh.x + 6, sh.y + 2, '#7ce0f0', 4, 80); }
    else if (shotHit(sh)) { sh.dead = true; freeze = Math.max(freeze, 0.05); addShake(2); }
  }
  pshots = pshots.filter(sh => !sh.dead);
  if (p.inv <= 0) {
    const src = touchingDanger();
    if (src !== null && hurtPlayer(src, HIT_DMG)) return;
  }

  updateFx(dt);
  updateItems(dt);
  doorHints();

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
        burst(OBJ.x, OBJ.y + 12, COLORS[color], 20, 220); addShake(4);
        say(`${NAMES[color]} 스위치 ON! 어딘가의 ${NAMES[color]} 문이 열렸어요.`, 3);
      }
    }
    if (level.doubleJumpItem === roomId && !hasDoubleJump) {
      hasDoubleJump = true; p.airJumps = 1;
      burst(OBJ.x, OBJ.y, COLORS.jump, 26, 240);
      say('더블 점프를 얻었어요! 공중에서 한 번 더 점프할 수 있어요.', 3);
    }
    if (level.dashRoom === roomId && !hasDash) {
      hasDash = true;
      burst(OBJ.x, OBJ.y, '#bff4ff', 26, 240);
      say('대시를 얻었어요! Shift 또는 L 키(조이패드 RT)로 빠르게 돌진해요. 대시 중엔 무적!', 3);
    }
    if (level.gunRoom === roomId && !hasGun) {
      hasGun = true;
      burst(OBJ.x, OBJ.y, '#7ce0f0', 26, 240);
      say('총을 얻었어요! K 또는 C 키로 바라보는 쪽에 쏴요.', 3);
    }
    if (roomId === level.goal) {
      const kills = killCount();
      const best = bestScore(currentPlayer()?.id, level.index);
      result = { ...addScore(level.index, level.time, kills), time: level.time, kills, best };
      result.parts = { clear: 1000, kill: kills * 100, time: result.score - 1000 - kills * 100 };
      state = 'clear';
    }
  }
}

function updateFx(dt) {
  if (shake > 0) shake = Math.max(0, shake - dt * 30);
  for (const q of parts) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
  parts = parts.filter(q => q.life > 0);
  for (const t of texts) { t.y -= 40 * dt; t.life -= dt; }
  texts = texts.filter(t => t.life > 0);
}

// 회복 아이템: 방에 놓인 것 + 적이 떨어뜨린 것
function updateItems(dt) {
  const pot = level.potions[roomId];
  if (pot && !pot.taken && touching(potionSpot(roomId))) pickPotion(pot);
  for (const d of level.drops[roomId] || []) {
    if (d.taken) continue;
    if (!solidAt(d.x, d.y + 10) && !oneWayAt(Math.floor((d.y + 10) / TS), Math.floor(d.x / TS))) { d.vy = Math.min(d.vy + GRAVITY * dt, MAX_FALL); d.y += d.vy * dt; }
    else { d.vy = 0; d.y = Math.floor((d.y + 10) / TS) * TS - 10; }
    if (d.y > RH) d.taken = true;
    else if (touching(d)) pickPotion(d);
  }
}
function pickPotion(o) {
  o.taken = true; inventory[o.kind]++;
  burst(player.x + player.w / 2, player.y, POTION[o.kind].color, 12, 140);
  say(`${POTION[o.kind].name} 아이템 획득! ${POTION[o.kind].key} 키로 사용해요.`, 2.2);
}

// 잠긴 문·높은 벽 앞에 가면 무엇이 필요한지 알려줌
function doorHints() {
  const p = player;
  const r0 = Math.floor(p.y / TS), r1 = Math.floor((p.y + p.h - 1) / TS);
  for (let r = r0 - 1; r <= r1 + 1; r++) for (const c of [Math.floor((p.x - 10) / TS), Math.floor((p.x + p.w + 10) / TS)]) {
    const v = tiles[r]?.[c];
    if (typeof v === 'string' && !hinted.has(v)) { hinted.add(v); say(`잠긴 ${NAMES[v.slice(4)]} 문 – ${NAMES[v.slice(4)]} 스위치를 찾아 켜야 열려요.`, 2.5); }
    if (v === 2 && !hasDoubleJump && !hinted.has('wall')) { hinted.add('wall'); say('너무 높은 벽! 더블 점프 아이템이 있어야 넘을 수 있어요.', 2.5); }
  }
}

function killCount() { return Object.values(level.enemies).flat().filter(e => e.dead).length; }

function swordBox() {
  const p = player;
  if (p.attackDown) return { x: p.x - 8, y: p.y + p.h - 4, w: p.w + 16, h: 34 };
  return { x: p.facing > 0 ? p.x + p.w - 2 : p.x - 38, y: p.y - 8, w: 40, h: p.h + 12 };
}

// ---------- 그리기 ----------
// 3등신 로봇: 머리 10px · 몸통 12px · 다리 8px (몸 전체 30px = 머리 3개)
function drawRobot(p) {
  if (state === 'dying' || state === 'over') return;
  if (p.inv > 0.06 && Math.floor(p.inv * 15) % 2) return; // 맞은 뒤 깜빡임 (대시 무적은 안 깜빡임)
  const { x, y, facing: f } = p;
  const step = Math.sin(p.walkT * 18) * 2;
  const R = (vx, vy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? x + vx : x + p.w - vx - w, y + vy, w, h); };
  ctx.save();
  // FJ 디자인: 흰·크림색 몸, 금색 줄무늬, 검은 얼굴 화면에 하늘색 눈, 파란 스카프, 에너지 검
  const scarfWave = p.dashT > 0 ? 3 : Math.sin(performance.now() / 120) * 2;
  if (p.dashT > 0) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#7ce0f0'; ctx.fillRect(x - p.dashDir * 14, y, p.w, p.h); ctx.fillRect(x - p.dashDir * 26, y + 4, p.w, p.h - 8); ctx.globalAlpha = 1; }
  R(-7, 11 + scarfWave, 9, 3, '#5ec8e8'); R(-11, 13 - scarfWave, 6, 2, '#3fa7d6');   // 휘날리는 스카프 끝
  R(4, -6, 3, 6, '#f2e8d5'); R(17, -6, 3, 6, '#f2e8d5');                             // 귀 모양 안테나
  R(4, -6, 3, 2, '#f2b84b'); R(17, -6, 3, 2, '#f2b84b');
  R(1, 0, 22, 13, '#f2e8d5');                                                        // 동그란 헬멧
  R(5, 0, 14, 3, '#f2b84b');                                                         // 금색 줄
  R(0, 4, 2, 6, '#f2b84b');                                                          // 귀 장치
  R(5, 4, 16, 8, '#141a2a');                                                         // 검은 얼굴 화면
  R(9, 6, 3, 4, '#7ce0f0'); R(15, 6, 3, 4, '#7ce0f0');                               // 하늘색 눈
  R(12, 10, 3, 1, '#7ce0f0');                                                        // 웃는 입
  R(4, 13, 16, 3, '#5ec8e8');                                                        // 스카프
  R(5, 16, 14, 7, '#f2e8d5');                                                        // 작은 몸통
  R(10, 17, 4, 4, '#f2b84b'); R(11, 18, 2, 2, '#5ec8e8');                            // 가슴 별 엠블럼
  const aiming = hasGun && p.shootT > 0;
  if (hasGun && !aiming) { R(-1, 15, 7, 4, '#f2e8d5'); R(-1, 15, 2, 2, '#7ce0f0'); }  // 등에 멘 총
  if (aiming) {                                                                      // FJ 디자인: 흰·금색 에너지 블래스터를 앞으로 겨눔
    R(17, 15, 4, 3, '#f2e8d5');                                                      // 팔
    R(20, 13, 11, 5, '#f2e8d5'); R(22, 14, 6, 2, '#7ce0f0'); R(20, 17, 4, 2, '#f2b84b'); R(21, 18, 3, 4, '#6b7280');
    ctx.globalAlpha = 0.6; R(31, 13, 3, 5, '#bff4ff'); ctx.globalAlpha = 1;          // 총구 빛
  }
  // 통통한 다리
  if (p.onGround) { R(5, 23 + Math.max(0, step), 6, 7 - Math.max(0, step), '#f2e8d5'); R(13, 23 + Math.max(0, -step), 6, 7 - Math.max(0, -step), '#f2e8d5'); R(5, 28, 6, 2, '#f2b84b'); R(13, 28, 6, 2, '#f2b84b'); }
  else { R(5, 23, 6, 5, '#f2e8d5'); R(13, 23, 6, 5, '#f2e8d5'); R(8, 28, 6, 3, '#ff9f43'); } // 공중: 발 부스터 불꽃
  if (p.attack > 0) {
    const k = 1 - p.attack / 0.16;
    ctx.strokeStyle = 'rgba(191,244,255,.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    if (p.attackDown) { ctx.arc(x + p.w / 2, y + p.h, 28, 0.3 + k * 0.4, Math.PI - 0.3 - k * 0.4); }
    else {
      const cx = f > 0 ? x + p.w : x, cy = y + p.h / 2;
      const a0 = f > 0 ? -1.4 : Math.PI + 1.4, a1 = f > 0 ? -1.4 + 1.9 * Math.min(1, k * 1.6) : Math.PI + 1.4 - 1.9 * Math.min(1, k * 1.6);
      ctx.arc(cx, cy, 32, Math.min(a0, a1), Math.max(a0, a1));
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(124,224,240,.5)'; ctx.lineWidth = 2; ctx.stroke();
  } else if (!aiming) {
    R(20, 2, 3, 15, '#bff4ff'); R(21, 2, 1, 15, '#ffffff');                          // 에너지 검 날
    ctx.globalAlpha = 0.35; R(19, 1, 5, 17, '#7ce0f0'); ctx.globalAlpha = 1;
    R(18, 17, 7, 2, '#f2b84b'); R(20, 19, 3, 4, '#3fa7d6');                          // 금색 날개 손잡이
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
function drawPotion(x, y, kind, size = 1) {
  const P = POTION[kind], big = (kind === 'full' ? 1.25 : 1) * size;
  ctx.save(); ctx.translate(x, y + Math.sin(performance.now() / 300) * 2); ctx.scale(big, big);
  ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8dee9'; ctx.fillRect(-3, -12, 6, 5);
  ctx.fillStyle = P.color; ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-4, -8, 8, 6);
  ctx.fillStyle = '#fff'; ctx.fillRect(-1, -1, 2, 6); ctx.fillRect(-3, 1, 6, 2);
  ctx.restore();
}

// 바이옴 배경: 방에 들어갈 때 한 번 그려두고 재사용
function seeded(n) { let s = n * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function buildBackground() {
  const B = BIOMES[level.biome[roomId]];
  const c = document.createElement('canvas'); c.width = W; c.height = RH;
  const g = c.getContext('2d'), R = seeded(roomId.charCodeAt(0) * 31 + (roomId.length > 1 ? +roomId.slice(1) : 0) + level.biome[roomId] * 7);
  const grad = g.createLinearGradient(0, 0, 0, RH); grad.addColorStop(0, B.bg[0]); grad.addColorStop(1, B.bg[1]);
  g.fillStyle = grad; g.fillRect(0, 0, W, RH);
  g.globalAlpha = 0.35; g.strokeStyle = B.edge; g.fillStyle = B.edge; g.lineWidth = 2;
  const m = B.motif;
  if (m === 'vines' || m === 'roots') for (let i = 0; i < 9; i++) {
    let x = R() * W, y = 0; g.beginPath(); g.moveTo(x, y);
    while (y < RH * (m === 'roots' ? 0.9 : 0.6)) { x += (R() - 0.5) * 30; y += 20; g.lineTo(x, y); }
    g.lineWidth = m === 'roots' ? 3 + R() * 5 : 2; g.stroke();
  }
  if (m === 'crystals') for (let i = 0; i < 12; i++) {
    const x = R() * W, y = RH * (0.4 + R() * 0.6), h = 20 + R() * 60;
    g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x, y - h); g.lineTo(x + 8, y); g.fill();
  }
  if (m === 'pipes') for (let i = 0; i < 5; i++) {
    const y = 40 + R() * (RH - 80); g.fillRect(0, y, W, 8); for (let x = R() * 80; x < W; x += 80 + R() * 80) g.fillRect(x, y - 3, 6, 14);
  }
  if (m === 'grid' || m === 'circuit') {
    g.globalAlpha = m === 'grid' ? 0.12 : 0.3; g.lineWidth = 1;
    if (m === 'grid') { for (let x = 0; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, RH); g.stroke(); } for (let y = 0; y < RH; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    else for (let i = 0; i < 18; i++) {
      let x = Math.round(R() * 32) * 20, y = Math.round(R() * 20) * 20; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (R() < 0.5) x += (R() < 0.5 ? -1 : 1) * 40; else y += (R() < 0.5 ? -1 : 1) * 40; g.lineTo(x, y); }
      g.stroke(); g.fillRect(x - 3, y - 3, 6, 6);
    }
  }
  if (m === 'gears') for (let i = 0; i < 6; i++) {
    const x = R() * W, y = R() * RH, r = 20 + R() * 40;
    g.beginPath(); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, rr = k % 2 ? r : r * 1.18; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.35, 0, Math.PI * 2); g.stroke();
  }
  if (m === 'dunes') for (let i = 0; i < 4; i++) {
    g.beginPath(); g.moveTo(0, RH); for (let x = 0; x <= W; x += 20) g.lineTo(x, RH * (0.45 + i * 0.12) + Math.sin(x / 90 + i * 2) * 20); g.lineTo(W, RH); g.globalAlpha = 0.08 + i * 0.04; g.fill();
  }
  if (m === 'mushrooms') for (let i = 0; i < 8; i++) {
    const x = R() * W, h = 30 + R() * 90, r = 14 + R() * 26; g.fillRect(x - 3, RH - h, 6, h);
    g.beginPath(); g.arc(x, RH - h, r, Math.PI, 0); g.fill();
  }
  if (m === 'stars') for (let i = 0; i < 70; i++) { g.globalAlpha = 0.2 + R() * 0.6; g.fillRect(R() * W, R() * RH, 2, 2); }
  if (m === 'neon') for (let i = 0; i < 10; i++) {
    const x = R() * W, w = 30 + R() * 60, h = 80 + R() * 220; g.globalAlpha = 0.18; g.fillRect(x, RH - h, w, h);
    g.globalAlpha = 0.6; g.strokeRect(x + 6, RH - h + 10, w - 12, 10);
  }
  if (m === 'bones') for (let i = 0; i < 10; i++) {
    const x = R() * W, y = R() * RH, a = R() * Math.PI; g.save(); g.translate(x, y); g.rotate(a);
    g.fillRect(-16, -2, 32, 4); for (const s of [-16, 16]) { g.beginPath(); g.arc(s, -3, 4, 0, Math.PI * 2); g.arc(s, 3, 4, 0, Math.PI * 2); g.fill(); } g.restore();
  }
  if (m === 'clouds') for (let i = 0; i < 7; i++) {
    const x = R() * W, y = R() * RH * 0.8; g.globalAlpha = 0.15;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 22, y + Math.sin(k) * 6, 18 + R() * 10, 0, Math.PI * 2); g.fill(); }
  }
  if (m === 'bricks') { g.globalAlpha = 0.15; g.lineWidth = 1; for (let y = 0; y < RH; y += 20) for (let x = (y / 20) % 2 * 20; x < W; x += 40) g.strokeRect(x, y, 40, 20); }
  if (m === 'aurora') for (let i = 0; i < 3; i++) {
    g.globalAlpha = 0.18; g.fillStyle = ['#3dff9a', '#5ee1f0', '#b89cff'][i];
    g.beginPath(); g.moveTo(0, 60 + i * 30); for (let x = 0; x <= W; x += 20) g.lineTo(x, 60 + i * 30 + Math.sin(x / 70 + i) * 25); g.lineTo(W, 0); g.lineTo(0, 0); g.fill();
  }
  return c;
}
// 떠다니는 효과(눈·불씨·포자·거품·비·물방울)
function drawAmbient(dt) {
  const B = BIOMES[level.biome[roomId]];
  if (!B.air) return;
  if (ambient.length < 40 && Math.random() < 0.5) {
    const a = B.air;
    const fromTop = a === 'snow' || a === 'rain' || a === 'drip';
    ambient.push({ x: Math.random() * W, y: fromTop ? -5 : a === 'spores' ? Math.random() * RH : RH + 5, t: 0,
                   vx: a === 'rain' ? -60 : (Math.random() - 0.5) * 20,
                   vy: a === 'rain' ? 520 : a === 'drip' ? 300 : a === 'snow' ? 40 : a === 'spores' ? -10 : -50 - Math.random() * 40 });
  }
  ctx.fillStyle = ctx.strokeStyle = B.air === 'embers' ? '#ff8a3d' : B.air === 'spores' ? B.edge : '#dbeafe';
  for (const q of ambient) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t += dt;
    ctx.globalAlpha = 0.5;
    if (B.air === 'rain') { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 4, q.y + 12); ctx.stroke(); }
    else if (B.air === 'bubbles') { ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x + Math.sin(q.t * 3) * 4, q.y, 3, 0, Math.PI * 2); ctx.stroke(); }
    else ctx.fillRect(q.x + Math.sin(q.t * 2) * 6, q.y, 2, B.air === 'drip' ? 5 : 2);
  }
  ctx.globalAlpha = 1;
  ambient = ambient.filter(q => q.y > -20 && q.y < RH + 20 && q.t < 8);
}

function drawRoom(dt = 0) {
  const B = BIOMES[level.biome[roomId]];
  ctx.save();
  ctx.translate(shake ? (Math.random() - 0.5) * shake : 0, HUD + (shake ? (Math.random() - 0.5) * shake : 0));
  if (!bgCache) bgCache = buildBackground();
  ctx.drawImage(bgCache, 0, 0);
  drawAmbient(dt);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = tiles[r][c], x = c * TS, y = r * TS;
    if (v === 1) {
      ctx.fillStyle = B.wall; ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, y + TS - 4, TS, 4); ctx.fillRect(x + TS - 3, y, 3, TS);
      if (r === 0 || tiles[r - 1][c] !== 1) { ctx.fillStyle = B.edge; ctx.fillRect(x, y, TS, 4); }
    } else if (v === 2) {
      ctx.fillStyle = '#5b4a6a'; ctx.fillRect(x, y, TS, TS);
      ctx.strokeStyle = COLORS.jump; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, TS - 6, TS - 6);
    } else if (v === 3) {
      ctx.fillStyle = '#c9cbd6';
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + k * 10, y + TS); ctx.lineTo(x + k * 10 + 5, y + 12); ctx.lineTo(x + k * 10 + 10, y + TS); ctx.fill(); }
      ctx.fillStyle = '#e5484d'; for (let k = 0; k < 4; k++) ctx.fillRect(x + k * 10 + 4, y + 12, 2, 4);
    } else if (v === 4) {
      const cr = crumbles[r + ',' + c];
      if (cr?.gone > 0) { ctx.strokeStyle = 'rgba(168,162,158,.3)'; ctx.setLineDash([4, 4]); ctx.strokeRect(x + 2, y + 2, TS - 4, 12); ctx.setLineDash([]); continue; }
      const sh = cr ? (Math.random() - 0.5) * 4 : 0;
      ctx.fillStyle = '#8a7f72'; ctx.fillRect(x + sh, y, TS, 14);
      ctx.strokeStyle = '#3d3630'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 10 + sh, y); ctx.lineTo(x + 16 + sh, y + 8); ctx.lineTo(x + 26 + sh, y + 14); ctx.stroke();
    } else if (v === 5 || v === 6) {
      const ph = (roomT + (v === 6 ? 2 : 0)) % 4, on = ph < 2.5, warn = on && ph > 1.9 && Math.floor(ph * 12) % 2;
      ctx.fillStyle = v === 5 ? '#f472b6' : '#60a5fa';
      ctx.globalAlpha = on ? (warn ? 0.35 : 1) : 0.15;
      ctx.fillRect(x + 1, y, TS - 2, 12); ctx.globalAlpha = 1;
    } else if (typeof v === 'string') {
      ctx.fillStyle = '#111'; ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = COLORS[v.slice(4)]; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 14, y + 12, 12, 10); ctx.fillRect(x + 17, y + 8, 6, 6);  // 자물쇠 모양
    }
  }
  for (const pl of plats) {
    ctx.fillStyle = '#c0c6cc'; ctx.fillRect(pl.x, pl.y, pl.w, 12);
    ctx.fillStyle = '#7ce0f0'; ctx.fillRect(pl.x + 4, pl.y + 4, pl.w - 8, 3);
  }
  // 스위치
  for (const color in level.switches) {
    if (level.switches[color] !== roomId) continue;
    const on = switchesOn[color];
    ctx.fillStyle = '#2a2d3d'; ctx.fillRect(OBJ.x - 20, OBJ.y + 14, 40, 6);
    ctx.fillStyle = COLORS[color]; ctx.fillRect(OBJ.x - 14, OBJ.y + (on ? 10 : 2), 28, on ? 4 : 12);
    if (!on) { ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▼', OBJ.x, OBJ.y - 12 + Math.sin(roomT * 5) * 3); ctx.textAlign = 'left'; }
  }
  // 더블 점프 아이템
  if (level.doubleJumpItem === roomId && !hasDoubleJump) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(124,224,240,.25)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.jump;
    ctx.beginPath(); ctx.moveTo(OBJ.x, by - 16); ctx.lineTo(OBJ.x + 14, by); ctx.lineTo(OBJ.x, by + 16); ctx.lineTo(OBJ.x - 14, by); ctx.fill();
  }
  // 총 아이템
  if (level.gunRoom === roomId && !hasGun) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(124,224,240,.22)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    drawGunIcon(OBJ.x, by, 1.4);
  }
  // 대시 아이템 (날개 달린 부츠)
  if (level.dashRoom === roomId && !hasDash) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(191,244,255,.22)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    drawDashIcon(OBJ.x, by, 1.4);
  }
  // 별(도착)
  if (roomId === level.goal) {
    ctx.fillStyle = 'rgba(245,217,10,.25)'; ctx.beginPath(); ctx.arc(OBJ.x, OBJ.y, 28 + Math.sin(roomT * 4) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.yellow; drawStar(OBJ.x, OBJ.y, 20, 8);
  }
  // 회복 아이템
  const pot = level.potions[roomId];
  if (pot && !pot.taken) { const sp = potionSpot(roomId); drawPotion(sp.x, sp.y, pot.kind); }
  for (const d of level.drops[roomId] || []) if (!d.taken) drawPotion(d.x, d.y, d.kind);
  drawEnemies();
  drawRobot(player);
  for (const sh of pshots) {
    ctx.fillStyle = 'rgba(124,224,240,.35)'; ctx.fillRect(sh.x - 3, sh.y - 2, sh.w + 6, sh.h + 4);
    ctx.fillStyle = '#e0fbff'; ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
  }
  for (const q of parts) { ctx.globalAlpha = Math.min(1, q.life * 3); ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.size, q.size); }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
  for (const t of texts) { ctx.globalAlpha = Math.min(1, t.life * 2); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade / 0.18})`; ctx.fillRect(0, 0, W, RH); }
  if (player.inv > 0.8 && state === 'play') { ctx.fillStyle = 'rgba(255,0,0,.15)'; ctx.fillRect(0, 0, W, RH); }
  ctx.restore();
}

function drawDashIcon(x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#f2e8d5'; ctx.fillRect(-6, -7, 8, 11); ctx.fillRect(-6, 1, 14, 5);   // 부츠
  ctx.fillStyle = '#f2b84b'; ctx.fillRect(-6, 4, 14, 2);
  ctx.fillStyle = '#7ce0f0'; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(11, -10); ctx.lineTo(8, -3); ctx.lineTo(12, -2); ctx.lineTo(2, 0); ctx.fill(); // 날개
  ctx.fillStyle = 'rgba(191,244,255,.7)'; ctx.fillRect(-14, -4, 6, 2); ctx.fillRect(-12, 1, 5, 2);   // 속도선
  ctx.restore();
}
function drawGunIcon(x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(-10, -5, 20, 6);    // 총열
  ctx.fillStyle = '#4b5563'; ctx.fillRect(-10, 0, 7, 9);      // 손잡이
  ctx.fillStyle = '#7ce0f0'; ctx.fillRect(4, -4, 4, 4);       // 에너지 코어
  ctx.restore();
}
function drawHeart(x, y, fill) { // fill: 0, 0.5, 1
  const path = () => { ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.bezierCurveTo(x - 10, y - 2, x - 5, y - 9, x, y - 4); ctx.bezierCurveTo(x + 5, y - 9, x + 10, y - 2, x, y + 6); };
  path(); ctx.fillStyle = '#333'; ctx.fill();
  if (fill > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 10, fill === 1 ? 20 : 10, 20); ctx.clip(); path(); ctx.fillStyle = '#ff5b6b'; ctx.fill(); ctx.restore(); }
}

function drawHud() {
  ctx.fillStyle = '#0e0f17'; ctx.fillRect(0, 0, W, HUD);
  ctx.font = '14px sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${level.name} · ${BIOMES[level.biome[roomId]].name}`, 10, 13);
  for (let i = 0; i < MAX_HP / 2; i++) drawHeart(18 + i * 22, 34, Math.max(0, Math.min(1, (player.hp - i * 2) / 2)));
  ctx.fillStyle = '#c9d1d9'; ctx.fillText(`${level.time.toFixed(1)}초 · 처치 ${killCount()}`, 126, 34);
  // 회복 아이템 인벤토리
  let x = 250;
  for (const k of ['half', 'full']) {
    drawPotion(x + 6, 35, k, 0.6);
    ctx.fillStyle = inventory[k] ? '#fff' : '#666'; ctx.fillText(`${POTION[k].key}×${inventory[k]}`, x + 18, 34);
    x += 58;
  }
  // 스위치·더블 점프
  x = 210;
  for (const color in level.switches) {
    ctx.fillStyle = switchesOn[color] ? COLORS[color] : '#333';
    ctx.beginPath(); ctx.arc(x + 6, 13, 6, 0, Math.PI * 2); ctx.fill(); x += 18;
  }
  if (level.doubleJumpItem) { ctx.fillStyle = hasDoubleJump ? COLORS.jump : '#444'; ctx.fillText('더블 점프', x + 4, 13); }
  if (hasGun) { drawGunIcon(372, 34, 0.7); ctx.fillStyle = '#7ce0f0'; ctx.fillText('K', 384, 34); }
  if (hasDash) { drawDashIcon(402, 34, 0.7); ctx.fillStyle = '#bff4ff'; ctx.fillText('⇧', 412, 34); }
  ctx.fillStyle = '#6b7090'; ctx.font = '12px sans-serif'; ctx.fillText('M 지도', 436, 34);
  // 미니맵: 가본 방 + 한 번 가본 방의 스위치(색 칸)와 잠긴 문(색 막대)
  const cell = Math.floor(44 / level.mapH), g = 1, s = cell - g;
  const ox = W - 8 - level.mapW * cell, oy = (HUD - level.mapH * cell) / 2;
  ctx.fillStyle = '#1a1c28'; ctx.fillRect(ox - 2, oy - 2, level.mapW * cell + 3, level.mapH * cell + 3);
  const cx0 = id => ox + level.rooms[id][0] * cell, cy0 = id => oy + level.rooms[id][1] * cell;
  const switchIn = id => Object.keys(level.switches).find(c => level.switches[c] === id);
  for (const id of visited) {
    const x = cx0(id), y = cy0(id), sw = switchIn(id);
    ctx.fillStyle = id === roomId ? '#fff' : '#6b7090';
    ctx.fillRect(x, y, s, s);
    if (sw) {                                   // 스위치 방: 스위치 색 (켜기 전에는 가운데가 비어 보임)
      ctx.fillStyle = COLORS[sw]; ctx.fillRect(x + (id === roomId ? 1 : 0), y + (id === roomId ? 1 : 0), s - (id === roomId ? 2 : 0), s - (id === roomId ? 2 : 0));
      if (!switchesOn[sw] && s >= 5) { ctx.fillStyle = '#1a1c28'; ctx.fillRect(x + s / 2 - 1, y + s / 2 - 1, 2, 2); }
    }
  }
  for (const [a, b, lock] of level.links) {      // 문: 양쪽 중 한 방이라도 가봤으면 잠긴 문을 색 막대로
    if (!lock || (!visited.has(a) && !visited.has(b))) continue;
    const open = lock === 'jump' ? hasDoubleJump : switchesOn[lock];
    const [ax, ay] = level.rooms[a], [bx, by] = level.rooms[b];
    ctx.fillStyle = COLORS[lock]; ctx.globalAlpha = open ? 0.35 : 1;
    if (ay === by) ctx.fillRect(ox + Math.max(ax, bx) * cell - 2, oy + ay * cell, 3, s);   // 좌우 문
    else ctx.fillRect(ox + ax * cell, oy + Math.max(ay, by) * cell - 2, s, 3);             // 위아래 문
    ctx.globalAlpha = 1;
  }
  if (msgTimer > 0 && state !== 'pause') {
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, HUD + 44, W, 32);   // 방 위쪽에 안내 문구
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(message, W / 2, HUD + 60); ctx.textAlign = 'left';
  }
}

// 전체 지도 (M 또는 Tab): 가본 방, 이어진 길, 잠긴 문 색, 스위치·아이템·별 위치
const pauseBtns = PAUSE_ITEMS.map((t, i) => ({ x: W / 2 - 170, y: 200 + i * 56, w: 340, h: 44, i }));
function drawPause() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(5,6,12,.78)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('일시정지', W / 2, 130);
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#9aa0c0';
  ctx.fillText(`${level.name} · ${level.time.toFixed(1)}초 · 시간이 멈춰 있어요`, W / 2, 165);
  for (const b of pauseBtns) {
    const on = b.i === pauseSel;
    ctx.fillStyle = on ? '#5b7bb5' : '#2a2e45'; ctx.fillRect(b.x, b.y, b.w, b.h);
    if (on) { ctx.strokeStyle = '#7ce0f0'; ctx.lineWidth = 3; ctx.strokeRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); }
    ctx.fillStyle = '#fff'; ctx.font = (on ? 'bold ' : '') + '17px sans-serif'; ctx.fillText(PAUSE_ITEMS[b.i], W / 2, b.y + b.h / 2);
  }
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#9aa0c0';
  ctx.fillText('↑↓ 고르기 · Enter/Space 선택 · Esc/P 계속 · 조이패드: 십자키 + A, Menu 계속', W / 2, 390);
  ctx.textAlign = 'left';
}

function drawMap() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(5,6,12,.92)'; ctx.fillRect(0, HUD, W, RH);
  const cell = Math.min((W - 60) / level.mapW, (RH - 70) / level.mapH);
  const ox = (W - cell * level.mapW) / 2, oy = HUD + 40 + (RH - 60 - cell * level.mapH) / 2;
  const ctr = id => [ox + (level.rooms[id][0] + 0.5) * cell, oy + (level.rooms[id][1] + 0.5) * cell];
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${level.name} 지도 · 가본 방 ${visited.size}/${Object.keys(level.rooms).length} · M/Tab/Esc 닫기 (시간은 계속 흘러요)`, W / 2, HUD + 22);
  for (const [a, b, lock] of level.links) {
    if (!visited.has(a) && !visited.has(b)) continue;
    const [x1, y1] = ctr(a), [x2, y2] = ctr(b);
    const locked = lock && (lock === 'jump' ? !hasDoubleJump : !switchesOn[lock]);
    ctx.strokeStyle = locked ? COLORS[lock] : '#556';
    ctx.lineWidth = locked ? 4 : 3;
    ctx.setLineDash(visited.has(a) && visited.has(b) ? [] : [4, 4]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.setLineDash([]);
  const s = cell * 0.62;
  for (const id of Object.keys(level.rooms)) {
    const [cx, cy] = ctr(id);
    if (!visited.has(id)) {
      if (level.links.some(([a, b]) => (a === id && visited.has(b)) || (b === id && visited.has(a)))) {
        ctx.strokeStyle = '#444a66'; ctx.lineWidth = 1; ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
        ctx.fillStyle = '#666'; ctx.font = `${Math.floor(s * 0.5)}px sans-serif`; ctx.fillText('?', cx, cy + 1);
      }
      continue;
    }
    ctx.fillStyle = BIOMES[level.biome[id]].wall; ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
    ctx.strokeStyle = id === roomId ? '#fff' : BIOMES[level.biome[id]].edge; ctx.lineWidth = id === roomId ? 3 : 1;
    ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
    const icon = [];
    for (const color in level.switches) if (level.switches[color] === id) icon.push(['●', COLORS[color]]);
    if (level.doubleJumpItem === id && !hasDoubleJump) icon.push(['◆', COLORS.jump]);
    if (level.goal === id) icon.push(['★', COLORS.yellow]);
    if (level.gunRoom === id && !hasGun) icon.push(['┏', '#7ce0f0']);
    if (level.dashRoom === id && !hasDash) icon.push(['»', '#bff4ff']);
    if (level.potions[id] && !level.potions[id].taken) icon.push(['+', POTION[level.potions[id].kind].color]);
    if (isHard(id)) icon.push(['▲', '#c9cbd6']);
    ctx.font = `bold ${Math.max(10, Math.floor(s * 0.42))}px sans-serif`;
    icon.slice(0, 2).forEach(([ch, col], i, arr) => { ctx.fillStyle = col; ctx.fillText(ch, cx + (i - (arr.length - 1) / 2) * s * 0.42, cy + 1); });
    if (id === level.start) { ctx.fillStyle = '#9aa0c0'; ctx.font = '10px sans-serif'; ctx.fillText('시작', cx, cy + s / 2 + 8); }
  }
  ctx.textAlign = 'left';
}

const buttons = LEVEL_CONFIG.map((cfg, i) => ({ x: W / 2 - 165 + i * 115, y: 200, w: 100, h: 86, i }));
function drawMenu() {
  ctx.fillStyle = '#12131c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 36px sans-serif'; ctx.fillText('스위치 미로', W / 2, 100);
  ctx.font = '16px sans-serif';
  ctx.fillText('단계를 고르세요 (클릭 · 숫자키 1·2·3 · ←→ 후 Enter · 조이패드 ←→ 후 A) · 매번 새 지도', W / 2, 160);
  const me = currentPlayer();
  for (const b of buttons) {
    const cfg = LEVEL_CONFIG[b.i];
    ctx.fillStyle = b.i === menuSel ? '#5b7bb5' : '#3a3f5c'; ctx.fillRect(b.x, b.y, b.w, b.h);
    if (b.i === menuSel) { ctx.strokeStyle = '#7ce0f0'; ctx.lineWidth = 3; ctx.strokeRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText(cfg.name, b.x + b.w / 2, b.y + 20);
    ctx.font = '13px sans-serif';
    ctx.fillText(`방 ${cfg.rooms}개`, b.x + b.w / 2, b.y + 42);
    ctx.fillText(cfg.doubleJump ? '+ 더블 점프' : '', b.x + b.w / 2, b.y + 58);
    const best = me ? bestScore(me.id, b.i) : null;
    ctx.fillStyle = '#f5d90a'; ctx.fillText(best ? `최고 ${best.score}` : '', b.x + b.w / 2, b.y + 75);
  }
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#7ce0f0';
  ctx.fillText(me ? `플레이어: ${me.name}` : '아래에서 플레이어를 먼저 추가하세요', W / 2, 314);
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#9aa0c0';
  ctx.fillText('←→/AD 이동 · Space/↑/W 점프(짧게 누르면 낮게) · J/X 검 · 공중에서 ↓/S+검 = 내려찍기', W / 2, 352);
  ctx.fillText('K/C 총 · Shift/L 대시 (주운 뒤) · Q 50% · E 100% 회복 · M 지도 · Esc/P 일시정지', W / 2, 374);
  ctx.fillText('조이패드: 스틱/십자키 이동 · A 점프 · X 검 · B 총 · RT 대시 · LB 50% · RB 100% · Y 지도 · Menu 일시정지', W / 2, 396);
  ctx.textAlign = 'left';
}

function drawClear() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 32px sans-serif'; ctx.fillText(`${level.name} 클리어!`, W / 2, 110);
  ctx.font = 'bold 26px sans-serif'; ctx.fillStyle = COLORS.yellow; ctx.fillText(`점수 ${result.score}`, W / 2, 160);
  const isNew = !result.best || result.score > result.best.score;
  if (isNew) { ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#ff7b9c'; ctx.fillText('개인 신기록!', W / 2, 190); }
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#dfe3f0';
  ctx.fillText(`클리어 ${result.parts.clear}  +  처치 ${result.kills}마리 × 100 = ${result.parts.kill}  +  시간 보너스 ${result.parts.time}`, W / 2, 228);
  ctx.fillText(`걸린 시간 ${result.time.toFixed(1)}초 (기준 ${PAR_TIME[level.index]}초) · ${currentPlayer()?.name ?? ''} ${result.rank ? '랭킹 ' + result.rank + '위' : ''}`, W / 2, 256);
  if (result.best && !isNew) ctx.fillText(`내 최고 기록 ${result.best.score}`, W / 2, 284);
  ctx.fillStyle = '#9aa0c0';
  ctx.fillText('Enter 또는 클릭: 단계 선택 · L: 랭킹 보기 · R: 같은 단계 새 지도', W / 2, 330);
  ctx.fillText('조이패드: A 다시 · Menu 단계 선택 · Y 랭킹', W / 2, 356);
  ctx.textAlign = 'left';
}

function drawOver() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(40,0,0,.8)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 32px sans-serif'; ctx.fillText('쓰러졌어요…', W / 2, H / 2 - 40);
  ctx.font = '16px sans-serif';
  ctx.fillText(`${level.time.toFixed(1)}초 · 처치 ${killCount()}마리 · 가본 방 ${visited.size}개`, W / 2, H / 2);
  ctx.fillText('쓰러지면 점수가 기록되지 않아요.', W / 2, H / 2 + 26);
  ctx.fillText('R: 같은 단계 새 지도로 다시 · Enter 또는 클릭: 단계 선택', W / 2, H / 2 + 60);
  ctx.fillText('조이패드: A 다시 · Menu 단계 선택', W / 2, H / 2 + 86);
  ctx.textAlign = 'left';
}

// ---------- 입력 ----------
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
function keyDown(code) {
  if (JUMP_KEYS.includes(code) && !keys[code]) jumpPressed = true;
  if ((code === 'KeyJ' || code === 'KeyX') && !keys[code]) attackPressed = true;
  if ((code === 'KeyK' || code === 'KeyC') && !keys[code]) shootPressed = true;
  if ((code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyL') && !keys[code] && state === 'play') dashPressed = true;
  const first = !keys[code];
  keys[code] = true;
  if (state === 'menu' && ['Digit1', 'Digit2', 'Digit3'].includes(code)) startLevel(+code.slice(5) - 1);
  else if (state === 'menu' && first && (code === 'ArrowLeft' || code === 'ArrowRight')) menuSel = (menuSel + (code === 'ArrowLeft' ? 2 : 1)) % 3;
  else if (state === 'menu' && first && code === 'Enter') startLevel(menuSel);
  else if ((state === 'clear' || state === 'over') && code === 'Enter') state = 'menu';
  else if (state === 'clear' && code === 'KeyL') window.openRanking?.(level.index);
  else if ((state === 'over' || state === 'clear') && code === 'KeyR') startLevel(level.index);
  else if (state === 'map' && ['KeyM', 'Tab', 'Escape'].includes(code) && first) state = 'play';
  else if (state === 'play' && ['KeyM', 'Tab'].includes(code) && first) state = 'map';
  else if (state === 'play' && (code === 'Escape' || code === 'KeyP') && first) { state = 'pause'; pauseSel = 0; for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD', 'KeyS']) keys[k] = false; }
  else if (state === 'pause' && first) pauseKey(code);
  else if (state === 'play' && code === 'KeyR') startLevel(level.index);
  else if (state === 'play' && code === 'KeyQ' && first) usePotion('half');
  else if (state === 'play' && code === 'KeyE' && first) usePotion('full');
}
function pauseKey(code) {
  if (code === 'Escape' || code === 'KeyP') { state = 'play'; return; }
  if (['ArrowUp', 'KeyW'].includes(code)) pauseSel = (pauseSel + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length;
  if (['ArrowDown', 'KeyS'].includes(code)) pauseSel = (pauseSel + 1) % PAUSE_ITEMS.length;
  if (['Enter', 'Space', 'KeyJ'].includes(code)) choosePause(pauseSel);
}
function choosePause(i) {
  keys.Enter = keys.Space = keys.KeyJ = false; jumpPressed = attackPressed = false;
  if (i === 0) state = 'play';
  else if (i === 1) startLevel(level.index);
  else state = 'menu';
}
function keyUp(code) { if (JUMP_KEYS.includes(code) && keys[code]) jumpReleased = true; keys[code] = false; }
addEventListener('keydown', e => {
  if (e.target.matches?.('input, select') || document.getElementById('ranking')?.classList.contains('open')) return; // 입력창·랭킹 화면에서는 게임 조작 안 함
  if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  keyDown(e.code);
});
addEventListener('keyup', e => keyUp(e.code));

// ---------- 조이패드 (표준 배치, 엑스박스 버튼 이름 기준) ----------
// 왼쪽 스틱/십자키 이동 · A 점프 · X 검 · B 총 · LB 50% 회복 · RB 100% 회복 · Y/View 지도 · Menu(Start) 단계 선택
// 공중에서 ↓ + X = 내려찍기. 단계 선택 화면: ←→ 고르고 A. 클리어·게임 오버 화면: A 다시, Menu 단계 선택, Y 랭킹
let padDirs = new Set(), padBtn = {}, padSeen = false;   // padBtn[버튼 번호] = 그 버튼이 눌렸을 때 보낸 키
function padCode(i) {
  const ended = state === 'clear' || state === 'over';
  switch (i) {
    case 0: return state === 'menu' || state === 'pause' ? 'Enter' : ended ? 'KeyR' : 'Space';   // A
    case 2: return 'KeyJ';                                                   // X
    case 1: return 'KeyK';                                                   // B
    case 4: return 'KeyQ';                                                   // LB
    case 5: return 'KeyE';                                                   // RB
    case 3: case 8: return state === 'clear' ? 'KeyL' : 'KeyM';              // Y, View
    case 9: return ended ? 'Enter' : 'Escape';                               // Menu: 일시정지 / 계속
    case 6: case 7: return 'ShiftLeft';                                      // LT, RT 대시
  }
  return null;
}
function pollGamepad() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const gp = pads[0];
  if (!gp) {
    for (const c of padDirs) keyUp(c);
    for (const i in padBtn) keyUp(padBtn[i]);
    padDirs = new Set(); padBtn = {}; return;
  }
  if (!padSeen) { padSeen = true; if (state === 'play') say('조이패드 연결됨! A 점프 · X 검 · B 총 · RT 대시 · LB/RB 회복 · Y 지도', 3); }
  const pressed = i => !!gp.buttons[i]?.pressed;
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  const rankOpen = document.getElementById('ranking')?.classList.contains('open');
  // 방향: 누르고 있는 동안 계속
  const dirs = new Set();
  if (pressed(14) || ax < -0.4) dirs.add('ArrowLeft');
  if (pressed(15) || ax > 0.4) dirs.add('ArrowRight');
  if (pressed(13) || ay > 0.5) dirs.add('ArrowDown');
  if (state === 'pause' && (pressed(12) || ay < -0.5)) dirs.add('ArrowUp');   // 위는 일시정지 메뉴에서만 (게임 중엔 점프 키라서)
  for (const c of dirs) if (!padDirs.has(c) && !rankOpen) keyDown(c);
  for (const c of padDirs) if (!dirs.has(c)) keyUp(c);
  padDirs = rankOpen ? new Set() : dirs;
  // 버튼: 새로 눌린 순간에만 동작 (화면이 바뀐 직후 눌려 있던 버튼이 다시 동작하지 않게)
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    if (pressed(i) && !(i in padBtn)) {
      if (rankOpen) { document.getElementById('rank-close')?.click(); padBtn[i] = null; continue; }  // 랭킹 창은 아무 버튼이나 닫기
      const c = padCode(i); padBtn[i] = c; if (c) keyDown(c);
    } else if (!pressed(i) && i in padBtn) { if (padBtn[i]) keyUp(padBtn[i]); delete padBtn[i]; }
  }
}
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * W / rect.width, my = (e.clientY - rect.top) * H / rect.height;
  if (state === 'menu') {
    for (const b of buttons) if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) startLevel(b.i);
  } else if (state === 'pause') {
    for (const b of pauseBtns) if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) choosePause(b.i);
  } else if (state === 'clear' || state === 'over') state = 'menu';
});

// ---------- 메인 루프 ----------
let last = performance.now();
function frame(dt) {
  pollGamepad();
  update(dt);
  if (state === 'menu') drawMenu();
  else if (state === 'play' || state === 'dying') { drawRoom(dt); drawHud(); }
  else if (state === 'map') drawMap();
  else if (state === 'pause') drawPause();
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
  get player() { return player; }, get inventory() { return inventory; }, get enemies() { return enemies; },
  get tiles() { return tiles; }, get bullets() { return bullets; }, get roomT() { return roomT; }, get plats() { return plats; },
  startLevel, frame, enterRoom, keys,
  press(code) { keys[code] = true; if (JUMP_KEYS.includes(code)) jumpPressed = true; if (code === 'KeyJ') attackPressed = true; if (code === 'KeyK') shootPressed = true; if (code === 'ShiftLeft') dashPressed = true; },
  get hasDash() { return hasDash; }, setDash(v) { hasDash = v; },
  get hasGun() { return hasGun; }, setGun(v) { hasGun = v; },
  release(code) { keys[code] = false; if (JUMP_KEYS.includes(code)) jumpReleased = true; },
  setDoubleJump(v) { hasDoubleJump = v; }, setSwitch(c) { switchesOn[c] = true; tiles = buildTiles(roomId); },
  setLevel(lv) { level = lv; }, setState(s) { state = s; },
};
