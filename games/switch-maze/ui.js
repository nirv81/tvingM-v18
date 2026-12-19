// 플레이어 추가·삭제와 랭킹 화면 (캔버스 아래 HTML)
{
  const $ = id => document.getElementById(id);
  const sel = $('player-select'), msg = $('msg');
  let confirmDelete = false;

  function renderPlayers() {
    sel.innerHTML = '';
    if (!saveData.players.length) {
      const o = document.createElement('option'); o.textContent = '(플레이어 없음)'; o.value = ''; sel.append(o);
    }
    for (const p of saveData.players) {
      const o = document.createElement('option'); o.value = p.id; o.textContent = p.name;
      if (p.id === saveData.current) o.selected = true;
      sel.append(o);
    }
    $('del-btn').disabled = !saveData.players.length;
    resetDelete();
  }
  function resetDelete() { confirmDelete = false; $('del-btn').textContent = '삭제'; }

  sel.addEventListener('change', () => { setCurrentPlayer(sel.value); resetDelete(); });
  $('add-btn').addEventListener('click', addFromInput);
  $('new-name').addEventListener('keydown', e => { if (e.key === 'Enter') addFromInput(); });
  function addFromInput() {
    const err = addPlayer($('new-name').value);
    msg.textContent = err || '';
    if (!err) { $('new-name').value = ''; renderPlayers(); $('new-name').blur(); }
  }
  // 삭제는 두 번 눌러 확인
  $('del-btn').addEventListener('click', () => {
    const p = currentPlayer();
    if (!p) return;
    if (!confirmDelete) { confirmDelete = true; $('del-btn').textContent = `'${p.name}' 정말 삭제?`; return; }
    deletePlayer(p.id);
    msg.textContent = `${p.name} 플레이어와 기록을 삭제했어요.`;
    renderPlayers();
  });

  // 랭킹
  let tab = 0;
  function renderRanking() {
    $('tabs').innerHTML = '';
    LEVEL_CONFIG.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c.name;
      b.setAttribute('aria-selected', i === tab);
      b.addEventListener('click', () => { tab = i; renderRanking(); });
      $('tabs').append(b);
    });
    const body = $('rank-body'); body.innerHTML = '';
    const rows = topScores(tab, 10);
    if (!rows.length) { const tr = body.insertRow(); const td = tr.insertCell(); td.colSpan = 6; td.textContent = '아직 기록이 없어요'; }
    rows.forEach((s, i) => {
      const tr = body.insertRow();
      if (s.playerId === saveData.current) tr.className = 'me';
      [i + 1, playerName(s.playerId), s.score, s.time + '초', s.kills, s.date].forEach((v, k) => {
        const td = tr.insertCell(); td.textContent = v; if (k >= 2 && k <= 4) td.className = 'num';
      });
    });
  }
  window.openRanking = levelIndex => {
    if (levelIndex != null) tab = levelIndex;
    renderRanking(); $('ranking').classList.add('open'); $('rank-close').focus();
  };
  const closeRanking = () => $('ranking').classList.remove('open');
  $('rank-btn').addEventListener('click', () => openRanking());
  $('rank-close').addEventListener('click', closeRanking);
  $('ranking').addEventListener('click', e => { if (e.target.id === 'ranking') closeRanking(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeRanking(); });

  window.uiMessage = t => { msg.textContent = t; };
  // 소리 켜기/끄기 (게임 안에서는 N 키)
  const soundBtn = $('sound-btn');
  const showSound = () => {
    const on = audioSet.music || audioSet.sfx; soundBtn.textContent = on ? '소리 켜짐 🔊' : '소리 꺼짐 🔇'; soundBtn.setAttribute('aria-pressed', on);
    for (const k of ['music', 'sfx']) $(k + '-vol').value = audioSet[k] ? Math.round(audioSet[k + 'Vol'] * 100) : 0;
  };
  window.syncSoundUi = showSound;   // 일시정지 메뉴·N 키로 바꿨을 때도 맞춰 줌
  // 볼륨 막대: 배경음악·효과음 따로. 0이면 꺼짐
  for (const k of ['music', 'sfx']) {
    const el = $(k + '-vol');
    el.addEventListener('input', () => { audioReady(); audioSet[k + 'Vol'] = el.value / 100; audioSet[k] = el.value > 0; saveAudio(); showSound(); });
    el.addEventListener('change', () => { el.blur(); if (k === 'sfx') sfx('select'); });
  }
  soundBtn.addEventListener('click', () => { audioReady(); toggleSound(); showSound(); soundBtn.blur(); });
  addEventListener('keydown', e => { if (e.code === 'KeyN') setTimeout(showSound); });
  showSound();
  renderPlayers();
}
