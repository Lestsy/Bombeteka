const SUPABASE_URL = 'https://xiuhnmcjilwpgvdrlyab.supabase.co';
const SUPABASE_KEY = 'sb_publishable_OOfsRozoWUGY0OwtoTUNew_jTeYTHhr';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Базовые списки (по алфавиту)
const DEFAULT_GENRES = [
  'Антиутопия', 'Биография', 'Графический роман', 'Детектив', 'Драма',
  'Исторический роман', 'Классика', 'Комикс', 'Любовный роман', 'Манга',
  'Мистика', 'Научпоп', 'Нон-фикшн', 'Поэзия', 'Приключения',
  'Психология', 'Реализм', 'Саморазвитие', 'Сказка', 'Триллер',
  'Ужасы', 'Фантастика', 'Фэнтези', 'Юмор', 'Янг-эдалт'
];

const DEFAULT_PUBLISHERS = [
  'Азбука', 'Альпина Паблишер', 'АСТ', 'Белая ворона', 'Бомбора',
  'Вита Нова', 'Время', 'Иностранка', 'Инспирия', 'Истари Комикс',
  'Клевер', 'КоЛибри', 'Комильфо', 'КомпасГид', 'Лайвбук',
  'Махаон', 'МИФ', 'Нигма', 'НЛО', 'Поляндрия',
  'Попкорн Букс', 'Редакция Елены Шубиной', 'Рипол Классик', 'Росмэн',
  'Самокат', 'Синдбад', 'Фантом Пресс', 'Эксмо', 'XL Media'
];

const DEFAULT_LANGUAGES = [
  'Английский', 'Испанский', 'Итальянский', 'Китайский',
  'Корейский', 'Немецкий', 'Русский', 'Французский', 'Японский'
];

const THEMES = {
  blue: {
    color: '#63B3ED',
    icon: '☁️',
    garland: false,
    ambient: null,
    burst: ['✦', '☁️', '✨'],
    burstColors: ['#63B3ED', '#90CDF4', '#4A9FE0']
  },
  peach: {
    color: '#F28BA8',
    icon: '🌸',
    garland: false,
    ambient: null,
    burst: ['✿', '🌸', '✨'],
    burstColors: ['#F28BA8', '#FBC7D6', '#E47293']
  },
  dark: {
    color: '#121A23',
    icon: '🌙',
    garland: false,
    ambient: null,
    burst: ['✧', '🌙', '✨'],
    burstColors: ['#63B3ED', '#A5D5FA', '#F5D594']
  },
  pine: {
    color: '#0E1A16',
    icon: '🎄',
    garland: true,
    ambient: { mode: 'twinkle', symbols: ['✦', '✧', '·'], color: '#F5D594', count: 18, opacity: 0.46 },
    burst: ['🎄', '✨', '✦'],
    burstColors: ['#E4B45A', '#F5D594', '#6CC497']
  },
  gingerbread: {
    color: '#FBF5EC',
    icon: '🍪',
    garland: true,
    ambient: { mode: 'fall', symbols: ['❅', '✦', '·'], color: '#C89B6B', count: 14, opacity: 0.34 },
    burst: ['🍪', '🌲', '✨'],
    burstColors: ['#2F6E57', '#C85A4B', '#D9A05B']
  },
  mulled: {
    color: '#FCF3F4',
    icon: '🍷',
    garland: true,
    ambient: { mode: 'rise', symbols: ['✦', '✧', '·'], color: '#D49456', count: 15, opacity: 0.36 },
    burst: ['🍷', '✨', '✦'],
    burstColors: ['#A93B52', '#E4B45A', '#D96B7F']
  },
  frost: {
    color: '#F2F7FA',
    icon: '❄️',
    garland: false,
    ambient: { mode: 'fall', symbols: ['❄️', '❅', '❆', '·'], color: '#7FAFC0', count: 18, opacity: 0.42 },
    burst: ['❄️', '❅', '✨'],
    burstColors: ['#4A838A', '#8CC0CE', '#C85A6E']
  }
};
const COVER_PRESETS = {
  low: { maxWidth: 320, quality: 0.68 },
  medium: { maxWidth: 450, quality: 0.78 },
  high: { maxWidth: 680, quality: 0.86 }
};

