// 메카 래버린스 (옛 이름: 스위치 미로) – HTML canvas, 외부 라이브러리 없음
// 옆에서 보는 화면(횡스크롤)에서 점프로 방과 방 사이를 오가요.
const VERSION = '1.3.1';   // 업데이트할 때마다 올림 (CHANGELOG.md)
const TS = 40;              // 타일 크기(px)
const COLS = 16, ROWS = 10; // 방 하나의 타일 수
const HUD = 48;             // 위쪽 정보 표시줄 높이
const W = COLS * TS, RH = ROWS * TS, H = RH + HUD;
const FT = 20, FC = COLS * 2, FR = ROWS * 2; // v1.2.0: 떠 있는 발판은 작은 타일(20px) 단위로 배치 (roomgen.js)

// 물리 값: 점프 한 번 ≈ 150px(3.7칸), 더블 점프 ≈ 300px (levels.js의 지도 검사가 이 값을 기준으로 함)
const GRAVITY = 1800, JUMP_V = 735, SPEED = 200, MAX_FALL = 900;
const ACC_GROUND = 9000, ACC_AIR = 3600;   // 가속: 땅에서는 거의 바로 서고 바로 출발 (미끄러지지 않게)
const COYOTE = 0.09, JUMP_BUFFER = 0.12;   // 발판에서 막 떨어진 직후·착지 직전에 눌러도 점프됨
const JUMP_CUT = 260;                      // 점프 키를 일찍 떼면 낮게 뜀

const COLORS = { red: '#e5484d', blue: '#3e8ef7', green: '#30a46c', yellow: '#f5d90a', orange: '#f7802b', purple: '#9d5cf0',
                 pink: '#f47fb4', white: '#eceae0', copper: '#c27350', cyan: '#3fd4e8', jump: '#7ce0f0' };
const NAMES = { red: '빨강', blue: '파랑', green: '초록', yellow: '노랑', orange: '주황', purple: '보라', pink: '분홍', white: '하양', copper: '구리색', cyan: '하늘' };
const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
const OBJ = { x: 12.5 * TS, y: 8.5 * TS };      // 방 안의 스위치·아이템·별 위치 (오른쪽 바닥)
const POTION_SPOT = { x: 1.5 * TS, y: 8.5 * TS }; // 보통 방에 놓인 회복 아이템 위치 (왼쪽 바닥)
// 가시 방의 회복 아이템: 가시 위 가운데 발판에 올라서야 닿는 자리 (발판을 건너야 하는 이유)
const HARD_POTION_SPOT = {
  stones:  { x: 7.5 * TS, y: 5.5 * TS },   // 가운데 높은 발판 위
  moving:  { x: 6.5 * TS, y: 6.5 * TS },   // 두 움직이는 발판 사이 위 (발판을 타고 지나가며)
  crumble: { x: 8 * TS,   y: 6.5 * TS },   // 가운데 무너지는 발판 위
  blink:   { x: 8 * TS,   y: 6.5 * TS },   // 가운데 파란 깜빡 발판 위
};
const potionSpot = id => (isHard(id) ? HARD_POTION_SPOT[level.hardType[id]] : POTION_SPOT);
const MAX_HP = 10;           // 체력 10 = 하트 5개 (하트 반 칸 = 1)
const HIT_DMG = 2;           // 적·가시에 닿으면 하트 1개
const POTION = { half: { name: '50% 회복', key: 'Q', color: '#4ade80', heal: MAX_HP / 2 },
                 full: { name: '100% 회복', key: 'E', color: '#f43f5e', heal: MAX_HP } };
const DROP_CHANCE = 0.2;     // 적이 회복 아이템을 떨어뜨릴 확률
const GUN = { cooldown: 0.35, speed: 520 };   // 총: 0.35초마다 한 발, 적에게 피해 1
const CRUMBLE = { delay: 0.6, gone: 2.2 };  // 무너지는 발판: 밟고 0.6초 뒤 무너지고 2.2초 뒤 복구
const DASH = { time: 0.16, speed: 560, cooldown: 0.45 }; // 대시: 0.16초 동안 약 90px 돌진, 그동안 무적. 공중에서는 한 번

// ---------- 바이옴 30종: FJ 디자인 시트의 방 30가지. 방마다 랜덤 ----------
// 배경 그림: assets/biomes/bNN.jpg (시트 번호 순서). wall/edge: 벽 색·윗면 강조색, air: 떠다니는 효과
const BIOMES = [
  { name: '덩굴 유적', wall: '#36483d', edge: '#9fb270', air: 'spores' }, // 01
  { name: '빛 버섯 숲', wall: '#0f2b42', edge: '#56cee6', air: 'spores' }, // 02
  { name: '가라앉은 동굴', wall: '#18343e', edge: '#64c8cc', air: 'drip' }, // 03
  { name: '이끼 동굴', wall: '#22251c', edge: '#8bab60', air: 'drip' }, // 04
  { name: '버섯 늪', wall: '#3b3332', edge: '#b98fd0', air: 'bubbles' }, // 05
  { name: '가을 나무 마을', wall: '#583621', edge: '#e09538', air: 'leaves' }, // 06
  { name: '얼음 무덤', wall: '#2b506d', edge: '#bfe8f8', air: 'snow' }, // 07
  { name: '사막 오아시스 유적', wall: '#8f6e41', edge: '#f1c674', air: null }, // 08
  { name: '가시덤불 숲', wall: '#26261e', edge: '#9fba80', air: 'spores' }, // 09
  { name: '깊은 뿌리 둥지', wall: '#231b15', edge: '#c87f2e', air: 'embers' }, // 10
  { name: '사이버 네온 폐허', wall: '#232b3f', edge: '#ff5fd2', air: 'rain' }, // 11
  { name: '궤도 정거장', wall: '#192437', edge: '#9fb4cc', air: 'stars' }, // 12
  { name: '외계 벌집', wall: '#2e1b2b', edge: '#b6d35a', air: 'spores' }, // 13
  { name: '버려진 연구소', wall: '#212d33', edge: '#70b3b0', air: null }, // 14
  { name: '양자 코어', wall: '#182838', edge: '#50d3ff', air: 'sparks' }, // 15
  { name: '소행성 정제소', wall: '#171b2c', edge: '#e0913f', air: 'stars' }, // 16
  { name: '깊은 우주', wall: '#151a37', edge: '#9cc6ff', air: 'stars' }, // 17
  { name: '나노 공장', wall: '#202d37', edge: '#f0aa49', air: 'sparks' }, // 18
  { name: '태엽 시계탑', wall: '#2a2621', edge: '#d6a95e', air: null }, // 19
  { name: '고철 처리장', wall: '#3d3832', edge: '#c6ac84', air: 'dust' }, // 20
  { name: '용암 주조소', wall: '#372220', edge: '#ff8a1b', air: 'embers' }, // 21
  { name: '수정 협곡', wall: '#2a2c4b', edge: '#9fd2ff', air: 'sparks' }, // 22
  { name: '산호 궁전', wall: '#21516b', edge: '#5fe0d8', air: 'bubbles' }, // 23
  { name: '고딕 대성당', wall: '#222732', edge: '#e8c88f', air: 'dust' }, // 24
  { name: '하늘 성소', wall: '#5c7f9a', edge: '#ffffff', air: 'leaves' }, // 25
  { name: '유령 서고', wall: '#1c1f2e', edge: '#6ff0f0', air: 'spores' }, // 26
  { name: '연금술 실험실', wall: '#292026', edge: '#c27df0', air: 'bubbles' }, // 27
  { name: '살덩이 미궁', wall: '#38161d', edge: '#e08a77', air: 'drip' }, // 28
  { name: '공허의 심연', wall: '#0d1021', edge: '#c97ff0', air: 'sparks' }, // 29
  { name: '황금 금고', wall: '#483423', edge: '#f5cf5b', air: 'sparks' }, // 30
];

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

let clearT = 0, roomBanner = 0, menuT = 0; // 화면 연출용 시간
let state = 'menu'; // menu | play | pause | map | dying | clear | over
let pauseSel = 0;    // 일시정지 메뉴에서 고른 줄
const PAUSE_ITEMS = ['계속하기', '음악 볼륨', '효과음 볼륨', '새 지도로 다시 하기', '첫 화면으로 (이번 판은 기록되지 않음)'];
const VOL_ROWS = { 1: 'music', 2: 'sfx' };   // 일시정지 메뉴의 볼륨 줄: ←→로 조절, Enter로 켜기/끄기
let menuSel = 0;     // 단계 선택 화면에서 고른 단계 (키보드 ←→·조이패드)
let result = null;   // 클리어 결과
let level, roomId, tiles, ftiles, player, switchesOn, hasDoubleJump, visited, message, msgTimer;
let swordLv = 0, gunLv = 0;   // v1.3.0: 검 강화 수(0~3), 먹은 총 수(0~2)
const swordDmg = () => 1 + 0.1 * swordLv, gunDmg = () => gunLv >= 2 ? 1.3 : 1;
let inventory, hasDash, hasGun, pshots, gunCd, parts, texts, shake, freeze, fade, roomT, plats, crumbles, hinted, dyingT, bgCache, ambient;
const keys = {};
let jumpPressed = false, jumpReleased = false, attackPressed = false, shootPressed = false, dashPressed = false;

