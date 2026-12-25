async function initApp() {
  currentUserObj = getTgUser();
  currentUserId = currentUserObj?.id || 0;
  currentUsername = (currentUserObj?.username || '').toLowerCase();

  if (typeof SUPABASE_KEY === 'undefined' || SUPABASE_KEY.includes('ВСТАВЬ_СЮДА')) {
    document.getElementById('news-list').innerHTML = '<div class="crt-box card">Вставьте ключ SUPABASE_KEY в файл config.js.</div>';
    return;
  }

  if (currentUserId || currentUsername) {
    const checks = [];
    if (currentUserId) checks.push(sbFetch(`banned_users?select=telegram_id&telegram_id=eq.${currentUserId}`));
    if (currentUsername) checks.push(sbFetch(`banned_usernames?select=username&username=eq.${encodeURIComponent(currentUsername)}`));
    const results = await Promise.all(checks);
    if (results.some(r => r.data && r.data.length > 0)) { await showBanScreen(); return; }

    if (currentUserId) {
      sbFetch('app_users', {
        method: 'POST', headers: { 'Prefer': 'resolution=merge-duplicates' },
        body: JSON.stringify({ telegram_id: currentUserId, username: currentUserObj.username || '', first_name: currentUserObj.first_name || 'Игрок', last_seen: new Date().toISOString() })
      });
      document.getElementById('admin-badge').textContent = 'ГОСТЬ // ID:' + currentUserId;
      const { data } = await sbFetch('rpc/is_admin_user', { method: 'POST', body: JSON.stringify({ check_id: currentUserId }) });
      if (data === true) {
        isAdmin = true;
        document.getElementById('admin-badge').textContent = 'ADMIN // ЗАЩИЩЕНО [ПИН]';
        document.getElementById('admin-badge').style.opacity = '1';
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'inline-block');
      }
    }
  } else {
    await showBanScreen();
    return;
  }

  await Promise.all([loadNews(), loadGames(), loadRoadmap(), loadCommands()]);
}

