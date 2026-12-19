// 플레이어 목록과 점수 저장 (브라우저 localStorage)
// 나중에 서버 저장으로 바꿀 때는 이 파일만 고치면 됨
const STORE_KEY = 'switchMaze.v1';

function loadData() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && Array.isArray(d.players) && Array.isArray(d.scores)) return d;
  } catch (e) { /* 저장소를 못 쓰면 빈 데이터로 */ }
  return { players: [], current: null, scores: [] };
}
let saveData = loadData();
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(saveData)); } catch (e) { /* 무시 */ }
}

function addPlayer(name) {
  name = name.trim().slice(0, 12);
  if (!name) return '이름을 입력하세요';
  if (saveData.players.some(p => p.name === name)) return '이미 있는 이름이에요';
  const p = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name };
  saveData.players.push(p);
  saveData.current = p.id;
  persist();
  return null;
}
function deletePlayer(id) {
  saveData.players = saveData.players.filter(p => p.id !== id);
  saveData.scores = saveData.scores.filter(s => s.playerId !== id); // 그 플레이어의 기록도 함께 삭제
  if (saveData.current === id) saveData.current = saveData.players[0]?.id ?? null;
  persist();
}
function setCurrentPlayer(id) { saveData.current = id; persist(); }
function currentPlayer() { return saveData.players.find(p => p.id === saveData.current) || null; }

// 점수 = 클리어 1000 + 처치 점수(적 체력 1당 50) + 보물 상자 보너스 + 남은 시간 보너스(기준 시간보다 빨리 간 초 × 10)
const PAR_TIME = [120, 360, 600, 1200]; // 단계별 기준 시간(초)
function calcScore(levelIndex, seconds, killPts, bonus = 0) {   // killPts: 처치 점수 (점 단위)
  return 1000 + killPts + bonus + Math.max(0, Math.round((PAR_TIME[levelIndex] - seconds) * 10));
}
function addScore(levelIndex, seconds, kills, killPts = kills * 100, bonus = 0) {
  const p = currentPlayer();
  const score = calcScore(levelIndex, seconds, killPts, bonus);
  if (!p) return { score, rank: null };
  const rec = { playerId: p.id, level: levelIndex, score, time: Math.round(seconds * 10) / 10, kills, date: new Date().toLocaleDateString('ko-KR') };
  saveData.scores.push(rec);
  persist();
  const rank = topScores(levelIndex, Infinity).indexOf(rec) + 1;
  return { score, rank };
}
function topScores(levelIndex, n = 10) {
  return saveData.scores.filter(s => s.level === levelIndex).sort((a, b) => b.score - a.score || a.time - b.time).slice(0, n);
}
function playerName(id) { return saveData.players.find(p => p.id === id)?.name ?? '(삭제됨)'; }
// 한 플레이어의 단계별 최고 기록 (없으면 null)
function bestScore(playerId, levelIndex) {
  if (!playerId) return null;
  return saveData.scores.filter(s => s.playerId === playerId && s.level === levelIndex)
    .sort((a, b) => b.score - a.score || a.time - b.time)[0] || null;
}
