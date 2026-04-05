const scoringRules = [
  { key: "smallEggs", label: "Small Lindt Egg", points: 4, max: 12, description: "12 hidden in total." },
  { key: "goldenBunnies", label: "Golden bunnies", points: 6, max: 8, description: "8 hidden in total." },
  { key: "bunnies", label: "Bunnies", points: 2, max: 8, description: "8 hidden in total." },
  { key: "mediumEggs", label: "Medium eggs", points: 1, max: 53, description: "53 hidden in total." },
  { key: "bonusPoints", label: "Bonus points", points: 1, description: "Award for costume, teamwork, or surprise challenges." },
  { key: "penalties", label: "Penalty points", points: -2, description: "Use when someone peeks, argues, or bends the rules." },
  { key: "largePenalty", label: "Large penalty", points: -5, description: "Guessing that dad would create an App for the Egg hunt" }
];

const STORAGE_KEY = "easter-egg-hunt-state-v1";

function createScoreCardDefaults() {
  return {
    smallEggs: 0,
    goldenBunnies: 0,
    bunnies: 0,
    mediumEggs: 0,
    bonusPoints: 0,
    penalties: 0,
    largePenalty: 0
  };
}

function defaultState() {
  return {
    players: ["Dan", "Sian", "Issy"],
    selectedPlayer: "Dan",
    scores: {
      Dan: createScoreCardDefaults(),
      Sian: createScoreCardDefaults(),
      Issy: createScoreCardDefaults()
    }
  };
}

function normalizeScoreCard(raw) {
  const fallback = createScoreCardDefaults();
  return {
    smallEggs: Number(raw?.smallEggs || 0),
    goldenBunnies: Number(raw?.goldenBunnies || 0),
    bunnies: Number(raw?.bunnies || 0),
    mediumEggs: Number(raw?.mediumEggs || 0),
    bonusPoints: Number(raw?.bonusPoints || 0),
    penalties: Number(raw?.penalties || 0),
    largePenalty: Number(raw?.largePenalty || 0)
  };
}

function normalizeState(raw) {
  const base = defaultState();
  const players = Array.isArray(raw?.players) && raw.players.length
    ? raw.players.filter(name => typeof name === "string" && name.trim())
    : base.players;

  const scores = {};
  players.forEach(name => {
    scores[name] = normalizeScoreCard(raw?.scores?.[name]);
  });

  return {
    players,
    selectedPlayer: players.includes(raw?.selectedPlayer) ? raw.selectedPlayer : players[0],
    scores
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function el(id) {
  return document.getElementById(id);
}

function scoreRuleValue(rule, scoreCard) {
  return Number(scoreCard[rule.key] || 0) * rule.points;
}

function playerTotal(name) {
  const scoreCard = state.scores[name] || createScoreCardDefaults();
  return scoringRules.reduce((sum, rule) => sum + scoreRuleValue(rule, scoreCard), 0);
}

function playerEggCount(name) {
  const scoreCard = state.scores[name] || createScoreCardDefaults();
  return Number(scoreCard.smallEggs || 0) + Number(scoreCard.goldenBunnies || 0) + Number(scoreCard.bunnies || 0) + Number(scoreCard.mediumEggs || 0);
}

function totalEggsFound() {
  return state.players.reduce((sum, name) => sum + playerEggCount(name), 0);
}

function totalFoundForKey(key) {
  return state.players.reduce((sum, name) => sum + Number(state.scores[name]?.[key] || 0), 0);
}

function leaderboardData() {
  return state.players.map(name => ({
    name,
    eggs: playerEggCount(name),
    total: playerTotal(name),
    bonuses: Number(state.scores[name]?.bonusPoints || 0),
    penalties: Number(state.scores[name]?.penalties || 0)
  })).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.eggs !== a.eggs) return b.eggs - a.eggs;
    return a.name.localeCompare(b.name);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderTabs() {
  document.querySelectorAll(".tab").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".tab").forEach(tab => tab.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));
      btn.classList.add("active");
      el(btn.dataset.tab).classList.add("active");
    };
  });
}

function renderPlayers() {
  const wrap = el("playerChips");
  wrap.innerHTML = "";

  state.players.forEach(name => {
    const select = document.createElement("button");
    select.type = "button";
    select.className = "player-chip";
    select.textContent = name;
    if (state.selectedPlayer === name) select.classList.add("selected");
    select.onclick = () => {
      state.selectedPlayer = name;
      saveState();
      render();
    };
    wrap.appendChild(select);
  });
}

function renderSummary() {
  const selectedScoreCard = state.scores[state.selectedPlayer] || createScoreCardDefaults();

  el("totalEggs").textContent = String(playerEggCount(state.selectedPlayer));
  el("bonusPoints").textContent = String(Number(selectedScoreCard.bonusPoints || 0));
  el("penaltyCount").textContent = String(Number(selectedScoreCard.penalties || 0));
}

