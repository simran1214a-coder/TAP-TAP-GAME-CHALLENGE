/* ============================================
   TAP RUSH — script.js
   Full game logic, leaderboard, forum
   ============================================ */

'use strict';

// ══════════════════════════════════════════════
//  STATE
// ══════════════════════════════════════════════
const STATE = {
  currentTab:   'home',
  selectedTime: 10,
  selectedMode: 'Elite',
  taps:         0,
  timeLeft:     0,
  timerInterval: null,
  gameRunning:  false,
  startTs:      0,
  leaderboard:  [],
  forum:        [],
  lbFilter:     'all',
};

// ══════════════════════════════════════════════
//  BADGE TIERS
// ══════════════════════════════════════════════
const TIERS = [
  { min: 17, label: 'Legend',       badge: '⚡', cls: 'legend'  },
  { min: 14, label: 'Diamond God',  badge: '💎', cls: 'diamond' },
  { min: 11, label: 'Gold Storm',   badge: '🥇', cls: 'gold'    },
  { min: 8,  label: 'Silver Flash', badge: '🥈', cls: 'silver'  },
  { min: 5,  label: 'Bronze Tapper',badge: '🥉', cls: 'bronze'  },
  { min: 0,  label: 'Newbie',       badge: '👾', cls: ''        },
];

function getTier(tps) {
  return TIERS.find(t => tps >= t.min) || TIERS[TIERS.length - 1];
}

// ══════════════════════════════════════════════
//  PARTICLE BACKGROUND
// ══════════════════════════════════════════════
function spawnParticles() {
  const container = document.getElementById('particles');
  const colors = ['#ff3c6e','#00e5ff','#9c27ff','#ff8c00','#00ff88'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left  = Math.random() * 100 + 'vw';
    p.style.width  = (Math.random() * 3 + 1) + 'px';
    p.style.height = p.style.width;
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.animationDuration  = (Math.random() * 15 + 8) + 's';
    p.style.animationDelay     = (Math.random() * 12) + 's';
    container.appendChild(p);
  }
}

// ══════════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════════
function initNav() {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('homePlayBtn').addEventListener('click', () => switchTab('play'));
  document.getElementById('lbPlayBtn')?.addEventListener('click', () => switchTab('play'));
}

function switchTab(tab) {
  STATE.currentTab = tab;
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-content').forEach(s => s.classList.toggle('active', s.id === 'tab-' + tab));
  if (tab === 'leaderboard') renderLeaderboard();
  if (tab === 'forum') renderForum();
}

// ══════════════════════════════════════════════
//  HOME — Difficulty selector
// ══════════════════════════════════════════════
function initHomeDiff() {
  document.querySelectorAll('.diff-card:not(.locked)').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.diff-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      const modeMap = { easy: { time: 30, label: 'Rookie' }, medium: { time: 20, label: 'Challenger' }, hard: { time: 10, label: 'Elite' } };
      const m = modeMap[card.dataset.mode];
      if (m) selectMode(m.time, m.label);
    });
  });
}

// ══════════════════════════════════════════════
//  PLAY — SETUP SCREEN
// ══════════════════════════════════════════════
function initSetup() {
  document.querySelectorAll('.mode-btn:not(.locked-btn)').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectMode(parseInt(btn.dataset.time), btn.dataset.label);
    });
  });
  document.getElementById('startBtn').addEventListener('click', startCountdown);
}

function selectMode(time, label) {
  STATE.selectedTime = time;
  STATE.selectedMode = label;
}

// ══════════════════════════════════════════════
//  COUNTDOWN
// ══════════════════════════════════════════════
function showScreen(id) {
  ['setupScreen','countdownScreen','gameScreen','resultScreen'].forEach(s => {
    const el = document.getElementById(s);
    el.classList.toggle('hidden', el.id !== id);
  });
}

function startCountdown() {
  const name = document.getElementById('playerName').value.trim() || 'Anonymous';
  document.getElementById('userBadge').textContent = name;

  showScreen('countdownScreen');
  let count = 3;
  const numEl = document.getElementById('countdownNumber');
  numEl.textContent = count;

  const tick = () => {
    count--;
    if (count <= 0) {
      startGame(name);
      return;
    }
    numEl.style.animation = 'none';
    void numEl.offsetWidth;
    numEl.style.animation = '';
    numEl.textContent = count;
    setTimeout(tick, 900);
  };
  setTimeout(tick, 900);
}

// ══════════════════════════════════════════════
//  GAME LOGIC
// ══════════════════════════════════════════════
function startGame(name) {
  STATE.taps      = 0;
  STATE.timeLeft  = STATE.selectedTime;
  STATE.gameRunning = true;
  STATE.startTs   = Date.now();

  showScreen('gameScreen');
  updateHUD();
  updateProgressBar();

  const tapBtn = document.getElementById('tapBtn');
  tapBtn.onclick = handleTap;

  STATE.timerInterval = setInterval(() => {
    STATE.timeLeft--;
    updateHUD();
    updateProgressBar();
    if (STATE.timeLeft <= 3) {
      document.getElementById('timerDisplay').classList.add('urgent');
    }
    if (STATE.timeLeft <= 0) {
      endGame(name);
    }
  }, 1000);
}

