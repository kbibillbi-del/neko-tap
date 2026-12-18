// ============================================================
// Neko Tap — Чиби Неко Кликер (v2)
// ============================================================

const SAVE_KEY = 'neko_tap_save_v2';

// Каталки (выражения) при клике
const CAT_FACES = ['😺', '😸', '😹', '😻', '😽', '🙀', '🐱', '🐈'];

// Определения улучшений
const UPGRADES = [
  {
    id: 'paw',
    name: 'Мягкая лапка',
    desc: '+1 к клику',
    baseCost: 15,
    costMultiplier: 1.14,
    type: 'click',
    value: 1,
    emoji: '🐾'
  },
  {
    id: 'fish',
    name: 'Рыбка',
    desc: '+0.5 рыбки/сек',
    baseCost: 40,
    costMultiplier: 1.18,
    type: 'auto',
    value: 0.5,
    emoji: '🐟'
  },
  {
    id: 'bell',
    name: 'Колокольчик',
    desc: '+3 к клику',
    baseCost: 180,
    costMultiplier: 1.22,
    type: 'click',
    value: 3,
    emoji: '🔔'
  },
  {
    id: 'box',
    name: 'Коробка',
    desc: '+3 рыбки/сек',
    baseCost: 600,
    costMultiplier: 1.26,
    type: 'auto',
    value: 3,
    emoji: '📦'
  },
  {
    id: 'yarn',
    name: 'Клубок ниток',
    desc: '+8 к клику',
    baseCost: 2500,
    costMultiplier: 1.28,
    type: 'click',
    value: 8,
    emoji: '🧶'
  },
  {
    id: 'laser',
    name: 'Лазерная указка',
    desc: '+12 рыбок/сек',
    baseCost: 8000,
    costMultiplier: 1.3,
    type: 'auto',
    value: 12,
    emoji: '🔴'
  },
  {
    id: 'milk',
    name: 'Молочко',
    desc: '+25 к клику',
    baseCost: 25000,
    costMultiplier: 1.32,
    type: 'click',
    value: 25,
    emoji: '🥛'
  },
  {
    id: 'castle',
    name: 'Кошкин замок',
    desc: '+40 рыбок/сек',
    baseCost: 90000,
    costMultiplier: 1.35,
    type: 'auto',
    value: 40,
    emoji: '🏰'
  },
  {
    id: 'crown',
    name: 'Корона няши',
    desc: '+100 к клику',
    baseCost: 350000,
    costMultiplier: 1.38,
    type: 'click',
    value: 100,
    emoji: '👑'
  },
  {
    id: 'galaxy',
    name: 'Галактический корм',
    desc: '+150 рыбок/сек',
    baseCost: 1.2e6,
    costMultiplier: 1.4,
    type: 'auto',
    value: 150,
    emoji: '🌌'
  }
];

// ---------- Состояние ----------
let state = {
  fish: 0,
  totalFish: 0,
  clickLevels: {},
  autoLevels: {},
  lastTick: Date.now()
};

// ---------- Загрузка / сохранение ----------
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = { ...state, ...saved };
      state.lastTick = Number(state.lastTick) || Date.now();
      // миграция со старой версии (если была)
      if (!state.clickLevels) state.clickLevels = {};
      if (!state.autoLevels) state.autoLevels = {};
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

function getTotalOwned() {
  let n = 0;
  for (const upg of UPGRADES) {
    n += (upg.type === 'click' ? state.clickLevels[upg.id] : state.autoLevels[upg.id]) || 0;
  }
  return n;
}

// ---------- Стоимость ----------
function getUpgradeCost(upg) {
  const levels = upg.type === 'click'
    ? (state.clickLevels[upg.id] || 0)
    : (state.autoLevels[upg.id] || 0);
  return Math.floor(upg.baseCost * Math.pow(upg.costMultiplier, levels));
}

// ---------- Форматирование ----------
function formatNumber(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6)  return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e4)  return (n / 1e3).toFixed(1) + 'K';
  if (n >= 1000) return (n / 1e3).toFixed(2) + 'K';
  if (n % 1 !== 0) return n.toFixed(1);
  return String(Math.floor(n));
}

