let reactionsList = [];
let typingTimer = null;
let studioInfo = {
  title: 'KEEPER ENTERTAINMENT',
  desc: 'Независимая игровая студия. Создаём атмосферные миры и интерактивные истории.\n\n• НОВОСТИ — статьи и патчи.\n• ИГРЫ — проекты студии.\n• ДОРОГА — хронология и планы.\n• ПАНЕЛЬ — нейро-консоль студии.',
  links: ''
};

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
      sbFetch('rpc/log_user_visit', {
        method: 'POST',
        body: JSON.stringify({
          p_id: currentUserId,
          p_username: currentUserObj.username || '',
          p_first_name: currentUserObj.first_name || 'Игрок'
        })
      });
      document.getElementById('admin-badge').textContent = 'GUEST // ID:' + currentUserId;
      const { data } = await sbFetch('rpc/is_admin_user', { method: 'POST', body: JSON.stringify({ check_id: currentUserId }) });
      if (data === true) {
        isAdmin = true;
        document.getElementById('admin-badge').textContent = 'ADMIN // PIN-LOCKED';
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'inline-block');
      }
    }
  } else {
    await showBanScreen();
    return;
  }

  await Promise.all([loadReactions(), loadStudioInfo()]);
  await Promise.all([loadNews(), loadGames(), loadRoadmap(), loadCommands()]);
  updateHudStats();
}

function updateHudStats() {
  const now = Date.now();
  const pubGames = cache.games.filter(x => !x.is_draft && (!x.publish_at || new Date(x.publish_at).getTime() <= now)).length;
  const pubNews = cache.news.filter(x => !x.is_draft && (!x.publish_at || new Date(x.publish_at).getTime() <= now)).length;
  const el = document.getElementById('hud-stats');
  if (el) el.textContent = `ПРОЕКТОВ: ${pubGames} // ЗАПИСЕЙ: ${pubNews}`;
}

async function loadStudioInfo() {
  const { data } = await sbFetch('app_settings?select=value&key=eq.studio_info');
  if (data && data[0]?.value) {
    try { studioInfo = { ...studioInfo, ...JSON.parse(data[0].value) }; } catch (e) {}
  }
}

async function loadReactions() {
  const { data } = await sbFetch('item_reactions?select=item_type,item_id,user_id');
  reactionsList = data || [];
}

function renderReactionBtn(type, id, label) {
  const count = reactionsList.filter(r => r.item_type === type && r.item_id === id).length;
  const voted = currentUserId && reactionsList.some(r => r.item_type === type && r.item_id === id && r.user_id === currentUserId);
  return `<button class="crt-btn btn-small react-btn ${voted ? 'voted' : ''}" style="margin:0" onclick="event.stopPropagation(); toggleReaction('${type}', ${id})">[${label} // ${count}]</button>`;
}

async function toggleReaction(type, id) {
  if (!currentUserId) return;
  playClick(740, 0.04);
  const idx = reactionsList.findIndex(r => r.item_type === type && r.item_id === id && r.user_id === currentUserId);
  if (idx >= 0) {
    reactionsList.splice(idx, 1);
    if (type === 'news') renderNewsList(); else renderGamesList();
    await sbFetch(`item_reactions?item_type=eq.${type}&item_id=eq.${id}&user_id=eq.${currentUserId}`, { method: 'DELETE' });
  } else {
    reactionsList.push({ item_type: type, item_id: id, user_id: currentUserId });
    if (type === 'news') renderNewsList(); else renderGamesList();
    await sbFetch('item_reactions', { method: 'POST', body: JSON.stringify({ item_type: type, item_id: id, user_id: currentUserId }) });
  }
}

function isFreshItem(item) {
  if (item.is_draft) return false;
  const dt = new Date(item.publish_at || item.created_at).getTime();
  return dt <= Date.now() && (Date.now() - dt) < 48 * 3600 * 1000;
}