// ---------- 레벨 시작 ----------
function startLevel(i) {
  if (!SPR.ready) { window.uiMessage?.('그림을 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return; }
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
  hasGun = false; gunCd = 0; hasDash = false; swordLv = 0; gunLv = 0; level.got = {};
  level.time = 0;
  result = null;
  visited = new Set();
  player = { x: 3 * TS, y: RH - TS - 30, w: 24, h: 30, vx: 0, vy: 0, onGround: false, airJumps: 0, coyote: 0, jumpBuf: 0,
             hp: MAX_HP, facing: 1, attack: 0, attackDown: false, cooldown: 0, inv: 0, kb: 0, kbDir: 0, plat: null, walkT: 0 };
  shake = 0; freeze = 0;
  enterRoom(level.start, null);
  sfx('select');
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
  const hard = isHard(id);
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
      } else if (hard) {
        // 가시 방에서는 아래에서 뚫고 올라갈 수 있는 발판(7)으로: 가시 위 발판에서 점프할 때 머리가 부딪히지 않게
        for (let c = 1; c <= 3; c++) t[6][c] = 7;
        for (let c = 5; c <= 7; c++) t[3][c] = 7;
      }
      // 보통 방은 천장까지 가는 계단을 방마다 새로 만듦 (roomLayout)
    }
  }
  // 가시덤불 바이옴: 옆문 바로 안쪽을 덤불(8)이 막음. 검으로 베면 사라짐 (한 번 베면 그 판 동안 그대로)
  if (BIOME_FX[level.biome[id]]?.id === 'thorns') {
    const cut = (level.fxData ||= {})[id]?.cut || {};
    if (doors.W && !cut.W) t[7][1] = t[8][1] = 8;
    if (doors.E && !cut.E) t[7][COLS - 2] = t[8][COLS - 2] = 8;
  }
  if (hard) {
    // 까다로운 방: 가운데 바닥이 가시. 모양 4가지 (모두 점프 한 번으로 건널 수 있음, 자동 테스트로 확인)
    for (let c = 3; c <= 11; c++) t[ROWS - 1][c] = 3;
    const type = level.hardType[id];
    if (type === 'stones') { t[7][4] = 1; t[6][7] = 1; t[7][10] = 1; }
    if (type === 'crumble') { t[7][4] = t[7][5] = 4; t[7][7] = t[7][8] = 4; t[7][10] = t[7][11] = 4; }   // 두 칸짜리 3개
    if (type === 'blink') { t[7][4] = t[7][5] = 5; t[7][7] = t[7][8] = 6; t[7][10] = t[7][11] = 5; }
  }
  return t;
}

// ---------- 방마다 새로 만드는 떠 있는 발판 (v1.2.0) ----------
// 보통 방(가시 방·더블 점프 벽 방 제외)은 처음 들어갈 때 roomgen.js로 20px 단위 발판을 만들고, 그 판 동안 그대로 씀.
// 발판은 모두 아래에서 뚫고 올라가는 발판(7)이라 바닥으로 걷는 길을 막지 않고, 천장 구멍이 있으면 거기까지 갈 수 있는지 직접 뛰어 보며 확인.
const genRoom = id => !isHard(id) && !Object.values(level.doors[id]).some(d => d.wall);
function roomLayout(id) {
  const L = (level.layout ||= {});
  if (L[id]) return L[id];
  if (!genRoom(id)) return (L[id] = []);
  const t = buildTiles(id), g = [];
  for (let r = 0; r < FR; r++) { g.push([]); for (let c = 0; c < FC; c++) { const v = t[r >> 1][c >> 1]; g[r].push(v === 0 || typeof v === 'string' ? 0 : v === 7 ? 7 : 1); } }   // 잠긴 문은 열린 것으로 (스위치를 켜면 열림)
  const N = !!level.doors[id].N;
  const goals = N ? { starts: [{ x: 2 * TS, y: (ROWS - 1) * TS - 30, vx: 0, vy: 0 }], targets: [{ name: 'N', test: s => s.y + 15 < -6 }] } : null;
  const made = rgMakeLayout(g, { N }, Math.random, goals);
  // 계속 실패하면(거의 없음) 예전 고정 계단
  return (L[id] = made ? made.plats : N ? [{ r: 12, c0: 2, c1: 7 }, { r: 6, c0: 10, c1: 15 }] : []);
}
function fineTiles(id) {
  const f = [];
  for (let r = 0; r < FR; r++) f.push(new Array(FC).fill(0));
  for (const pl of roomLayout(id)) for (let c = pl.c0; c <= pl.c1; c++) f[pl.r][c] = 7;
  return f;
}
// 작은 타일 발판: 위에서 내려올 때만 밟힘
function fineOneWay(px, py) {
  const c = Math.floor(px / FT), r = Math.floor(py / FT);
  return r >= 0 && r < FR && c >= 0 && c < FC && ftiles[r]?.[c] === 7;
}

function enterRoom(id, exitDir) {
  fxLeave();   // 연금술로 작아졌던 몸 원래대로
  roomId = id;
  visited.add(id);
  tiles = buildTiles(id);
  ftiles = fineTiles(id);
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
  clearSpawnArea(p.x + p.w / 2, p.y + p.h / 2, ...(exitDir === 'S' ? [(ROWS - 1.5) * TS] : []));   // 들어오자마자 적에게 맞지 않게 (천장에서 떨어질 때는 내려앉을 바닥 기준)
  const fxMsg = fxEnter(id);   // 바이옴 효과 (biomefx.js)
  if (exitDir) { message = fxMsg || BIOMES[level.biome[id]].name + (isHard(id) ? ' · 가시 방' : ''); msgTimer = fxMsg ? 3 : 1.4; sfx('room'); }
  else if (fxMsg) { message = fxMsg; msgTimer = 3; }
  roomBanner = 1.6;
  // 옆 방 발판을 미리 만들어 둠 (들어갈 때 멈칫하지 않게, 조금씩 나눠서)
  const lv = level, next = Object.values(level.doors[id]).map(d => d.to).filter(n => !level.layout?.[n]);
  next.forEach((n, i) => setTimeout(() => { if (level === lv) roomLayout(n); }, 300 + i * 120));
}

// ---------- 충돌 ----------
function solidAt(px, py) {
  const c = Math.floor(px / TS), r = Math.floor(py / TS);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false; // 방 밖 = 다음 방으로 가는 길
  const v = tiles[r][c];
  return v !== 0 && v !== 3 && v !== 4 && v !== 5 && v !== 6 && v !== 7; // 가시·특수 발판은 벽이 아님
}
// 특수 발판(무너지는·깜빡이는·뚫고 올라가는)은 위에서 내려올 때만 밟힘
function blinkOn(v) { const ph = (roomT + (v === 6 ? 2 : 0)) % 4; return ph < 2.5; }
function oneWayAt(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  const v = tiles[r][c];
  if (v === 4) return !(crumbles[r + ',' + c]?.gone > 0);
  if (v === 5 || v === 6) return blinkOn(v);
  return v === 7;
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
        if (tiles[r][c] === 4 && !crumbles[r + ',' + c]) crumbles[r + ',' + c] = { t: CRUMBLE.delay, gone: 0 };
        return true;
      }
    }
  }
  const fr = Math.floor(bottom / FT), ftop = fr * FT;   // 작은 타일 발판
  if (ftop >= prevBottom - 0.5 && ftop <= bottom && [p.x + 2, p.x + p.w - 3].some(px => fineOneWay(px, ftop + 1))) { p.y = ftop - p.h; return true; }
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
// 검으로 덤불(8) 베기. 벤 게 있으면 true
function cutThorns(box) {
  let cut = false;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (tiles[r][c] !== 8 || !overlap(box, { x: c * TS, y: r * TS, w: TS, h: TS })) continue;
    const side = c < COLS / 2 ? 'W' : 'E';
    ((level.fxData ||= {})[roomId] ||= {}).cut = { ...(level.fxData[roomId].cut || {}), [side]: true };
    for (let rr = 0; rr < ROWS; rr++) if (tiles[rr][c] === 8) { tiles[rr][c] = 0; burst(c * TS + 20, rr * TS + 20, '#9fba80', 12, 180); }
    sfx('crumble'); cut = true;
  }
  return cut;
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
  sfx('heal');
}