// ---------- Отрисовка ----------
function renderHUD() {
  document.getElementById('fishCount').textContent = formatNumber(Math.floor(state.fish));
  document.getElementById('fishPerSec').textContent = formatNumber(getAutoValue());
  document.getElementById('ownedCount').textContent = getTotalOwned() + ' куплено';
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
    item.className = 'upgrade-item' + (canAfford ? ' affordable' : '');
    item.innerHTML = `
      <div class="upgrade-info">
        <span class="upgrade-name">
          ${upg.emoji} ${upg.name}
          <span class="upgrade-level">ур.${levels}</span>
        </span>
        <span class="upgrade-desc">${upg.desc}</span>
      </div>
      <button class="upgrade-btn" ${canAfford ? '' : 'disabled'}>
        ${formatNumber(cost)} 🐟
      </button>
    `;

    const btn = item.querySelector('.upgrade-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      buyUpgrade(upg);
    });

    list.appendChild(item);
  }
}

// ---------- Действия ----------
function tap(clientX, clientY) {
  const gain = getClickValue();
  state.fish += gain;
  state.totalFish += gain;

  // смена мордочки
  const face = document.getElementById('catFace');
  face.textContent = CAT_FACES[Math.floor(Math.random() * CAT_FACES.length)];

  // всплывающее число
  showFloatNumber(clientX, clientY, '+' + formatNumber(gain));

  // лёгкая вибрация в Telegram
  if (window.Telegram?.WebApp?.HapticFeedback) {
    try {
      window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
    } catch (_) {}
  }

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

  // haptic
  if (window.Telegram?.WebApp?.HapticFeedback) {
    try {
      window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
    } catch (_) {}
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

  // случайный сдвиг по X, чтобы числа не накладывались
  const offsetX = (Math.random() - 0.5) * 40;
  el.style.left = (x + offsetX - 18) + 'px';
  el.style.top = (y - 24) + 'px';

  layer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

// ---------- Пассивный доход ----------
function tick() {
  const now = Date.now();
  const delta = (now - state.lastTick) / 1000;
  if (delta > 0 && delta < 90) {
    const auto = getAutoValue();
    if (auto > 0) {
      state.fish += auto * delta;
      state.totalFish += auto * delta;
    }
  }
  state.lastTick = now;
  renderHUD();
  // upgrades перерисовываем реже — только когда может измениться affordability
  // но для простоты оставляем
  renderUpgrades();
  saveState();
}

// ---------- Сброс ----------
function resetGame() {
  if (!confirm('Сбросить весь прогресс? Это действие нельзя отменить.')) return;
  localStorage.removeItem(SAVE_KEY);
  // также чистим старый ключ
  localStorage.removeItem('neko_tap_save_v1');
  state = {
    fish: 0,
    totalFish: 0,
    clickLevels: {},
    autoLevels: {},
    lastTick: Date.now()
  };
  document.getElementById('catFace').textContent = '😺';
  renderHUD();
  renderUpgrades();
  saveState();
}

// ---------- Инициализация ----------
function init() {
  // Telegram Mini App
  if (window.Telegram && window.Telegram.WebApp) {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor('#0f0c1d');
      tg.setBackgroundColor('#0f0c1d');
    } catch (_) {}
  }

  loadState();

  // оффлайн-доход (макс 2 часа)
  const now = Date.now();
  const elapsed = (now - state.lastTick) / 1000;
  if (elapsed > 0 && elapsed < 7200) {
    const auto = getAutoValue();
    if (auto > 0) {
      const offlineGain = auto * elapsed;
      state.fish += offlineGain;
      state.totalFish += offlineGain;
    }
  }
  state.lastTick = now;

  // клик
  const tapBtn = document.getElementById('tapButton');

  // pointer events работают лучше на мобилках
  tapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tapBtn.classList.add('pressed');

    const rect = tapBtn.getBoundingClientRect();
    // координаты относительно зоны клика (для float-layer)
    const layerRect = document.getElementById('floatLayer').getBoundingClientRect();
    const x = e.clientX - layerRect.left;
    const y = e.clientY - layerRect.top;

    tap(x, y);
  });

  const release = () => tapBtn.classList.remove('pressed');
  tapBtn.addEventListener('pointerup', release);
  tapBtn.addEventListener('pointerleave', release);
  tapBtn.addEventListener('pointercancel', release);

  // сброс
  document.getElementById('resetButton').addEventListener('click', resetGame);

  // первая отрисовка
  renderHUD();
  renderUpgrades();

  // тик каждые 150 мс — достаточно плавно и не жрёт батарею
  setInterval(tick, 150);

  // автосейв каждые 8 секунд на всякий
  setInterval(saveState, 8000);
}

document.addEventListener('DOMContentLoaded', init);