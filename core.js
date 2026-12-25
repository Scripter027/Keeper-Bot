const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  try { tg.setHeaderColor('#030703'); tg.setBackgroundColor('#030703'); } catch (e) {}
}

function getTgUser() {
  const w = window.Telegram?.WebApp;
  if (w?.initDataUnsafe?.user) return w.initDataUnsafe.user;
  try {
    const params = new URLSearchParams(w?.initData || window.location.hash.slice(1) || window.location.search);
    const userStr = params.get('user') || new URLSearchParams(params.get('tgWebAppData') || '').get('user');
    if (userStr) return JSON.parse(userStr);
  } catch (e) {}
  return null;
}

let currentUserObj = getTgUser();
let currentUserId = currentUserObj?.id || 0;
let currentUsername = (currentUserObj?.username || '').toLowerCase();
let isAdmin = false;
let adminPin = sessionStorage.getItem('keeper_admin_pin') || '';
let pendingAction = null;
let soundEnabled = true;
let cache = { news: [], games: [], roadmap: [], commands: [] };
let currentAdminType = '';
let editingId = null;
let selectedImageBase64 = '';
let selectedBanImageBase64 = '';

async function sbFetch(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'x-tg-id': String(currentUserId),
        'x-admin-pin': adminPin,
        ...(options.headers || {})
      }
    });
    clearTimeout(timer);
    if (!res.ok) return { error: (await res.text()) || res.statusText };
    const text = await res.text();
    return { data: text ? JSON.parse(text) : [] };
  } catch (e) {
    clearTimeout(timer);
    return { error: e.name === 'AbortError' ? 'Таймаут соединения с базой' : e.message };
  }
}

function requirePin(callback) {
  if (adminPin) { callback(); return; }
  pendingAction = callback;
  document.getElementById('pin-input').value = '';
  document.getElementById('pin-modal').classList.add('open');
  setTimeout(() => document.getElementById('pin-input').focus(), 100);
}

function confirmPin() {
  const val = document.getElementById('pin-input').value.trim();
  if (!val) return;
  playClick(780, 0.05);
  adminPin = val;
  sessionStorage.setItem('keeper_admin_pin', adminPin);
  document.getElementById('pin-modal').classList.remove('open');
  if (pendingAction) { const fn = pendingAction; pendingAction = null; fn(); }
}

function changePinManual() {
  if (!isAdmin) return;
  adminPin = '';
  sessionStorage.removeItem('keeper_admin_pin');
  requirePin(() => alert('Новый ПИН-код сохранён.'));
}

