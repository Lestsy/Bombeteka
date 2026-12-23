const SUPABASE_URL = 'https://xiuhnmcjilwpgvdrlyab.supabase.co';
const SUPABASE_KEY = 'sb_publishable_OOfsRozoWUGY0OwtoTUNew_jTeYTHhr';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Состояние приложения
const state = {
  user: null,
  profiles: [], // [{ id, name }]
  books: [],
  statuses: [], // [{ book_id, user_id, is_read, status }]
  ownerTab: 'Все',
  search: '',
  filters: {
    genre: '', author: '', language: '', publisher: '',
    series: '', cycle: '', standalone: '', read: '', status: ''
  },
  activeBookId: null,
  pendingCoverFile: null,
  scanner: null,
  isSpinning: false
};

// Хелперы
const $ = (id) => document.getElementById(id);
const esc = (str) => String(str ?? '')
  .replace(/&/g, '&' + 'amp;')
  .replace(/</g, '&' + 'lt;')
  .replace(/>/g, '&' + 'gt;')
  .replace(/"/g, '&' + 'quot;')
  .replace(/'/g, '&' + '#39;');
function getDotClass(owner) {
  if (owner === 'Леся') return 'dot-lesya';
  if (owner === 'Саша') return 'dot-sasha';
  return 'dot-shared';
}

function getStatusRecord(bookId, userId) {
  return state.statuses.find(s => s.book_id === bookId && s.user_id === userId) || {
    book_id: bookId,
    user_id: userId,
    is_read: false,
    status: '—'
  };
}

function getMyProfile() {
  return state.profiles.find(p => p.id === state.user?.id) || { id: state.user?.id, name: 'Вы' };
}

function getPartnerProfile() {
  return state.profiles.find(p => p.id !== state.user?.id) || null;
}

// Инициализация и авторизация
async function init() {
  const { data: { session } } = await db.auth.getSession();
  if (session?.user) {
    await onSignedIn(session.user);
  } else {
    showAuth();
  }

  db.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user) {
      if (!state.user || state.user.id !== session.user.id) {
        await onSignedIn(session.user);
      }
    } else {
      state.user = null;
      showAuth();
    }
  });
}

function showAuth() {
  $('auth-screen').classList.remove('hidden');
  $('app-screen').classList.add('hidden');
}

async function onSignedIn(user) {
  state.user = user;
  $('auth-screen').classList.add('hidden');
  $('app-screen').classList.remove('hidden');
  await loadAllData();
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = $('auth-error');
  errEl.classList.add('hidden');
  $('login-btn').disabled = true;

  const { error } = await db.auth.signInWithPassword({
    email: $('login-email').value.trim(),
    password: $('login-password').value
  });

  $('login-btn').disabled = false;
  if (error) {
    errEl.textContent = 'Неверный email или пароль';
    errEl.classList.remove('hidden');
  }
});

$('logout-btn').addEventListener('click', async () => {
  await db.auth.signOut();
});

// Загрузка данных
async function loadAllData() {
  const [profRes, booksRes, statRes] = await Promise.all([
    db.from('profiles').select('*'),
    db.from('books').select('*').order('created_at', { ascending: false }),
    db.from('user_book_status').select('*')
  ]);

  if (profRes.data) state.profiles = profRes.data;
  if (booksRes.data) state.books = booksRes.data;
  if (statRes.data) state.statuses = statRes.data;

  const me = getMyProfile();
  $('current-user-badge').textContent = me.name;

  populateDynamicOptions();
  renderBooks();
  if (state.activeBookId) renderDrawer(state.activeBookId);
}

