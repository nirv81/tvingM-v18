// 단계 설정 + 랜덤 지도 만들기
// 플레이할 때마다 generateLevel()이 새 지도를 만들어요. 항상 깰 수 있는 지도만 나오도록
// "자물쇠와 열쇠" 순서를 지켜서 만듭니다.
// 스위치 색 10가지 (순서대로 씀). 그림은 FJ 문·스위치 시트에서
const SWITCH_COLORS = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'white', 'copper', 'cyan'];
const LEVEL_CONFIG = [
  { name: '1단계', rooms: 10,  mainPath: 5,  mapW: 5,  mapH: 4,  colors: SWITCH_COLORS.slice(0, 1),  doubleJump: false, easy: true },
  { name: '2단계', rooms: 30,  mainPath: 12, mapW: 8,  mapH: 6,  colors: SWITCH_COLORS.slice(0, 3),  doubleJump: true },
  { name: '3단계', rooms: 50,  mainPath: 18, mapW: 10, mapH: 8,  colors: SWITCH_COLORS.slice(0, 5),  doubleJump: true },
  { name: '4단계', rooms: 100, mainPath: 30, mapW: 14, mapH: 11, colors: SWITCH_COLORS.slice(0, 10), doubleJump: true },
];
// 바이옴 효과 (FJ 요청: 30개 중 15개). 번호 = 바이옴 번호 - 1 (game.js BIOMES 순서)
//  boost: 점프가 높아지는 효과 → 더블 점프 문이 있는 방에는 안 나오게 (더블 점프 없이 넘으면 안 되니까)
//  hard: 까다로운 방(가시 방)에서는 너무 어려워서 안 나오게
//  easy: 1단계에도 나와도 되는 쉬운 효과
//  start: 시작 방에도 나와도 되는 효과 (30개 바이옴 모두 효과가 있어서, 시작 방은 이것만)
const BIOME_FX = {
  7:  { id: 'heat',    hard: true },
  20: { id: 'lava',    hard: true },
  12: { id: 'slime',   hard: true },
  27: { id: 'flesh',   hard: true },
  6:  { id: 'ice',     hard: true },
  16: { id: 'lowgrav', boost: true, easy: true },
  11: { id: 'station', boost: true, hard: true },
  4:  { id: 'swamp',   boost: true, hard: true },
  24: { id: 'wind',    hard: true },
  22: { id: 'water',   boost: true, hard: true },
  28: { id: 'dark',    hard: true },
  25: { id: 'flicker', easy: true, hard: true },
  18: { id: 'slowmo',  easy: true },
  14: { id: 'quantum', hard: true },
  29: { id: 'gold',    easy: true, enemies: true, hard: true },   // 적이 있는 방에만 (적 2~3마리로 맞춤)
  // v1.1.0 (FJ 요청: 나머지 15개 바이옴도)
  0:  { id: 'vines',   boost: true, hard: true },     // 벽 점프로 높이 올라갈 수 있음
  1:  { id: 'spores',  easy: true, start: true },
  2:  { id: 'flood',   hard: true },
  3:  { id: 'rockfall', hard: true },
  5:  { id: 'harvest', easy: true, start: true },
  8:  { id: 'thorns',  hard: true, easy: true },
  9:  { id: 'roots',   hard: true },
  10: { id: 'lasers',  hard: true },
  13: { id: 'camera',  hard: true },
  15: { id: 'conveyor', hard: true },
  17: { id: 'nano' },
  19: { id: 'magnet',  hard: true },
  21: { id: 'crystal', easy: true, start: true },
  23: { id: 'bell',    easy: true, start: true },
  26: { id: 'alchemy', boost: true, hard: true },     // 큰 점프가 걸릴 수 있음
};
const HARD_RATIO = 0.2;     // 플랫포밍이 까다로운 방의 비율
const ENEMY_RATIO = 0.3;    // 적이 나오는 방의 비율
// 적 30종 (FJ 디자인 시트 번호, 움직임은 enemies.js)
const ENEMY_KINDS = Array.from({ length: 30 }, (_, i) => 'e' + String(i + 1).padStart(2, '0'));
const FLY_KINDS = ['e04', 'e01', 'e11', 'e07', 'e17', 'e27', 'e21', 'e20', 'e30'];   // 날아다니는 적 (가시 방용)
const BIOME_COUNT = 30;      // 바이옴 종류 수 (모양은 game.js의 BIOMES)
const POTION_ROOM_RATIO = 0.1; // 체력 회복 아이템이 놓인 방의 비율
// 까다로운 방 모양 4가지: 고정 발판 / 움직이는 발판 / 무너지는 발판 / 깜빡이는 발판
const HARD_TYPES = ['stones', 'moving', 'crumble', 'blink'];