// Состояние приложения
const state = {
  user: null,
  profiles: [],
  books: [],
  statuses: [],
  dictionaries: { genre: [], publisher: [] },
  activeTab: 'home',
  theme: localStorage.getItem('bombeteka_theme') || 'blue',
  animations: localStorage.getItem('bombeteka_animations') !== 'false',
  viewMode: localStorage.getItem('bombeteka_view') || 'grid',
  coverQuality: localStorage.getItem('bombeteka_cover_quality') || 'medium',
  ownerTab: 'Все',
  onlyDuplicates: false,
  sortBy: 'newest',
  search: '',
  filters: {
    genre: '', author: '', language: '', publisher: '',
    series: '', cycle: '', standalone: '', read: '', status: ''
  },
  rouletteGenre: '',
  activeBookId: null,
  pendingCoverBlob: null,
  isCompressingCover: false,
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

const sortRu = (arr) => [...arr].sort((a, b) => a.localeCompare(b, 'ru', { sensitivity: 'base' }));

function getBookGenres(book) {
  if (Array.isArray(book.genres) && book.genres.length) {
    return book.genres.map(g => String(g).trim()).filter(Boolean);
  }
  if (book.genre) {
    return String(book.genre).split(',').map(g => g.trim()).filter(Boolean);
  }
  return [];
}

function getCycleNum(book) {
  if (book.cycle_number === null || book.cycle_number === undefined || book.cycle_number === '') {
    return null;
  }
  const n = Number(book.cycle_number);
  return Number.isFinite(n) ? n : null;
}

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

// ==========================================
// Поиск дубликатов (совпадение ISBN или Название + Автор)
// ==========================================
function normalizeTitle(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^а-яa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAuthor(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^а-яa-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

function getDuplicateGroups(booksList) {
  const n = booksList.length;
  if (n < 2) return [];

  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const unite = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  const isbnMap = new Map();
  const titleAuthorMap = new Map();

  for (let i = 0; i < n; i++) {
    const b = booksList[i];
    const cleanIsbn = String(b.isbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    if (cleanIsbn.length >= 10) {
      if (isbnMap.has(cleanIsbn)) unite(i, isbnMap.get(cleanIsbn));
      else isbnMap.set(cleanIsbn, i);
    }

    const nt = normalizeTitle(b.title);
    const na = normalizeAuthor(b.author);
    if (nt) {
      const key = `${nt}||${na}`;
      if (titleAuthorMap.has(key)) unite(i, titleAuthorMap.get(key));
      else titleAuthorMap.set(key, i);
    }
  }

  const buckets = new Map();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (!buckets.has(root)) buckets.set(root, []);
    buckets.get(root).push(booksList[i]);
  }

  const groups = [];
  for (const items of buckets.values()) {
    if (items.length >= 2) {
      items.sort((a, b) => (a.owner || '').localeCompare(b.owner || '', 'ru'));
      groups.push({
        title: items[0].title,
        author: items[0].author,
        items
      });
    }
  }

  groups.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ru', { sensitivity: 'base' }));
  return groups;
}

// ==========================================
// Кастомный выпадающий список (не закрывается при выборе нескольких галочек)
// ==========================================
const allCombos = [];

class CustomDropdown {
  constructor(mountId, config) {
    this.root = $(mountId);
    this.mode = config.mode || 'single'; // 'single' | 'multi'
    this.placeholder = config.placeholder || 'Выбрать...';
    this.searchPlaceholder = config.searchPlaceholder || (config.allowAdd === false ? 'Поиск...' : 'Поиск или ввести своё...');
    this.allowEmpty = config.allowEmpty !== false;
    this.allowAdd = config.allowAdd !== false;
    this.emptyLabel = config.emptyLabel || 'Не указано';
    this.onAddNew = config.onAddNew || null;
    this.onChange = config.onChange || null;
    this.options = [];
    this.value = this.mode === 'multi' ? [] : '';
    this.isOpen = false;
    this.query = '';

    this.root.className = 'combo';
    this.root.innerHTML = `
      <button type="button" class="combo-trigger">
        <span class="combo-value placeholder">${esc(this.placeholder)}</span>
        <span class="combo-arrow">▾</span>
      </button>
      <div class="combo-menu hidden">
        <input type="search" class="combo-search" placeholder="${esc(this.searchPlaceholder)}">
        <div class="combo-list"></div>
        <button type="button" class="combo-add-btn hidden"></button>
        ${this.mode === 'multi' ? '<button type="button" class="combo-done-btn">Готово</button>' : ''}
      </div>
    `;

    this.trigger = this.root.querySelector('.combo-trigger');
    this.valEl = this.root.querySelector('.combo-value');
    this.menu = this.root.querySelector('.combo-menu');
    this.searchEl = this.root.querySelector('.combo-search');
    this.listEl = this.root.querySelector('.combo-list');
    this.addBtn = this.root.querySelector('.combo-add-btn');
    this.doneBtn = this.root.querySelector('.combo-done-btn');

    // Не даём кликам внутри меню всплывать к document и закрывать список
    this.menu.addEventListener('click', (e) => e.stopPropagation());

    this.trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    this.searchEl.addEventListener('input', (e) => {
      this.query = e.target.value;
      this.renderList();
    });

    this.searchEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (this.allowAdd && !this.addBtn.classList.contains('hidden')) {
          this.addBtn.click();
        }
      }
    });

    this.addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleAddNew();
    });

    if (this.doneBtn) {
      this.doneBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.close();
      });
    }

    allCombos.push(this);
  }

  setOptions(list) {
    const clean = [...new Set(list.map(x => String(x || '').trim()).filter(Boolean))];
    this.options = sortRu(clean);
    if (this.isOpen) this.renderList();
  }

  setValue(val) {
    if (this.mode === 'multi') {
      const arr = Array.isArray(val) ? val.map(x => String(x).trim()).filter(Boolean) : [];
      this.value = [...new Set(arr)];
      if (this.allowAdd) {
        arr.forEach(item => {
          if (!this.options.some(o => o.toLowerCase() === item.toLowerCase())) {
            this.options = sortRu([...this.options, item]);
          }
        });
      }
    } else {
      const str = String(val || '').trim();
      this.value = str;
      if (this.allowAdd && str && !this.options.some(o => o.toLowerCase() === str.toLowerCase())) {
        this.options = sortRu([...this.options, str]);
      }
    }
    this.renderTrigger();
    if (this.isOpen) this.renderList();
  }

  getValue() {
    return this.mode === 'multi' ? [...this.value] : this.value;
  }

  open() {
    allCombos.forEach(c => { if (c !== this) c.close(); });
    this.isOpen = true;
    this.query = '';
    this.searchEl.value = '';
    this.root.classList.add('open');
    this.menu.classList.remove('hidden');
    this.renderList();
    if (window.innerWidth >= 768) {
      this.searchEl.focus();
    }
  }

  close() {
    this.isOpen = false;
    this.root.classList.remove('open');
    this.menu.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  renderTrigger() {
    if (this.mode === 'multi') {
      if (this.value.length) {
        this.valEl.textContent = sortRu(this.value).join(', ');
        this.valEl.classList.remove('placeholder');
      } else {
        this.valEl.textContent = this.placeholder;
        this.valEl.classList.add('placeholder');
      }
    } else {
      if (this.value) {
        this.valEl.textContent = this.value;
        this.valEl.classList.remove('placeholder');
      } else {
        this.valEl.textContent = this.placeholder;
        this.valEl.classList.add('placeholder');
      }
    }
  }

  renderList() {
    const prevScroll = this.listEl.scrollTop;
    const q = this.query.trim().toLowerCase();
    const filtered = this.options.filter(opt => opt.toLowerCase().includes(q));
    const exactMatch = this.options.some(opt => opt.toLowerCase() === q);

    let html = '';
    if (this.mode === 'single' && this.allowEmpty && !q) {
      const sel = !this.value;
      html += `
        <button type="button" class="combo-item ${sel ? 'selected' : ''}" data-val="">
          <span class="indicator-radio"></span>
          <span>${esc(this.emptyLabel)}</span>
        </button>
      `;
    }

    if (filtered.length) {
      html += filtered.map(opt => {
        const isSel = this.mode === 'multi'
          ? this.value.includes(opt)
          : this.value === opt;
        const ind = this.mode === 'multi'
          ? `<span class="indicator-check">${isSel ? '✓' : ''}</span>`
          : `<span class="indicator-radio"></span>`;
        return `
          <button type="button" class="combo-item ${isSel ? 'selected' : ''}" data-val="${esc(opt)}">
            ${ind}
            <span>${esc(opt)}</span>
          </button>
        `;
      }).join('');
    } else if (!q) {
      html += `<div class="combo-empty">${this.allowAdd ? 'Список пуст — введите название выше' : 'Пока пусто'}</div>`;
    } else {
      html += `<div class="combo-empty">Ничего не найдено</div>`;
    }

    this.listEl.innerHTML = html;
    this.listEl.scrollTop = prevScroll;

    this.listEl.querySelectorAll('.combo-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectItem(btn.dataset.val);
      });
    });

    if (this.allowAdd && q && !exactMatch) {
      this.addBtn.textContent = `+ Добавить «${this.query.trim()}»`;
      this.addBtn.classList.remove('hidden');
    } else {
      this.addBtn.classList.add('hidden');
    }
  }

  selectItem(val) {
    if (this.mode === 'multi') {
      if (this.value.includes(val)) {
        this.value = this.value.filter(v => v !== val);
      } else {
        this.value.push(val);
      }
      this.renderTrigger();
      this.renderList();
    } else {
      this.value = val;
      this.renderTrigger();
      this.close();
    }
    if (this.onChange) this.onChange(this.getValue());
  }

  async handleAddNew() {
    if (!this.allowAdd) return;
    const newVal = this.query.trim();
    if (!newVal) return;
    if (!this.options.some(o => o.toLowerCase() === newVal.toLowerCase())) {
      this.options = sortRu([...this.options, newVal]);
    }
    if (this.onAddNew) {
      await this.onAddNew(newVal);
    }
    if (this.mode === 'multi') {
      if (!this.value.includes(newVal)) this.value.push(newVal);
      this.query = '';
      this.searchEl.value = '';
      this.renderTrigger();
      this.renderList();
    } else {
      this.value = newVal;
      this.renderTrigger();
      this.close();
    }
    if (this.onChange) this.onChange(this.getValue());
  }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.combo')) {
    allCombos.forEach(c => c.close());
  }
});

