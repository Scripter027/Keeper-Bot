window.KeeperAccount = (function () {
  const NICK_KEY = 'keepers_bot_custom_nick_v1';

  function getCustomNick() {
    try {
      return (localStorage.getItem(NICK_KEY) || '').trim();
    } catch (e) {
      return '';
    }
  }

  function getTgFullName() {
    const u = typeof currentUserObj !== 'undefined' ? currentUserObj : null;
    if (!u) return 'Игрок';
    const full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
    return full || u.username || 'Игрок';
  }

  function getActiveName() {
    return getCustomNick() || getTgFullName();
  }

  function render() {
    const tgName = getTgFullName();
    const customNick = getCustomNick();
    const activeName = customNick || tgName;

    const u = typeof currentUserObj !== 'undefined' ? currentUserObj : null;
    const uname = u?.username ? '@' + u.username : '[не указан]';
    const uid = (typeof currentUserId !== 'undefined' && currentUserId) ? String(currentUserId) : '—';

    const titleEl = document.getElementById('acc-display-name');
    const tgEl = document.getElementById('acc-tg-name');
    const unameEl = document.getElementById('acc-username');
    const idEl = document.getElementById('acc-id');
    const inputEl = document.getElementById('acc-custom-nick');
    const resetWrap = document.getElementById('acc-nick-reset-wrap');
    const roleTag = document.getElementById('acc-role-tag');

    if (titleEl) titleEl.textContent = activeName;
    if (tgEl) tgEl.textContent = tgName;
    if (unameEl) unameEl.textContent = uname;
    if (idEl) idEl.textContent = uid;
    if (inputEl && document.activeElement !== inputEl) inputEl.value = customNick;
    if (resetWrap) resetWrap.style.display = customNick ? 'block' : 'none';
    if (roleTag) {
      roleTag.textContent = (typeof isAdmin !== 'undefined' && isAdmin) ? 'АДМИНИСТРАТОР' : 'ОПЕРАТОР';
    }
  }

  function saveNick() {
    const inputEl = document.getElementById('acc-custom-nick');
    if (!inputEl) return;
    const val = inputEl.value.trim();
    if (typeof playClick === 'function') playClick(780, 0.05);

    try {
      if (val) localStorage.setItem(NICK_KEY, val);
      else localStorage.removeItem(NICK_KEY);
    } catch (e) {}

    render();
    alert(val ? `Позывной «${val}» сохранён в системе!` : 'Восстановлено имя из Telegram.');
  }

  function resetNick() {
    if (typeof playClick === 'function') playClick(520, 0.05);
    try { localStorage.removeItem(NICK_KEY); } catch (e) {}
    const inputEl = document.getElementById('acc-custom-nick');
    if (inputEl) inputEl.value = '';
    render();
  }

  // Передаём новый позывной в Нейро-консоль, чтобы бот обращался по нему
  if (window.KeeperBrain && typeof window.KeeperBrain.process === 'function') {
    const origProcess = window.KeeperBrain.process;
    window.KeeperBrain.process = function (raw, env) {
      const custom = getCustomNick();
      const nextEnv = custom ? { ...env, userName: custom } : env;
      return origProcess(raw, nextEnv);
    };
  }

  document.querySelector('.nav-btn[data-tab="support"]')?.addEventListener('click', () => {
    render();
    if (window.KeeperSettings?.renderModal) window.KeeperSettings.renderModal();
  });

  render();
  setTimeout(render, 800);
  setTimeout(render, 2000);

  return { render, saveNick, resetNick, getActiveName };
})();