function handleTap(e) {
  if (!STATE.gameRunning) return;
  STATE.taps++;
  updateHUD();

  // Visual feedback
  const btn = document.getElementById('tapBtn');
  btn.classList.add('tapped');
  setTimeout(() => btn.classList.remove('tapped'), 80);

  // Ripple
  createRipple(e);

  // Floating number
  createFloatNum(e, STATE.taps);

  // Combo display
  updateCombo();
}

function updateHUD() {
  document.getElementById('tapCount').textContent = STATE.taps;
  document.getElementById('timerDisplay').textContent = STATE.timeLeft;

  const elapsed = (Date.now() - STATE.startTs) / 1000 || 0.001;
  const tps = (STATE.taps / elapsed).toFixed(1);
  document.getElementById('tpsDisplay').textContent = tps;
}

function updateProgressBar() {
  const pct = (STATE.timeLeft / STATE.selectedTime) * 100;
  document.getElementById('progressBar').style.width = pct + '%';
}

function updateCombo() {
  const combo = STATE.taps;
  const el = document.getElementById('comboDisplay');
  if (combo > 0 && combo % 10 === 0) {
    el.textContent = `🔥 ${combo} TAPS COMBO!`;
    el.style.transform = 'scale(1.3)';
    setTimeout(() => { el.style.transform = 'scale(1)'; }, 200);
  } else if (combo % 5 === 0 && combo > 0) {
    el.textContent = `⚡ ${combo} taps`;
  } else {
    el.textContent = '';
  }
}