// Списки формы добавления/редактирования
const combos = {
  author: new CustomDropdown('combo-author', {
    mode: 'single', placeholder: 'Выберите или добавьте автора', allowEmpty: false
  }),
  language: new CustomDropdown('combo-language', {
    mode: 'single', placeholder: 'Русский', allowEmpty: false
  }),
  genres: new CustomDropdown('combo-genres', {
    mode: 'multi',
    placeholder: 'Выберите жанры...',
    onAddNew: (name) => saveDictionaryItem('genre', name)
  }),
  publisher: new CustomDropdown('combo-publisher', {
    mode: 'single',
    placeholder: 'Выберите издательство',
    emptyLabel: 'Не указано',
    onAddNew: (name) => saveDictionaryItem('publisher', name)
  }),
  series: new CustomDropdown('combo-series', {
    mode: 'single', placeholder: 'Без серии', emptyLabel: 'Без серии'
  }),
  cycle: new CustomDropdown('combo-cycle', {
    mode: 'single', placeholder: 'Выберите или добавьте цикл', emptyLabel: 'Не указан'
  })
};

// Списки с поиском в фильтрах на главной
const filterCombos = {
  genre: new CustomDropdown('filter-genre', {
    mode: 'single', placeholder: 'Все', emptyLabel: 'Все', allowAdd: false,
    searchPlaceholder: 'Поиск жанра...',
    onChange: (val) => { state.filters.genre = val; renderBooks(); }
  }),
  author: new CustomDropdown('filter-author', {
    mode: 'single', placeholder: 'Все', emptyLabel: 'Все', allowAdd: false,
    searchPlaceholder: 'Поиск автора...',
    onChange: (val) => { state.filters.author = val; renderBooks(); }
  }),
  publisher: new CustomDropdown('filter-publisher', {
    mode: 'single', placeholder: 'Все', emptyLabel: 'Все', allowAdd: false,
    searchPlaceholder: 'Поиск издательства...',
    onChange: (val) => { state.filters.publisher = val; renderBooks(); }
  }),
  series: new CustomDropdown('filter-series', {
    mode: 'single', placeholder: 'Все', emptyLabel: 'Все', allowAdd: false,
    searchPlaceholder: 'Поиск серии...',
    onChange: (val) => { state.filters.series = val; renderBooks(); }
  }),
  cycle: new CustomDropdown('filter-cycle', {
    mode: 'single', placeholder: 'Все', emptyLabel: 'Все', allowAdd: false,
    searchPlaceholder: 'Поиск цикла...',
    onChange: (val) => { state.filters.cycle = val; renderBooks(); }
  })
};

// Поиск по жанру в рулетке
const rouletteGenreCombo = new CustomDropdown('r-genre', {
  mode: 'single', placeholder: 'Любой', emptyLabel: 'Любой', allowAdd: false,
  searchPlaceholder: 'Поиск жанра...',
  onChange: (val) => { state.rouletteGenre = val; updateRouletteInfo(); }
});

async function saveDictionaryItem(type, name) {
  if (!state.dictionaries[type].includes(name)) {
    state.dictionaries[type].push(name);
  }
  await db.from('dictionaries').upsert({ type, name }, { onConflict: 'type,name' });
}

// ==========================================
// Тема, вид списка, качество обложек, навигация
// ==========================================
function applyTheme(theme) {
  const valid = THEMES[theme] ? theme : 'blue';
  const cfg = THEMES[valid];
  state.theme = valid;
  localStorage.setItem('bombeteka_theme', valid);
  document.documentElement.setAttribute('data-theme', valid);
  $('meta-theme-color').setAttribute('content', cfg.color);

  if ($('brand-icon')) $('brand-icon').textContent = cfg.icon;
  if ($('auth-logo')) $('auth-logo').textContent = `${cfg.icon}📚`;

  document.querySelectorAll('#theme-picker .theme-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === valid);
  });

  renderThemeAmbient();
}

function applyAnimations(enabled) {
  state.animations = Boolean(enabled);
  localStorage.setItem('bombeteka_animations', String(state.animations));
  if ($('animations-toggle')) $('animations-toggle').checked = state.animations;
  renderThemeAmbient();
}