function renderLeaderboard() {
  const wrap = el("leaderboardList");
  wrap.innerHTML = "";

  leaderboardData().forEach((row, index) => {
    const node = document.createElement("div");
    node.className = "leader-row";
    node.innerHTML = `
      <div class="leader-left">
        <div class="rank">${index + 1}</div>
        <div>
          <strong>${escapeHtml(row.name)}</strong>
          <div class="muted">${row.eggs} eggs found</div>
        </div>
      </div>
      <div class="leader-right">
        <strong>${row.total}</strong>
        <span class="muted">${row.bonuses} bonus / ${row.penalties} penalties</span>
      </div>
    `;
    wrap.appendChild(node);
  });
}

function renderHuntTotals() {
  const wrap = el("huntTotals");
  wrap.innerHTML = "";

  scoringRules
    .filter(rule => ["smallEggs", "goldenBunnies", "bunnies", "mediumEggs"].includes(rule.key))
    .forEach(rule => {
      const total = totalFoundForKey(rule.key);
      const node = document.createElement("div");
      node.className = "total-card";
      node.innerHTML = `
        <span>${escapeHtml(rule.label)}</span>
        <strong>${total}</strong>
        <small>${rule.max} available</small>
      `;
      wrap.appendChild(node);
    });
}

function renderRules() {
  const wrap = el("rulesList");
  wrap.innerHTML = "";

  scoringRules.forEach(rule => {
    const node = document.createElement("div");
    node.className = "rule-item";
    const pointsLabel = rule.points > 0 ? `+${rule.points}` : `${rule.points}`;
    node.innerHTML = `
      <strong>${rule.label}</strong>
      <div class="muted">${pointsLabel} points each</div>
      <p>${rule.description}</p>
    `;
    wrap.appendChild(node);
  });
}

function renderScoreboard() {
  const wrap = el("scoreboardContainer");
  const name = state.selectedPlayer;
  const scoreCard = state.scores[name] || createScoreCardDefaults();
  const total = playerTotal(name);

  wrap.innerHTML = `
    <div class="active-player-banner">
      <div>
        <span class="active-player-label">Tracking now</span>
        <strong>${escapeHtml(name)}</strong>
      </div>
      <div class="score-pill">${total} pts</div>
    </div>

    <div class="card score-card">
      <div class="section-title">
        <h2>Score Breakdown</h2>
      </div>
      <div class="score-grid">
        ${scoringRules.map(rule => {
          const value = Number(scoreCard[rule.key] || 0);
          const subtotal = scoreRuleValue(rule, scoreCard);
          const subtotalLabel = subtotal > 0 ? `+${subtotal}` : `${subtotal}`;
          const maxAttr = typeof rule.max === "number" ? `max="${rule.max}"` : "";
          return `
            <label class="score-item">
              <span class="score-label">${rule.label}</span>
              <span class="muted">${rule.description}</span>
              <input
                type="number"
                min="0"
                step="1"
                value="${value}"
                ${maxAttr}
                data-score-key="${rule.key}"
                class="score-input"
              />
              <strong>${subtotalLabel} pts</strong>
            </label>
          `;
        }).join("")}
      </div>
    </div>

    <div class="card stat-strip">
      <div class="mini-stat">
        <span>Total eggs</span>
        <strong>${playerEggCount(name)}</strong>
      </div>
      <div class="mini-stat">
        <span>Bonus points</span>
        <strong>${Number(scoreCard.bonusPoints || 0)}</strong>
      </div>
      <div class="mini-stat">
        <span>Penalty count</span>
        <strong>${Number(scoreCard.penalties || 0)}</strong>
      </div>
    </div>
  `;

  document.querySelectorAll(".score-input").forEach(input => {
    input.onchange = event => {
      const key = event.target.dataset.scoreKey;
      const rule = scoringRules.find(item => item.key === key);
      const upperBound = typeof rule?.max === "number" ? rule.max : Number.POSITIVE_INFINITY;
      const nextValue = Math.min(upperBound, Math.max(0, Number(event.target.value || 0)));
      state.scores[state.selectedPlayer][key] = nextValue;
      saveState();
      render();
    };
  });
}

function wireActions() {
  el("resetBtn").onclick = () => {
    const defaultPlayers = [...defaultState().players];
    state = {
      players: defaultPlayers,
      selectedPlayer: defaultPlayers[0],
      scores: {}
    };
    defaultPlayers.forEach(name => {
      state.scores[name] = createScoreCardDefaults();
    });
    saveState();
    render();
  };
}

function setupInstallPrompt() {
  let deferredPrompt = null;
  const installBtn = el("installBtn");

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    installBtn.classList.remove("hidden");
  });

  installBtn.onclick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add("hidden");
  };
}

function registerSW() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

function render() {
  renderPlayers();
  renderSummary();
  renderLeaderboard();
  renderHuntTotals();
  renderRules();
  renderScoreboard();
}

renderTabs();
wireActions();
setupInstallPrompt();
registerSW();
render();
