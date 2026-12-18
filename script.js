// ============================================================
// Neko Tap — логика игры
// ============================================================

// ---------- Константы ----------
const SAVE_KEY = 'neko_tap_save_v1';

// Определения улучшений
// type: 'click' = увеличивает доход за клик
// type: 'auto'  = увеличивает пассивный доход в секунду
const UPGRADES = [
  {
    id: 'paw',
    name: 'Мягкая лапка',
    desc: '+1 к клику',
    baseCost: 10,
    costMultiplier: 1.15,
    type: 'click',
    value: 1,
    emoji: '🐾'
  },
  {
    id: 'fish',
    name: 'Рыбка',
    desc: '+1 рыбка в секунду',
    baseCost: 50,
    costMultiplier: 1.2,
    type: 'auto',
    value: 1,
    emoji: '🐟'
  },
  {
    id: 'bell',
    name: 'Колокольчик',
    desc: '+3 к клику',
    baseCost: 200,
    costMultiplier: 1.25,
    type: 'click',
    value: 3,
    emoji: '🔔'
  },
  {
    id: 'box',
    name: 'Коробка',
    desc: '+5 рыбок в секунду',
    baseCost: 1000,
    costMultiplier: 1.3,
    type: 'auto',
    value: 5,
    emoji: '📦'
  },
  {
    id: 'laser',
    name: 'Лазерная указка',
    desc: '+10 к клику',
    baseCost: 5000,
    costMultiplier: 1.35,
    type: 'click',
    value: 10,
    emoji: '🔴'
  }
];

// ---------- Состояние ----------
let state = {
  fish: 0,
  totalFish: 0,
  clickLevels: {},   // { upgradeId: count }
  autoLevels: {},    // { upgradeId: count }
  lastTick: Date.now()
};

// ---------- Загрузка / сохранение ----------
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = { ...state, ...saved };
      // Приводим lastTick к числу
      state.lastTick = Number(state.lastTick) || Date.now();
    }
  } catch (e) {
    console.warn('Не удалось загрузить сохранение:', e);
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Не удалось сохранить:', e);
  }
}

// ---------- Расчёт доходов ----------
function getClickValue() {
  let base = 1;
  for (const upg of UPGRADES) {
    if (upg.type === 'click') {
      const count = state.clickLevels[upg.id] || 0;
      base += count * upg.value;
    }
  }
  return base;
}

function getAutoValue() {
  let total = 0;
  for (const upg of UPGRADES) {
    if (upg.type === 'auto') {
      const count = state.autoLevels[upg.id] || 0;
      total += count * upg.value;
    }
  }
  return total;
}

// ---------- Стоимость улучшения ----------
function getUpgradeCost(upg) {
  const levels = upg.type === 'click'
    ? (state.clickLevels[upg.id] || 0)
    : (state.autoLevels[upg.id] || 0);
  return Math.floor(upg.baseCost * Math.pow(upg.costMultiplier, levels));
}

// ---------- Отрисовка ----------
function renderHUD() {
  document.getElementById('fishCount').textContent = formatNumber(Math.floor(state.fish));
  document.getElementById('fishPerSec').textContent = formatNumber(getAutoValue());
}

function renderUpgrades() {
  const list = document.getElementById('upgradeList');
  list.innerHTML = '';

  for (const upg of UPGRADES) {
    const cost = getUpgradeCost(upg);
    const canAfford = state.fish >= cost;
    const levels = upg.type === 'click'
      ? (state.clickLevels[upg.id] || 0)
      : (state.autoLevels[upg.id] || 0);

    const item = document.createElement('div');
    item.className = 'upgrade-item';
    item.innerHTML = `
      <div class="upgrade-info">
        <span class="upgrade-name">${upg.emoji} ${upg.name} <span style="color:var(--text-dim);font-weight:400">ур.${levels}</span></span>
        <span class="upgrade-desc">${upg.desc}</span>
      </div>
      <button class="upgrade-btn" ${canAfford ? '' : 'disabled'}>
        ${formatNumber(cost)} 🐟
      </button>
    `;

    const btn = item.querySelector('.upgrade-btn');
    btn.addEventListener('click', () => buyUpgrade(upg));

    list.appendChild(item);
  }
}

function formatNumber(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

// ---------- Действия ----------
function tap(clickX, clickY) {
  const gain = getClickValue();
  state.fish += gain;
  state.totalFish += gain;

  showFloatNumber(clickX, clickY, '+' + gain);
  renderHUD();
  renderUpgrades();
  saveState();
}

function buyUpgrade(upg) {
  const cost = getUpgradeCost(upg);
  if (state.fish < cost) return;

  state.fish -= cost;

  if (upg.type === 'click') {
    state.clickLevels[upg.id] = (state.clickLevels[upg.id] || 0) + 1;
  } else {
    state.autoLevels[upg.id] = (state.autoLevels[upg.id] || 0) + 1;
  }

  renderHUD();
  renderUpgrades();
  saveState();
}

function showFloatNumber(x, y, text) {
  const layer = document.getElementById('floatLayer');
  const el = document.createElement('span');
  el.className = 'float-num';
  el.textContent = text;
  el.style.left = (x - 20) + 'px';
  el.style.top = (y - 20) + 'px';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

// ---------- Пассивный доход ----------
function tick() {
  const now = Date.now();
  const delta = (now - state.lastTick) / 1000; // секунды
  if (delta > 0 && delta < 60) { // защита от больших скачков
    const auto = getAutoValue();
    if (auto > 0) {
      state.fish += auto * delta;
      state.totalFish += auto * delta;
    }
  }
  state.lastTick = now;
  renderHUD();
  renderUpgrades();
  saveState();
}

// ---------- Сброс ----------
function resetGame() {
  if (!confirm('Сбросить весь прогресс? Это действие нельзя отменить.')) return;
  localStorage.removeItem(SAVE_KEY);
  state = {
    fish: 0,
    totalFish: 0,
    clickLevels: {},
    autoLevels: {},
    lastTick: Date.now()
  };
  renderHUD();
  renderUpgrades();
  saveState();
}

// ---------- Инициализация ----------
function init() {
  // Инициализация Telegram Mini App
  if (window.Telegram && window.Telegram.WebApp) {
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
  }

  loadState();

  // Обработка накопленного пассивного дохода за время отсутствия
  const now = Date.now();
  const elapsed = (now - state.lastTick) / 1000;
  if (elapsed > 0 && elapsed < 3600) { // максимум 1 час оффлайн-дохода
    const auto = getAutoValue();
    if (auto > 0) {
      state.fish += auto * elapsed;
      state.totalFish += auto * elapsed;
    }
  }
  state.lastTick = now;

  // Обработчик клика
  const tapBtn = document.getElementById('tapButton');
  tapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const rect = tapBtn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    tap(x, y);
  });

  // Сброс
  document.getElementById('resetButton').addEventListener('click', resetGame);

  // Первая отрисовка
  renderHUD();
  renderUpgrades();

  // Тик каждые 100 мс для плавного пассивного дохода
  setInterval(tick, 100);
}

// Запуск после загрузки DOM
document.addEventListener('DOMContentLoaded', init);