// Заполнение выпадающих списков фильтров и автодополнения
function uniqueValues(field) {
  return [...new Set(state.books.map(b => (b[field] || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'ru'));
}

function fillSelect(selectEl, values, defaultLabel) {
  const prev = selectEl.value;
  selectEl.innerHTML = `<option value="">${defaultLabel}</option>` +
    values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  if (values.includes(prev)) selectEl.value = prev;
}

function fillDatalist(listEl, values) {
  listEl.innerHTML = values.map(v => `<option value="${esc(v)}"></option>`).join('');
}

function populateDynamicOptions() {
  const genres = uniqueValues('genre');
  const authors = uniqueValues('author');
  const languages = uniqueValues('language');
  const publishers = uniqueValues('publisher');
  const series = uniqueValues('series');
  const cycles = uniqueValues('cycle_name');

  fillSelect($('filter-genre'), genres, 'Все');
  fillSelect($('filter-author'), authors, 'Все');
  fillSelect($('filter-language'), languages, 'Все');
  fillSelect($('filter-publisher'), publishers, 'Все');
  fillSelect($('filter-series'), series, 'Все');
  fillSelect($('filter-cycle'), cycles, 'Все');

  fillSelect($('r-genre'), genres, 'Любой');
  fillSelect($('r-language'), languages, 'Любой');

  fillDatalist($('authors-list'), authors);
  fillDatalist($('genres-list'), genres);
  fillDatalist($('publishers-list'), publishers);
  fillDatalist($('cycles-list'), cycles);

  const defaultLangs = ['Русский', 'Английский', 'Японский', 'Французский', 'Немецкий'];
  fillDatalist($('languages-list'), [...new Set([...defaultLangs, ...languages])]);

  // Серии в форме добавления
  const seriesSel = $('book-series-select');
  const curSeries = seriesSel.value;
  seriesSel.innerHTML = `<option value="">Без серии</option>` +
    series.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('') +
    `<option value="__new__">+ Добавить новую серию...</option>`;
  if (curSeries) seriesSel.value = curSeries;
}

// Фильтрация и рендер списка книг
function getFilteredBooks() {
  const q = state.search.trim().toLowerCase();
  const f = state.filters;

  return state.books.filter(b => {
    if (state.ownerTab !== 'Все' && b.owner !== state.ownerTab) return false;
    if (f.genre && b.genre !== f.genre) return false;
    if (f.author && b.author !== f.author) return false;
    if (f.language && b.language !== f.language) return false;
    if (f.publisher && b.publisher !== f.publisher) return false;
    if (f.series && b.series !== f.series) return false;
    if (f.cycle && b.cycle_name !== f.cycle) return false;
    if (f.standalone === 'true' && !b.is_standalone) return false;
    if (f.standalone === 'false' && b.is_standalone) return false;

    const mySt = getStatusRecord(b.id, state.user.id);
    if (f.read === 'true' && !mySt.is_read) return false;
    if (f.read === 'false' && mySt.is_read) return false;
    if (f.status && mySt.status !== f.status) return false;

    if (q) {
      const hay = [b.title, b.author, b.publisher, b.series, b.cycle_name, b.genre, b.isbn]
        .filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderBooks() {
  const list = getFilteredBooks();
  const grid = $('books-grid');
  $('books-count').textContent = `Показано: ${list.length} из ${state.books.length}`;

  if (!list.length) {
    grid.innerHTML = '';
    $('empty-state').classList.remove('hidden');
    return;
  }

  $('empty-state').classList.add('hidden');
  grid.innerHTML = list.map(b => `
    <article class="book-card" data-id="${b.id}">
      <div class="book-cover-wrap">
        <span class="owner-dot-badge ${getDotClass(b.owner)}" title="Хозяин: ${esc(b.owner)}"></span>
        ${b.cover_url
          ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">`
          : `<span class="cover-fallback-title">${esc(b.title)}</span>`
        }
      </div>
      <div class="book-title">${esc(b.title)}</div>
      <div class="book-author">${esc(b.author)}</div>
      ${b.publisher ? `<div class="book-publisher">${esc(b.publisher)}</div>` : ''}
    </article>
  `).join('');

  grid.querySelectorAll('.book-card').forEach(card => {
    card.addEventListener('click', () => openDrawer(card.dataset.id));
  });
}

// События вкладок, поиска и фильтров
$('owner-tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.owner-tab');
  if (!tab) return;
  document.querySelectorAll('.owner-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  state.ownerTab = tab.dataset.owner;
  renderBooks();
});

$('search-input').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderBooks();
});

$('toggle-filters-btn').addEventListener('click', () => {
  $('filters-panel').classList.toggle('hidden');
});

['genre', 'author', 'language', 'publisher', 'series', 'cycle', 'standalone', 'read', 'status'].forEach(key => {
  $(`filter-${key}`).addEventListener('change', (e) => {
    state.filters[key] = e.target.value;
    renderBooks();
  });
});

$('reset-filters-btn').addEventListener('click', () => {
  Object.keys(state.filters).forEach(k => {
    state.filters[k] = '';
    $(`filter-${k}`).value = '';
  });
  $('search-input').value = '';
  state.search = '';
  renderBooks();
});

// Выдвигающаяся шторка со статусами
function openDrawer(bookId) {
  state.activeBookId = bookId;
  renderDrawer(bookId);
  $('drawer-backdrop').classList.remove('hidden');
  const drawer = $('book-drawer');
  drawer.classList.remove('hidden');
  requestAnimationFrame(() => drawer.classList.add('open'));
}

function closeDrawer() {
  const drawer = $('book-drawer');
  drawer.classList.remove('open');
  $('drawer-backdrop').classList.add('hidden');
  state.activeBookId = null;
  setTimeout(() => {
    if (!state.activeBookId) drawer.classList.add('hidden');
  }, 260);
}

$('close-drawer-btn').addEventListener('click', closeDrawer);
$('drawer-backdrop').addEventListener('click', closeDrawer);

function renderDrawer(bookId) {
  const book = state.books.find(b => b.id === bookId);
  if (!book) return closeDrawer();

  const me = getMyProfile();
  const partner = getPartnerProfile();
  const mySt = getStatusRecord(book.id, me.id);
  const partnerSt = partner ? getStatusRecord(book.id, partner.id) : null;

  $('drawer-content').innerHTML = `
    <div class="drawer-header">
      <div class="drawer-cover">
        ${book.cover_url
          ? `<img src="${esc(book.cover_url)}" alt="${esc(book.title)}">`
          : `<span class="cover-fallback-title">${esc(book.title)}</span>`
        }
      </div>
      <div>
        <h3 class="drawer-title">${esc(book.title)}</h3>
        <div class="muted">${esc(book.author)}</div>
        ${book.publisher ? `<div class="muted" style="font-size:0.82rem;">${esc(book.publisher)}</div>` : ''}
        <div class="drawer-meta-pill">
          <span class="dot ${getDotClass(book.owner)}"></span>
          <span>Хозяин: ${esc(book.owner)}</span>
        </div>
      </div>
    </div>

    <div class="info-list">
      <div>
        <div class="info-item-label">Жанр</div>
        <div class="info-item-val">${esc(book.genre || '—')}</div>
      </div>
      <div>
        <div class="info-item-label">Язык</div>
        <div class="info-item-val">${esc(book.language || '—')}</div>
      </div>
      <div>
        <div class="info-item-label">Серия</div>
        <div class="info-item-val">${esc(book.series || '—')}</div>
      </div>
      <div>
        <div class="info-item-label">Цикл</div>
        <div class="info-item-val">${book.is_standalone ? 'Одиночка' : esc(book.cycle_name || 'Цикл')}</div>
      </div>
      ${book.isbn ? `
        <div style="grid-column: 1 / -1;">
          <div class="info-item-label">ISBN</div>
          <div class="info-item-val">${esc(book.isbn)}</div>
        </div>` : ''}
    </div>

    <div class="statuses-section">
      <!-- Мой статус (редактируемый) -->
      <div class="status-card mine">
        <div class="status-card-head">
          <span>${esc(me.name)} (вы)</span>
          <span class="pill ${mySt.is_read ? 'pill-read' : ''}">${mySt.is_read ? 'Прочитано' : 'Не прочитано'}</span>
        </div>
        <div class="status-controls">
          <label style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;">
            <span>Прочитано</span>
            <span class="switch">
              <input type="checkbox" id="drawer-my-read" ${mySt.is_read ? 'checked' : ''}>
              <span class="slider"></span>
            </span>
          </label>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="muted">Статус:</span>
            <select id="drawer-my-status">
              <option value="—" ${mySt.status === '—' ? 'selected' : ''}>—</option>
              <option value="В процессе" ${mySt.status === 'В процессе' ? 'selected' : ''}>В процессе</option>
              <option value="Заброшена" ${mySt.status === 'Заброшена' ? 'selected' : ''}>Заброшена</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Статус партнёра (только просмотр) -->
      ${partner ? `
        <div class="status-card">
          <div class="status-card-head">
            <span>${esc(partner.name)}</span>
          </div>
          <div class="status-readonly-row">
            <span class="pill ${partnerSt.is_read ? 'pill-read' : ''}">
              ${partnerSt.is_read ? 'Прочитано ✓' : 'Не прочитано'}
            </span>
            <span class="pill">Статус: ${esc(partnerSt.status)}</span>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="drawer-actions">
      <button class="btn btn-soft" style="flex:1;" id="drawer-edit-btn">Редактировать</button>
      <button class="btn btn-danger" id="drawer-delete-btn">Удалить</button>
    </div>
  `;

  // Обработка тумблера Прочитано (сброс статуса на —)
  $('drawer-my-read').addEventListener('change', async (e) => {
    const isRead = e.target.checked;
    const newStatus = isRead ? '—' : $('drawer-my-status').value;
    await saveMyStatus(book.id, isRead, newStatus);
  });

  // Обработка смены статуса (если выбрано "В процессе" или "Заброшена", снимаем Прочитано)
  $('drawer-my-status').addEventListener('change', async (e) => {
    const newStatus = e.target.value;
    const isRead = newStatus === '—' ? $('drawer-my-read').checked : false;
    await saveMyStatus(book.id, isRead, newStatus);
  });

  $('drawer-edit-btn').addEventListener('click', () => {
    closeDrawer();
    openBookModal(book);
  });

  $('drawer-delete-btn').addEventListener('click', async () => {
    if (!confirm(`Удалить книгу «${book.title}»?`)) return;
    await db.from('books').delete().eq('id', book.id);
    closeDrawer();
    await loadAllData();
  });
}

async function saveMyStatus(bookId, isRead, statusVal) {
  const payload = {
    book_id: bookId,
    user_id: state.user.id,
    is_read: isRead,
    status: isRead ? '—' : statusVal
  };

  const { data, error } = await db
    .from('user_book_status')
    .upsert(payload, { onConflict: 'book_id,user_id' })
    .select()
    .single();

  if (error) {
    alert('Не удалось сохранить статус');
    return;
  }

  const idx = state.statuses.findIndex(s => s.book_id === bookId && s.user_id === state.user.id);
  if (idx >= 0) state.statuses[idx] = data;
  else state.statuses.push(data);

  renderDrawer(bookId);
  renderBooks();
}

// Модалка добавления / редактирования книги
function openBookModal(book = null) {
  stopScanner();
  state.pendingCoverFile = null;
  $('book-form').reset();
  $('isbn-status').classList.add('hidden');
  $('book-series-new').classList.add('hidden');
  $('book-series-new').value = '';

  if (book) {
    $('book-modal-title').textContent = 'Редактировать книгу';
    $('book-id').value = book.id;
    $('book-isbn').value = book.isbn || '';
    $('book-title').value = book.title || '';
    $('book-author').value = book.author || '';
    $('book-owner').value = book.owner || 'Леся';
    $('book-language').value = book.language || 'Русский';
    $('book-genre').value = book.genre || '';
    $('book-publisher').value = book.publisher || '';
    $('book-series-select').value = book.series || '';
    $('book-standalone').checked = book.is_standalone !== false;
    $('book-cycle').value = book.cycle_name || '';
    $('book-cover-url').value = book.cover_url || '';
    setCoverPreview(book.cover_url || '');
  } else {
    $('book-modal-title').textContent = 'Новая книга';
    $('book-id').value = '';
    const me = getMyProfile();
    $('book-owner').value = (me.name === 'Леся' || me.name === 'Саша') ? me.name : 'Леся';
    $('book-language').value = 'Русский';
    $('book-standalone').checked = true;
    setCoverPreview('');
  }

  toggleCycleField();
  $('book-modal-backdrop').classList.remove('hidden');
}

function closeBookModal() {
  stopScanner();
  $('book-modal-backdrop').classList.add('hidden');
}

function toggleCycleField() {
  const isStandalone = $('book-standalone').checked;
  $('cycle-field-wrap').classList.toggle('hidden', isStandalone);
  if (isStandalone) $('book-cycle').value = '';
}

$('open-add-btn').addEventListener('click', () => openBookModal(null));
$('close-book-modal-btn').addEventListener('click', closeBookModal);
$('cancel-book-btn').addEventListener('click', closeBookModal);
$('book-standalone').addEventListener('change', toggleCycleField);

$('book-series-select').addEventListener('change', (e) => {
  const isNew = e.target.value === '__new__';
  $('book-series-new').classList.toggle('hidden', !isNew);
  if (isNew) $('book-series-new').focus();
});

// Обложки: превью и сжатие
function setCoverPreview(src) {
  const box = $('cover-preview');
  box.innerHTML = src ? `<img src="${esc(src)}" alt="Превью">` : `<span>Обложка</span>`;
}

$('book-cover-url').addEventListener('input', (e) => {
  state.pendingCoverFile = null;
  setCoverPreview(e.target.value.trim());
});

$('book-cover-file').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  state.pendingCoverFile = file;
  setCoverPreview(URL.createObjectURL(file));
});

$('clear-cover-btn').addEventListener('click', () => {
  state.pendingCoverFile = null;
  $('book-cover-file').value = '';
  $('book-cover-url').value = '';
  setCoverPreview('');
});

async function compressAndUploadCover(file) {
  const bitmap = await createImageBitmap(file);
  const maxWidth = 520;
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.82));
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;

  const { error } = await db.storage.from('covers').upload(fileName, blob, {
    contentType: 'image/jpeg'
  });
  if (error) throw error;

  const { data } = db.storage.from('covers').getPublicUrl(fileName);
  return data.publicUrl;
}

// Сохранение книги
$('book-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('save-book-btn');
  btn.disabled = true;
  btn.textContent = 'Сохраняю...';

  try {
    let coverUrl = $('book-cover-url').value.trim() || null;
    if (state.pendingCoverFile) {
      coverUrl = await compressAndUploadCover(state.pendingCoverFile);
    }

    const seriesSel = $('book-series-select').value;
    const seriesVal = seriesSel === '__new__'
      ? $('book-series-new').value.trim()
      : seriesSel;

    const isStandalone = $('book-standalone').checked;

    const payload = {
      title: $('book-title').value.trim(),
      author: $('book-author').value.trim(),
      owner: $('book-owner').value,
      language: $('book-language').value.trim() || 'Русский',
      genre: $('book-genre').value.trim() || null,
      publisher: $('book-publisher').value.trim() || null,
      series: seriesVal || null,
      is_standalone: isStandalone,
      cycle_name: isStandalone ? null : ($('book-cycle').value.trim() || null),
      isbn: $('book-isbn').value.trim() || null,
      cover_url: coverUrl
    };

    const id = $('book-id').value;
    const res = id
      ? await db.from('books').update(payload).eq('id', id)
      : await db.from('books').insert(payload);

    if (res.error) throw res.error;

    closeBookModal();
    await loadAllData();
  } catch (err) {
    alert('Ошибка сохранения: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Сохранить';
  }
});

// Поиск по ISBN (Google Books + Open Library)
async function lookupISBN(rawIsbn) {
  const isbn = rawIsbn.replace(/[^0-9Xx]/g, '');
  const statusEl = $('isbn-status');
  if (isbn.length < 10) {
    statusEl.textContent = 'Введите корректный ISBN (10 или 13 цифр)';
    statusEl.classList.remove('hidden');
    return;
  }

  statusEl.textContent = 'Ищу книгу по ISBN...';
  statusEl.classList.remove('hidden');

  const langMap = { ru: 'Русский', en: 'Английский', ja: 'Японский', fr: 'Французский', de: 'Немецкий' };
  let found = null;

  try {
    const gRes = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
    const gData = await gRes.json();
    if (gData.items?.length) {
      const v = gData.items[0].volumeInfo;
      found = {
        title: v.title || '',
        author: (v.authors || []).join(', '),
        publisher: v.publisher || '',
        genre: (v.categories || [])[0] || '',
        language: langMap[v.language] || '',
        cover: (v.imageLinks?.thumbnail || '').replace('http://', 'https://')
      };
    }
  } catch (_) {}

  if (!found) {
    try {
      const oRes = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
      const oData = await oRes.json();
      const info = oData[`ISBN:${isbn}`];
      if (info) {
        found = {
          title: info.title || '',
          author: (info.authors || []).map(a => a.name).join(', '),
          publisher: (info.publishers || [])[0]?.name || '',
          genre: (info.subjects || [])[0]?.name || '',
          language: '',
          cover: info.cover?.medium || info.cover?.large || ''
        };
      }
    } catch (_) {}
  }

  if (!found) {
    statusEl.textContent = 'Книга не найдена в открытых базах — заполни поля вручную.';
    return;
  }

  if (found.title) $('book-title').value = found.title;
  if (found.author) $('book-author').value = found.author;
  if (found.publisher) $('book-publisher').value = found.publisher;
  if (found.genre) $('book-genre').value = found.genre;
  if (found.language) $('book-language').value = found.language;
  if (found.cover) {
    $('book-cover-url').value = found.cover;
    state.pendingCoverFile = null;
    setCoverPreview(found.cover);
  }
  statusEl.textContent = 'Данные подгружены! Проверь и дополни, если нужно.';
}

$('fetch-isbn-btn').addEventListener('click', () => lookupISBN($('book-isbn').value));

// Сканер штрихкодов
$('scan-barcode-btn').addEventListener('click', async () => {
  if (state.scanner) return stopScanner();
  $('scanner-wrap').classList.remove('hidden');

  try {
    state.scanner = new Html5Qrcode('qr-reader');
    await state.scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 110 } },
      (decodedText) => {
        $('book-isbn').value = decodedText;
        stopScanner();
        lookupISBN(decodedText);
      },
      () => {}
    );
  } catch (err) {
    stopScanner();
    alert('Нет доступа к камере. Проверь разрешения браузера.');
  }
});

