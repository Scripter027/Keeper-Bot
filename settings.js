window.KeeperSettings = (function () {
  const STORAGE_KEY = 'keeper_os_settings_v1';

  const DEFAULTS = {
    theme: 'green',       // green | amber | cyan | violet
    sound: true,          // звук клавиш
    haptic: true,         // виброотклик телефона
    scanlines: true,      // горизонтальные полосы ЭЛТ
    beam: true,           // бегущий луч сканера
    jitter: true,         // микро-дрожание и свечение текста
    largeText: false      // увеличенный шрифт для чтения
  };

  let state = { ...DEFAULTS };

  function load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) state = { ...DEFAULTS, ...JSON.parse(saved) };
    } catch (e) {}
    apply();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    apply();
  }

  function apply() {
    const body = document.body;
    if (!body) return;

    // Цветовая схема люминофора
    if (state.theme === 'green') body.removeAttribute('data-theme');
    else body.setAttribute('data-theme', state.theme);

    // Визуальные эффекты
    body.classList.toggle('no-scanlines', !state.scanlines);
    body.classList.toggle('no-beam', !state.beam);
    body.classList.toggle('no-jitter', !state.jitter);
    body.classList.toggle('large-text', state.largeText);

    // Синхронизация со звуком из core.js
    if (typeof soundEnabled !== 'undefined') {
      soundEnabled = state.sound;
    }
  }

  // Перехват виброотклика в playClick
  const origPlayClick = window.playClick;
  if (typeof origPlayClick === 'function') {
    window.playClick = function (freq, duration) {
      const tgApp = window.Telegram?.WebApp;
      const savedHaptic = tgApp?.HapticFeedback;
      if (!state.haptic && tgApp) tgApp.HapticFeedback = null;
      origPlayClick(freq, duration);
      if (!state.haptic && tgApp) tgApp.HapticFeedback = savedHaptic;
    };
  }

  function toggle(key) {
    state[key] = !state[key];
    save();
    if (typeof playClick === 'function') playClick(state[key] ? 780 : 520, 0.04);
    renderModal();
  }

  function setTheme(themeName) {
    state.theme = themeName;
    save();
    if (typeof playClick === 'function') playClick(840, 0.045);
    renderModal();
  }

  function resetDefaults() {
    state = { ...DEFAULTS };
    save();
    if (typeof playClick === 'function') playClick(650, 0.06);
    renderModal();
  }

  function openModal() {
    if (typeof playClick === 'function') playClick(680);
    renderModal();
    document.getElementById('settings-modal').classList.add('open');
  }

  function renderRow(label, sub, key) {
    const isOn = state[key];
    return `
      <div class="set-row" onclick="KeeperSettings.toggle('${key}')">
        <div>
          <div class="set-label">${label}</div>
          <div class="set-sub">${sub}</div>
        </div>
        <button type="button" class="crt-btn btn-small ${isOn ? 'set-on' : 'set-off'}" style="margin:0; min-width:68px;">
          ${isOn ? 'ВКЛ' : 'ВЫКЛ'}
        </button>
      </div>`;
  }

  function renderModal() {
    const box = document.getElementById('settings-list');
    if (!box) return;

    const themes = [
      { id: 'green', name: 'ЗЕЛЁНЫЙ', color: '#39ff14' },
      { id: 'amber', name: 'ЯНТАРЬ', color: '#ffb000' },
      { id: 'cyan', name: 'КИБЕР', color: '#00f0ff' },
      { id: 'violet', name: 'НЕОН', color: '#d946ef' }
    ];

    const themeHtml = `
      <div class="form-field">
        <label>ЦВЕТ ЛЮМИНОФОРА ЭКРАНА</label>
        <div class="theme-grid">
          ${themes.map(t => `
            <button type="button" class="theme-btn ${state.theme === t.id ? 'active' : ''}"
              style="border-color:${t.color}; color:${t.color};"
              onclick="KeeperSettings.setTheme('${t.id}')">
              ● ${t.name}
            </button>
          `).join('')}
        </div>
      </div>`;

    box.innerHTML =
      themeHtml +
      renderRow('ЗВУК КЛАВИШ', 'Ретро-сигналы при нажатиях и печати', 'sound') +
      renderRow('ВИБРООТКЛИК', 'Тактильная отдача телефона (Haptic)', 'haptic') +
      renderRow('ПОЛОСЫ ЭЛТ', 'Горизонтальная сетка старого монитора', 'scanlines') +
      renderRow('ЛУЧ СКАНЕРА', 'Плавная световая волна сверху вниз', 'beam') +
      renderRow('ЖИВОЙ ЭКРАН', 'Микро-дрожание и дыхание текста', 'jitter') +
      renderRow('КРУПНЫЙ ШРИФТ', 'Увеличенный размер текста в карточках', 'largeText');
  }

  load();
  return { openModal, toggle, setTheme, resetDefaults };
})();