function renderStatusBadge(item) {
  if (!isAdmin) return '';
  if (item.is_draft) return '<div class="badge-draft">[ЧЕРНОВИК // СКРЫТО]</div>';
  if (item.publish_at && new Date(item.publish_at) > new Date()) {
    const str = new Date(item.publish_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return `<div class="badge-draft">[ПЛАН: ${str}]</div>`;
  }
  return '';
}

async function loadNews() {
  const { data, error } = await sbFetch('news?select=*&order=created_at.desc');
  if (error) { document.getElementById('news-list').innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.news = data || [];
  renderNewsList();
  updateHudStats();
}

function renderNewsList() {
  const container = document.getElementById('news-list');
  if (!cache.news.length) { container.innerHTML = '<div class="crt-box card">Записей пока нет.</div>'; return; }
  container.innerHTML = cache.news.map(item => {
    const d = item.publish_at ? new Date(item.publish_at) : new Date(item.created_at);
    const mins = Math.max(1, Math.ceil((item.content || '').length / 600));
    const newBadge = isFreshItem(item) ? '<span class="badge-new">NEW</span>' : '';
    return `<div class="crt-box card" style="margin-bottom:12px" onclick="openNews(${item.id})">${renderStatusBadge(item)}<div class="card-meta"><span>${newBadge}<span class="tag-pill">${escapeHtml(item.tag)}</span></span><span>~${mins} МИН • 👁 ${item.views || 0} • ${d.toLocaleDateString('ru-RU')}</span></div><div class="card-title glow-text">${escapeHtml(item.title)}</div><div class="card-desc">${escapeHtml(item.summary)}</div><div class="admin-actions" onclick="event.stopPropagation()">${renderReactionBtn('news', item.id, 'ПОДДЕРЖАТЬ')}${isAdmin ? `<button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('news', ${item.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('news', ${item.id})">УДАЛИТЬ</button>` : ''}</div></div>`;
  }).join('');
}

async function loadGames() {
  const { data, error } = await sbFetch('games?select=*&order=created_at.desc');
  if (error) { document.getElementById('games-list').innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.games = data || [];
  renderGamesList();
  updateHudStats();
}

function renderGamesList() {
  const container = document.getElementById('games-list');
  if (!cache.games.length) { container.innerHTML = '<div class="crt-box card">Список игр пуст.</div>'; return; }
  container.innerHTML = cache.games.map(g => {
    const newBadge = isFreshItem(g) ? '<span class="badge-new">NEW</span>' : '';
    return `<div class="crt-box card" style="margin-bottom:12px">${renderStatusBadge(g)}${g.image_url ? `<img src="${g.image_url}" class="game-cover" alt="cover" />` : ''}<div class="card-meta"><span>${newBadge}<span class="tag-pill">${escapeHtml(g.status)}</span></span></div><div class="card-title glow-text">${escapeHtml(g.title)}</div><div class="card-desc">${escapeHtml(g.description)}</div><div class="admin-actions">${renderReactionBtn('games', g.id, 'ОГОНЬ')}${g.url ? `<button class="crt-btn btn-small" style="margin:0" onclick="openGameLink('${escapeHtml(g.url)}')">ЗАПУСТИТЬ</button>` : ''}${isAdmin ? `<button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('games', ${g.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('games', ${g.id})">УДАЛИТЬ</button>` : ''}</div></div>`;
  }).join('');
}

async function loadRoadmap() {
  const { data, error } = await sbFetch('roadmap?select=*&order=sort_order.desc,id.desc');
  const container = document.getElementById('roadmap-list');
  if (error) { container.innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.roadmap = data || [];
  if (!cache.roadmap.length) { container.innerHTML = '<div class="crt-box card">Маршрут пока не задан.</div>'; return; }
  container.innerHTML = cache.roadmap.map(r => `
    <div class="roadmap-item ${r.is_released ? 'released' : ''}" style="margin-bottom:14px">
      <div class="crt-box card" style="cursor:pointer;" onclick="toggleRoadmapDesc(${r.id})">
        ${renderStatusBadge(r)}
        <div class="card-meta">
          <span class="tag-pill">${escapeHtml(r.phase)}</span>
          <span>${r.is_released ? '[ВЫШЕЛ]' : '[В ПЛАНАХ]'} <span id="rm-arrow-${r.id}">▼</span></span>
        </div>
        <div class="card-title glow-text" style="margin-bottom:0;">${escapeHtml(r.title)}</div>
        <div id="rm-desc-${r.id}" class="card-desc" style="display:none; margin-top:10px; padding-top:10px; border-top:1px dashed var(--green-dim);">${escapeHtml(r.description)}</div>
        ${isAdmin ? `
          <div class="admin-actions" onclick="event.stopPropagation()">
            <button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('roadmap', ${r.id})">ИЗМЕНИТЬ</button>
            <button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('roadmap', ${r.id})">УДАЛИТЬ</button>
          </div>` : ''}
      </div>
    </div>`).join('');
}

function toggleRoadmapDesc(id) {
  playClick(640, 0.03);
  const desc = document.getElementById('rm-desc-' + id);
  const arrow = document.getElementById('rm-arrow-' + id);
  if (!desc) return;
  const isOpen = desc.style.display === 'block';
  desc.style.display = isOpen ? 'none' : 'block';
  if (arrow) arrow.textContent = isOpen ? '▼' : '▲';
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