function hurtPlayer(srcX, dmg) {
  const p = player;
  p.hp -= dmg; p.inv = 1; freeze = 0.07; addShake(7); sfx(srcX === null ? 'spike' : 'hurt');
  burst(p.x + p.w / 2, p.y + p.h / 2, '#ff6b6b', 12, 200);
  if (srcX !== null) { p.kb = 0.18; p.kbDir = Math.sign(p.x + p.w / 2 - srcX) || -p.facing; p.vy = -300; }
  if (p.hp <= 0) {
    // 쓰러지는 연출 뒤 게임 오버 (기록 없음)
    state = 'dying'; dyingT = 1.2; sfx('die'); music(null);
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
  const P = fxPhys();   // 바이옴 효과로 바뀌는 물리 값 (보통은 기본 값)

  // 움직이는 발판·무너지는 발판
  for (const pl of plats) {
    const nx = pl.x0 + (pl.x1 - pl.x0) * (0.5 - 0.5 * Math.cos(roomT * Math.PI * 2 / 3.2));
    pl.dx = nx - pl.x; pl.x = nx;
  }
  for (const k in crumbles) {
    const cr = crumbles[k];
    if (cr.gone > 0) { cr.gone -= dt; if (cr.gone <= 0) delete crumbles[k]; }
    else if ((cr.t -= dt) <= 0) { cr.gone = CRUMBLE.gone; const [r, c] = k.split(',').map(Number); burst(c * TS + 20, r * TS + 10, '#a8a29e', 10, 120); sfx('crumble'); }
  }
  if (p.plat) moveAxis('x', p.plat.dx);   // 발판을 타고 같이 움직임

  // 대시
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.onGround) p.airDash = true;
  if (dashPressed && hasDash && !(p.dashCd > 0) && (p.onGround || p.airDash) && !(p.kb > 0)) {
    const dir = (keys.ArrowLeft || keys.KeyA) ? -1 : (keys.ArrowRight || keys.KeyD) ? 1 : p.facing;
    p.facing = dir; p.dashT = DASH.time; p.dashCd = DASH.cooldown; p.dashDir = dir;
    if (!p.onGround) p.airDash = false;
    if (!fxDash(dir)) burst(p.x + p.w / 2, p.y + p.h / 2, '#7ce0f0', 10, 160);
    addShake(2); sfx('dash');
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
  if (keys.ArrowLeft || keys.KeyA) target -= P.speed;
  if (keys.ArrowRight || keys.KeyD) target += P.speed;
  if (target) p.facing = Math.sign(target);
  const acc = p.onGround ? P.accGround : ACC_AIR;
  if (p.dashT > 0) { /* 대시 속도 유지 */ }
  else if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt); else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);
  if (p.kb > 0) { p.kb -= dt; p.vx = p.kbDir * 220; } // 맞았을 때 뒤로 밀림
  if (p.inv > 0) p.inv -= dt;
  if (p.cooldown > 0) p.cooldown -= dt;
  if (p.attack > 0) p.attack -= dt;
  const down = keys.ArrowDown || keys.KeyS;
  if (attackPressed && p.cooldown <= 0) { p.attack = 0.16; p.cooldown = 0.3; p.attackDown = !p.onGround && down; p.swingHit = false; sfx('slash'); }
  attackPressed = false;
  if (gunCd > 0) gunCd -= dt;
  if (p.shootT > 0) p.shootT -= dt;
  if (shootPressed && hasGun && gunCd <= 0) {
    gunCd = GUN.cooldown; p.shootT = 0.3;
    pshots.push({ x: p.facing > 0 ? p.x + p.w + 8 : p.x - 20, y: p.y + 13, w: 12, h: 5, vx: p.facing * GUN.speed });
    burst(p.facing > 0 ? p.x + p.w + 4 : p.x - 4, p.y + 15, '#7ce0f0', 4, 90);
    p.vx -= p.facing * 40;   // 살짝 반동
    sfx('shoot');
  }
  shootPressed = false;

  // 점프: 코요테 타임 + 입력 버퍼 + 짧게 누르면 낮은 점프
  if (p.onGround) { p.airJumps = hasDoubleJump ? 1 : 0; p.coyote = COYOTE; } else if (p.coyote > 0) p.coyote -= dt;
  if (jumpPressed) p.jumpBuf = JUMP_BUFFER; else if (p.jumpBuf > 0) p.jumpBuf -= dt;
  if (p.jumpBuf > 0) {
    if (p.onGround || p.coyote > 0) { p.vy = -P.jumpV; p.onGround = false; p.coyote = 0; p.jumpBuf = 0; p.plat = null; sfx('jump'); }
    else if (jumpPressed && P.swim) {             // 물속: 공중에서도 계속 헤엄쳐 오름
      p.vy = -P.jumpV * 0.6; p.jumpBuf = 0; burst(p.x + p.w / 2, p.y + p.h, '#9fe3ff', 5, 80); sfx('jump');
    }
    else if (jumpPressed && fxWallJump()) p.jumpBuf = 0;   // 덩굴 벽: 벽 점프
    else if (jumpPressed && p.airJumps > 0) {
      p.vy = -P.jumpV; p.airJumps--; p.jumpBuf = 0;
      burst(p.x + p.w / 2, p.y + p.h, COLORS.jump, 8, 120); sfx('djump');
    }
  }
  if (jumpReleased && p.vy < -JUMP_CUT) p.vy = -JUMP_CUT;
  jumpPressed = false; jumpReleased = false;
  if (!(p.dashT > 0)) p.vy = Math.min(p.vy + P.grav * dt, P.maxFall);

  if (moveAxis('x', p.vx * dt)) { fxWallBump(p.vx); p.vx = 0; p.dashT = 0; }
  const prevBottom = p.y + p.h, wasGround = p.onGround;
  const blocked = moveAxis('y', p.vy * dt);
  p.plat = null;
  let landed = blocked && p.vy > 0;
  if (!blocked && landOneWay(prevBottom)) landed = true;
  p.onGround = landed;
  if (blocked || landed) p.vy = 0;
  if (landed && !wasGround) { burst(p.x + p.w / 2, p.y + p.h, '#9aa0b5', 4, 60); sfx('land'); fxLanded(); }
  p.walkT = p.onGround && Math.abs(p.vx) > 10 ? p.walkT + dt : 0;

  if (onSpikes()) {
    if (hurtPlayer(null, HIT_DMG)) return;
    p.x = p.spawn.x; p.y = p.spawn.y; p.vy = 0; p.vx = 0; p.kb = 0;
    say('앗, 가시! 하트 -1, 방 입구로 돌아가요.', 2);
    return;
  }

  if (fxUpdate(dt)) return;   // 열기·용암 등 바이옴 효과 (쓰러지면 멈춤)

  // 적·검·피해
  updateEnemies(dt * fxEnemyTime());
  if (p.attack > 0) {
    const r = swordHit(swordBox(), p.attackDown);
    if (cutThorns(swordBox())) r.hit = (r.hit || 0) + 1;
    if (r.hit) { freeze = 0.08; addShake(4); }
    if (r.bounce && !p.swingHit) {       // 내려찍기 성공 → 위로 튕기고 공중 점프 회복
      p.vy = -JUMP_V * 0.8; p.airJumps = hasDoubleJump ? 1 : 0; p.attack = 0; p.swingHit = true;
    }
  }
  for (const sh of pshots) {
    sh.x += sh.vx * dt;
    if (solidAt(sh.x + sh.w / 2, sh.y + 2) && fxBounce(sh, dt)) { /* 반사 수정: 한 번 튕김 */ }
    else if (solidAt(sh.x + sh.w / 2, sh.y + 2) || sh.x < -20 || sh.x > W + 20) { sh.dead = true; burst(sh.x + 6, sh.y + 2, '#7ce0f0', 4, 80); }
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
        burst(OBJ.x, OBJ.y + 12, COLORS[color], 20, 220); addShake(4); sfx('switch'); setTimeout(() => sfx('door'), 250);
        say(`${NAMES[color]} 스위치 ON! 어딘가의 ${NAMES[color]} 문이 열렸어요.`, 3);
      }
    }
    if (level.doubleJumpItem === roomId && !hasDoubleJump) {
      hasDoubleJump = true; p.airJumps = 1;
      burst(OBJ.x, OBJ.y, COLORS.jump, 26, 240); sfx('item');
      say('더블 점프를 얻었어요! 공중에서 한 번 더 점프할 수 있어요.', 3);
    }
    if (level.dashRoom === roomId && !hasDash) {
      hasDash = true;
      burst(OBJ.x, OBJ.y, '#bff4ff', 26, 240); sfx('item');
      say('대시를 얻었어요! Shift 또는 L 키(조이패드 RT)로 빠르게 돌진해요. 대시 중엔 무적!', 3);
    }
    if (level.gunRooms.includes(roomId) && !level.got[roomId]) {
      level.got[roomId] = true; gunLv++; hasGun = true;
      burst(OBJ.x, OBJ.y, '#7ce0f0', 26, 240); sfx('item');
      say(gunLv >= 2 ? '총 강화! 총 대미지가 30% 높아졌어요.' : '총을 얻었어요! K 또는 C 키로 바라보는 쪽에 쏴요.', 3);
    }
    if (level.swordRooms.includes(roomId) && !level.got[roomId]) {
      level.got[roomId] = true; swordLv++;
      burst(OBJ.x, OBJ.y, '#ffd27a', 26, 240); sfx('item');
      say(`검 강화 ${swordLv}단계! 검 대미지 +${swordLv * 10}%`, 3);
    }
    if (roomId === level.goal) {
      const kills = killCount(), killPts = killPoints(), bonus = level.bonus || 0;   // 처치 점수 = 체력 1당 50점, 보물 상자 +500
      const best = bestScore(currentPlayer()?.id, level.index);
      result = { ...addScore(level.index, level.time, kills, killPts, bonus), time: level.time, kills, best };
      result.parts = { clear: 1000, kill: killPts, bonus, time: result.score - 1000 - killPts - bonus };
      state = 'clear'; clearT = 0; music(null); sfx('clear');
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
    const fine = fineOneWay(d.x, d.y + 10) && d.vy >= 0;
    if (!solidAt(d.x, d.y + 10) && !oneWayAt(Math.floor((d.y + 10) / TS), Math.floor(d.x / TS)) && !fine) { d.vy = Math.min(d.vy + GRAVITY * dt, MAX_FALL); d.y += d.vy * dt; }
    else { d.vy = 0; d.y = Math.floor((d.y + 10) / (fine ? FT : TS)) * (fine ? FT : TS) - 10; }
    if (d.y > RH) d.taken = true;
    else if (touching(d)) pickPotion(d);
  }
}
function pickPotion(o) {
  o.taken = true; inventory[o.kind]++;
  burst(player.x + player.w / 2, player.y, POTION[o.kind].color, 12, 140); sfx('potion');
  say(`${POTION[o.kind].name} 아이템 획득! ${POTION[o.kind].key} 키로 사용해요.`, 2.2);
}

// 잠긴 문·높은 벽 앞에 가면 무엇이 필요한지 알려줌
function doorHints() {
  const p = player;
  const r0 = Math.floor(p.y / TS), r1 = Math.floor((p.y + p.h - 1) / TS);
  for (let r = r0 - 1; r <= r1 + 1; r++) for (const c of [Math.floor((p.x - 10) / TS), Math.floor((p.x + p.w + 10) / TS)]) {
    const v = tiles[r]?.[c];
    if (typeof v === 'string' && !hinted.has(v)) { hinted.add(v); sfx('locked'); say(`잠긴 ${NAMES[v.slice(4)]} 문 – ${NAMES[v.slice(4)]} 스위치를 찾아 켜야 열려요.`, 2.5); }
    if (v === 2 && !hasDoubleJump && !hinted.has('wall')) { hinted.add('wall'); say('너무 높은 벽! 더블 점프 아이템이 있어야 넘을 수 있어요.', 2.5); }
  }
}

function killCount() { return Object.values(level.enemies).flat().filter(e => e.dead).length; }
function killPoints() { return Object.values(level.enemies).flat().reduce((n, e) => n + (e.dead ? enemyPoints(e.kind) : 0), 0); }

function swordBox() {
  const p = player;
  if (p.attackDown) return { x: p.x - 8, y: p.y + p.h - 4, w: p.w + 16, h: 34 };
  return { x: p.facing > 0 ? p.x + p.w - 2 : p.x - 38, y: p.y - 8, w: 40, h: p.h + 12 };
}