function renderThemeAmbient() {
  const layer = $('theme-ambient');
  if (!layer) return;
  const cfg = THEMES[state.theme] || THEMES.blue;

  if (!state.animations || (!cfg.garland && !cfg.ambient)) {
    layer.innerHTML = '';
    return;
  }

  let html = '';

  if (cfg.garland) {
    const bulbsCount = window.innerWidth >= 900 ? 22 : 12;
    html += `<div class="theme-garland">${'<span class="garland-bulb"></span>'.repeat(bulbsCount)}</div>`;
  }

  if (cfg.ambient) {
    const { mode, symbols, color, count, opacity } = cfg.ambient;
    for (let i = 0; i < count; i++) {
      const sym = symbols[i % symbols.length];
      const left = ((i + 0.5) * (100 / count) + (Math.random() * 6 - 3)).toFixed(1);
      const size = mode === 'twinkle' ? (9 + Math.random() * 8) : (10 + Math.random() * 10);
      const dur = mode === 'twinkle' ? (3.5 + Math.random() * 4) : (9 + Math.random() * 8);
      const delay = -(Math.random() * dur);
      const drift = (Math.random() * 50 - 25).toFixed(0);
      const topStyle = mode === 'twinkle' ? `top:${(8 + Math.random() * 82).toFixed(1)}%;` : '';

      html += `<span class="ambient-particle mode-${mode}" style="left:${left}%;${topStyle}font-size:${size.toFixed(0)}px;color:${color};--dur:${dur.toFixed(1)}s;--delay:${delay.toFixed(1)}s;--drift:${drift}px;--op:${opacity};">${sym}</span>`;
    }
  }

  layer.innerHTML = html;
}

function triggerRouletteCelebration() {
  if (!state.animations) return;
  const cfg = THEMES[state.theme] || THEMES.blue;
  const wrap = document.createElement('div');
  wrap.className = 'roulette-burst';

  const total = 22;
  for (let i = 0; i < total; i++) {
    const angle = (Math.PI * 2 * i) / total + (Math.random() * 0.25 - 0.12);
    const dist = 75 + Math.random() * 125;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist;
    const rot = Math.round(Math.random() * 240 - 120);
    const sym = cfg.burst[i % cfg.burst.length];
    const col = cfg.burstColors[i % cfg.burstColors.length];
    const size = Math.round(14 + Math.random() * 10);

    const el = document.createElement('span');
    el.className = 'burst-piece';
    el.textContent = sym;
    el.style.setProperty('--tx', `${tx.toFixed(0)}px`);
    el.style.setProperty('--ty', `${ty.toFixed(0)}px`);
    el.style.setProperty('--rot', `${rot}deg`);
    el.style.setProperty('--color', col);
    el.style.setProperty('--size', `${size}px`);
    wrap.appendChild(el);
  }

  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 1450);
}

function applyViewMode(mode) {
  const valid = mode === 'list' ? 'list' : 'grid';
  state.viewMode = valid;
  localStorage.setItem('bombeteka_view', valid);
  $('books-grid').classList.toggle('list-view', valid === 'list');

  document.querySelectorAll('#view-mode-picker .segmented-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === valid);
  });
}

function applyCoverQuality(q) {
  const valid = COVER_PRESETS[q] ? q : 'medium';
  state.coverQuality = valid;
  localStorage.setItem('bombeteka_cover_quality', valid);
  document.querySelectorAll('#cover-quality-picker .segmented-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.quality === valid);
  });
}

function switchTab(tabName) {
  state.activeTab = tabName;
  allCombos.forEach(c => c.close());
  ['home', 'roulette', 'settings'].forEach(t => {
    $(`tab-${t}`).classList.toggle('hidden', t !== tabName);
  });
  document.querySelectorAll('#bottom-nav .nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  if (tabName === 'roulette') updateRouletteInfo();
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateScrollTopBtn();
}

$('bottom-nav').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-btn');
  if (btn) switchTab(btn.dataset.tab);
});

$('theme-picker').addEventListener('click', (e) => {
  const btn = e.target.closest('.theme-option');
  if (btn) applyTheme(btn.dataset.theme);
});

$('animations-toggle').addEventListener('change', (e) => applyAnimations(e.target.checked));

$('view-mode-picker').addEventListener('click', (e) => {
  const btn = e.target.closest('.segmented-btn');
  if (btn) applyViewMode(btn.dataset.view);
});

$('cover-quality-picker').addEventListener('click', (e) => {
  const btn = e.target.closest('.segmented-btn');
  if (btn) applyCoverQuality(btn.dataset.quality);
});

function updateScrollTopBtn() {
  const show = state.activeTab === 'home' && window.scrollY > 280;
  $('scroll-top-btn').classList.toggle('hidden', !show);
}

window.addEventListener('scroll', updateScrollTopBtn, { passive: true });
$('scroll-top-btn').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ==========================================
// Инициализация и авторизация
// ==========================================
async function init() {
  applyTheme(state.theme);
  applyAnimations(state.animations);
  applyViewMode(state.viewMode);
  applyCoverQuality(state.coverQuality);

  const { data: { session } } = await db.auth.getSession();
  if (session?.user) {
    await onSignedIn(session.user);
  } else {
    showAuth();
  }

  db.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT') {
      state.user = null;
      showAuth();
      return;
    }
    if (session?.user) {
      if (!state.user || state.user.id !== session.user.id) {
        await onSignedIn(session.user);
      } else {
        state.user = session.user;
      }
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
  switchTab('home');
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
  if (!confirm('Точно выйти из аккаунта?')) return;
  await db.auth.signOut();
});

// ==========================================
// Загрузка данных и справочников
// ==========================================
async function loadAllData() {
  const [profRes, booksRes, statRes, dictRes] = await Promise.all([
    db.from('profiles').select('*'),
    db.from('books').select('*').order('created_at', { ascending: false }),
    db.from('user_book_status').select('*'),
    db.from('dictionaries').select('*')
  ]);

  if (profRes.data) state.profiles = profRes.data;
  if (booksRes.data) state.books = booksRes.data;
  if (statRes.data) state.statuses = statRes.data;

  state.dictionaries = { genre: [], publisher: [] };
  if (dictRes.data) {
    dictRes.data.forEach(item => {
      if (state.dictionaries[item.type]) {
        state.dictionaries[item.type].push(item.name);
      }
    });
  }

  const me = getMyProfile();
  $('current-user-badge').textContent = me.name;
  $('settings-account-info').textContent = `Вы вошли как ${me.name} (${state.user?.email || ''})`;

  populateDynamicOptions();
  renderBooks();
  updateRouletteInfo();
  if (state.activeBookId) renderDrawer(state.activeBookId);
}

