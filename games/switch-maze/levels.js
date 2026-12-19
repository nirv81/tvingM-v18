// 단계 설정 + 랜덤 지도 만들기
// 플레이할 때마다 generateLevel()이 새 지도를 만들어요. 항상 깰 수 있는 지도만 나오도록
// "자물쇠와 열쇠" 순서를 지켜서 만듭니다.
const LEVEL_CONFIG = [
  { name: '1단계', rooms: 10, mainPath: 5,  mapW: 5,  mapH: 4, colors: ['red'],                  doubleJump: false },
  { name: '2단계', rooms: 30, mainPath: 12, mapW: 8,  mapH: 6, colors: ['red', 'blue'],          doubleJump: true },
  { name: '3단계', rooms: 50, mainPath: 18, mapW: 10, mapH: 8, colors: ['red', 'blue', 'green'], doubleJump: true },
];
const HARD_RATIO = 0.2;     // 플랫포밍이 까다로운 방의 비율
const ENEMY_RATIO = 0.3;    // 적이 나오는 방의 비율
// 적 10종 (움직임은 enemies.js)
const ENEMY_KINDS = ['crawler', 'buzzer', 'saw', 'hopper', 'sniper', 'bomber', 'ram', 'phantom', 'turret', 'golem'];
const BIOME_COUNT = 20;      // 바이옴 종류 수 (모양은 game.js의 BIOMES)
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

  // 6) 적이 나오는 방을 전체의 약 30%로 (시작 방·가시 방 제외). 방마다 적 1~2마리(3단계는 최대 3)
  const enemyCount = Math.max(1, Math.round(cfg.rooms * ENEMY_RATIO));
  const enemyCandidates = shuffle(Object.keys(rooms).filter(id => id !== path[0] && !hardRooms.includes(id)));
  if (enemyCandidates.length < enemyCount) return null;
  const enemies = {};
  const maxPer = cfg.rooms >= 50 ? 3 : 2;
  for (const id of enemyCandidates.slice(0, enemyCount)) {
    const cols = shuffle([4, 5, 6, 9, 10, 11]); // 7·8열은 바닥 구멍이 있을 수 있어 비움
    enemies[id] = [];
    const n = 1 + Math.floor(rnd() * maxPer);
    for (let k = 0; k < n; k++) enemies[id].push({ kind: pick(ENEMY_KINDS), col: cols[k] });
  }

  // 총 아이템: 문을 하나도 열지 않고 갈 수 있는 방 중 하나(시작·도착·열쇠 방·가시 방 제외)에 놓음
  const gunCands = [...reach([])].filter(id => !used.has(id) && !hardRooms.includes(id));
  const gunRoom = pick(gunCands.filter(id => !path.includes(id))) || pick(gunCands) || null;
  if (!gunRoom) return null;
  // 대시 아이템: 같은 조건으로 총과 다른 방에
  const dashCands = gunCands.filter(id => id !== gunRoom);
  const dashRoom = pick(dashCands.filter(id => !path.includes(id))) || pick(dashCands) || null;
  if (!dashRoom) return null;

  // 7) 까다로운 방 모양, 보통 방의 공중 발판 모양(0 = 없음), 회복 아이템 방 10%
  const hardType = {};
  const typeOrder = shuffle([...HARD_TYPES]);   // 4가지가 고르게 나오도록 섞어서 돌아가며
  hardRooms.forEach((id, i) => { hardType[id] = typeOrder[i % typeOrder.length]; });
  const deco = {};
  const biome = {};   // 방마다 20가지 바이옴(분위기) 중 하나를 랜덤으로
  for (const id of Object.keys(rooms)) { deco[id] = Math.floor(rnd() * 5); biome[id] = Math.floor(rnd() * BIOME_COUNT); }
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
    gunRoom, dashRoom,
    start: path[0],
    goal,
  };
}

if (typeof module !== 'undefined') module.exports = { LEVEL_CONFIG, generateLevel };