function renderStatusBadge(item) {
  if (!isAdmin) return '';
  if (item.is_draft) return '<div class="badge-draft">[ЧЕРНОВИК // СКРЫТО ОТ ИГРОКОВ]</div>';
  if (item.publish_at && new Date(item.publish_at) > new Date()) {
    const str = new Date(item.publish_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return `<div class="badge-draft">[ПЛАН: ${str} // ОЖИДАЕТ ВЫХОДА]</div>`;
  }
  return '';
}

async function loadNews() {
  const { data, error } = await sbFetch('news?select=*&order=created_at.desc');
  const container = document.getElementById('news-list');
  if (error) { container.innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.news = data || [];
  if (!cache.news.length) { container.innerHTML = '<div class="crt-box card">Записей пока нет.</div>'; return; }
  container.innerHTML = cache.news.map(item => {
    const d = item.publish_at ? new Date(item.publish_at) : new Date(item.created_at);
    return `<div class="crt-box card" style="margin-bottom:10px" onclick="openNews(${item.id})">${renderStatusBadge(item)}<div class="card-meta"><span>[${escapeHtml(item.tag)}]</span><span>${d.toLocaleDateString('ru-RU')}</span></div><div class="card-title glow-text">${escapeHtml(item.title)}</div><div class="card-desc">${escapeHtml(item.summary)}</div>${isAdmin ? `<div class="admin-actions" onclick="event.stopPropagation()"><button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('news', ${item.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('news', ${item.id})">УДАЛИТЬ</button></div>` : ''}</div>`;
  }).join('');
}

async function loadGames() {
  const { data, error } = await sbFetch('games?select=*&order=created_at.desc');
  const container = document.getElementById('games-list');
  if (error) { container.innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.games = data || [];
  if (!cache.games.length) { container.innerHTML = '<div class="crt-box card">Список игр пуст.</div>'; return; }
  container.innerHTML = cache.games.map(g => `<div class="crt-box card" style="margin-bottom:10px">${renderStatusBadge(g)}${g.image_url ? `<img src="${g.image_url}" class="game-cover" alt="cover" />` : ''}<div class="card-meta"><span>СТАТУС: ${escapeHtml(g.status)}</span></div><div class="card-title glow-text">${escapeHtml(g.title)}</div><div class="card-desc">${escapeHtml(g.description)}</div><div class="admin-actions">${g.url ? `<button class="crt-btn btn-small" style="margin:0" onclick="openGameLink('${escapeHtml(g.url)}')">ОТКРЫТЬ ПРОЕКТ</button>` : ''}${isAdmin ? `<button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('games', ${g.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('games', ${g.id})">УДАЛИТЬ</button>` : ''}</div></div>`).join('');
}

async function loadRoadmap() {
  const { data, error } = await sbFetch('roadmap?select=*&order=sort_order.asc');
  const container = document.getElementById('roadmap-list');
  if (error) { container.innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.roadmap = data || [];
  if (!cache.roadmap.length) { container.innerHTML = '<div class="crt-box card">Маршрут пока не задан.</div>'; return; }
  container.innerHTML = cache.roadmap.map(r => `<div class="roadmap-item ${r.is_released ? 'released' : ''}" style="margin-bottom:12px"><div class="crt-box card">${renderStatusBadge(r)}<div class="card-meta"><span>${escapeHtml(r.phase)}</span><span>${r.is_released ? '[ВЫШЕЛ]' : '[В ПЛАНАХ]'}</span></div><div class="card-title glow-text">${escapeHtml(r.title)}</div><div class="card-desc">${escapeHtml(r.description)}</div>${isAdmin ? `<div class="admin-actions"><button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('roadmap', ${r.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('roadmap', ${r.id})">УДАЛИТЬ</button></div>` : ''}</div></div>`).join('');
}

async function loadCommands() {
  const { data } = await sbFetch('terminal_commands?select=*');
  cache.commands = data || [];
}

function openCommandsManager() {
  playClick(650);
  const container = document.getElementById('commands-list-container');
  container.innerHTML = cache.commands.length ? cache.commands.map(c => `<div class="crt-box card"><div class="card-title glow-text" style="font-size:14px;">&gt; ${escapeHtml(c.keyword)}</div><div class="card-desc">${escapeHtml(c.response)}</div><div class="admin-actions"><button class="crt-btn btn-small" style="margin:0" onclick="closeModals(); openAdminModal('commands', ${c.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('terminal_commands', ${c.id}, true)">УДАЛИТЬ</button></div></div>`).join('') : '<div class="card-desc">Команд пока нет.</div>';
  document.getElementById('commands-modal').classList.add('open');
}

document.getElementById('terminal-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleTerminalSubmit(); });

function appendLog(text, isUser = false) {
  const log = document.getElementById('terminal-log');
  const div = document.createElement('div');
  div.className = isUser ? 'log-user' : 'log-bot';
  div.textContent = isUser ? `> ${text}` : text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function handleTerminalSubmit() {
  const input = document.getElementById('terminal-input');
  const raw = input.value.trim();
  if (!raw) return;
  playClick(720, 0.045); appendLog(raw, true); input.value = '';
  const q = raw.toLowerCase();

  if (q === 'помощь' || q === 'help' || q === '?') { appendLog('ДОСТУПНЫЕ КОМАНДЫ:\n- СТАТУС — состояние систем\n- ОЧИСТИТЬ — очистить экран\n- Введите название игры или ключевое слово.'); return; }
  if (q === 'очистить' || q === 'clear') { document.getElementById('terminal-log').innerHTML = ''; return; }
  if (q === 'статус' || q === 'status') { appendLog(`НОВОСТЕЙ: ${cache.news.length}\nИГР: ${cache.games.length}\nЭТАПОВ ДОРОГИ: ${cache.roadmap.length}\nСИСТЕМА: АКТИВНА.`); return; }

  const exactCmd = cache.commands.find(c => q.includes(c.keyword.toLowerCase()));
  if (exactCmd) { appendLog(exactCmd.response); return; }

  const words = q.split(/\s+/).filter(w => w.length > 2);
  for (const word of words) {
    const g = cache.games.find(x => !x.is_draft && (x.title.toLowerCase().includes(word) || x.description.toLowerCase().includes(word)));
    if (g) { appendLog(`[ПРОЕКТ: ${g.title.toUpperCase()}]\nСтатус: ${g.status}\n${g.description}`); return; }
    const r = cache.roadmap.find(x => !x.is_draft && (x.title.toLowerCase().includes(word) || x.description.toLowerCase().includes(word)));
    if (r) { appendLog(`[ДОРОГА // ${r.phase.toUpperCase()}]\n${r.title}: ${r.description}`); return; }
    const n = cache.news.find(x => !x.is_draft && (x.title.toLowerCase().includes(word) || x.content.toLowerCase().includes(word)));
    if (n) { appendLog(`[НОВОСТЬ]\n${n.title}: ${n.summary}`); return; }
  }
  appendLog('ЗАПРОС ОБРАБОТАН: Совпадений не найдено. Введите ПОМОЩЬ.');
}

function openNews(id) {
  playClick(600);
  const item = cache.news.find(n => n.id === id);
  if (!item) return;
  const d = item.publish_at ? new Date(item.publish_at) : new Date(item.created_at);
  document.getElementById('read-meta').textContent = `[${item.tag}] // ${d.toLocaleDateString('ru-RU')}`;
  document.getElementById('read-title').textContent = item.title;
  document.getElementById('read-body').textContent = item.content;
  document.getElementById('read-modal').classList.add('open');
}

function showHelpModal() {
  playClick(600);
  document.getElementById('read-meta').textContent = '// СПРАВКА';
  document.getElementById('read-title').textContent = 'KEEPER’S BOT';
  document.getElementById('read-body').textContent = 'Терминал студии Keeper Entertainment.\n\n• НОВОСТИ — статьи и патчи.\n• ИГРЫ — проекты студии.\n• ДОРОГА — хронология и планы.\n• ПАНЕЛЬ — консоль для вопросов и секретных ключей.';
  document.getElementById('read-modal').classList.add('open');
}

function openGameLink(url) {
  playClick(750);
  if (tg && url.includes('t.me')) tg.openTelegramLink(url);
  else if (tg) tg.openLink(url);
  else window.open(url, '_blank');
}

function buildScheduleHtml() {
  return `<div class="form-field"><label>РЕЖИМ ПУБЛИКАЦИИ</label><select id="f-pub-mode" onchange="toggleScheduleInput()"><option value="now">Опубликовать сразу</option><option value="draft">Сохранить в черновик</option><option value="schedule">Запланировать на дату и время</option></select></div><div class="form-field" id="f-schedule-wrap" style="display:none;"><label>ДАТА И ВРЕМЯ ВЫХОДА</label><input type="datetime-local" id="f-publish-at"></div>`;
}

function toggleScheduleInput() {
  const wrap = document.getElementById('f-schedule-wrap');
  if (wrap) wrap.style.display = document.getElementById('f-pub-mode')?.value === 'schedule' ? 'flex' : 'none';
}

function toLocalDatetimeValue(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date(Date.now() + 3600000);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function applyScheduleFields(item) {
  const modeSel = document.getElementById('f-pub-mode'), dtInput = document.getElementById('f-publish-at');
  if (!modeSel || !dtInput) return;
  if (item && item.is_draft) { modeSel.value = 'draft'; dtInput.value = toLocalDatetimeValue(null); }
  else if (item && item.publish_at && new Date(item.publish_at) > new Date()) { modeSel.value = 'schedule'; dtInput.value = toLocalDatetimeValue(item.publish_at); }
  else { modeSel.value = 'now'; dtInput.value = toLocalDatetimeValue(null); }
  toggleScheduleInput();
}

function getSchedulePayload() {
  const mode = document.getElementById('f-pub-mode').value;
  if (mode === 'draft') return { is_draft: true, publish_at: null };
  if (mode === 'schedule') {
    const rawDt = document.getElementById('f-publish-at').value;
    return { is_draft: false, publish_at: rawDt ? new Date(rawDt).toISOString() : new Date().toISOString() };
  }
  return { is_draft: false, publish_at: new Date().toISOString() };
}

function openAdminModal(type, id = null) {
  playClick(680);
  requirePin(() => {
    currentAdminType = type; editingId = id; selectedImageBase64 = '';
    const fields = document.getElementById('admin-form-fields'), title = document.getElementById('admin-modal-title'), isEdit = id !== null;

    if (type === 'news') {
      const item = isEdit ? cache.news.find(n => n.id === id) : null;
      title.textContent = isEdit ? 'ИЗМЕНИТЬ СТАТЬЮ' : 'НОВАЯ СТАТЬЯ';
      fields.innerHTML = `<div class="form-field"><label>ТЕГ</label><input id="f-tag"></div><div class="form-field"><label>ЗАГОЛОВОК</label><input id="f-title"></div><div class="form-field"><label>КРАТКОЕ ОПИСАНИЕ</label><input id="f-summary"></div><div class="form-field"><label>ПОЛНЫЙ ТЕКСТ</label><textarea id="f-content"></textarea></div>${buildScheduleHtml()}`;
      document.getElementById('f-tag').value = item ? item.tag : 'РЕЛИЗ';
      document.getElementById('f-title').value = item ? item.title : '';
      document.getElementById('f-summary').value = item ? item.summary : '';
      document.getElementById('f-content').value = item ? item.content : '';
      applyScheduleFields(item);
    } else if (type === 'games') {
      const item = isEdit ? cache.games.find(g => g.id === id) : null;
      selectedImageBase64 = item?.image_url || '';
      title.textContent = isEdit ? 'ИЗМЕНИТЬ ИГРУ' : 'ДОБАВИТЬ ИГРУ';
      fields.innerHTML = `<div class="form-field"><label>ОБЛОЖКА ИГРЫ</label><input type="file" id="f-image" accept="image/*" onchange="handleImagePick(this)"><img id="f-img-preview" class="game-cover" style="display:${selectedImageBase64 ? 'block' : 'none'}; margin-top:6px;" src="${selectedImageBase64}" alt="preview" />${selectedImageBase64 ? `<button type="button" class="crt-btn btn-small btn-danger" style="margin:4px 0 0;" onclick="clearGameImage()">УБРАТЬ ОБЛОЖКУ</button>` : ''}</div><div class="form-field"><label>НАЗВАНИЕ</label><input id="f-title"></div><div class="form-field"><label>СТАТУС</label><input id="f-status"></div><div class="form-field"><label>ОПИСАНИЕ</label><textarea id="f-desc"></textarea></div><div class="form-field"><label>ССЫЛКА</label><input id="f-url"></div>${buildScheduleHtml()}`;
      document.getElementById('f-title').value = item ? item.title : '';
      document.getElementById('f-status').value = item ? item.status : 'ДОСТУПНА';
      document.getElementById('f-desc').value = item ? item.description : '';
      document.getElementById('f-url').value = item ? (item.url || '') : '';
      applyScheduleFields(item);
    } else if (type === 'roadmap') {
      const item = isEdit ? cache.roadmap.find(r => r.id === id) : null;
      title.textContent = isEdit ? 'ИЗМЕНИТЬ ЭТАП' : 'ЭТАП ДОРОГИ';
      fields.innerHTML = `<div class="form-field"><label>ЭТАП / ДАТА</label><input id="f-phase"></div><div class="form-field"><label>НАЗВАНИЕ</label><input id="f-title"></div><div class="form-field"><label>ОПИСАНИЕ</label><textarea id="f-desc"></textarea></div><div class="form-field"><label>СТАТУС</label><select id="f-released"><option value="false">В планах</option><option value="true">Уже вышел</option></select></div><div class="form-field"><label>ПОРЯДОК</label><input id="f-order" type="number"></div>${buildScheduleHtml()}`;
      document.getElementById('f-phase').value = item ? item.phase : '';
      document.getElementById('f-title').value = item ? item.title : '';
      document.getElementById('f-desc').value = item ? item.description : '';
      document.getElementById('f-released').value = item ? String(item.is_released) : 'false';
      document.getElementById('f-order').value = item ? item.sort_order : 1;
      applyScheduleFields(item);
    } else if (type === 'commands') {
      const item = isEdit ? cache.commands.find(c => c.id === id) : null;
      title.textContent = isEdit ? 'ИЗМЕНИТЬ КОМАНДУ' : 'ОТВЕТ ДЛЯ ПАНЕЛИ';
      fields.innerHTML = `<div class="form-field"><label>КЛЮЧЕВОЕ СЛОВО</label><input id="f-keyword"></div><div class="form-field"><label>ОТВЕТ ТЕРМИНАЛА</label><textarea id="f-response"></textarea></div>`;
      document.getElementById('f-keyword').value = item ? item.keyword : '';
      document.getElementById('f-response').value = item ? item.response : '';
    }
    document.getElementById('admin-modal').classList.add('open');
  });
}

async function submitAdminForm() {
  playClick(820, 0.06);
  const saveBtn = document.getElementById('admin-save-btn');
  saveBtn.textContent = 'СОХРАНЕНИЕ...'; saveBtn.disabled = true;

  const table = currentAdminType === 'commands' ? 'terminal_commands' : currentAdminType;
  let payload = {};

  if (currentAdminType === 'news') {
    payload = { tag: document.getElementById('f-tag').value.trim(), title: document.getElementById('f-title').value.trim(), summary: document.getElementById('f-summary').value.trim(), content: document.getElementById('f-content').value.trim(), ...getSchedulePayload() };
  } else if (currentAdminType === 'games') {
    payload = { title: document.getElementById('f-title').value.trim(), status: document.getElementById('f-status').value.trim(), description: document.getElementById('f-desc').value.trim(), url: document.getElementById('f-url').value.trim(), image_url: selectedImageBase64 || null, ...getSchedulePayload() };
  } else if (currentAdminType === 'roadmap') {
    payload = { phase: document.getElementById('f-phase').value.trim(), title: document.getElementById('f-title').value.trim(), description: document.getElementById('f-desc').value.trim(), is_released: document.getElementById('f-released').value === 'true', sort_order: Number(document.getElementById('f-order').value) || 0, ...getSchedulePayload() };
  } else if (currentAdminType === 'commands') {
    payload = { keyword: document.getElementById('f-keyword').value.trim(), response: document.getElementById('f-response').value.trim() };
  }

  const isEdit = editingId !== null;
  const { error } = await sbFetch(isEdit ? `${table}?id=eq.${editingId}` : table, { method: isEdit ? 'PATCH' : 'POST', body: JSON.stringify(payload) });

  saveBtn.textContent = 'СОХРАНИТЬ В БАЗУ'; saveBtn.disabled = false;

  if (error) {
    adminPin = ''; sessionStorage.removeItem('keeper_admin_pin');
    alert('ДОСТУП ОТКЛОНЁН: Неверный ПИН-код или нет прав.');
  } else {
    editingId = null; closeModals();
    if (currentAdminType === 'news') await loadNews();
    if (currentAdminType === 'games') await loadGames();
    if (currentAdminType === 'roadmap') await loadRoadmap();
    if (currentAdminType === 'commands') await loadCommands();
  }
}

function deleteItem(table, id, reopenCommands = false) {
  requirePin(async () => {
    if (!confirm('Удалить запись?')) return;
    playClick(400, 0.06);
    const { error } = await sbFetch(`${table}?id=eq.${id}`, { method: 'DELETE' });
    if (error) { adminPin = ''; sessionStorage.removeItem('keeper_admin_pin'); alert('ДОСТУП ОТКЛОНЁН.'); }
    else {
      if (table === 'news') await loadNews();
      if (table === 'games') await loadGames();
      if (table === 'roadmap') await loadRoadmap();
      if (table === 'terminal_commands') { await loadCommands(); if (reopenCommands) openCommandsManager(); }
    }
  });
}

initApp();