function uniqueFieldValues(field) {
  return sortRu([...new Set(state.books.map(b => (b[field] || '').trim()).filter(Boolean))]);
}

function fillSelect(selectEl, values, defaultLabel) {
  const prev = selectEl.value;
  selectEl.innerHTML = `<option value="">${defaultLabel}</option>` +
    values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  if (values.includes(prev)) selectEl.value = prev;
}

function populateDynamicOptions() {
  const bookGenres = state.books.flatMap(getBookGenres);
  const allGenres = sortRu([...new Set([...DEFAULT_GENRES, ...state.dictionaries.genre, ...bookGenres])]);
  const filterGenres = sortRu([...new Set(bookGenres)]);

  const authors = uniqueFieldValues('author');
  const languages = uniqueFieldValues('language');
  const allLanguages = sortRu([...new Set([...DEFAULT_LANGUAGES, ...languages])]);

  const bookPublishers = uniqueFieldValues('publisher');
  const allPublishers = sortRu([...new Set([...DEFAULT_PUBLISHERS, ...state.dictionaries.publisher, ...bookPublishers])]);

  const series = uniqueFieldValues('series');
  const cycles = uniqueFieldValues('cycle_name');

  filterCombos.genre.setOptions(filterGenres.length ? filterGenres : allGenres);
  filterCombos.author.setOptions(authors);
  filterCombos.publisher.setOptions(bookPublishers);
  filterCombos.series.setOptions(series);
  filterCombos.cycle.setOptions(cycles);

  rouletteGenreCombo.setOptions(filterGenres.length ? filterGenres : allGenres);

  fillSelect($('filter-language'), languages, 'Все');
  fillSelect($('r-language'), languages, 'Любой');

  combos.author.setOptions(authors);
  combos.language.setOptions(allLanguages);
  combos.genres.setOptions(allGenres);
  combos.publisher.setOptions(allPublishers);
  combos.series.setOptions(series);
  combos.cycle.setOptions(cycles);
}