function compressImage(file, callback) {
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxW = 720;
      let w = img.width, h = img.height;
      if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleImagePick(input) {
  if (input.files && input.files[0]) {
    compressImage(input.files[0], (b64) => {
      selectedImageBase64 = b64;
      const p = document.getElementById('f-img-preview');
      if (p) { p.src = b64; p.style.display = 'block'; }
    });
  }
}

function clearGameImage() {
  selectedImageBase64 = '';
  const p = document.getElementById('f-img-preview');
  if (p) { p.src = ''; p.style.display = 'none'; }
}

function handleBanImagePick(input) {
  if (input.files && input.files[0]) {
    compressImage(input.files[0], (b64) => {
      selectedBanImageBase64 = b64;
      const p = document.getElementById('ban-img-preview');
      if (p) { p.src = b64; p.style.display = 'block'; }
    });
  }
}

let audioCtx = null;
function playClick(freq = 620, duration = 0.035) {
  if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  document.getElementById('sound-toggle').textContent = soundEnabled ? 'ЗВУК: ВКЛ' : 'ЗВУК: ВЫКЛ';
  playClick(800, 0.05);
}

setInterval(() => {
  document.getElementById('clock-display').textContent = new Date().toTimeString().slice(0, 8);
}, 1000);

document.querySelectorAll('.nav-btn[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    playClick(540);
    document.querySelectorAll('.nav-btn[data-tab]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

async function showBanScreen() {
  document.documentElement.style.background = '#000000';
  document.body.style.background = '#000000';
  document.body.style.overflow = 'hidden';
  document.querySelectorAll('header, nav, main, footer').forEach(el => el.style.display = 'none');
  const { data: imgData } = await sbFetch('app_settings?select=value&key=eq.ban_image');
  if (imgData && imgData.length > 0 && imgData[0].value) {
    const banImg = document.getElementById('ban-screen-img');
    banImg.src = imgData[0].value;
    banImg.style.display = 'block';
  }
  document.getElementById('ban-screen').style.display = 'flex';
}

function openBanManager() {
  playClick(680);
  requirePin(async () => { document.getElementById('ban-modal').classList.add('open'); await refreshBanList(); });
}

async function refreshBanList() {
  const container = document.getElementById('users-list-container');
  container.innerHTML = 'Загрузка списка...';
  const [usersRes, bannedIdRes, bannedUnameRes, imgRes] = await Promise.all([
    sbFetch('app_users?select=*&order=last_seen.desc'),
    sbFetch('banned_users?select=telegram_id'),
    sbFetch('banned_usernames?select=username'),
    sbFetch('app_settings?select=value&key=eq.ban_image')
  ]);
  if (usersRes.error) { adminPin = ''; sessionStorage.removeItem('keeper_admin_pin'); closeModals(); alert('Неверный ПИН-код.'); return; }

  if (imgRes.data && imgRes.data[0]?.value) {
    selectedBanImageBase64 = imgRes.data[0].value;
    const p = document.getElementById('ban-img-preview'); p.src = selectedBanImageBase64; p.style.display = 'block';
  }

  const bannedIds = new Set((bannedIdRes.data || []).map(b => b.telegram_id));
  const bannedUnames = new Set((bannedUnameRes.data || []).map(b => b.username.toLowerCase()));
  const users = usersRes.data || [];
  let html = `<div style="font-size:11px; opacity:0.75; margin-bottom:4px;">ВСЕГО ПОСЕТИТЕЛЕЙ: ${users.length}</div>`;

  bannedUnames.forEach(uname => {
    if (!users.some(u => (u.username || '').toLowerCase() === uname)) {
      html += `<div class="user-row"><div><strong>@${escapeHtml(uname)}</strong><br><span style="opacity:0.6">Ожидает входа (бан по юзу)</span></div><button class="crt-btn btn-small" style="margin:0;" onclick="unbanUsername('${escapeHtml(uname)}')">РАЗБАН</button></div>`;
    }
  });
  bannedIds.forEach(bId => {
    if (!users.find(u => u.telegram_id === bId)) {
      html += `<div class="user-row"><div><strong>ID: ${bId}</strong><br><span style="opacity:0.6">Бан по ID</span></div><button class="crt-btn btn-small" style="margin:0;" onclick="toggleUserBan(${bId}, '', false)">РАЗБАН</button></div>`;
    }
  });
  html += users.map(u => {
    const unameLow = (u.username || '').toLowerCase();
    const isBanned = bannedIds.has(u.telegram_id) || (unameLow && bannedUnames.has(unameLow));
    const unameText = u.username ? `@${escapeHtml(u.username)}` : '[без @username]';
    const seenDate = u.last_seen ? new Date(u.last_seen).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    const label = `<strong>${unameText}</strong> — ${escapeHtml(u.first_name)}<br><span style="opacity:0.6">ID: ${u.telegram_id}${seenDate ? ' // Был: ' + seenDate : ''}</span>`;
    if (u.telegram_id === currentUserId) return `<div class="user-row"><div>${label}</div><span style="opacity:0.6">[ВЫ]</span></div>`;
    return `<div class="user-row"><div>${label}</div>${isBanned ? `<button class="crt-btn btn-small" style="margin:0;" onclick="toggleUserBan(${u.telegram_id}, '${escapeHtml(unameLow)}', false)">РАЗБАН</button>` : `<button class="crt-btn btn-small btn-danger" style="margin:0;" onclick="toggleUserBan(${u.telegram_id}, '${escapeHtml(unameLow)}', true)">БАН</button>`}</div>`;
  }).join('');

  container.innerHTML = html || 'Пока никто не заходил.';
}

  const bannedIds = new Set((bannedIdRes.data || []).map(b => b.telegram_id));
  const bannedUnames = new Set((bannedUnameRes.data || []).map(b => b.username.toLowerCase()));
  const users = usersRes.data || [];
  let html = '';

  bannedUnames.forEach(uname => {
    if (!users.some(u => (u.username || '').toLowerCase() === uname)) {
      html += `<div class="user-row"><div>@${escapeHtml(uname)}<br><span style="opacity:0.6">Ожидает входа (бан по юзу)</span></div><button class="crt-btn btn-small" style="margin:0;" onclick="unbanUsername('${escapeHtml(uname)}')">РАЗБАН</button></div>`;
    }
  });
  bannedIds.forEach(bId => {
    if (!users.find(u => u.telegram_id === bId)) {
      html += `<div class="user-row"><div>ID: ${bId}<br><span style="opacity:0.6">Бан по ID</span></div><button class="crt-btn btn-small" style="margin:0;" onclick="toggleUserBan(${bId}, '', false)">РАЗБАН</button></div>`;
    }
  });
  html += users.map(u => {
    const unameLow = (u.username || '').toLowerCase();
    const isBanned = bannedIds.has(u.telegram_id) || (unameLow && bannedUnames.has(unameLow));
    const label = `${escapeHtml(u.first_name)} ${u.username ? '(@' + escapeHtml(u.username) + ')' : ''}<br><span style="opacity:0.6">ID: ${u.telegram_id}</span>`;
    if (u.telegram_id === currentUserId) return `<div class="user-row"><div>${label}</div><span style="opacity:0.6">[ВЫ]</span></div>`;
    return `<div class="user-row"><div>${label}</div>${isBanned ? `<button class="crt-btn btn-small" style="margin:0;" onclick="toggleUserBan(${u.telegram_id}, '${escapeHtml(unameLow)}', false)">РАЗБАН</button>` : `<button class="crt-btn btn-small btn-danger" style="margin:0;" onclick="toggleUserBan(${u.telegram_id}, '${escapeHtml(unameLow)}', true)">БАН</button>`}</div>`;
  }).join('');

  container.innerHTML = html || 'Пока никто не заходил.';
}

async function saveBanImage() {
  if (!selectedBanImageBase64) return alert('Сначала выберите картинку.');
  playClick(800, 0.05);
  const btn = document.getElementById('save-ban-img-btn'); btn.textContent = 'СОХРАНЕНИЕ...';
  const { error } = await sbFetch('app_settings', { method: 'POST', headers: { 'Prefer': 'resolution=merge-duplicates' }, body: JSON.stringify({ key: 'ban_image', value: selectedBanImageBase64 }) });
  btn.textContent = 'СОХРАНИТЬ КАРТИНКУ';
  alert(error ? 'Ошибка: ' + error : 'Картинка сохранена!');
}

async function toggleUserBan(targetId, targetUname, doBan) {
  playClick(500, 0.05);
  if (doBan) {
    if (targetId) await sbFetch('banned_users', { method: 'POST', headers: { 'Prefer': 'resolution=merge-duplicates' }, body: JSON.stringify({ telegram_id: targetId }) });
    if (targetUname) await sbFetch('banned_usernames', { method: 'POST', headers: { 'Prefer': 'resolution=merge-duplicates' }, body: JSON.stringify({ username: targetUname.toLowerCase() }) });
  } else {
    if (targetId) await sbFetch(`banned_users?telegram_id=eq.${targetId}`, { method: 'DELETE' });
    if (targetUname) await sbFetch(`banned_usernames?username=eq.${encodeURIComponent(targetUname.toLowerCase())}`, { method: 'DELETE' });
  }
  await refreshBanList();
}

async function unbanUsername(uname) {
  playClick(500, 0.05);
  await sbFetch(`banned_usernames?username=eq.${encodeURIComponent(uname.toLowerCase())}`, { method: 'DELETE' });
  await refreshBanList();
}

async function banManualTarget() {
  const raw = document.getElementById('manual-ban-input').value.trim();
  if (!raw) return;
  document.getElementById('manual-ban-input').value = '';
  if (/^\d+$/.test(raw)) {
    const numId = Number(raw);
    if (numId !== currentUserId) await toggleUserBan(numId, '', true);
  } else {
    const cleanUname = raw.replace(/^@+/, '').toLowerCase();
    if (cleanUname && cleanUname !== currentUsername) await toggleUserBan(0, cleanUname, true);
  }
}

function closeModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