// ---------- 그리기 ----------
// 주인공: FJ 디자인 3등신 로봇 그림 (assets/hero). 몸 판정은 24×30, 그림은 그보다 조금 큼
function heroFrame(p) {
  const aiming = hasGun && p.shootT > 0;
  if (p.attack > 0) return p.attackDown ? 'jump' : 'slash';
  if (aiming) return !p.onGround ? 'gunjump' : Math.abs(p.vx) > 20 ? 'gunwalk' : 'gun';
  if (p.dashT > 0) return 'run';
  if (!p.onGround) return 'jump';
  return Math.abs(p.vx) > 20 ? 'walk' : 'idle';
}
function drawHeroImage(name, cx, bottom, facing, opts = {}) {
  const img = SPR.hero[name];
  if (!img || !img.width) return false;
  const S = HERO_STRIPS[name], fw = S ? S.w : img.width, fi = S ? (opts.frame || 0) % S.n : 0;
  const k = (opts.scale || 1) * HERO_SCALE, w = fw * k, h = img.height * k, ax = HERO_FRAMES[name] * k;
  ctx.save();
  ctx.translate(cx, bottom);
  if (opts.rot) ctx.rotate(opts.rot * facing);
  ctx.scale(facing * (opts.sx || 1), opts.sy || 1);
  ctx.drawImage(opts.white ? SPR.heroWhite[name] : img, fi * fw, 0, fw, img.height, -ax, -h, w, h);
  ctx.restore();
  return true;
}
function drawRobot(p) {
  if (p.h >= 30) return drawRobotBody(p);
  const cx = p.x + p.w / 2, b = p.y + p.h, k = p.h / 30;   // 연금술로 작아졌을 때
  ctx.save(); ctx.translate(cx, b); ctx.scale(k, k); ctx.translate(-cx, -b);
  drawRobotBody({ ...p, x: cx - 12, y: b - 30, w: 24, h: 30 });
  ctx.restore();
}
function drawRobotBody(p) {
  if (state === 'dying' || state === 'over') return;
  if (p.inv > 0.06 && Math.floor(p.inv * 15) % 2) return; // 맞은 뒤 깜빡임 (대시 무적은 안 깜빡임)
  const { x, y, facing: f } = p;
  const cx = x + p.w / 2, bottom = y + p.h + 1;
  const name = heroFrame(p);
  // 그림자
  if (p.onGround) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx, y + p.h, 12, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  // 대시 잔상 (하늘색)
  if (p.dashT > 0 && SPR.heroWhite.run) {
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.35 / i;
      ctx.save(); ctx.filter = 'none';
      drawHeroImage('run', cx - p.dashDir * 14 * i, bottom, f, { white: true, rot: 0.12 });
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  const run = name === 'run' || name === 'gunrun';
  const bob = run && p.onGround ? -Math.abs(Math.sin(p.walkT * 18)) * 2.5 : name === 'idle' || name === 'gun' ? Math.sin(performance.now() / 260) * 0.6 : 0;
  // 걷기 프레임은 달린 시간에 맞춰 넘김 (초당 14프레임 ≈ 발걸음과 이동 속도가 맞음)
  const opts = { rot: p.dashT > 0 ? 0.18 : run ? 0.04 : 0, sy: name === 'idle' ? 1 + Math.sin(performance.now() / 260) * 0.015 : 1, frame: Math.floor(p.walkT * 14) };
  if (!drawHeroImage(name, cx, bottom + bob, f, opts)) { ctx.fillStyle = '#f2e8d5'; ctx.fillRect(x, y, p.w, p.h); }
  // 발 부스터 불꽃 (공중)
  if (!p.onGround && p.vy < 0) {
    ctx.globalAlpha = 0.8; ctx.fillStyle = Math.floor(performance.now() / 50) % 2 ? '#ffb347' : '#ffe08a';
    ctx.beginPath(); ctx.moveTo(cx - 4 - f * 3, bottom - 2); ctx.lineTo(cx - f * 3, bottom + 7 + Math.random() * 4); ctx.lineTo(cx + 4 - f * 3, bottom - 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // 칼 휘두르기 궤적
  if (p.attack > 0) {
    const k = 1 - p.attack / 0.16;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath();
    if (p.attackDown) ctx.arc(cx, y + p.h, 28, 0.3 + k * 0.4, Math.PI - 0.3 - k * 0.4);
    else {
      const ax = f > 0 ? x + p.w : x, ay = y + p.h / 2;
      const a0 = f > 0 ? -1.4 : Math.PI + 1.4, a1 = f > 0 ? -1.4 + 1.9 * Math.min(1, k * 1.6) : Math.PI + 1.4 - 1.9 * Math.min(1, k * 1.6);
      ctx.arc(ax, ay, 32, Math.min(a0, a1), Math.max(a0, a1));
    }
    ctx.strokeStyle = 'rgba(124,224,240,.35)'; ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = 'rgba(191,244,255,.95)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
}

function drawStar(x, y, r1, r2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r2 : r1;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.fill();
}
// 아이템 그림 그리기 (그림이 없으면 false → 예전 도형으로 그림). h = 화면 높이(px)
function drawItemImg(k, x, y, h) {
  const im = SPR.item?.[k]; if (!im?.width) return false;
  const w = h * im.width / im.height; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); return true;
}
function drawPotion(x, y, kind, size = 1) {
  if (drawItemImg(kind, x, y + Math.sin(performance.now() / 300) * 2, (kind === 'full' ? 34 : 28) * size)) return;
  const P = POTION[kind], big = (kind === 'full' ? 1.25 : 1) * size;
  ctx.save(); ctx.translate(x, y + Math.sin(performance.now() / 300) * 2); ctx.scale(big, big);
  ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8dee9'; ctx.fillRect(-3, -12, 6, 5);
  ctx.fillStyle = P.color; ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-4, -8, 8, 6);
  ctx.fillStyle = '#fff'; ctx.fillRect(-1, -1, 2, 6); ctx.fillRect(-3, 1, 6, 2);
  ctx.restore();
}

// 바이옴 배경: 방에 들어갈 때 한 번 그려두고 재사용 (FJ 디자인 그림 + 벽돌 벽)
function seeded(n) { let s = n * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function shade(hex, k) {   // k > 0 밝게, k < 0 어둡게
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function buildBackground() {
  const bi = level.biome[roomId], B = BIOMES[bi];
  const c = document.createElement('canvas'); c.width = W; c.height = RH;
  const g = c.getContext('2d'), R = seeded(roomId.charCodeAt(0) * 31 + (roomId.length > 1 ? +roomId.slice(1) : 0) + bi * 7);
  const img = SPR.biome[bi];
  if (img && img.width) {
    // 방마다 그림을 살짝 다르게: 좌우 뒤집기
    // 발판과 구분되도록 뒷배경은 채도·밝기를 낮추고 아주 살짝 흐리게 (FJ 요청)
    g.save(); if (R() < 0.5) { g.translate(W, 0); g.scale(-1, 1); }
    if ('filter' in g) g.filter = 'saturate(0.4) brightness(0.7) blur(1px)';
    g.drawImage(img, 0, 0, W, RH); g.restore();
  } else { g.fillStyle = B.wall; g.fillRect(0, 0, W, RH); }
  // 캐릭터가 잘 보이도록 배경을 조금 어둡게 + 가장자리 그늘
  g.fillStyle = 'rgba(6,8,18,.35)'; g.fillRect(0, 0, W, RH);
  const v = g.createRadialGradient(W / 2, RH / 2, RH * 0.35, W / 2, RH / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = v; g.fillRect(0, 0, W, RH);
  // 벽(움직이지 않는 칸)은 여기에 미리 그려 둠: FJ 타일 시트의 윗면·속 타일, 떠 있는 발판은 발판 그림
  const floating = new Set();
  for (let r = 1; r < ROWS - 1; r++) {
    let c = 1;
    while (c < COLS - 1) {
      if (tiles[r][c] === 1 && !isWall(r - 1, c) && !isWall(r + 1, c)) {
        let e = c; while (e + 1 < COLS - 1 && tiles[r][e + 1] === 1 && !isWall(r - 1, e + 1) && !isWall(r + 1, e + 1)) e++;
        if (tiles[r][c - 1] !== 1 && tiles[r][e + 1] !== 1) { for (let k = c; k <= e; k++) floating.add(r * COLS + k); drawPlatform(g, bi, r, c, e, R); }
        c = e + 1;
      } else c++;
    }
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {   // 뚫고 올라가는 발판(7)도 떠 있는 발판 그림으로
    if (tiles[r][c] !== 7 || tiles[r][c - 1] === 7) continue;
    let e = c; while (e + 1 < COLS && tiles[r][e + 1] === 7) e++;
    drawPlatform(g, bi, r, c, e, R);
  }
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) if (tiles[r][col] === 1 && !floating.has(r * COLS + col)) drawWallTile(g, B, bi, r, col, R);
  for (const pl of roomLayout(roomId)) drawPlatformPx(g, bi, pl.c0 * FT, pl.r * FT, (pl.c1 - pl.c0 + 1) * FT, FT, R);   // 작은 타일 발판
  return c;
}
const isWall = (r, c) => r < 0 || c < 0 || r >= ROWS || c >= COLS || tiles[r][c] === 1;
function drawPlatform(g, bi, r, c0, c1, R) {
  const img = SPR.plat[bi];
  if (!img?.width) { for (let c = c0; c <= c1; c++) drawWallTile(g, BIOMES[bi], bi, r, c, R); return; }
  drawPlatformPx(g, bi, c0 * TS, r * TS, (c1 - c0 + 1) * TS, TS, R);
}
function drawPlatformPx(g, bi, x, y, w, th, R) {
  const img = SPR.plat[bi], B = BIOMES[bi];
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
  if (img?.width) {
    const s = th / TS, dw = w + 12 * s, dh = Math.min(th * 1.6, dw * img.height / img.width);
    g.drawImage(img, x - 6 * s, y - 4 * s, dw, dh);
  } else { g.fillStyle = B.wall; g.fillRect(x, y, w, th * 0.7); g.fillStyle = B.edge; g.fillRect(x, y, w, 2); }
  g.restore();
}
function drawWallTile(g, B, bi, r, c, R) {
  const x = c * TS, y = r * TS;
  const exposedTop = !isWall(r - 1, c);
  const inner = !exposedTop && isWall(r + 1, c) && isWall(r, c - 1) && isWall(r, c + 1);
  const img = exposedTop ? SPR.tileTop[bi] : SPR.tileFill[bi];
  if (img?.width) g.drawImage(img, x, y, TS, TS);
  else { g.fillStyle = B.wall; g.fillRect(x, y, TS, TS); }
  if (inner) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, TS, TS); }
  if (exposedTop) {                              // 밟는 곳은 강조색 테두리로 또렷하게
    g.fillStyle = B.edge; g.globalAlpha = 0.85; g.fillRect(x, y, TS, 2); g.globalAlpha = 1;
  }
  if (!isWall(r + 1, c)) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y + TS - 4, TS, 4); }
  if (!isWall(r, c + 1)) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + TS - 3, y, 3, TS); }
  if (!isWall(r, c - 1)) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, 2, TS); }
}
// 떠다니는 효과(눈·불씨·포자·거품·비·물방울·나뭇잎·불꽃·먼지·별빛)
function drawAmbient(dt) {
  const B = BIOMES[level.biome[roomId]];
  if (!B.air) return;
  const a = B.air;
  if (ambient.length < (a === 'stars' ? 30 : 40) && Math.random() < 0.5) {
    const fromTop = a === 'snow' || a === 'rain' || a === 'drip' || a === 'leaves';
    const anywhere = a === 'spores' || a === 'dust' || a === 'stars';
    ambient.push({ x: Math.random() * W, y: fromTop ? -5 : anywhere ? Math.random() * RH : RH + 5, t: 0, r: Math.random() * 6,
                   vx: a === 'rain' ? -60 : a === 'leaves' ? 20 + Math.random() * 30 : (Math.random() - 0.5) * 20,
                   vy: a === 'rain' ? 520 : a === 'drip' ? 300 : a === 'snow' ? 40 : a === 'leaves' ? 50 : a === 'spores' || a === 'dust' ? -8 : a === 'stars' ? 0 : -50 - Math.random() * 40 });
  }
  ctx.fillStyle = ctx.strokeStyle = a === 'embers' ? '#ff8a3d' : a === 'spores' || a === 'sparks' || a === 'leaves' || a === 'stars' ? B.edge : a === 'dust' ? '#e9dcc0' : '#dbeafe';
  for (const q of ambient) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t += dt;
    ctx.globalAlpha = a === 'stars' ? Math.max(0, Math.sin(q.t * 2 + q.r)) * 0.8 : a === 'dust' ? 0.3 : 0.5;
    if (a === 'rain') { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 4, q.y + 12); ctx.stroke(); }
    else if (a === 'bubbles') { ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x + Math.sin(q.t * 3) * 4, q.y, 3, 0, Math.PI * 2); ctx.stroke(); }
    else if (a === 'leaves') { ctx.save(); ctx.translate(q.x + Math.sin(q.t * 2 + q.r) * 14, q.y); ctx.rotate(q.t * 3 + q.r); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); }
    else if (a === 'stars') { ctx.fillRect(q.x - 1, q.y, 3, 1); ctx.fillRect(q.x, q.y - 1, 1, 3); }
    else if (a === 'sparks') ctx.fillRect(q.x + Math.sin(q.t * 6 + q.r) * 3, q.y, 2, 2);
    else ctx.fillRect(q.x + Math.sin(q.t * 2) * 6, q.y, 2, a === 'drip' ? 5 : 2);
  }
  ctx.globalAlpha = 1;
  ambient = ambient.filter(q => q.y > -20 && q.y < RH + 20 && q.t < (a === 'stars' ? 5 : 8));
}

