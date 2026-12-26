window.KeeperSettings = (function () {
  const STORAGE_KEY = 'keepers_bot_settings_v2';

  const DEFAULTS = {
    uiStyle: 'terminal',  // terminal | scientific | dossier | minimal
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
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('keeper_os_settings_v1');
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

    // Визуальный стиль интерфейса
    if (state.uiStyle === 'terminal') body.removeAttribute('data-style');
    else body.setAttribute('data-style', state.uiStyle);

    // Цветовая схема люминофора
    if (state.theme === 'green') body.removeAttribute('data-theme');
    else body.setAttribute('data-theme', state.theme);

    // Визуальные эффекты
    body.classList.toggle('no-scanlines', !state.scanlines);
    body.classList.toggle('no-beam', !state.beam);
    body.classList.toggle('no-jitter', !state.jitter);
    body.classList.toggle('large-text', state.largeText);

    if (typeof soundEnabled !== 'undefined') {
      soundEnabled = state.sound;
    }
  }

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

  function setStyle(styleName) {
    state.uiStyle = styleName;
    save();
    if (typeof playClick === 'function') playClick(880, 0.05);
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
        <div class="set-info">
          <div class="set-label">${label}</div>
          <div class="set-sub">${sub}</div>
        </div>
        <button type="button" class="crt-btn btn-small ${isOn ? 'set-on' : 'set-off'}" style="margin:0; min-width:64px; flex-shrink:0;">
          ${isOn ? 'ВКЛ' : 'ВЫКЛ'}
        </button>
      </div>`;
  }

  function renderModal() {
    const box = document.getElementById('settings-list');
    if (!box) return;

    const styles = [
      { id: 'terminal', name: '[>_] ТЕРМИНАЛ', desc: 'Классический кибер-ЭЛТ' },
      { id: 'scientific', name: '[⚛] НАУЧНЫЙ', desc: 'Лабораторный чертёж' },
      { id: 'dossier', name: '[▤] БЛАНК', desc: 'Официальное досье' },
      { id: 'minimal', name: '[◻] МИНИМАЛ', desc: 'Чистый современный UI' }
    ];

    const themes = [
      { id: 'green', name: 'ЗЕЛЁНЫЙ', color: '#39ff14' },
      { id: 'amber', name: 'ЯНТАРЬ', color: '#ffb000' },
      { id: 'cyan', name: 'КИБЕР', color: '#00f0ff' },
      { id: 'violet', name: 'НЕОН', color: '#e056fd' }
    ];

    const styleHtml = `
      <div class="form-field">
        <label>СТИЛЬ ОФОРМЛЕНИЯ ОБОЛОЧКИ</label>
        <div class="style-grid">
          ${styles.map(s => `
            <button type="button" class="style-btn ${state.uiStyle === s.id ? 'active' : ''}"
              onclick="KeeperSettings.setStyle('${s.id}')">
              <div class="style-btn-title">${s.name}</div>
              <div class="style-btn-sub">${s.desc}</div>
            </button>
          `).join('')}
        </div>
      </div>`;

    const themeHtml = `
      <div class="form-field">
        <label>ЦВЕТ АКЦЕНТА / ЛЮМИНОФОРА</label>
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
      styleHtml +
      themeHtml +
      renderRow('ЗВУК КЛАВИШ', 'Сигналы при нажатиях и печати', 'sound') +
      renderRow('ВИБРООТКЛИК', 'Тактильная отдача телефона', 'haptic') +
      renderRow('ПОЛОСЫ ЭЛТ', 'Сетка старого монитора (в Терминале)', 'scanlines') +
      renderRow('ЛУЧ СКАНЕРА', 'Световая волна сверху вниз', 'beam') +
      renderRow('ЖИВОЙ ЭКРАН', 'Свечение и дыхание заголовков', 'jitter') +
      renderRow('КРУПНЫЙ ШРИФТ', 'Увеличенный текст в карточках', 'largeText');
  }

  load();
  return { openModal, toggle, setStyle, setTheme, resetDefaults };
})();