// ==========================================
// Фильтрация, дубликаты, сортировка и рендер книг
// ==========================================
function getFilteredBooks() {
  const q = state.search.trim().toLowerCase();
  const f = state.filters;

  const list = state.books.filter(b => {
    if (state.ownerTab !== 'Все' && b.owner !== state.ownerTab) return false;
    if (f.genre && !getBookGenres(b).includes(f.genre)) return false;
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
      const hay = [
        b.title, b.author, b.publisher, b.series, b.cycle_name,
        ...getBookGenres(b), b.isbn
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (state.sortBy === 'oldest') {
      return new Date(a.created_at) - new Date(b.created_at);
    }
    if (state.sortBy === 'alpha') {
      const byAuthor = (a.author || '').localeCompare(b.author || '', 'ru', { sensitivity: 'base' });
      if (byAuthor !== 0) return byAuthor;
      return (a.title || '').localeCompare(b.title || '', 'ru', { sensitivity: 'base' });
    }
    return new Date(b.created_at) - new Date(a.created_at);
  });

  return list;
}

function renderBookCardHtml(b) {
  return `
    <article class="book-card" data-id="${b.id}">
      <div class="book-cover-wrap">
        <span class="owner-dot-badge ${getDotClass(b.owner)}" title="Хозяин: ${esc(b.owner)}"></span>
        ${b.cover_url
          ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">`
          : `<span class="cover-fallback-title">${esc(b.title)}</span>`
        }
      </div>
      <div class="book-info">
        <div class="book-title">${esc(b.title)}</div>
        <div class="book-author">${esc(b.author)}</div>
        ${b.publisher ? `<div class="book-publisher">${esc(b.publisher)}</div>` : ''}
      </div>
      <span class="row-owner-dot ${getDotClass(b.owner)}" title="Хозяин: ${esc(b.owner)}"></span>
    </article>
  `;
}

function updateDuplicatesButton() {
  const scope = state.ownerTab === 'Все'
    ? state.books
    : state.books.filter(b => b.owner === state.ownerTab);
  const groups = getDuplicateGroups(scope);
  const totalCopies = groups.reduce((sum, g) => sum + g.items.length, 0);

  const btn = $('duplicates-btn');
  btn.textContent = totalCopies > 0 ? `Дубликаты (${totalCopies})` : 'Дубликаты';
  btn.classList.toggle('btn-primary', state.onlyDuplicates);
  btn.classList.toggle('btn-soft', !state.onlyDuplicates);
}

function renderBooks() {
  updateDuplicatesButton();
  const list = getFilteredBooks();
  const grid = $('books-grid');

  if (state.onlyDuplicates) {
    const groups = getDuplicateGroups(list);
    const totalCopies = groups.reduce((sum, g) => sum + g.items.length, 0);
    const countText = `Дубликатов: ${totalCopies} (${groups.length} групп)`;
    $('books-count').textContent = countText;
    $('books-count-top').textContent = countText;

    $('duplicates-banner').classList.remove('hidden');
    $('duplicates-banner-text').textContent = groups.length
      ? `Найдено одинаковых книг: ${totalCopies} шт. (групп: ${groups.length})`
      : 'В этом разделе дубликатов не найдено ✨';

    grid.classList.add('duplicates-mode');

    if (!groups.length) {
      grid.innerHTML = '';
      $('empty-state-text').textContent = 'Одинаковых книг в этом разделе нет';
      $('empty-state').classList.remove('hidden');
      return;
    }

    $('empty-state').classList.add('hidden');
    grid.innerHTML = groups.map(g => `
      <div class="dup-group">
        <div class="dup-group-header">
          <span class="dup-group-title">${esc(g.title)}${g.author ? ` · ${esc(g.author)}` : ''}</span>
          <span class="dup-group-count">${g.items.length} шт.</span>
        </div>
        <div class="dup-group-cards">
          ${g.items.map(renderBookCardHtml).join('')}
        </div>
      </div>
    `).join('');
  } else {
    $('duplicates-banner').classList.add('hidden');
    grid.classList.remove('duplicates-mode');

    const countText = `Книг: ${list.length} из ${state.books.length}`;
    $('books-count').textContent = countText;
    $('books-count-top').textContent = countText;

    if (!list.length) {
      grid.innerHTML = '';
      $('empty-state-text').textContent = 'Книг пока нет или ничего не нашлось';
      $('empty-state').classList.remove('hidden');
      return;
    }

    $('empty-state').classList.add('hidden');
    grid.innerHTML = list.map(renderBookCardHtml).join('');
  }

  grid.querySelectorAll('.book-card').forEach(card => {
    card.addEventListener('click', () => openDrawer(card.dataset.id));
  });
}

// События вкладок, поиска, дубликатов, сортировки и фильтров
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

$('duplicates-btn').addEventListener('click', () => {
  state.onlyDuplicates = !state.onlyDuplicates;
  renderBooks();
});

$('exit-duplicates-btn').addEventListener('click', () => {
  state.onlyDuplicates = false;
  renderBooks();
});

$('sort-select').addEventListener('change', (e) => {
  state.sortBy = e.target.value;
  renderBooks();
});

$('toggle-filters-btn').addEventListener('click', () => {
  $('filters-panel').classList.toggle('hidden');
});

['language', 'standalone', 'read', 'status'].forEach(key => {
  $(`filter-${key}`).addEventListener('change', (e) => {
    state.filters[key] = e.target.value;
    renderBooks();
  });
});

$('reset-filters-btn').addEventListener('click', () => {
  Object.keys(state.filters).forEach(k => { state.filters[k] = ''; });
  ['language', 'standalone', 'read', 'status'].forEach(k => { $(`filter-${k}`).value = ''; });
  Object.values(filterCombos).forEach(c => c.setValue(''));
  $('search-input').value = '';
  state.search = '';
  state.onlyDuplicates = false;
  renderBooks();
});

// ==========================================
// Шторка (телефон) / Модалка по центру (десктоп)
// ==========================================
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
  const genresList = getBookGenres(book);
  const cNum = getCycleNum(book);
  const cycleDisplay = book.is_standalone
    ? 'Одиночка'
    : `${book.cycle_name || 'Цикл'}${cNum !== null ? ` · №${cNum}` : ''}`;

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
      <div style="grid-column: 1 / -1;">
        <div class="info-item-label">Жанры</div>
        <div class="info-item-val">${genresList.length ? esc(genresList.join(', ')) : '—'}</div>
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
        <div class="info-item-val">${esc(cycleDisplay)}</div>
      </div>
      <div>
        <div class="info-item-label">ISBN</div>
        <div class="info-item-val">${esc(book.isbn || '—')}</div>
      </div>
    </div>

    <div class="statuses-section">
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

  $('drawer-my-read').addEventListener('change', async (e) => {
    const isRead = e.target.checked;
    const newStatus = isRead ? '—' : $('drawer-my-status').value;
    await saveMyStatus(book.id, isRead, newStatus);
  });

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
  updateRouletteInfo();
}

// ==========================================
// Модалка добавления / редактирования книги и обложки
// ==========================================
function openBookModal(book = null) {
  stopScanner();
  allCombos.forEach(c => c.close());
  state.pendingCoverBlob = null;
  state.isCompressingCover = false;
  $('book-form').reset();
  $('isbn-status').classList.add('hidden');
  $('title-search-status').classList.add('hidden');
  $('title-search-results').classList.add('hidden');
  $('book-form-error').classList.add('hidden');
  setCoverStatus('');

  if (book) {
    $('book-modal-title').textContent = 'Редактировать книгу';
    $('book-id').value = book.id;
    $('book-isbn').value = book.isbn || '';
    $('book-title').value = book.title || '';
    $('book-owner').value = book.owner || 'Леся';
    $('book-standalone').checked = book.is_standalone !== false;
    $('book-cycle-number').value = getCycleNum(book) ?? '';
    $('book-cover-url').value = book.cover_url || '';

    combos.author.setValue(book.author || '');
    combos.language.setValue(book.language || 'Русский');
    combos.genres.setValue(getBookGenres(book));
    combos.publisher.setValue(book.publisher || '');
    combos.series.setValue(book.series || '');
    combos.cycle.setValue(book.cycle_name || '');
    setCoverPreview(book.cover_url || '');
  } else {
    $('book-modal-title').textContent = 'Новая книга';
    $('book-id').value = '';
    const me = getMyProfile();
    $('book-owner').value = (me.name === 'Леся' || me.name === 'Саша') ? me.name : 'Леся';
    $('book-standalone').checked = true;
    $('book-cycle-number').value = '';

    combos.author.setValue('');
    combos.language.setValue('Русский');
    combos.genres.setValue([]);
    combos.publisher.setValue('');
    combos.series.setValue('');
    combos.cycle.setValue('');
    setCoverPreview('');
  }

  toggleCycleField();
  $('book-modal-backdrop').classList.remove('hidden');
}

function closeBookModal() {
  stopScanner();
  allCombos.forEach(c => c.close());
  $('book-modal-backdrop').classList.add('hidden');
}

function toggleCycleField() {
  const isStandalone = $('book-standalone').checked;
  $('cycle-field-wrap').classList.toggle('hidden', isStandalone);
  if (isStandalone) {
    combos.cycle.setValue('');
    $('book-cycle-number').value = '';
  }
}

$('open-add-btn').addEventListener('click', () => openBookModal(null));
$('close-book-modal-btn').addEventListener('click', closeBookModal);
$('cancel-book-btn').addEventListener('click', closeBookModal);
$('book-standalone').addEventListener('change', toggleCycleField);

function setCoverPreview(src) {
  const box = $('cover-preview');
  box.innerHTML = src ? `<img src="${esc(src)}" alt="Превью">` : `<span>Обложка</span>`;
}

function setCoverStatus(text) {
  const el = $('cover-status');
  if (!text) {
    el.textContent = '';
    el.classList.add('hidden');
  } else {
    el.textContent = text;
    el.classList.remove('hidden');
  }
}

$('book-cover-url').addEventListener('input', (e) => {
  state.pendingCoverBlob = null;
  setCoverStatus('');
  setCoverPreview(e.target.value.trim());
});

function compressImageFile(file) {
  const preset = COVER_PRESETS[state.coverQuality] || COVER_PRESETS.medium;
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = Math.min(1, preset.maxWidth / (img.naturalWidth || img.width || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const finishFromDataUrl = () => {
          const dataUrl = canvas.toDataURL('image/jpeg', preset.quality);
          const byteStr = atob(dataUrl.split(',')[1]);
          const arr = new Uint8Array(byteStr.length);
          for (let i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
          resolve({ blob: new Blob([arr], { type: 'image/jpeg' }), previewUrl: dataUrl });
        };

        if (canvas.toBlob) {
          canvas.toBlob((blob) => {
            if (blob) resolve({ blob, previewUrl: URL.createObjectURL(blob) });
            else finishFromDataUrl();
          }, 'image/jpeg', preset.quality);
        } else {
          finishFromDataUrl();
        }
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Не удалось прочитать фото (если это HEIC, сохрани как JPG/PNG)'));
    };

    img.src = objectUrl;
  });
}

$('book-cover-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  state.isCompressingCover = true;
  state.pendingCoverBlob = null;
  setCoverStatus('Сжимаю фото...');

  try {
    const { blob, previewUrl } = await compressImageFile(file);
    state.pendingCoverBlob = blob;
    setCoverPreview(previewUrl);
    const kb = Math.max(1, Math.round(blob.size / 1024));
    setCoverStatus(`Готово к загрузке (${kb} КБ)`);
  } catch (err) {
    setCoverStatus('Ошибка: ' + err.message);
  } finally {
    state.isCompressingCover = false;
  }
});

$('clear-cover-btn').addEventListener('click', () => {
  state.pendingCoverBlob = null;
  $('book-cover-file').value = '';
  $('book-cover-url').value = '';
  setCoverStatus('');
  setCoverPreview('');
});

async function uploadCoverBlob(blob) {
  let { data: { session } } = await db.auth.getSession();
  if (!session?.access_token) {
    const refreshed = await db.auth.refreshSession();
    session = refreshed.data?.session;
  }
  if (!session?.access_token) {
    throw new Error('Сессия устарела — обнови страницу и войди заново');
  }

  const fileName = `cover_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/covers/${fileName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'image/jpeg',
        'x-upsert': 'true'
      },
      body: blob,
      signal: controller.signal
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Хранилище вернуло ошибку ${res.status}. ${errText.slice(0, 120)}`);
    }

    return `${SUPABASE_URL}/storage/v1/object/public/covers/${fileName}`;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Превышено время ожидания загрузки обложки (15 сек). Проверь интернет или VPN.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Сохранение книги
$('book-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = $('book-form-error');
  errBox.classList.add('hidden');

  if (state.isCompressingCover) {
    errBox.textContent = 'Подожди секунду — фото ещё сжимается';
    errBox.classList.remove('hidden');
    return;
  }

  const title = $('book-title').value.trim();
  const author = combos.author.getValue();

  if (!title) {
    errBox.textContent = 'Укажи название книги';
    errBox.classList.remove('hidden');
    return;
  }
  if (!author) {
    errBox.textContent = 'Выбери или добавь автора';
    errBox.classList.remove('hidden');
    return;
  }

  const btn = $('save-book-btn');
  btn.disabled = true;

  try {
    let coverUrl = $('book-cover-url').value.trim() || null;
    if (state.pendingCoverBlob) {
      btn.textContent = 'Загружаю обложку...';
      coverUrl = await uploadCoverBlob(state.pendingCoverBlob);
    }

    btn.textContent = 'Сохраняю книгу...';
    const genresArr = combos.genres.getValue();
    const isStandalone = $('book-standalone').checked;

    const rawCycleNum = $('book-cycle-number').value.trim().replace(',', '.');
    const parsedNum = rawCycleNum !== '' ? Number(rawCycleNum) : null;
    const cycleNumber = (!isStandalone && parsedNum !== null && Number.isFinite(parsedNum))
      ? parsedNum
      : null;

    const payload = {
      title,
      author,
      owner: $('book-owner').value,
      language: combos.language.getValue() || 'Русский',
      genres: genresArr,
      genre: genresArr.join(', ') || null,
      publisher: combos.publisher.getValue() || null,
      series: combos.series.getValue() || null,
      is_standalone: isStandalone,
      cycle_name: isStandalone ? null : (combos.cycle.getValue() || null),
      cycle_number: cycleNumber,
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
    errBox.textContent = 'Ошибка сохранения: ' + err.message;
    errBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Сохранить';
  }
});

// ==========================================
// Поиск по ISBN и по названию
// ==========================================
function applyFoundBookToForm(found) {
  if (found.title) $('book-title').value = found.title;
  if (found.author) combos.author.setValue(found.author);
  if (found.publisher) combos.publisher.setValue(found.publisher);
  if (found.series) combos.series.setValue(found.series);
  if (found.cycle_name) {
    $('book-standalone').checked = false;
    toggleCycleField();
    combos.cycle.setValue(found.cycle_name);
  }
  if (found.language) combos.language.setValue(found.language);
  if (Array.isArray(found.genres) && found.genres.length) combos.genres.setValue(found.genres);
  if (found.cover) {
    $('book-cover-url').value = found.cover;
    state.pendingCoverBlob = null;
    setCoverStatus('');
    setCoverPreview(found.cover);
  }
}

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

  let found = null;
  let sourcesLabel = '';
  let edgeDiag = '';

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/bright-endpoint`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY
      },
      body: JSON.stringify({ isbn })
    });

    if (res.ok) {
      const data = await res.json();
      console.log('ISBN lookup debug:', data);
      if (data?.found && data.book) {
        found = data.book;
        if (data.sources?.length) sourcesLabel = ` (${data.sources.join(', ')})`;
      } else if (data?.debug) {
        const list = Object.entries(data.debug).map(([k, v]) => `${k}: ${v}`).join(', ');
        edgeDiag = ` [${list}]`;
      }
    } else {
      const errText = await res.text().catch(() => '');
      edgeDiag = ` [Ошибка функции ${res.status}: ${errText.slice(0, 80)}]`;
    }
  } catch (err) {
    edgeDiag = ` [Сеть: ${err.message}]`;
  }

  if (!found) {
    const isRuIsbn = /^9785|^9795/.test(isbn) || (isbn.length === 10 && isbn.startsWith('5'));
    const hasCyr = (s) => /[а-яё]/i.test(s || '');
    const langMap = { ru: 'Русский', en: 'Английский', ja: 'Японский', fr: 'Французский', de: 'Немецкий' };

    try {
      const gRes = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
      if (gRes.ok) {
        const gData = await gRes.json();
        const v = gData.items?.[0]?.volumeInfo;
        if (v && (!isRuIsbn || hasCyr(v.title))) {
          found = {
            title: v.title || '',
            author: (v.authors || []).join(', '),
            publisher: (!isRuIsbn || hasCyr(v.publisher)) ? (v.publisher || '') : '',
            genres: isRuIsbn ? [] : (v.categories || []),
            language: langMap[v.language] || (isRuIsbn ? 'Русский' : ''),
            series: '',
            cycle_name: '',
            cover: (v.imageLinks?.thumbnail || '').replace('http://', 'https://')
          };
          sourcesLabel = ' (Google Books)';
        }
      }
    } catch (_) {}
  }

  if (!found) {
    statusEl.textContent = `Не нашлось по ISBN — попробуй поиск по названию ниже (кнопка 🔍).${edgeDiag}`;
    return;
  }

  applyFoundBookToForm(found);
  statusEl.textContent = `Данные подгружены${sourcesLabel}! Проверь и дополни, если нужно.`;
}

