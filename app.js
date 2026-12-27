let reactionsList = [];
let typingTimer = null;
let typingDelayTimer = null;
let activeNewsTag = 'ALL';
let readHistory = { news: [], roadmap: [] };
let studioInfo = {
  title: 'KEEPER ENTERTAINMENT',
  desc: 'Независимая игровая студия. Создаём атмосферные миры и интерактивные истории.\n\n• НОВОСТИ — статьи и патчи.\n• ИГРЫ — проекты студии.\n• ДОРОГА — хронология и планы.\n• ПАНЕЛЬ — нейро-консоль студии.\n• ПОДДЕРЖКА — связь с разработчиками.',
  links: ''
};

try {
  const savedRead = JSON.parse(localStorage.getItem('keepers_bot_read_v1'));
  if (savedRead) readHistory = { news: savedRead.news || [], roadmap: savedRead.roadmap || [] };
} catch (e) {}

function markAsRead(type, id) {
  if (!readHistory[type]) readHistory[type] = [];
  if (!readHistory[type].includes(id)) {
    readHistory[type].push(id);
    try { localStorage.setItem('keepers_bot_read_v1', JSON.stringify(readHistory)); } catch (e) {}
  }
}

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
  renderSupportSection();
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

function parseStudioLinks() {
  return (studioInfo.links || '').split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const parts = line.split('|');
    if (parts.length >= 2) return { label: parts[0].trim(), url: parts.slice(1).join('|').trim() };
    return null;
  }).filter(Boolean);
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
  renderNewsFilters();
  renderNewsList();
  updateHudStats();
}

function renderNewsFilters() {
  const bar = document.getElementById('news-filters');
  if (!bar) return;
  const tags = Array.from(new Set(cache.news.map(n => (n.tag || '').trim()).filter(Boolean)));
  if (tags.length <= 1) {
    bar.style.display = 'none';
    activeNewsTag = 'ALL';
    return;
  }
  if (activeNewsTag !== 'ALL' && !tags.includes(activeNewsTag)) activeNewsTag = 'ALL';
  bar.style.display = 'flex';
  bar.innerHTML = [
    `<button class="filter-chip ${activeNewsTag === 'ALL' ? 'active' : ''}" onclick="setNewsFilter('ALL')">[ВСЕ // ${cache.news.length}]</button>`,
    ...tags.map(t => `<button class="filter-chip ${activeNewsTag === t ? 'active' : ''}" onclick="setNewsFilter('${escapeHtml(t)}')">[${escapeHtml(t)}]</button>`)
  ].join('');
}

function setNewsFilter(tag) {
  playClick(680, 0.03);
  activeNewsTag = tag;
  renderNewsFilters();
  renderNewsList();
}