const STEP = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };

function generateLevel(cfg, rnd = Math.random) {
  for (let t = 0; t < 1000; t++) {
    const lv = tryGenerate(cfg, rnd);
    if (lv) return lv;
  }
  throw new Error('지도를 만들지 못했어요');
}

function tryGenerate(cfg, rnd) {
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const roomName = n => String.fromCharCode(65 + n % 26) + (n >= 26 ? Math.floor(n / 26) : ''); // A..Z, A1..Z1
  const rooms = {}, cellToRoom = {}, edges = [];
  const free = (x, y) => x >= 0 && y >= 0 && x < cfg.mapW && y < cfg.mapH && !cellToRoom[x + ',' + y];
  const add = (x, y) => { const id = roomName(Object.keys(rooms).length); rooms[id] = [x, y]; cellToRoom[x + ',' + y] = id; return id; };
  const freeNeighbors = id => Object.entries(STEP)
    .map(([d, [dx, dy]]) => [d, rooms[id][0] + dx, rooms[id][1] + dy])
    .filter(([, x, y]) => free(x, y));

  // 1) 시작 → 도착까지 이어지는 본길(main path)
  const path = [add(Math.floor(rnd() * cfg.mapW), Math.floor(rnd() * cfg.mapH))];
  for (let i = 1; i < cfg.mainPath; i++) {
    const opts = freeNeighbors(path[i - 1]);
    if (!opts.length) return null;
    const [d, x, y] = pick(opts);
    const id = add(x, y);
    edges.push({ a: path[i - 1], b: id, dir: d, main: i - 1 });
    path.push(id);
  }
  // 2) 옆길 방 붙이기 (도착 방에는 붙이지 않음)
  while (Object.keys(rooms).length < cfg.rooms) {
    const from = pick(Object.keys(rooms).filter(id => id !== path[path.length - 1] && freeNeighbors(id).length));
    if (!from) return null;
    const [d, x, y] = pick(freeNeighbors(from));
    edges.push({ a: from, b: add(x, y), dir: d });
  }

  // 3) 본길 위에 문(자물쇠) 놓기. 더블 점프 문은 뒤쪽에 배치
  const kinds = [...cfg.colors];
  if (cfg.doubleJump) kinds.splice(Math.ceil(cfg.colors.length / 2), 0, 'jump');
  const slots = shuffle([...Array(cfg.mainPath - 1).keys()]).slice(0, kinds.length).sort((a, b) => a - b);
  const gates = slots.map((s, i) => { const e = edges[s]; e.lock = kinds[i]; return e; });
  // 아래로 떨어지는 구멍은 점프 없이도 지나가므로 더블 점프 문으로 쓰지 않음
  if (gates.some(e => e.lock === 'jump' && e.dir === 'S')) return null;

  // 4) 열쇠(스위치·아이템) 놓기: j번째 문의 열쇠는 그 앞 문들만 연 상태로 갈 수 있는 방에
  const reach = open => {
    const seen = new Set([path[0]]), q = [path[0]];
    while (q.length) {
      const r = q.shift();
      for (const e of edges) {
        if (e.lock && !open.includes(e)) continue;
        const o = e.a === r ? e.b : e.b === r ? e.a : null;
        if (o && !seen.has(o)) { seen.add(o); q.push(o); }
      }
    }
    return seen;
  };
  const goal = path[path.length - 1];
  const used = new Set([path[0], goal]);
  const switches = {};
  let item = null, prev = new Set();
  for (let j = 0; j < gates.length; j++) {
    const region = reach(gates.slice(0, j));
    const ok = id => !used.has(id);
    const offPath = id => !path.includes(id);
    const newArea = [...region].filter(id => ok(id) && !prev.has(id));
    const any = [...region].filter(ok);
    const choice = pick(newArea.filter(offPath)) || pick(newArea) || pick(any.filter(offPath)) || pick(any);
    if (!choice) return null;
    used.add(choice);
    if (gates[j].lock === 'jump') item = choice; else switches[gates[j].lock] = choice;
    prev = region;
  }

  // 5) 플랫포밍이 까다로운 방(가시 구덩이 + 좁은 발판)을 전체의 약 20%로
  //    아래 구멍이나 더블 점프 문이 있는 방, 시작 방은 모양이 겹쳐서 제외
  const hardCount = Math.max(1, Math.round(cfg.rooms * HARD_RATIO));
  const blocked = new Set([path[0]]);
  for (const e of edges) {
    if (e.dir === 'S') blocked.add(e.a);
    if (e.dir === 'N') blocked.add(e.b);
    if (e.lock === 'jump') { blocked.add(e.a); blocked.add(e.b); }
  }
  const hardCandidates = shuffle(Object.keys(rooms).filter(id => !blocked.has(id)));
  if (hardCandidates.length < hardCount) return null;
  const hardRooms = hardCandidates.slice(0, hardCount);

  // 6) v1.3.0 (FJ): 모든 방에 적 1마리 이상. 그중 약 30%는 1~2마리(3·4단계는 최대 3)
  //    시작 방은 1마리를 주인공에게서 먼 오른쪽에, 가시 방은 바닥이 가시라 날아다니는 적 1마리
  const enemyCount = Math.max(1, Math.round(cfg.rooms * ENEMY_RATIO));
  const enemyCandidates = shuffle(Object.keys(rooms).filter(id => id !== path[0] && !hardRooms.includes(id)));
  if (enemyCandidates.length < enemyCount) return null;
  const enemies = {};
  const maxPer = cfg.rooms >= 50 ? 3 : 2;   // 4단계도 최대 3
  for (const id of enemyCandidates.slice(0, enemyCount)) {
    const cols = shuffle([4, 5, 6, 9, 10, 11]); // 7·8열은 바닥 구멍이 있을 수 있어 비움
    enemies[id] = [];
    const n = 1 + Math.floor(rnd() * maxPer);
    for (let k = 0; k < n; k++) enemies[id].push({ kind: pick(ENEMY_KINDS), col: cols[k] });
  }
  for (const id of Object.keys(rooms)) {
    if (enemies[id]) continue;
    if (hardRooms.includes(id)) enemies[id] = [{ kind: pick(FLY_KINDS), col: pick([5, 6, 9, 10]) }];
    else if (id === path[0]) enemies[id] = [{ kind: pick(ENEMY_KINDS), col: 11 }];
    else enemies[id] = [{ kind: pick(ENEMY_KINDS), col: pick([4, 5, 6, 9, 10, 11]) }];
  }

  // 총 아이템: 문을 하나도 열지 않고 갈 수 있는 방 중 하나(시작·도착·열쇠 방·가시 방 제외)에 놓음
  const gunCands = [...reach([])].filter(id => !used.has(id) && !hardRooms.includes(id));
  const gunRoom = pick(gunCands.filter(id => !path.includes(id))) || pick(gunCands) || null;
  if (!gunRoom) return null;
  // 대시 아이템: 같은 조건으로 총과 다른 방에
  const dashCands = gunCands.filter(id => id !== gunRoom);
  const dashRoom = pick(dashCands.filter(id => !path.includes(id))) || pick(dashCands) || null;
  if (!dashRoom) return null;
  // v1.3.0 (FJ): 두 번째 총(먹으면 총 대미지 +30%)과 검 강화 3개(하나마다 검 대미지 +10%)
  //    스위치·아이템·도착·가시 방이 아닌 방에 하나씩 (같은 자리에 겹치지 않게)
  used.add(gunRoom); used.add(dashRoom);
  const extraCands = shuffle(Object.keys(rooms).filter(id => !used.has(id) && !hardRooms.includes(id)));
  //    방이 모자라면(1단계 10개 방) 들어갈 만큼만: 두 번째 총 → 검 순서
  const gunRooms = [gunRoom, ...extraCands.slice(0, 1)], swordRooms = extraCands.slice(1, 4);

  // 7) 까다로운 방 모양, 보통 방의 공중 발판 모양(0 = 없음), 회복 아이템 방 10%
  const hardType = {};
  const typeOrder = shuffle([...HARD_TYPES]);   // 4가지가 고르게 나오도록 섞어서 돌아가며
  hardRooms.forEach((id, i) => { hardType[id] = typeOrder[i % typeOrder.length]; });
  const deco = {};
  const biome = {};   // 방마다 30가지 바이옴(분위기) 중 하나를 랜덤으로
  // 바이옴 효과 제한: 더블 점프 문 양쪽 방은 점프가 높아지는 효과 금지, 가시 방은 어려운 효과 금지, 1단계는 쉬운 효과만
  const jumpRooms = new Set(); for (const e of edges) if (e.lock === 'jump') { jumpRooms.add(e.a); jumpRooms.add(e.b); }
  const biomeOk = (id, b) => { const fx = BIOME_FX[b]; if (!fx) return true;
    return !(fx.boost && jumpRooms.has(id)) && !(fx.hard && hardRooms.includes(id)) && !(cfg.easy && !fx.easy) && !(id === path[0] && !fx.start) &&
           !(fx.enemies && !enemies[id]); };
  for (const id of Object.keys(rooms)) {
    deco[id] = Math.floor(rnd() * 5);
    let b, n = 0; do b = Math.floor(rnd() * BIOME_COUNT); while (!biomeOk(id, b) && ++n < 500);
    biome[id] = b;
    if (BIOME_FX[b]?.id === 'gold') {   // 황금 금고: 적 2~3마리 (보물 상자 자리 4열 왼쪽은 비움)
      const want = 2 + Math.floor(rnd() * 2), used = new Set(enemies[id].map(e => e.col));
      for (const col of shuffle([5, 6, 9, 10, 11])) if (enemies[id].length < want && !used.has(col)) enemies[id].push({ kind: pick(ENEMY_KINDS), col });
      enemies[id] = enemies[id].slice(0, 3);
    }
  }
  const potions = {};
  const potionCount = Math.max(1, Math.round(cfg.rooms * POTION_ROOM_RATIO));
  for (const id of shuffle(Object.keys(rooms).filter(id => id !== path[0] && !hardRooms.includes(id))).slice(0, potionCount))
    potions[id] = { kind: rnd() < 0.7 ? 'half' : 'full', taken: false };
  // 까다로운 방(가시 방)에는 건너가야 할 이유가 있도록 항상 회복 아이템을 둠 (가시 위 발판 쪽, 위치는 game.js)
  for (const id of hardRooms) potions[id] = { kind: rnd() < 0.5 ? 'half' : 'full', taken: false, hard: true };

  return {
    name: cfg.name,
    hardType, deco, potions, biome,
    mapW: cfg.mapW, mapH: cfg.mapH,
    hardRooms,
    enemies,
    rooms,
    // [출발쪽 방, 다음 방, 자물쇠] – 자물쇠: 색 이름 또는 'jump'
    links: edges.map(e => e.lock ? [e.a, e.b, e.lock] : [e.a, e.b]),
    switches,
    doubleJumpItem: item,
    gunRoom, dashRoom, gunRooms, swordRooms,
    start: path[0],
    goal,
  };
}

if (typeof module !== 'undefined') module.exports = { LEVEL_CONFIG, generateLevel, BIOME_FX };