async function searchBooksByTitle() {
  const query = $('book-title').value.trim();
  const statusEl = $('title-search-status');
  const box = $('title-search-results');

  if (query.length < 2) {
    statusEl.textContent = 'Введи хотя бы пару слов из названия книги';
    statusEl.classList.remove('hidden');
    box.classList.add('hidden');
    return;
  }

  statusEl.textContent = 'Ищу в Литрес, Лабиринте и FantLab...';
  statusEl.classList.remove('hidden');
  box.classList.add('hidden');

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/bright-endpoint`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY
      },
      body: JSON.stringify({ query })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = data?.items || [];

    if (!items.length) {
      statusEl.textContent = 'Ничего не нашлось — попробуй короче (без подзаголовка).';
      return;
    }

    statusEl.textContent = `Найдено вариантов: ${items.length}. Нажми на нужную книгу:`;
    box.innerHTML = items.map((item, idx) => `
      <button type="button" class="search-result-item" data-idx="${idx}">
        <div class="search-result-cover">
          ${item.cover ? `<img src="${esc(item.cover)}" alt="">` : '📖'}
        </div>
        <div class="search-result-info">
          <div class="search-result-title">${esc(item.title)}</div>
          <div class="search-result-meta">
            ${esc([item.author, item.publisher, item.source].filter(Boolean).join(' · '))}
          </div>
        </div>
      </button>
    `).join('');

    box.querySelectorAll('.search-result-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = items[Number(btn.dataset.idx)];
        applyFoundBookToForm(picked);
        box.classList.add('hidden');
        statusEl.textContent = `Подгружено из ${picked.source || 'каталога'}! Проверь поля и нажми «Сохранить».`;
      });
    });

    box.classList.remove('hidden');
  } catch (err) {
    statusEl.textContent = `Ошибка поиска: ${err.message}`;
  }
}

$('fetch-isbn-btn').addEventListener('click', () => lookupISBN($('book-isbn').value));
$('search-title-btn').addEventListener('click', searchBooksByTitle);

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
  } catch (_) {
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

// ==========================================
// Горизонтальная рулетка (для циклов — только первая непрочитанная часть)
// ==========================================
function getRoulettePool() {
  if (!state.user) return [];
  const owner = $('r-owner').value;
  const genre = state.rouletteGenre;
  const lang = $('r-language').value;
  const standalone = $('r-standalone').value;
  const excludeDropped = $('r-exclude-dropped').checked;

  // 1. Для каждого цикла находим минимальный номер среди всех непрочитанных книг
  const minUnreadPartByCycle = new Map();
  for (const b of state.books) {
    if (b.is_standalone || !(b.cycle_name || '').trim()) continue;
    const mySt = getStatusRecord(b.id, state.user.id);
    if (mySt.is_read) continue;

    const key = b.cycle_name.trim().toLowerCase();
    const num = getCycleNum(b);
    const val = num !== null ? num : Infinity;
    const cur = minUnreadPartByCycle.get(key);
    if (cur === undefined || val < cur) {
      minUnreadPartByCycle.set(key, val);
    }
  }

  // 2. Применяем фильтры рулетки (сортируя по дате добавления для стабильного выбора при отсутствии номера)
  const sortedBooks = [...state.books].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const seenCycles = new Set();
  const pool = [];

  for (const b of sortedBooks) {
    const mySt = getStatusRecord(b.id, state.user.id);
    if (mySt.is_read) continue;
    if (excludeDropped && mySt.status === 'Заброшена') continue;
    if (owner !== 'Все' && b.owner !== owner) continue;
    if (genre && !getBookGenres(b).includes(genre)) continue;
    if (lang && b.language !== lang) continue;
    if (standalone === 'true' && !b.is_standalone) continue;
    if (standalone === 'false' && b.is_standalone) continue;

    if (!b.is_standalone && (b.cycle_name || '').trim()) {
      const key = b.cycle_name.trim().toLowerCase();
      const minVal = minUnreadPartByCycle.get(key);
      const num = getCycleNum(b);
      const val = num !== null ? num : Infinity;

      // Берём строго самую раннюю непрочитанную часть цикла (и не дублируем, если есть копии)
      if (val !== minVal || seenCycles.has(key)) continue;
      seenCycles.add(key);
    }

    pool.push(b);
  }

  return pool;
}

function updateRouletteInfo() {
  const pool = getRoulettePool();
  $('roulette-pool-info').textContent = pool.length
    ? `Участвует книг: ${pool.length}`
    : 'Под эти фильтры нет ни одной непрочитанной книги';
  $('spin-roulette-btn').disabled = pool.length === 0 || state.isSpinning;
}

['r-owner', 'r-language', 'r-standalone', 'r-exclude-dropped'].forEach(id => {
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

  const itemStep = 124;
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
    const cNum = getCycleNum(winner);
    const cycleNote = (!winner.is_standalone && winner.cycle_name)
      ? ` · ${winner.cycle_name}${cNum !== null ? ` №${cNum}` : ''}`
      : '';
    winBox.innerHTML = `
      <div>
        <div class="muted" style="font-size:0.78rem;">Выпала книга ✨</div>
        <strong>${esc(winner.title)}</strong>
        <div class="muted" style="font-size:0.85rem;">${esc(winner.author)}${esc(cycleNote)}</div>
      </div>
      <button class="btn btn-primary btn-sm" id="open-winner-btn">Открыть</button>
    `;
    winBox.classList.remove('hidden');
    triggerRouletteCelebration();
    $('open-winner-btn').addEventListener('click', () => openDrawer(winner.id));
  }, 4550);
});

init();