$('stop-scan-btn').addEventListener('click', stopScanner);

function stopScanner() {
  if (state.scanner) {
    state.scanner.stop().catch(() => {}).finally(() => {
      state.scanner?.clear();
      state.scanner = null;
    });
  }
  $('scanner-wrap').classList.add('hidden');
}

// Горизонтальная рулетка
function getRoulettePool() {
  const owner = $('r-owner').value;
  const genre = $('r-genre').value;
  const lang = $('r-language').value;
  const standalone = $('r-standalone').value;
  const excludeDropped = $('r-exclude-dropped').checked;

  return state.books.filter(b => {
    const mySt = getStatusRecord(b.id, state.user.id);
    if (mySt.is_read) return false;
    if (excludeDropped && mySt.status === 'Заброшена') return false;
    if (owner !== 'Все' && b.owner !== owner) return false;
    if (genre && b.genre !== genre) return false;
    if (lang && b.language !== lang) return false;
    if (standalone === 'true' && !b.is_standalone) return false;
    if (standalone === 'false' && b.is_standalone) return false;
    return true;
  });
}

function updateRouletteInfo() {
  const pool = getRoulettePool();
  $('roulette-pool-info').textContent = pool.length
    ? `Подходит непрочитанных книг: ${pool.length}`
    : 'Под эти фильтры нет ни одной непрочитанной книги';
  $('spin-roulette-btn').disabled = pool.length === 0 || state.isSpinning;
}

