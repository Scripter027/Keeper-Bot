window.KeeperSettings = (function () {
  const STORAGE_KEY = 'keepers_bot_settings_v4';

  const DEFAULTS = {
    uiStyle: 'terminal',  // terminal | reactor | scientific | synth | alert | dossier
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

    if (state.uiStyle === 'terminal') body.removeAttribute('data-style');
    else body.setAttribute('data-style', state.uiStyle);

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
      { id: 'terminal', name: '[>_] ТЕРМИНАЛ', desc: 'Классический зелёный ЭЛТ', color: '#39ff14' },
      { id: 'reactor', name: '[☢] РЕАКТОР', desc: 'Янтарный промышленный код', color: '#ffb000' },
      { id: 'scientific', name: '[⚛] НАУЧНЫЙ', desc: 'Голубой чертёж лаборатории', color: '#00f0ff' },
      { id: 'synth', name: '[❖] СИНТЕЗ', desc: 'Неоновая кибер-дека', color: '#e056fd' },
      { id: 'alert', name: '[⚠] ТРЕВОГА', desc: 'Красный протокол бункера', color: '#ff3b3b' },
      { id: 'dossier', name: '[▤] АРХИВ', desc: 'Бумажный бланк и штампы', color: '#8ab89e' }
    ];

    const styleHtml = `
      <div class="form-field">
        <label>ТЕМА ОФОРМЛЕНИЯ</label>
        <div class="style-grid">
          ${styles.map(s => `
            <button type="button" class="style-btn ${state.uiStyle === s.id ? 'active' : ''}"
              style="border-color:${s.color};"
              onclick="KeeperSettings.setStyle('${s.id}')">
              <div class="style-btn-title" style="color:${s.color};">${s.name}</div>
              <div class="style-btn-sub">${s.desc}</div>
            </button>
          `).join('')}
        </div>
      </div>`;

    box.innerHTML =
      styleHtml +
      renderRow('ЗВУК КЛАВИШ', 'Ретро-сигналы при нажатиях и печати', 'sound') +
      renderRow('ВИБРООТКЛИК', 'Тактильная отдача телефона (Haptic)', 'haptic') +
      renderRow('ПОЛОСЫ ЭЛТ', 'Горизонтальная сетка монитора', 'scanlines') +
      renderRow('ЛУЧ СКАНЕРА', 'Плавная световая волна сверху вниз', 'beam') +
      renderRow('ЖИВОЙ ЭКРАН', 'Микро-дрожание и дыхание текста', 'jitter') +
      renderRow('КРУПНЫЙ ШРИФТ', 'Увеличенный размер текста в карточках', 'largeText');
  }

  load();
  return { openModal, toggle, setStyle, resetDefaults };
})();