function createRipple(e) {
  const container = document.getElementById('rippleContainer');
  const btn = document.getElementById('tapBtn');
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement('div');
  ripple.className = 'ripple';
  const size = Math.max(rect.width, rect.height);
  const x = (e.clientX || e.touches?.[0]?.clientX || rect.left + rect.width/2) - rect.left - size/2;
  const y = (e.clientY || e.touches?.[0]?.clientY || rect.top  + rect.height/2) - rect.top  - size/2;
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px;`;
  container.appendChild(ripple);
  setTimeout(() => ripple.remove(), 500);
}

function createFloatNum(e, count) {
  const wrapper = document.querySelector('.tap-area-wrapper');
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = '+1';
  const rect = wrapper.getBoundingClientRect();
  const cx = (e.clientX || rect.left + rect.width/2)  - rect.left + (Math.random()*40-20);
  const cy = (e.clientY || rect.top  + rect.height/2) - rect.top  - 20;
  el.style.left = cx + 'px';
  el.style.top  = cy + 'px';
  wrapper.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function endGame(name) {
  clearInterval(STATE.timerInterval);
  STATE.gameRunning = false;
  document.getElementById('timerDisplay').classList.remove('urgent');

  const tps  = parseFloat((STATE.taps / STATE.selectedTime).toFixed(2));
  const tier = getTier(tps);

  // Save to leaderboard
  const entry = {
    name:  name,
    taps:  STATE.taps,
    tps:   tps,
    mode:  STATE.selectedMode,
    badge: tier.badge,
    tier:  tier.label,
    date:  new Date().toLocaleDateString(),
    ts:    Date.now(),
  };
  STATE.leaderboard.push(entry);
  STATE.leaderboard.sort((a, b) => b.tps - a.tps);
  saveLB();

  // Global stats
  updateGlobalStats();

  // Rank
  const rank = STATE.leaderboard.findIndex(e => e.ts === entry.ts) + 1;

  // Show result
  showResult(entry, rank);
}

function showResult(entry, rank) {
  document.getElementById('resultBadge').textContent = entry.badge;
  document.getElementById('resultTier').textContent  = entry.tier;
  document.getElementById('resultName').textContent  = entry.name;
  document.getElementById('resTaps').textContent     = entry.taps;
  document.getElementById('resTPS').textContent      = entry.tps;
  document.getElementById('resMode').textContent     = entry.mode;
  document.getElementById('resultRank').textContent  = '#' + rank;
  showScreen('resultScreen');
}

// ══════════════════════════════════════════════
//  RESULT ACTIONS
// ══════════════════════════════════════════════
function initResultActions() {
  document.getElementById('playAgainBtn').addEventListener('click', () => showScreen('setupScreen'));
  document.getElementById('viewLeaderboardBtn').addEventListener('click', () => switchTab('leaderboard'));
}

// ══════════════════════════════════════════════
//  LEADERBOARD
// ══════════════════════════════════════════════
const LB_KEY = 'tapRushLeaderboard';

function saveLB() {
  localStorage.setItem(LB_KEY, JSON.stringify(STATE.leaderboard));
}
function loadLB() {
  try {
    STATE.leaderboard = JSON.parse(localStorage.getItem(LB_KEY)) || [];
    STATE.leaderboard.sort((a, b) => b.tps - a.tps);
  } catch { STATE.leaderboard = []; }
}

function renderLeaderboard() {
  const tbody = document.getElementById('leaderboardBody');
  const empty = document.getElementById('lbEmpty');
  const data  = STATE.lbFilter === 'all'
    ? STATE.leaderboard
    : STATE.leaderboard.filter(e => e.mode === STATE.lbFilter);

  tbody.innerHTML = '';

  if (data.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  data.forEach((e, i) => {
    const tr  = document.createElement('tr');
    const rank = i + 1;
    if (rank === 1) tr.classList.add('top-1');
    if (rank === 2) tr.classList.add('top-2');
    if (rank === 3) tr.classList.add('top-3');

    const rankIcon = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;

    tr.innerHTML = `
      <td><span class="rank-num">${rankIcon}</span></td>
      <td><strong>${escHtml(e.name)}</strong></td>
      <td><span class="tps-cell">${e.tps}</span></td>
      <td>${e.taps}</td>
      <td><span class="mode-tag">${escHtml(e.mode)}</span></td>
      <td>${e.badge}</td>
      <td>${e.date}</td>
    `;
    tbody.appendChild(tr);
  });
}

function initLeaderboardFilters() {
  document.querySelectorAll('.lb-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lb-filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.lbFilter = btn.dataset.filter;
      renderLeaderboard();
    });
  });

  document.getElementById('clearLbBtn').addEventListener('click', () => {
    if (confirm('Clear all leaderboard data?')) {
      STATE.leaderboard = [];
      saveLB();
      updateGlobalStats();
      renderLeaderboard();
    }
  });
}

// ══════════════════════════════════════════════
//  GLOBAL STATS (Home)
// ══════════════════════════════════════════════
function updateGlobalStats() {
  document.getElementById('totalGames').textContent  = STATE.leaderboard.length;
  const topTPS = STATE.leaderboard.length ? STATE.leaderboard[0].tps : 0;
  document.getElementById('globalBest').textContent  = topTPS;
  const names = new Set(STATE.leaderboard.map(e => e.name));
  document.getElementById('totalPlayers').textContent = names.size;
}

// ══════════════════════════════════════════════
//  FORUM
// ══════════════════════════════════════════════
const FORUM_KEY = 'tapRushForum';
const SEED_POSTS = [
  { author: 'SpeedKing99', body: 'Just hit 14.2 TPS on Elite mode 😤 Diamond God unlocked! Who can beat that?', time: '2h ago' },
  { author: 'TapMasterX',  body: 'Pro tip: use your index and middle fingers alternating. Got 12 TPS that way 🔥', time: '5h ago' },
  { author: 'FlashFinger',  body: 'Rookie mode is for warming up only lol. Real tappers go Elite or go home.', time: '1d ago' },
];

function loadForum() {
  try {
    const saved = JSON.parse(localStorage.getItem(FORUM_KEY));
    STATE.forum = saved || [...SEED_POSTS];
  } catch { STATE.forum = [...SEED_POSTS]; }
}
function saveForum() {
  localStorage.setItem(FORUM_KEY, JSON.stringify(STATE.forum));
}

function renderForum() {
  const container = document.getElementById('forumPosts');
  container.innerHTML = '';
  STATE.forum.forEach(p => {
    const el = document.createElement('div');
    el.className = 'forum-post';
    el.innerHTML = `
      <div class="post-meta">
        <span class="post-author">${escHtml(p.author)}</span>
        <span class="post-time">${p.time}</span>
      </div>
      <div class="post-body">${escHtml(p.body)}</div>
    `;
    container.appendChild(el);
  });
}

function initForum() {
  document.getElementById('postBtn').addEventListener('click', () => {
    const name = document.getElementById('forumName').value.trim() || 'Anonymous';
    const msg  = document.getElementById('forumMsg').value.trim();
    if (!msg) return;

    const post = { author: name, body: msg, time: 'Just now' };
    STATE.forum.unshift(post);
    saveForum();
    renderForum();

    document.getElementById('forumName').value = '';
    document.getElementById('forumMsg').value  = '';
  });
}

// ══════════════════════════════════════════════
//  UTILITY
// ══════════════════════════════════════════════
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

// ══════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  spawnParticles();
  loadLB();
  loadForum();
  updateGlobalStats();

  initNav();
  initHomeDiff();
  initSetup();
  initResultActions();
  initLeaderboardFilters();
  initForum();

  // Default mode button in setup
  const defaultBtn = document.querySelector(`.mode-btn[data-time="10"]`);
  if (defaultBtn) defaultBtn.classList.add('active');
});