function drawMisc(k, x, y, w, h) { const im = SPR.misc[k]; if (!im?.width) return false; ctx.drawImage(im, x, y, w, h); return true; }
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
      // 벽은 배경 그림(buildBackground)에 미리 그려 둠
    } else if (v === 2) {                         // 더블 점프 문
      if (!drawMisc('gate', x, y, TS, TS)) {
        ctx.fillStyle = '#5b4a6a'; ctx.fillRect(x, y, TS, TS);
        ctx.strokeStyle = COLORS.jump; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, TS - 6, TS - 6);
      }
    } else if (v === 3) {                         // 가시
      if (!drawMisc('spike', x - 1, y + 12, TS + 2, TS - 12)) {
        ctx.fillStyle = '#c9cbd6';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + k * 10, y + TS); ctx.lineTo(x + k * 10 + 5, y + 12); ctx.lineTo(x + k * 10 + 10, y + TS); ctx.fill(); }
      }
    } else if (v === 8) {                         // 가시덤불 (검으로 베면 사라짐)
      ctx.fillStyle = '#2f3b22'; ctx.fillRect(x + 4, y, TS - 8, TS);
      ctx.strokeStyle = '#9fba80'; ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) { const yy = y + 4 + k * 8, s = k % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x + 6, yy); ctx.lineTo(x + TS - 6, yy + 4); ctx.moveTo(x + TS / 2, yy + 2); ctx.lineTo(x + TS / 2 + s * 12, yy - 3); ctx.stroke(); }
      ctx.fillStyle = '#d9e8b0'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 8 + (k * 9) % 24, y + 6 + k * 9, 3, 3);
    } else if (v === 4) {                         // 밟으면 부서지는 발판
      const cr = crumbles[r + ',' + c];
      if (cr?.gone > 0) { ctx.strokeStyle = 'rgba(168,162,158,.3)'; ctx.setLineDash([4, 4]); ctx.strokeRect(x + 2, y + 2, TS - 4, 12); ctx.setLineDash([]); continue; }
      const sh = cr ? (Math.random() - 0.5) * 4 : 0, im = SPR.misc.crumble;
      if (im?.width) ctx.drawImage(im, 0, 0, im.width, im.height * 0.42, x + sh, y, TS, 16);
      else { ctx.fillStyle = '#8a7f72'; ctx.fillRect(x + sh, y, TS, 14); }
    } else if (v === 5 || v === 6) {              // 켜졌다 꺼지는 블록
      const ph = (roomT + (v === 6 ? 2 : 0)) % 4, on = ph < 2.5, warn = on && ph > 1.9 && Math.floor(ph * 12) % 2;
      ctx.globalAlpha = on ? (warn ? 0.35 : 1) : 0.15;
      if (!drawMisc(v === 5 ? 'blink' : 'blink2', x, y - 1, TS, 15)) { ctx.fillStyle = v === 5 ? '#f472b6' : '#60a5fa'; ctx.fillRect(x + 1, y, TS - 2, 12); }
      ctx.globalAlpha = 1;
    } else if (typeof v === 'string') {           // 잠긴 문: 스위치 색 테두리·불빛
      const col = COLORS[v.slice(4)], dim = SPR.door[v.slice(4)];
      if (dim?.width) {                           // FJ 문 그림 하나를 두 칸에 걸쳐 그림 (좌우 문은 세워서)
        const side = c === 0 || c === COLS - 1;
        if (side ? r !== 7 : c !== 7) continue;
        ctx.save();
        if (side) { ctx.translate(x + TS / 2, y + TS); ctx.rotate(c === 0 ? Math.PI / 2 : -Math.PI / 2); ctx.drawImage(dim, -TS, -TS / 2, TS * 2, TS); }
        else { ctx.translate(x + TS, y + TS / 2); if (r === 0) ctx.rotate(Math.PI); ctx.drawImage(dim, -TS, -TS / 2, TS * 2, TS); }
        ctx.restore();
      } else if (drawMisc('lock', x, y, TS, TS)) {
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);
        ctx.globalAlpha = 0.55 + Math.sin(roomT * 4) * 0.25; ctx.fillStyle = col; ctx.fillRect(x + 15, y + 6, 10, 4); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#111'; ctx.fillRect(x, y, TS, TS);
        ctx.fillStyle = col; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8);
      }
    }
  }
  fxDrawBack();
  for (const pl of plats) {                       // 움직이는 발판
    const im = SPR.misc.mplat;
    if (im?.width) ctx.drawImage(im, pl.x - 3, pl.y - 2, pl.w + 6, Math.min(22, (pl.w + 6) * im.height / im.width));
    else { ctx.fillStyle = '#c0c6cc'; ctx.fillRect(pl.x, pl.y, pl.w, 12); }
  }
  // 스위치
  for (const color in level.switches) {
    if (level.switches[color] !== roomId) continue;
    const on = switchesOn[color];
    const sw = SPR.sw[color];
    if (sw?.width) {                              // FJ 레버 스위치: 켜면 레버가 반대로 넘어가고 빛남
      const h = 48, w = h * sw.width / sw.height;
      ctx.save(); ctx.translate(OBJ.x, OBJ.y + 20 - h / 2);
      if (on) { ctx.shadowColor = COLORS[color]; ctx.shadowBlur = 16 + Math.sin(roomT * 4) * 5; ctx.scale(-1, 1); }
      ctx.drawImage(sw, -w / 2, -h / 2, w, h); ctx.restore();
    } else {
    ctx.fillStyle = '#2a2d3d'; ctx.fillRect(OBJ.x - 20, OBJ.y + 14, 40, 6);
    ctx.fillStyle = COLORS[color]; ctx.fillRect(OBJ.x - 14, OBJ.y + (on ? 10 : 2), 28, on ? 4 : 12);
    }
    if (!on) { ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▼', OBJ.x, OBJ.y - 34 + Math.sin(roomT * 5) * 3); ctx.textAlign = 'left'; }
  }
  // 더블 점프 아이템
  if (level.doubleJumpItem === roomId && !hasDoubleJump) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(124,224,240,.25)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    if (!drawItemImg('djump', OBJ.x, by, 40)) {
    ctx.fillStyle = COLORS.jump;
    ctx.beginPath(); ctx.moveTo(OBJ.x, by - 16); ctx.lineTo(OBJ.x + 14, by); ctx.lineTo(OBJ.x, by + 16); ctx.lineTo(OBJ.x - 14, by); ctx.fill(); }
  }
  // 총 아이템
  if (level.gunRooms.includes(roomId) && !level.got[roomId]) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(124,224,240,.22)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    drawGunIcon(OBJ.x, by, 1.4);
    if (gunLv >= 1) text('+30%', OBJ.x, by - 30, 11, '#7ce0f0', 'center');
  }
  // 검 강화 아이템
  if (level.swordRooms.includes(roomId) && !level.got[roomId]) {
    const by = OBJ.y + Math.sin(roomT * 3) * 4;
    ctx.fillStyle = 'rgba(255,210,122,.25)'; ctx.beginPath(); ctx.arc(OBJ.x, by, 22, 0, Math.PI * 2); ctx.fill();
    drawSwordIcon(OBJ.x, by, 1.4);
    text('+10%', OBJ.x, by - 30, 11, '#ffd27a', 'center');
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
  fxDrawFront();
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade / 0.18})`; ctx.fillRect(0, 0, W, RH); }
  if (player.inv > 0.8 && state === 'play') { ctx.fillStyle = 'rgba(255,0,0,.15)'; ctx.fillRect(0, 0, W, RH); }
  ctx.restore();
}

function drawDashIcon(x, y, k = 1) {
  if (drawItemImg('dash', x, y, 26 * k)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#f2e8d5'; ctx.fillRect(-6, -7, 8, 11); ctx.fillRect(-6, 1, 14, 5);   // 부츠
  ctx.fillStyle = '#f2b84b'; ctx.fillRect(-6, 4, 14, 2);
  ctx.fillStyle = '#7ce0f0'; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(11, -10); ctx.lineTo(8, -3); ctx.lineTo(12, -2); ctx.lineTo(2, 0); ctx.fill(); // 날개
  ctx.fillStyle = 'rgba(191,244,255,.7)'; ctx.fillRect(-14, -4, 6, 2); ctx.fillRect(-12, 1, 5, 2);   // 속도선
  ctx.restore();
}
function drawSwordIcon(x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.moveTo(-2.5, 4); ctx.lineTo(-2.5, -11); ctx.lineTo(0, -15); ctx.lineTo(2.5, -11); ctx.lineTo(2.5, 4); ctx.fill();   // 칼날
  ctx.fillStyle = '#9fb3c8'; ctx.fillRect(-0.6, -11, 1.2, 14);
  ctx.fillStyle = '#ffd27a'; ctx.fillRect(-7, 4, 14, 3);      // 코등이
  ctx.fillStyle = '#7a4b2a'; ctx.fillRect(-2, 7, 4, 7);       // 손잡이
  ctx.fillStyle = '#ffd27a'; ctx.fillRect(-2.5, 13, 5, 2.5);
  ctx.restore();
}
function drawGunIcon(x, y, k = 1) {
  if (drawItemImg('gun', x, y, 24 * k)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(-10, -5, 20, 6);    // 총열
  ctx.fillStyle = '#4b5563'; ctx.fillRect(-10, 0, 7, 9);      // 손잡이
  ctx.fillStyle = '#7ce0f0'; ctx.fillRect(4, -4, 4, 4);       // 에너지 코어
  ctx.restore();
}
const pauseBtns = PAUSE_ITEMS.map((t, i) => ({ x: W / 2 - 170, y: 152 + i * 50, w: 340, h: 40, i }));
// ---------- 화면 꾸미기 공통 (FJ 디자인 시트의 하늘색 테두리·금색 강조) ----------
const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const font = (size, bold = true) => `${bold ? 'bold ' : ''}${size}px ${FONT}`;
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function panel(x, y, w, h, opt = {}) {
  ctx.save();
  rrect(x, y, w, h, opt.r ?? 10);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, opt.top || 'rgba(28,40,78,.92)'); g.addColorStop(1, opt.bottom || 'rgba(14,18,38,.94)');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = opt.lw || 2; ctx.strokeStyle = opt.border || '#5fa8d8'; ctx.stroke();
  // 모서리 꺾쇠 장식
  if (opt.corners !== false) {
    ctx.strokeStyle = opt.corner || '#bff4ff'; ctx.lineWidth = 3; const c = 10;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * 3, cy + sy * (c + 3)); ctx.lineTo(cx + sx * 3, cy + sy * 3); ctx.lineTo(cx + sx * (c + 3), cy + sy * 3); ctx.stroke();
    }
  }
  ctx.restore();
}
function text(t, x, y, size, color = '#fff', align = 'left', bold = true, shadow = true) {
  ctx.font = font(size, bold); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(t, x + 1, y + 2); }
  ctx.fillStyle = color; ctx.fillText(t, x, y);
}
function goldText(t, x, y, size, align = 'center') {
  ctx.font = font(size); ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, size / 6); ctx.strokeStyle = '#3a2310'; ctx.strokeText(t, x, y + 2);
  ctx.strokeStyle = '#7a4a1c'; ctx.strokeText(t, x, y);
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#f7c95c'); g.addColorStop(1, '#e8893a');
  ctx.fillStyle = g; ctx.fillText(t, x, y);
}
function button(b, label, on, sub) {
  ctx.save();
  if (on) { ctx.shadowColor = '#7ce0f0'; ctx.shadowBlur = 14; }
  panel(b.x, b.y, b.w, b.h, { r: 8, top: on ? '#3f6fb0' : 'rgba(40,52,92,.92)', bottom: on ? '#24467e' : 'rgba(22,28,54,.94)', border: on ? '#bff4ff' : '#4a6a9a', corners: on });
  ctx.restore();
  text(label, b.x + b.w / 2, b.y + b.h / 2 + (sub ? -7 : 0), on ? 17 : 16, '#fff', 'center');
  if (sub) text(sub, b.x + b.w / 2, b.y + b.h / 2 + 12, 11, '#9fc3e8', 'center', false);
}
function drawHeart(x, y, fill, s = 1) { // fill: 0, 0.5, 1 — 도트 하트
  const P = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  const px = 2.4 * s, ox = x - 3.5 * px, oy = y - 3 * px;
  P.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== 'X') return;
    const full = fill === 1 || (fill === 0.5 && c < 4);
    ctx.fillStyle = full ? (r === 0 || (r === 1 && c === 1) ? '#ff9fb0' : r > 3 ? '#c2263f' : '#ff4d6d') : '#3a2733';
    ctx.fillRect(ox + c * px, oy + r * px, px + 0.3, px + 0.3);
  }));
  if (fill > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(ox + 1 * px, oy + 1 * px, px, px); }
}
function slot(x, y, s, owned, label, count) {
  rrect(x, y, s, s, 6);
  ctx.fillStyle = owned ? 'rgba(40,64,110,.9)' : 'rgba(25,30,48,.9)'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = owned ? '#7cc7ee' : '#363d58'; ctx.stroke();
  if (label) text(label, x + 3, y + 7, 9, owned ? '#bff4ff' : '#59607a', 'left', true, false);
  if (count != null) text('×' + count, x + s - 2, y + s - 7, 11, count ? '#fff' : '#59607a', 'right');
}

// ---------- HUD (위쪽 정보 표시줄) ----------
function drawHud() {
  const g = ctx.createLinearGradient(0, 0, 0, HUD);
  g.addColorStop(0, '#1a2446'); g.addColorStop(1, '#0c1024');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = '#5fa8d8'; ctx.fillRect(0, HUD - 2, W, 2);
  // 얼굴 초상화
  rrect(4, 4, 40, 40, 6); ctx.fillStyle = '#2a4f86'; ctx.fill();
  const por = SPR.misc.portrait;
  if (por?.width) { ctx.save(); rrect(4, 4, 40, 40, 6); ctx.clip(); ctx.drawImage(por, 4, 3, 40, 42); ctx.restore(); }
  ctx.lineWidth = 2; ctx.strokeStyle = player.inv > 0.8 ? '#ff6b81' : '#bff4ff'; rrect(4, 4, 40, 40, 6); ctx.stroke();
  // 하트 5개
  for (let i = 0; i < MAX_HP / 2; i++) drawHeart(60 + i * 21, 15, Math.max(0, Math.min(1, (player.hp - i * 2) / 2)));
  text(`⏱ ${level.time.toFixed(1)}초`, 50, 35, 12, '#dfe6f5', 'left', true, false);
  text(`⚔ ${killCount()}`, 128, 35, 12, '#ffb4b4', 'left', true, false);
  // 회복 아이템 칸
  let x = 166;
  for (const k of ['half', 'full']) {
    slot(x, 5, 38, inventory[k] > 0, POTION[k].key, inventory[k]);
    ctx.globalAlpha = inventory[k] ? 1 : 0.35; drawPotion(x + 19, 23, k, 0.75); ctx.globalAlpha = 1;
    x += 41;
  }
  // 능력 칸: 더블 점프 · 총 · 대시 (이 단계에 있는 것만)
  x = 254;
  const abil = [];
  if (level.doubleJumpItem) abil.push(['jump', hasDoubleJump, '↑↑']);
  if (level.gunRoom) abil.push(['gun', hasGun, 'K', gunLv >= 2 ? '+' : null]);
  abil.push(['sword', swordLv > 0, 'J', swordLv ? '+' + swordLv * 10 : null]);
  if (level.dashRoom) abil.push(['dash', hasDash, '⇧']);
  for (const [k, own, key, up] of abil) {
    slot(x, 5, 38, own, key);
    ctx.globalAlpha = own ? 1 : 0.25;
    if (k === 'jump' && !drawItemImg('djump', x + 19, 25, 30)) { ctx.fillStyle = COLORS.jump; ctx.beginPath(); ctx.moveTo(x + 19, 12); ctx.lineTo(x + 29, 25); ctx.lineTo(x + 19, 38); ctx.lineTo(x + 9, 25); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 17, 18, 4, 9); }
    if (k === 'gun') drawGunIcon(x + 20, 26, 1);
    if (k === 'dash') drawDashIcon(x + 21, 27, 1);
    if (k === 'sword') drawSwordIcon(x + 20, 25, 1);
    ctx.globalAlpha = 1;
    if (up) text(up, x + 36, 33, 10, '#ffd27a', 'right');
    x += 41;
  }
  // 단계·바이옴 이름, 스위치
  x += 6;
  text(`${level.name}`, x, 13, 13, '#f7c95c', 'left', true, false);
  ctx.font = font(13); const nw = ctx.measureText(level.name).width;
  const bname = BIOMES[level.biome[roomId]].name, fx = roomFx();
  text((fx ? FX_INFO[fx].icon + ' ' : '') + (bname.length > 7 ? bname.slice(0, 7) + '…' : bname), x + nw + 6, 13, 11, fx ? '#ffd27a' : '#9fc3e8', 'left', false, false);
  let sx = x;
  const nsw = Object.keys(level.switches).length, step = nsw > 5 ? 12 : 17, rad = nsw > 5 ? 4.5 : 6;
  for (const color in level.switches) {
    const on = switchesOn[color];
    ctx.fillStyle = on ? COLORS[color] : '#262b40'; ctx.beginPath(); ctx.arc(sx + 7, 34, rad, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = COLORS[color]; ctx.stroke();
    if (on) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(sx + 5, 31, 2, 2); }
    sx += step;
  }
  if (sx + 44 < W - 68) text('M 지도', sx + 4, 34, 11, '#6b7aa0', 'left', false, false);   // 자리가 모자라면(스위치 많을 때) 생략
  // 미니맵: 가본 방 + 한 번 가본 방의 스위치(색 칸)와 잠긴 문(색 막대)
  const cell = Math.floor(44 / level.mapH), s = cell - 1;
  const ox = W - 8 - level.mapW * cell, oy = (HUD - level.mapH * cell) / 2;
  ctx.fillStyle = '#0a0d1c'; ctx.fillRect(ox - 3, oy - 3, level.mapW * cell + 5, level.mapH * cell + 5);
  ctx.strokeStyle = '#3d5a8a'; ctx.lineWidth = 1; ctx.strokeRect(ox - 3, oy - 3, level.mapW * cell + 5, level.mapH * cell + 5);
  const cx0 = id => ox + level.rooms[id][0] * cell, cy0 = id => oy + level.rooms[id][1] * cell;
  const switchIn = id => Object.keys(level.switches).find(c => level.switches[c] === id);
  for (const id of visited) {
    const rx = cx0(id), ry = cy0(id), sw = switchIn(id);
    ctx.fillStyle = id === roomId ? '#fff' : '#5d6a92';
    ctx.fillRect(rx, ry, s, s);
    if (sw) {
      const cur = id === roomId ? 1 : 0;
      ctx.fillStyle = COLORS[sw]; ctx.fillRect(rx + cur, ry + cur, s - cur * 2, s - cur * 2);
      if (!switchesOn[sw] && s >= 5) { ctx.fillStyle = '#0a0d1c'; ctx.fillRect(rx + s / 2 - 1, ry + s / 2 - 1, 2, 2); }
    }
  }
  for (const [a, b, lock] of level.links) {
    if (!lock || (!visited.has(a) && !visited.has(b))) continue;
    const open = lock === 'jump' ? hasDoubleJump : switchesOn[lock];
    const [ax, ay] = level.rooms[a], [bx, by] = level.rooms[b];
    ctx.fillStyle = COLORS[lock]; ctx.globalAlpha = open ? 0.35 : 1;
    if (ay === by) ctx.fillRect(ox + Math.max(ax, bx) * cell - 2, oy + ay * cell, 3, s);
    else ctx.fillRect(ox + ax * cell, oy + Math.max(ay, by) * cell - 2, s, 3);
    ctx.globalAlpha = 1;
  }
  // 안내 문구 (방 위쪽)
  if (msgTimer > 0 && state !== 'pause') {
    ctx.save(); ctx.globalAlpha = Math.min(1, msgTimer * 3);
    ctx.font = font(15); const tw = Math.min(W - 20, ctx.measureText(message).width + 40);
    panel(W / 2 - tw / 2, HUD + 40, tw, 34, { r: 17, corners: false, border: '#7cc7ee', top: 'rgba(16,24,52,.88)', bottom: 'rgba(8,12,28,.9)' });
    text(message, W / 2, HUD + 57, 15, '#fff', 'center');
    ctx.restore();
  }
}

function drawPause() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(5,6,16,.7)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 200, 70, 400, 378);
  goldText('일시정지', W / 2, 104, 30);
  text(`${level.name} · ${level.time.toFixed(1)}초 · 시간이 멈춰 있어요`, W / 2, 136, 13, '#9fc3e8', 'center', false);
  for (const b of pauseBtns) {
    const vk = VOL_ROWS[b.i];
    if (!vk) { button(b, PAUSE_ITEMS[b.i], b.i === pauseSel); continue; }
    // 볼륨 줄: [◀] 이름 막대 퍼센트 [▶]  (켜짐/꺼짐은 Enter·가운데 클릭)
    const on = audioSet[vk], v = audioSet[vk + 'Vol'];
    button(b, '', b.i === pauseSel);
    text('◀', b.x + 18, b.y + b.h / 2, 16, '#bff4ff', 'center');
    text('▶', b.x + b.w - 18, b.y + b.h / 2, 16, '#bff4ff', 'center');
    text(PAUSE_ITEMS[b.i], b.x + 40, b.y + b.h / 2, 15, '#fff', 'left');
    const bx = b.x + 150, bw = 110, by = b.y + b.h / 2 - 4;
    ctx.fillStyle = '#0c1024'; ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = on ? '#7ce0f0' : '#4b5563'; ctx.fillRect(bx, by, bw * v, 8);
    text(on ? `${Math.round(v * 100)}%` : '꺼짐', b.x + b.w - 40, b.y + b.h / 2, 13, on ? '#fff' : '#ff9b9b', 'right', false);
  }
  text('↑↓ 고르기 · ←→ 볼륨 · Enter 선택/소리 끄기·켜기 · Esc 계속', W / 2, 418, 12, '#9aa6c8', 'center', false);
  text('조이패드: 십자키 + A, Menu 계속 · N 키 = 소리 전체 켜기/끄기', W / 2, 436, 12, '#9aa6c8', 'center', false);
}

// 전체 지도 (M 또는 Tab): 가본 방, 이어진 길, 잠긴 문 색, 스위치·아이템·별 위치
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
    if (level.gunRooms.includes(id) && !level.got[id]) icon.push(['┏', '#7ce0f0']);
    if (level.swordRooms.includes(id) && !level.got[id]) icon.push(['†', '#ffd27a']);
    if (level.dashRoom === id && !hasDash) icon.push(['»', '#bff4ff']);
    if (level.potions[id] && !level.potions[id].taken) icon.push(['+', POTION[level.potions[id].kind].color]);
    if (isHard(id)) icon.push(['▲', '#c9cbd6']);
    ctx.font = `bold ${Math.max(10, Math.floor(s * 0.42))}px sans-serif`;
    icon.slice(0, 2).forEach(([ch, col], i, arr) => { ctx.fillStyle = col; ctx.fillText(ch, cx + (i - (arr.length - 1) / 2) * s * 0.42, cy + 1); });
    if (id === level.start) { ctx.fillStyle = '#9aa0c0'; ctx.font = '10px sans-serif'; ctx.fillText('시작', cx, cy + s / 2 + 8); }
  }
  ctx.textAlign = 'left';
}


// ---------- 첫 화면: 제목 + 단계 고르기 ----------
// v1.3.0 (FJ): 첫 화면의 게임 종료 버튼 (Esc·조이패드 Menu도)
const quitBtn = { x: W - 116, y: 10, w: 104, h: 30 };
let quitT = 0;
function quitGame() {
  state = 'quit'; quitT = 0; music(null); sfx('select');
  for (const k in keys) keys[k] = false;
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  try { window.close(); } catch (e) {}   // 설치한 앱·스크립트로 연 창이면 바로 닫힘. 닫히지 않으면 종료 화면을 보여 줌
}
function drawQuit() {
  quitT += 1 / 60;
  ctx.fillStyle = '#05060d'; ctx.fillRect(0, 0, W, H);
  goldText('게임을 종료했어요', W / 2, H / 2 - 24, 28);
  text('이 창(탭)을 닫으면 끝나요. 고마워요!', W / 2, H / 2 + 14, 14, '#c9d3ea', 'center', false);
  text('다시 하려면 화면을 누르거나 Enter', W / 2, H / 2 + 44, 12, '#7c8ab0', 'center', false);
}
const buttons = LEVEL_CONFIG.map((cfg, i) => ({ x: 236 + i * 100, y: 196, w: 94, h: 112, i }));
const MENU_BIOMES = [1, 20, 14, 10, 21, 28, 22, 16, 23, 0];   // 첫 화면 배경으로 천천히 바뀌는 바이옴
function drawMenu() {
  menuT += 1 / 60;
  // 배경: 바이옴 그림이 천천히 흘러가며 바뀜
  const idx = Math.floor(menuT / 6), k = (menuT % 6) / 6;
  const drawBg = (bi, alpha, pan) => {
    const img = SPR.biome[bi]; if (!img?.width) return;
    ctx.globalAlpha = alpha; ctx.drawImage(img, -pan * 60, 0, W + 60, H); ctx.globalAlpha = 1;
  };
  ctx.fillStyle = '#0b0e1c'; ctx.fillRect(0, 0, W, H);
  drawBg(MENU_BIOMES[idx % MENU_BIOMES.length], 1, k);
  if (k > 0.8) drawBg(MENU_BIOMES[(idx + 1) % MENU_BIOMES.length], (k - 0.8) / 0.2, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(6,8,20,.55)'); g.addColorStop(0.6, 'rgba(6,8,20,.7)'); g.addColorStop(1, 'rgba(6,8,20,.95)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 제목
  goldText('메카 래버린스', W / 2 + 90, 72, 46);
  text('MECHA  LABYRINTH', W / 2 + 90, 112, 14, '#bff4ff', 'center');
  // 주인공 큰 그림 (둥실둥실)
  const big = SPR.misc.big;
  if (big?.width) {
    const hh = 250, ww = big.width * hh / big.height;
    ctx.save(); ctx.shadowColor = 'rgba(124,224,240,.6)'; ctx.shadowBlur = 24;
    ctx.drawImage(big, 8, 70 + Math.sin(menuT * 2) * 5, ww, hh); ctx.restore();
  }
  text('단계를 고르세요', 236 + 197, 170, 15, '#fff', 'center');
  const me = currentPlayer();
  for (const b of buttons) {
    const cfg = LEVEL_CONFIG[b.i], on = b.i === menuSel;
    ctx.save(); if (on) { ctx.shadowColor = '#7ce0f0'; ctx.shadowBlur = 16; }
    panel(b.x, b.y - (on ? 4 : 0), b.w, b.h, { r: 10, top: on ? '#3f6fb0' : 'rgba(30,42,80,.92)', bottom: on ? '#1f3d70' : 'rgba(14,18,38,.94)', border: on ? '#bff4ff' : '#4a6a9a', corners: on });
    ctx.restore();
    const y = b.y - (on ? 4 : 0);
    goldText(cfg.name, b.x + b.w / 2, y + 22, 19);
    text(`방 ${cfg.rooms}개`, b.x + b.w / 2, y + 48, 13, '#fff', 'center', false);
    text(`스위치 ${cfg.colors.length}개`, b.x + b.w / 2, y + 64, 11, '#9fc3e8', 'center', false);
    if (cfg.doubleJump) text('+ 더블 점프', b.x + b.w / 2, y + 77, 10, '#9fc3e8', 'center', false);
    const best = me ? bestScore(me.id, b.i) : null;
    text(best ? `최고 ${best.score}` : '기록 없음', b.x + b.w / 2, y + 92, 13, best ? '#f7c95c' : '#6b7aa0', 'center');
  }
  text(me ? `플레이어: ${me.name}` : '아래에서 플레이어를 먼저 추가하세요', 262 + 178, 330, 15, me ? '#7ce0f0' : '#ffb4b4', 'center');
  text(SPR.ready ? '클릭 · 1~4 · ←→ 후 Enter · 조이패드 ←→ 후 A' : `그림 불러오는 중… ${SPR.loaded}/${SPR.total}`, 262 + 178, 352, 12, '#9aa6c8', 'center', false);
  panel(10, 376, W - 20, 64, { r: 8, corners: false, border: '#33456e', top: 'rgba(12,16,34,.85)', bottom: 'rgba(8,10,24,.9)' });
  text('←→ 이동 · Space 점프(짧게=낮게) · J 검 · 공중 ↓+J 내려찍기 · K 총 · Shift 대시 · Q/E 회복 · M 지도 · Esc 일시정지', W / 2, 394, 11, '#c9d3ea', 'center', false);
  text('조이패드: A 점프 · X 검 · B 총 · RT 대시 · LB/RB 회복 · Y 지도 · Menu 일시정지', W / 2, 412, 11, '#c9d3ea', 'center', false);
  text(`N 소리 ${audioSet.music || audioSet.sfx ? '켜짐 🔊' : '꺼짐 🔇'}`, W / 2, 430, 11, '#7c8ab0', 'center', false);
  text('v' + VERSION, W - 18, 430, 10, '#5d6a90', 'right', false);
  panel(quitBtn.x, quitBtn.y, quitBtn.w, quitBtn.h, { r: 8, corners: false, border: '#a5525a', top: 'rgba(90,30,40,.9)', bottom: 'rgba(50,16,24,.92)' });
  text('⏻ 게임 종료', quitBtn.x + quitBtn.w / 2, quitBtn.y + 15, 13, '#ffd5d8', 'center');
}

// ---------- 클리어 화면: 점수가 차례로 올라감 ----------
function drawClear() {
  clearT += 1 / 60;
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(4,6,16,.72)'; ctx.fillRect(0, 0, W, H);
  // 반짝이 가루
  for (let i = 0; i < 40; i++) {
    const t = clearT * 60 + i * 37, x = (i * 97 + Math.sin(t / 40) * 30) % W, y = (t * (0.6 + (i % 5) * 0.2)) % H;
    ctx.fillStyle = ['#f7c95c', '#7ce0f0', '#ff7b9c', '#ffffff'][i % 4]; ctx.fillRect(x, y, 3, 3);
  }
  panel(W / 2 - 250, 60, 500, 340);
  const big = SPR.misc.big;
  if (big?.width) ctx.drawImage(big, W / 2 - 240, 120 + Math.sin(clearT * 3) * 3, 150, 150 * big.height / big.width);
  goldText(`${level.name} 클리어!`, W / 2, 100, 32);
  const show = (t0, v) => Math.round(v * Math.min(1, Math.max(0, (clearT - t0) / 0.6)));
  const X = W / 2 - 70;
  text('클리어', X, 150, 15, '#dfe6f5'); text(`${show(0.3, result.parts.clear)}`, X + 230, 150, 15, '#fff', 'right');
  text(`처치 ${result.kills}마리 (체력 1당 50)`, X, 176, 15, '#dfe6f5'); text(`${show(0.8, result.parts.kill)}`, X + 230, 176, 15, '#fff', 'right');
  const dy = result.parts.bonus ? 24 : 0;
  if (dy) { text('💰 보물 상자', X, 200, 15, '#f5cf5b'); text(`${show(1.0, result.parts.bonus)}`, X + 230, 200, 15, '#fff', 'right'); }
  text(`시간 보너스 (${result.time.toFixed(1)}초 / 기준 ${PAR_TIME[level.index]}초)`, X, 202 + dy, 13, '#dfe6f5', 'left', false); text(`${show(1.3, result.parts.time)}`, X + 230, 202 + dy, 15, '#fff', 'right');
  ctx.fillStyle = '#5fa8d8'; ctx.fillRect(X, 220 + dy, 230, 2);
  text('점수', X, 244 + dy, 18, '#f7c95c'); goldText(`${show(1.9, result.score)}`, X + 230, 244 + dy, 28, 'right');
  const isNew = !result.best || result.score > result.best.score;
  if (clearT > 2.5) {
    if (isNew) text('★ 개인 신기록! ★', X + 115, 278 + dy * 0.6, 16, Math.floor(clearT * 4) % 2 ? '#ff7b9c' : '#ffd1dc', 'center');
    else if (result.best) text(`내 최고 기록 ${result.best.score}`, X + 115, 278 + dy * 0.6, 14, '#9fc3e8', 'center', false);
    text(`${currentPlayer()?.name ?? ''} ${result.rank ? '· 랭킹 ' + result.rank + '위' : ''}`, X + 115, 302 + dy * 0.6, 14, '#7ce0f0', 'center');
  }
  text('Enter·클릭: 단계 선택 · L: 랭킹 · R: 같은 단계 새 지도', W / 2, 352, 12, '#9aa6c8', 'center', false);
  text('조이패드: A 다시 · Menu 단계 선택 · Y 랭킹', W / 2, 372, 12, '#9aa6c8', 'center', false);
}

function drawOver() {
  drawRoom(); drawHud();
  ctx.fillStyle = 'rgba(40,0,8,.75)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 220, 110, 440, 250, { border: '#e5484d', corner: '#ffb4b4', top: 'rgba(60,16,24,.94)', bottom: 'rgba(24,6,12,.96)' });
  ctx.save(); ctx.globalAlpha = 0.5; drawHeroImage('jump', W / 2, 205, 1, { scale: 1.8, rot: 1.4 }); ctx.restore();
  text('쓰러졌어요…', W / 2, 150, 30, '#ffdede', 'center');
  text(`${level.time.toFixed(1)}초 · 처치 ${killCount()}마리 · 가본 방 ${visited.size}개`, W / 2, 230, 15, '#fff', 'center', false);
  text('쓰러지면 점수가 기록되지 않아요.', W / 2, 256, 14, '#ffb4b4', 'center', false);
  text('R: 같은 단계 새 지도로 다시 · Enter·클릭: 단계 선택', W / 2, 296, 13, '#dfe6f5', 'center', false);
  text('조이패드: A 다시 · Menu 단계 선택', W / 2, 320, 13, '#dfe6f5', 'center', false);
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
  if (code === 'KeyN' && first) { const on = toggleSound(); window.syncSoundUi?.(); if (state === 'play') say(on ? '소리 켜짐 🔊' : '소리 꺼짐 🔇', 1.2); return; }
  if (state === 'menu' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) startLevel(+code.slice(5) - 1);
  else if (state === 'menu' && first && (code === 'ArrowLeft' || code === 'ArrowRight')) { menuSel = (menuSel + (code === 'ArrowLeft' ? LEVEL_CONFIG.length - 1 : 1)) % LEVEL_CONFIG.length; sfx('move'); }
  else if (state === 'menu' && first && code === 'Enter') startLevel(menuSel);
  else if (state === 'menu' && first && code === 'Escape') quitGame();
  else if (state === 'quit' && first && code === 'Enter') state = 'menu';
  else if ((state === 'clear' || state === 'over') && code === 'Enter') state = 'menu';
  else if (state === 'clear' && code === 'KeyL') window.openRanking?.(level.index);
  else if ((state === 'over' || state === 'clear') && code === 'KeyR') startLevel(level.index);
  else if (state === 'map' && ['KeyM', 'Tab', 'Escape'].includes(code) && first) state = 'play';
  else if (state === 'play' && ['KeyM', 'Tab'].includes(code) && first) { state = 'map'; sfx('move'); }
  else if (state === 'play' && (code === 'Escape' || code === 'KeyP') && first) { sfx('pause'); state = 'pause'; pauseSel = 0; for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD', 'KeyS']) keys[k] = false; }
  else if (state === 'pause' && first) pauseKey(code);
  else if (state === 'play' && code === 'KeyR') startLevel(level.index);
  else if (state === 'play' && code === 'KeyQ' && first) usePotion('half');
  else if (state === 'play' && code === 'KeyE' && first) usePotion('full');
}
function pauseKey(code) {
  if (code === 'Escape' || code === 'KeyP') { state = 'play'; sfx('pause'); return; }
  const vk = VOL_ROWS[pauseSel];
  if (vk && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(code)) { changeVolume(vk, ['ArrowLeft', 'KeyA'].includes(code) ? -0.1 : 0.1); return; }
  if (['ArrowUp', 'KeyW'].includes(code)) { pauseSel = (pauseSel + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length; sfx('move'); }
  if (['ArrowDown', 'KeyS'].includes(code)) { pauseSel = (pauseSel + 1) % PAUSE_ITEMS.length; sfx('move'); }
  if (['Enter', 'Space', 'KeyJ'].includes(code)) choosePause(pauseSel);
}
function choosePause(i, side = 0) {
  keys.Enter = keys.Space = keys.KeyJ = false; jumpPressed = attackPressed = false;
  const vk = VOL_ROWS[i];
  if (vk) { if (side) changeVolume(vk, side * 0.1); else { audioSet[vk] = !audioSet[vk]; saveAudio(); sfx('select'); window.syncSoundUi?.(); } return; }
  sfx('select');
  if (i === 0) state = 'play';
  else if (i === 3) startLevel(level.index);
  else state = 'menu';
}
function changeVolume(k, d) {
  audioSet[k + 'Vol'] = Math.round(Math.max(0, Math.min(1, audioSet[k + 'Vol'] + d)) * 10) / 10;
  audioSet[k] = audioSet[k + 'Vol'] > 0;
  saveAudio(); sfx('move'); window.syncSoundUi?.();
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
    case 0: return state === 'menu' || state === 'pause' || state === 'quit' ? 'Enter' : ended ? 'KeyR' : 'Space';   // A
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
  if (state === 'quit') { state = 'menu'; return; }
  if (state === 'menu') {
    if (mx >= quitBtn.x && mx < quitBtn.x + quitBtn.w && my >= quitBtn.y && my < quitBtn.y + quitBtn.h) { quitGame(); return; }
    for (const b of buttons) if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) startLevel(b.i);
  } else if (state === 'pause') {
    for (const b of pauseBtns) if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) { pauseSel = b.i; choosePause(b.i, VOL_ROWS[b.i] ? (mx < b.x + 44 ? -1 : mx > b.x + b.w - 44 ? 1 : 0) : 0); }
  } else if (state === 'clear' || state === 'over') state = 'menu';
});

// ---------- 메인 루프 ----------
let last = performance.now();
function frame(dt) {
  pollGamepad();
  update(dt);
  // 배경음악: 첫 화면 / 1·2단계 / 3단계, 클리어·게임 오버 때는 멈춤 (효과음으로 마무리)
  music(state === 'menu' ? 'title' : ['play', 'map', 'pause'].includes(state) ? (level.index >= 2 ? 'deep' : 'stage') : null);
  if (state === 'menu') drawMenu();
  else if (state === 'play' || state === 'dying') { drawRoom(dt); drawHud(); }
  else if (state === 'map') drawMap();
  else if (state === 'pause') drawPause();
  else if (state === 'clear') drawClear();
  else if (state === 'quit') drawQuit();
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