$('open-roulette-btn').addEventListener('click', () => {
  $('roulette-winner').classList.add('hidden');
  $('roulette-track').style.transition = 'none';
  $('roulette-track').style.transform = 'translateX(0)';
  $('roulette-track').innerHTML = `<div class="roulette-placeholder">Нажми «Крутить», чтобы выбрать книгу ✨</div>`;
  updateRouletteInfo();
  $('roulette-modal-backdrop').classList.remove('hidden');
});

$('close-roulette-btn').addEventListener('click', () => {
  $('roulette-modal-backdrop').classList.add('hidden');
});

['r-owner', 'r-genre', 'r-language', 'r-standalone', 'r-exclude-dropped'].forEach(id => {
  $(id).addEventListener('change', updateRouletteInfo);
});

$('spin-roulette-btn').addEventListener('click', () => {
  const pool = getRoulettePool();
  if (!pool.length || state.isSpinning) return;

  state.isSpinning = true;
  $('spin-roulette-btn').disabled = true;
  $('roulette-winner').classList.add('hidden');

  const winner = pool[Math.floor(Math.random() * pool.length)];
  const totalItems = 45;
  const winnerIndex = 36;
  const sequence = [];

  for (let i = 0; i < totalItems; i++) {
    sequence.push(i === winnerIndex ? winner : pool[Math.floor(Math.random() * pool.length)]);
  }

  const track = $('roulette-track');
  track.style.transition = 'none';
  track.style.transform = 'translateX(0)';
  track.innerHTML = sequence.map(b => `
    <div class="r-item">
      <div class="r-item-cover">
        ${b.cover_url
          ? `<img src="${esc(b.cover_url)}" alt="">`
          : `<span class="cover-fallback-title" style="font-size:0.7rem;">${esc(b.title)}</span>`
        }
      </div>
      <div class="r-item-title">${esc(b.title)}</div>
    </div>
  `).join('');

  const itemStep = 124; // 112px ширина + 12px gap
  const viewportWidth = track.parentElement.clientWidth;
  const randomOffset = (Math.random() - 0.5) * 60;
  const targetX = (winnerIndex * itemStep + 12 + 56) - (viewportWidth / 2) + randomOffset;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      track.style.transition = 'transform 4.4s cubic-bezier(0.12, 0.85, 0.16, 1)';
      track.style.transform = `translateX(-${Math.max(0, targetX)}px)`;
    });
  });

  setTimeout(() => {
    state.isSpinning = false;
    $('spin-roulette-btn').disabled = false;
    const winBox = $('roulette-winner');
    winBox.innerHTML = `
      <div>
        <div class="muted" style="font-size:0.78rem;">Выпала книга ✨</div>
        <strong>${esc(winner.title)}</strong>
        <div class="muted" style="font-size:0.85rem;">${esc(winner.author)}</div>
      </div>
      <button class="btn btn-primary btn-sm" id="open-winner-btn">Открыть</button>
    `;
    winBox.classList.remove('hidden');
    $('open-winner-btn').addEventListener('click', () => {
      $('roulette-modal-backdrop').classList.add('hidden');
      openDrawer(winner.id);
    });
  }, 4550);
});

init();
