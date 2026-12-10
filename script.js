
const API_KEY = '883ab7881abc7326e970ce60c763fc78';

const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w342';
const PAGE = 10;
const MAX_PAGES = 3;

const GENRES = {
  28: 'Боевик', 12: 'Приключения', 16: 'Мультфильм', 35: 'Комедия', 80: 'Криминал',
  99: 'Документальный', 18: 'Драма', 10751: 'Семейный', 14: 'Фэнтези', 36: 'История',
  27: 'Ужасы', 10402: 'Музыка', 9648: 'Детектив', 10749: 'Мелодрама', 878: 'Фантастика',
  10770: 'Телефильм', 53: 'Триллер', 10752: 'Военный', 37: 'Вестерн'
};

const HEART = '<svg viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

const $ = (id) => document.getElementById(id);
const form = $('search-form');
const input = $('query');
const clearBtn = $('clear');
const grid = $('grid');
const title = $('title');
const meta = $('meta');
const moreBtn = $('more');
const pages = $('pages');
const sortSel = $('sort');
const genresBox = $('genres');

const state = {
  query: '',
  movies: [],
  genre: '',
  sort: 'popularity',
  shown: PAGE
};

let favs = [];
try {
  favs = JSON.parse(localStorage.getItem('favs')) || [];
} catch (_) {}

const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function plural(n) {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return 'фильм';
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'фильма';
  return 'фильмов';
}

function message(text) {
  grid.innerHTML = `<p class="msg">${text}</p>`;
  meta.textContent = '';
  pages.textContent = '';
  moreBtn.hidden = true;
}

function url(page) {
  const base = state.query ? `${API}/search/movie` : `${API}/movie/popular`;
  const q = state.query ? `&query=${encodeURIComponent(state.query)}` : '';
  return `${base}?api_key=${API_KEY}&language=ru-RU&page=${page}${q}`;
}

async function getJSON(u) {
  const res = await fetch(u);
  if (res.status === 401) throw new Error('key');
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

async function load(query) {
  state.query = query.trim();
  state.shown = PAGE;

  if (!API_KEY) {
    return message('Вставьте свой TMDB API-ключ в начале файла script.js (переменная API_KEY).');
  }

  message('Загружаем фильмы...');

  try {
    const first = await getJSON(url(1));
    const last = Math.min(first.total_pages, MAX_PAGES);

    const rest = await Promise.all(
      Array.from({ length: last - 1 }, (_, i) => getJSON(url(i + 2)))
    );

    state.movies = [first, ...rest].flatMap((d) => d.results);
    render();
  } catch (err) {
    message(err.message === 'key'
      ? 'Неверный API-ключ. Проверьте его в начале script.js.'
      : 'Не удалось загрузить данные. Проверьте интернет и повторите.');
  }
}

function visible() {
  const list = state.genre
    ? state.movies.filter((m) => m.genre_ids.includes(+state.genre))
    : [...state.movies];

  const key = {
    popularity: (m) => m.popularity,
    rating: (m) => m.vote_average,
    year: (m) => Date.parse(m.release_date) || 0
  }[state.sort];

  return list.sort((a, b) => key(b) - key(a));
}

function card(m) {
  const year = (m.release_date || '').slice(0, 4) || '—';
  const genre = GENRES[m.genre_ids[0]] || '';
  const rate = m.vote_average ? m.vote_average.toFixed(1).replace('.', ',') : '—';
  const img = m.poster_path ? `<img src="${IMG}${m.poster_path}" alt="" loading="lazy">` : '';
  const on = favs.includes(m.id) ? ' on' : '';

  return `
    <article class="card">
      <div class="poster">
        ${img}
        <span class="rate"><b>★</b> ${rate}</span>
        <button class="fav${on}" data-id="${m.id}" aria-label="В избранное">${HEART}</button>
      </div>
      <div class="info">
        <h3>${esc(m.title)}</h3>
        <p class="sub">${year}${genre ? ' · ' + genre : ''}</p>
        <p class="overview">${esc(m.overview || 'Описание отсутствует.')}</p>
      </div>
    </article>`;
}

function render() {
  const list = visible();
  const genreName = state.genre ? GENRES[state.genre] : 'все жанры';

  title.textContent = state.query ? `Результаты по запросу «${state.query}»` : 'Популярные фильмы';
  meta.textContent = `Найдено ${list.length} ${plural(list.length)} · фильтр: ${genreName}`;

  grid.innerHTML = list.length
    ? list.slice(0, state.shown).map(card).join('')
    : '<p class="msg">Ничего не найдено. Попробуйте другой запрос или жанр.</p>';

  const shown = Math.min(state.shown, list.length);
  moreBtn.hidden = shown >= list.length;
  pages.textContent = list.length
    ? `Страница ${Math.ceil(shown / PAGE)} из ${Math.ceil(list.length / PAGE)} · показано ${shown} из ${list.length}`
    : '';
}

function setView(isList) {
  grid.classList.toggle('list', isList);
  $('v-grid').classList.toggle('on', !isList);
  $('v-list').classList.toggle('on', isList);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  load(input.value);
});

input.addEventListener('input', () => (clearBtn.hidden = !input.value));

clearBtn.addEventListener('click', () => {
  input.value = '';
  clearBtn.hidden = true;
  input.focus();
  load('');
});

genresBox.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  state.genre = btn.dataset.g;
  state.shown = PAGE;
  genresBox.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));

  if (state.movies.length) render();
});

sortSel.addEventListener('change', () => {
  state.sort = sortSel.value;
  state.shown = PAGE;
  if (state.movies.length) render();
});

moreBtn.addEventListener('click', () => {
  state.shown += PAGE;
  render();
});

grid.addEventListener('click', (e) => {
  const btn = e.target.closest('.fav');
  if (!btn) return;

  const id = +btn.dataset.id;
  favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
  try {
    localStorage.setItem('favs', JSON.stringify(favs));
  } catch (_) {}
  btn.classList.toggle('on');
});

$('v-grid').onclick = () => setView(false);
$('v-list').onclick = () => setView(true);

load('');