function renderNewsList() {
  const container = document.getElementById('news-list');
  const filtered = activeNewsTag === 'ALL' ? cache.news : cache.news.filter(n => (n.tag || '').trim() === activeNewsTag);
  if (!filtered.length) { container.innerHTML = '<div class="crt-box card">Записей пока нет.</div>'; return; }
  container.innerHTML = filtered.map(item => {
    const d = item.publish_at ? new Date(item.publish_at) : new Date(item.created_at);
    const hasDetails = Boolean((item.content || '').trim());
    const mins = Math.max(1, Math.ceil((item.content || item.summary || '').length / 600));
    const isFresh = isFreshItem(item);
    const isUnread = hasDetails && !readHistory.news.includes(item.id);
    const badge = isFresh ? '<span class="badge-new">NEW</span>' : (isUnread ? '<span class="badge-unread">НЕ ПРОЧИТАНО</span>' : '');
    return `<div class="crt-box card" style="margin-bottom:12px; ${hasDetails ? 'cursor:pointer;' : ''}" ${hasDetails ? `onclick="openNews(${item.id})"` : ''}>${renderStatusBadge(item)}<div class="card-meta"><span>${badge}<span class="tag-pill">${escapeHtml(item.tag)}</span></span><span>~${mins} МИН • 👁 ${item.views || 0} • ${d.toLocaleDateString('ru-RU')}</span></div><div class="card-title glow-text">${escapeHtml(item.title)}</div><div class="card-desc">${escapeHtml(item.summary)}</div>${hasDetails ? '<div style="font-size:10.5px; opacity:0.75; margin-top:8px;">[ПОДРОБНЕЕ ▸]</div>' : ''}<div class="admin-actions" onclick="event.stopPropagation()">${renderReactionBtn('news', item.id, 'ПОДДЕРЖАТЬ')}${isAdmin ? `<button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('news', ${item.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('news', ${item.id})">УДАЛИТЬ</button>` : ''}</div></div>`;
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
    const hasDetails = Boolean((g.description || '').trim());
    return `<div class="crt-box card" style="margin-bottom:12px; ${hasDetails ? 'cursor:pointer;' : ''}" ${hasDetails ? `onclick="openGame(${g.id})"` : ''}>${renderStatusBadge(g)}${g.image_url ? `<img src="${g.image_url}" class="game-cover" alt="cover" />` : ''}<div class="card-meta"><span>${newBadge}<span class="tag-pill">${escapeHtml(g.status)}</span></span></div><div class="card-title glow-text" style="margin-bottom:0;">${escapeHtml(g.title)}</div>${hasDetails ? '<div style="font-size:10.5px; opacity:0.75; margin-top:8px;">[ПОДРОБНЕЕ ▸]</div>' : ''}<div class="admin-actions" onclick="event.stopPropagation()">${renderReactionBtn('games', g.id, 'ОГОНЬ')}${g.url ? `<button class="crt-btn btn-small" style="margin:0" onclick="openGameLink('${escapeHtml(g.url)}')">ЗАПУСТИТЬ</button>` : ''}${isAdmin ? `<button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('games', ${g.id})">ИЗМЕНИТЬ</button><button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('games', ${g.id})">УДАЛИТЬ</button>` : ''}</div></div>`;
  }).join('');
}

function openGame(id) {
  const item = cache.games.find(g => g.id === id);
  if (!item || !(item.description || '').trim()) return;
  playClick(600);
  document.getElementById('read-meta').textContent = `[${item.status}] // ПРОЕКТ СТУДИИ`;
  document.getElementById('read-title').textContent = item.title;
  document.getElementById('read-body').textContent = item.description;

  const linksBox = document.getElementById('read-links');
  if (item.url) {
    linksBox.innerHTML = `<button class="crt-btn btn-small" style="margin:0; width:100%;" onclick="openGameLink('${escapeHtml(item.url)}')">ЗАПУСТИТЬ ПРОЕКТ</button>`;
    linksBox.style.display = 'flex';
  } else {
    linksBox.style.display = 'none';
  }

  document.getElementById('edit-studio-btn').style.display = 'none';
  document.getElementById('read-modal').classList.add('open');
}

async function loadRoadmap() {
  const { data, error } = await sbFetch('roadmap?select=*&order=sort_order.desc,id.desc');
  const container = document.getElementById('roadmap-list');
  if (error) { container.innerHTML = `<div class="crt-box card">Ошибка: ${escapeHtml(error)}</div>`; return; }
  cache.roadmap = data || [];
  if (!cache.roadmap.length) { container.innerHTML = '<div class="crt-box card">Маршрут пока не задан.</div>'; return; }
  container.innerHTML = cache.roadmap.map(r => {
    const hasDetails = Boolean((r.description || '').trim());
    const isUnread = hasDetails && !readHistory.roadmap.includes(r.id);
    return `
    <div class="roadmap-item ${r.is_released ? 'released' : ''}" style="margin-bottom:14px">
      <div class="crt-box card" style="${hasDetails ? 'cursor:pointer;' : ''}" ${hasDetails ? `onclick="openRoadmap(${r.id})"` : ''}>
        ${renderStatusBadge(r)}
        <div class="card-meta">
          <span>${isUnread ? '<span class="badge-unread">НОВОЕ</span>' : ''}<span class="tag-pill">${escapeHtml(r.phase)}</span></span>
          <span>${r.is_released ? '[ВЫШЕЛ]' : '[В ПЛАНАХ]'}</span>
        </div>
        <div class="card-title glow-text" style="margin-bottom:0;">${escapeHtml(r.title)}</div>
        ${hasDetails ? '<div style="font-size:10.5px; opacity:0.75; margin-top:8px;">[ПОДРОБНЕЕ ▸]</div>' : ''}
        ${isAdmin ? `
          <div class="admin-actions" onclick="event.stopPropagation()">
            <button class="crt-btn btn-small" style="margin:0" onclick="openAdminModal('roadmap', ${r.id})">ИЗМЕНИТЬ</button>
            <button class="crt-btn btn-small btn-danger" style="margin:0" onclick="deleteItem('roadmap', ${r.id})">УДАЛИТЬ</button>
          </div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function openRoadmap(id) {
  const item = cache.roadmap.find(r => r.id === id);
  if (!item || !(item.description || '').trim()) return;
  playClick(600);
  markAsRead('roadmap', id);
  loadRoadmap();
  const statusText = item.is_released ? 'ВЫШЕЛ' : 'В ПЛАНАХ';
  document.getElementById('read-meta').textContent = `[${item.phase}] // ${statusText}`;
  document.getElementById('read-title').textContent = item.title;
  document.getElementById('read-body').textContent = item.description;
  document.getElementById('read-links').style.display = 'none';
  document.getElementById('edit-studio-btn').style.display = 'none';
  document.getElementById('read-modal').classList.add('open');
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
/* === РАЗДЕЛ ПОДДЕРЖКИ (ОТПРАВКА, ОТВЕТЫ И ПОЛНОЕ УДАЛЕНИЕ) === */
document.querySelector('.nav-btn[data-tab="support"]')?.addEventListener('click', () => {
  renderMyTickets();
});

function renderSupportSection() {
  const linksBox = document.getElementById('support-links-box');
  const linksList = document.getElementById('support-links-list');
  const parsed = parseStudioLinks();
  if (linksBox && linksList) {
    if (parsed.length > 0) {
      linksList.innerHTML = parsed.map(l => `<button class="crt-btn btn-small" style="margin:0; width:100%;" onclick="openGameLink('${escapeHtml(l.url)}')">${escapeHtml(l.label)}</button>`).join('');
      linksBox.style.display = 'block';
    } else {
      linksBox.style.display = 'none';
    }
  }
  renderMyTickets();
}

async function renderMyTickets() {
  const wrap = document.getElementById('my-tickets-wrap');
  const list = document.getElementById('my-tickets-list');
  if (!wrap || !list) return;

  if (!currentUserId) {
    wrap.style.display = 'none';
    return;
  }

  const { data } = await sbFetch(`support_tickets?select=*&user_id=eq.${currentUserId}&order=created_at.desc`);
  if (!data || !data.length) {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'block';
  list.innerHTML = data.map(t => {
    const d = new Date(t.created_at).toLocaleDateString('ru-RU');
    const replyBlock = t.admin_reply
      ? `<div style="margin-top:10px; padding-top:8px; border-top:1px dashed var(--green-mid); font-size:12px;">
           <span class="tag-pill">ОТВЕТ СТУДИИ</span>
           <div style="margin-top:6px; white-space:pre-wrap;">${escapeHtml(t.admin_reply)}</div>
         </div>`
      : `<div style="margin-top:8px; font-size:10px; opacity:0.65;">[ОЖИДАЕТ ОТВЕТА]</div>`;
    return `
      <div class="crt-box card" style="padding:12px;">
        <div class="card-meta"><span class="tag-pill">${escapeHtml(t.category)}</span><span>${d}</span></div>
        <div class="card-desc" style="font-size:12.5px;">${escapeHtml(t.message)}</div>
        ${replyBlock}
        <div class="admin-actions">
          <button class="crt-btn btn-small btn-danger" style="margin:0;" onclick="deleteSupportTicket(${t.id})">УДАЛИТЬ</button>
        </div>
      </div>`;
  }).join('');
}

async function submitSupportTicket() {
  const msgInput = document.getElementById('support-message');
  const catInput = document.getElementById('support-category');
  const btn = document.getElementById('support-send-btn');
  const text = (msgInput?.value || '').trim();
  const category = catInput?.value || 'ВОПРОС';

  if (text.length < 4) {
    alert('Напишите хотя бы пару слов в сообщении.');
    return;
  }

  const lastSent = Number(localStorage.getItem('keepers_ticket_ts') || 0);
  if (Date.now() - lastSent < 30000) {
    alert('Подождите 30 секунд перед отправкой следующего сообщения.');
    return;
  }

  playClick(780, 0.05);
  btn.textContent = 'ОТПРАВКА...';
  btn.disabled = true;

  const { error } = await sbFetch('support_tickets', {
    method: 'POST',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({
      user_id: currentUserId || 0,
      username: currentUsername || '',
      first_name: currentUserObj?.first_name || 'Игрок',
      category: category,
      message: text
    })
  });

  btn.textContent = 'ОТПРАВИТЬ В СТУДИЮ';
  btn.disabled = false;

  if (error) {
    alert('Ошибка отправки: ' + error);
    return;
  }

  localStorage.setItem('keepers_ticket_ts', String(Date.now()));
  msgInput.value = '';
  await renderMyTickets();
  alert('Обращение доставлено в студию!');
}

function openSupportManager() {
  playClick(680);
  requirePin(async () => {
    document.getElementById('support-modal').classList.add('open');
    await refreshSupportTickets();
  });
}

async function refreshSupportTickets() {
  const container = document.getElementById('support-tickets-container');
  if (!container) return;
  container.innerHTML = 'Загрузка обращений...';
  const { data, error } = await sbFetch('support_tickets?select=*&order=created_at.desc');
  if (error) {
    container.innerHTML = 'Ошибка базы: ' + escapeHtml(error);
    return;
  }
  if (!data || !data.length) {
    container.innerHTML = '<div class="card-desc">Входящих обращений пока нет.</div>';
    return;
  }
  container.innerHTML = data.map(t => {
    const d = new Date(t.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const author = `${t.first_name || 'Игрок'}${t.username ? ' (@' + t.username + ')' : ''} // ID:${t.user_id}`;
    return `
      <div class="crt-box card" style="padding:12px;">
        <div class="card-meta"><span class="tag-pill">${escapeHtml(t.category)}</span><span>${d}</span></div>
        <div style="font-size:10px; opacity:0.75; margin-bottom:6px;">ОТ: ${escapeHtml(author)}</div>
        <div class="card-desc" style="font-size:12.5px; margin-bottom:10px;">${escapeHtml(t.message)}</div>
        <div class="form-field">
          <label>ОТВЕТ СТУДИИ (УВИДИТ ИГРОК):</label>
          <textarea id="reply-box-${t.id}" style="min-height:60px;" placeholder="Напишите ответ...">${escapeHtml(t.admin_reply || '')}</textarea>
        </div>
        <div class="admin-actions">
          <button class="crt-btn btn-small" style="margin:0;" onclick="replySupportTicket(${t.id})">ОТВЕТИТЬ</button>
          ${t.username ? `<button class="crt-btn btn-small" style="margin:0;" onclick="openGameLink('https://t.me' + '${escapeHtml(t.username)}')">ЛС В ТГ</button>` : ''}
          <button class="crt-btn btn-small btn-danger" style="margin:0;" onclick="deleteSupportTicket(${t.id})">УДАЛИТЬ</button>
        </div>
      </div>`;
  }).join('');
}

async function replySupportTicket(id) {
  const box = document.getElementById('reply-box-' + id);
  const replyText = (box?.value || '').trim();
  if (!replyText) {
    alert('Введите текст ответа.');
    return;
  }
  playClick(780, 0.05);
  const { data, error } = await sbFetch(`support_tickets?id=eq.${id}`, {
    method: 'PATCH',
    headers: { 'Prefer': 'return=representation' },
    body: JSON.stringify({
      admin_reply: replyText,
      replied_at: new Date().toISOString()
    })
  });
  if (error) {
    alert('Ошибка сохранения ответа: ' + error);
    return;
  }
  if (!data || !data.length) {
    alert('База отклонила обновление (проверь SQL-политику UPDATE в Supabase).');
    return;
  }
  alert('Ответ сохранён!');
  await refreshSupportTickets();
  await renderMyTickets();
}

async function deleteSupportTicket(id) {
  playClick(450, 0.05);
  if (!confirm('Удалить это обращение? Оно пропадёт и у вас, и у отправителя.')) return;
  const { error } = await sbFetch(`support_tickets?id=eq.${id}`, {
    method: 'DELETE',
    headers: { 'Prefer': 'return=minimal' }
  });
  if (error) {
    alert('Ошибка удаления: ' + error);
    return;
  }
  await renderMyTickets();
  if (document.getElementById('support-modal')?.classList.contains('open')) {
    await refreshSupportTickets();
  }
}

/* === НЕЙРО-КОНСОЛЬ === */
document.getElementById('terminal-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleTerminalSubmit(); });

function runChip(cmd) {
  document.getElementById('terminal-input').value = cmd;
  handleTerminalSubmit();
}

function fastSmoothScrollToBottom(el, duration = 220) {
  if (!el) return;
  el.style.scrollBehavior = 'auto';
  const start = el.scrollTop;
  const target = el.scrollHeight - el.clientHeight;
  const distance = target - start;
  if (Math.abs(distance) < 4) {
    el.scrollTop = target;
    return;
  }
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.scrollTop = start + distance * ease;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function appendUserLog(text) {
  const log = document.getElementById('terminal-log');
  const div = document.createElement('div');
  div.className = 'log-user';
  div.textContent = text;
  log.appendChild(div);
  fastSmoothScrollToBottom(log, 200);
  return div;
}

function typeBotLog(text, buttons = []) {
  if (typingTimer) clearInterval(typingTimer);
  if (typingDelayTimer) clearTimeout(typingDelayTimer);

  const log = document.getElementById('terminal-log');
  const div = document.createElement('div');
  div.className = 'log-bot';
  div.textContent = '█';
  log.appendChild(div);

  fastSmoothScrollToBottom(log, 220);

  typingDelayTimer = setTimeout(() => {
    typingDelayTimer = null;
    let i = 0;
    const step = text.length > 160 ? 2 : 1;
    typingTimer = setInterval(() => {
      i += step;
      if (i >= text.length) {
        div.textContent = text;
        clearInterval(typingTimer);
        typingTimer = null;
        if (buttons.length > 0) {
          const actWrap = document.createElement('div');
          actWrap.className = 'bot-inline-actions';
          buttons.forEach(b => {
            const btn = document.createElement('button');
            btn.className = 'chip-btn';
            btn.textContent = b.label;
            btn.onclick = b.onClick;
            actWrap.appendChild(btn);
          });
          div.appendChild(actWrap);
        }
      } else {
        div.textContent = text.slice(0, i) + '█';
        if (i % 4 === 0 && soundEnabled && audioCtx) {
          try {
            const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
            osc.type = 'square'; osc.frequency.setValueAtTime(960, audioCtx.currentTime);
            g.gain.setValueAtTime(0.012, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.015);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(); osc.stop(audioCtx.currentTime + 0.015);
          } catch (e) {}
        }
      }
      log.style.scrollBehavior = 'auto';
      log.scrollTop = log.scrollHeight;
    }, 18);
  }, 240);
}

function handleTerminalSubmit() {
  const input = document.getElementById('terminal-input');
  const raw = input.value.trim();
  if (!raw) return;
  playClick(720, 0.045);
  appendUserLog(raw);
  input.value = '';

  if (!window.KeeperBrain) {
    typeBotLog('ОШИБКА: Модуль brain.js не найден в репозитории.');
    return;
  }

  const reply = window.KeeperBrain.process(raw, {
    cache,
    isAdmin,
    userId: currentUserId,
    userName: currentUserObj?.first_name || '',
    studio: studioInfo,
    openGame: openGameLink,
    openNews: openNews,
    openStudio: showHelpModal
  });

  if (reply.clear) {
    if (typingTimer) clearInterval(typingTimer);
    if (typingDelayTimer) clearTimeout(typingDelayTimer);
    document.getElementById('terminal-log').innerHTML = '';
    return;
  }

  typeBotLog(reply.text, reply.buttons || []);
}

/* === МОДАЛЬНЫЕ ОКНА И АДМИНКА === */
function openNews(id) {
  const item = cache.news.find(n => n.id === id);
  if (!item || !(item.content || '').trim()) return;
  playClick(600);
  markAsRead('news', id);
  item.views = (item.views || 0) + 1;
  renderNewsList();
  sbFetch('rpc/increment_news_view', { method: 'POST', body: JSON.stringify({ p_news_id: id }) });

  const d = item.publish_at ? new Date(item.publish_at) : new Date(item.created_at);
  document.getElementById('read-meta').textContent = `[${item.tag}] // 👁 ${item.views} // ${d.toLocaleDateString('ru-RU')}`;
  document.getElementById('read-title').textContent = item.title;
  document.getElementById('read-body').textContent = item.content;
  document.getElementById('read-links').style.display = 'none';
  document.getElementById('edit-studio-btn').style.display = 'none';
  document.getElementById('read-modal').classList.add('open');
}

function showHelpModal() {
  playClick(600);
  document.getElementById('read-meta').textContent = '// О СТУДИИ';
  document.getElementById('read-title').textContent = studioInfo.title;
  document.getElementById('read-body').textContent = studioInfo.desc;

  const linksBox = document.getElementById('read-links');
  const parsedLinks = parseStudioLinks();

  if (parsedLinks.length > 0) {
    linksBox.innerHTML = parsedLinks.map(l => `<button class="crt-btn btn-small" style="margin:0; width:100%;" onclick="openGameLink('${escapeHtml(l.url)}')">${escapeHtml(l.label)}</button>`).join('');
    linksBox.style.display = 'flex';
  } else {
    linksBox.style.display = 'none';
  }

  document.getElementById('edit-studio-btn').style.display = isAdmin ? 'block' : 'none';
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

    if (type === 'studio') {
      title.textContent = 'КАРТОЧКА О СТУДИИ';
      fields.innerHTML = `<div class="form-field"><label>НАЗВАНИЕ СТУДИИ</label><input id="f-st-title"></div><div class="form-field"><label>ОПИСАНИЕ И ИНФОРМАЦИЯ</label><textarea id="f-st-desc" style="min-height:120px;"></textarea></div><div class="form-field"><label>ССЫЛКИ (Название | https://...)</label><textarea id="f-st-links" placeholder="Telegram-канал | https://t.me..."></textarea></div>`;
      document.getElementById('f-st-title').value = studioInfo.title;
      document.getElementById('f-st-desc').value = studioInfo.desc;
      document.getElementById('f-st-links').value = studioInfo.links;
    } else if (type === 'news') {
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

  if (currentAdminType === 'studio') {
    const newInfo = {
      title: document.getElementById('f-st-title').value.trim() || 'KEEPER ENTERTAINMENT',
      desc: document.getElementById('f-st-desc').value.trim(),
      links: document.getElementById('f-st-links').value.trim()
    };
    const { error } = await sbFetch('app_settings', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({ key: 'studio_info', value: JSON.stringify(newInfo) })
    });
    saveBtn.textContent = 'СОХРАНИТЬ В БАЗУ'; saveBtn.disabled = false;
    if (error) {
      adminPin = ''; sessionStorage.removeItem('keeper_admin_pin');
      alert('ДОСТУП ОТКЛОНЁН: Неверный ПИН-код.');
    } else {
      studioInfo = newInfo;
      renderSupportSection();
      closeModals();
      showHelpModal();
    }
    return;
  }

  const table = currentAdminType === 'commands' ? 'terminal_commands' : currentAdminType;
  let payload = {};

  if (currentAdminType === 'news') {
    payload = { tag: document.getElementById('f-tag').value.trim(), title: document.getElementById('f-title').value.trim(), summary: document.getElementById('f-summary').value.trim(), content: document.getElementById('f-content').value.trim(), ...getSchedulePayload() };
  } else if (currentAdminType === 'games') {
    payload = { title: document.getElementById('f-title').value.trim(), status: document.getElementById('f-status').value.trim(), description: document.getElementById('f-desc').value.trim(), url: document.getElementById('f-url').value.trim(), image_url: selectedImageBase64 || null, ...getSchedulePayload() };
  } else if (currentAdminType === 'roadmap') {
    payload = { phase: document.getElementById('f-phase').value.trim(), title: document.getElementById('f-title').value.trim(), description: document.getElementById('f-desc').value.trim(), is_released: document.getElementById('f-released').value === 'true', sort_order: parseInt(document.getElementById('f-order').value, 10) || 1, ...getSchedulePayload() };
  } else if (currentAdminType === 'commands') {
    payload = { keyword: document.getElementById('f-keyword').value.trim().toLowerCase(), response: document.getElementById('f-response').value.trim() };
  }

  const path = editingId ? `${table}?id=eq.${editingId}` : table;
  const method = editingId ? 'PATCH' : 'POST';
  const { error } = await sbFetch(path, { method, body: JSON.stringify(payload) });

  saveBtn.textContent = 'СОХРАНЕНИЕ...';
  saveBtn.textContent = 'СОХРАНИТЬ В БАЗУ'; saveBtn.disabled = false;
  if (error) {
    adminPin = ''; sessionStorage.removeItem('keeper_admin_pin');
    alert('ДОСТУП ОТКЛОНЁН: Неверный ПИН-код или ошибка базы.');
    return;
  }

  closeModals();
  if (currentAdminType === 'news') await loadNews();
  else if (currentAdminType === 'games') await loadGames();
  else if (currentAdminType === 'roadmap') await loadRoadmap();
  else if (currentAdminType === 'commands') { await loadCommands(); openCommandsManager(); }
}

async function deleteItem(table, id, reopenCmd = false) {
  playClick(450, 0.06);
  requirePin(async () => {
    if (!confirm('Удалить запись?')) return;
    const { error } = await sbFetch(`${table}?id=eq.${id}`, { method: 'DELETE' });
    if (error) {
      adminPin = ''; sessionStorage.removeItem('keeper_admin_pin');
      alert('ДОСТУП ОТКЛОНЁН: Неверный ПИН-код.');
      return;
    }
    if (table === 'news') await loadNews();
    else if (table === 'games') await loadGames();
    else if (table === 'roadmap') await loadRoadmap();
    else if (table === 'terminal_commands') {
      await loadCommands();
      if (reopenCmd) openCommandsManager();
    }
  });
}

initApp();


