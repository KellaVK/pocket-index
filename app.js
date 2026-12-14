import { arrangeEntries, decodeBackup, normalizeRoutine, starters } from './routines.mjs';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const key = 'pocket-index.routines.v1';
let routines;
let message = '';
let installEvent;
let screen = 'shelf';
let returnToShelf;

try {
  const saved = localStorage.getItem(key);
  routines = saved === null ? structuredClone(starters) : JSON.parse(saved).map(normalizeRoutine);
} catch {
  routines = structuredClone(starters);
  message = 'Saved routines could not be read. Starter routines are available.';
}

function node(tag, value = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function button(label, action, className = '') {
  const element = node('button', label, className);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function show(name, ...children) {
  screen = name;
  app.replaceChildren(...children);
  window.scrollTo(0, 0);
}

function mast(action) {
  const bar = node('header', '', 'mast');
  const brand = node('div', '', 'brand');
  brand.append(document.querySelector('#mark').content.cloneNode(true), 'Pocket Index');
  bar.append(brand, action);
  return bar;
}

function save(next) {
  localStorage.setItem(key, JSON.stringify(next));
  routines = next;
}

function notify(text) {
  message = text;
  shelf();
}

function popup(title, content, extra) {
  const actions = node('div', '', 'actions');
  if (extra) actions.append(extra);
  actions.append(button('Close', () => dialog.close(), 'quiet'));
  dialog.setAttribute('aria-label', title);
  dialog.replaceChildren(node('h2', title), content, actions);
  dialog.showModal();
}

const installButton = () => button('Install', async () => {
  if (installEvent) {
    const prompt = installEvent;
    installEvent = null;
    await prompt.prompt();
    return;
  }
  popup('Install Pocket Index', node('p', 'On iPhone, open this page in Safari and choose Share, then Add to Home Screen. Open it once while online before relying on it offline. On Android, look for Install app or Add to Home screen in your browser menu.'));
}, 'quiet');

function help() {
  const steps = node('ol');
  [
    'Choose a routine and tap Perform. Ask a spectator for a number in the displayed range.',
    'With the screen facing you, enter the spoken number. For two reveals, tap Add a second number and enter a different number.',
    'Tap Open note and hand over your phone. Let the spectator scroll to their number and read the item.',
    'With the phone back in your hands, hold the note heading for about one second or swipe down with two fingers on the heading. Press Esc on a keyboard.'
  ].forEach(step => steps.append(node('li', step)));
  popup('How to perform', steps);
}

function download(list) {
  const record = JSON.stringify({ format: 'pocket-index', version: 1, routines: list }, null, 2);
  const url = URL.createObjectURL(new Blob([record], { type: 'application/json' }));
  const link = node('a');
  link.href = url;
  link.download = list.length === 1 ? 'pocket-index-routine.json' : 'pocket-index-backup.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function importFile(file) {
  if (!file) return;
  try {
    if (file.size > 5_000_000) throw new Error('Choose a backup under 5 MB.');
    const imported = decodeBackup(await file.text()).map(routine => ({ ...routine, id: crypto.randomUUID() }));
    save([...routines, ...imported]);
    notify('Imported ' + imported.length + (imported.length === 1 ? ' routine.' : ' routines.'));
  } catch (error) {
    notify(error instanceof SyntaxError ? 'That file is not a valid JSON backup.' : error.message);
  }
}

function shelf() {
  returnToShelf = undefined;
  const topActions = node('div', '', 'actions');
  topActions.append(button('Help', help, 'quiet'), installButton());
  const hero = node('section', '', 'hero');
  hero.append(node('h1', 'Pocket Index'), node('p', 'Prepare your lists and take them into performance.'));
  const head = node('div', '', 'section-head');
  head.append(node('h2', 'Routines'), button('New routine', () => editor(), 'primary'));
  const deck = node('div', '', 'deck');
  for (const routine of routines) {
    const tile = node('article', '', 'routine');
    const meta = routine.entries.length + ' entries · ' + (routine.secondary === null ? '1 preset' : '2 presets');
    const controls = node('div', '', 'actions');
    controls.append(button('Perform', () => keypad(routine), 'primary'), button('Edit', () => editor(routine)));
    tile.append(node('h2', routine.title), node('p', meta, 'meta'), controls);
    deck.append(tile);
  }
  const controls = node('div', '', 'actions shelf');
  const fileInput = node('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  fileInput.addEventListener('change', () => importFile(fileInput.files[0]));
  const backup = button('Export all', () => download(routines));
  backup.disabled = !routines.length;
  controls.append(button('Import routines', () => fileInput.click()), backup, fileInput);
  if (!routines.length) controls.append(button('Restore starter routines', () => {
    try {
      save(structuredClone(starters));
      notify('Starter routines restored.');
    } catch (error) {
      notify(error.message);
    }
  }));
  const status = node('p', message, 'status');
  status.setAttribute('role', 'status');
  message = '';
  show('shelf', mast(topActions), hero, head, routines.length ? deck : node('p', 'Create or import a routine to get started.', 'empty'), controls, status);
}

function label(text, field, hint) {
  const result = node('label', text);
  if (hint) result.append(node('small', hint));
  result.append(field);
  return result;
}

function editor(routine) {
  const wrap = node('section', '', 'panel');
  const form = node('form', '', 'card');
  const title = node('input');
  title.required = true;
  title.maxLength = 90;
  title.value = routine?.title ?? '';
  const entries = node('textarea');
  entries.required = true;
  entries.placeholder = 'Lisbon\nKyoto\nNew Orleans';
  entries.value = routine?.entries.join('\n') ?? '';
  const first = node('select');
  const second = node('select');
  const error = node('p', '', 'error');
  error.setAttribute('role', 'alert');
  const getEntries = () => entries.value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
  let previous = getEntries();

  function sync() {
    const current = getEntries();
    for (const [select, fallback] of [[first, 'Choose an item'], [second, 'No second item']]) {
      const old = Number(select.value);
      const name = select.value === '' ? undefined : previous[old];
      const occurrence = previous.slice(0, old).filter(item => item === name).length;
      const matches = current.flatMap((item, index) => item === name ? [index] : []);
      const index = matches[occurrence] ?? (matches.length ? matches[0] : '');
      select.replaceChildren(new Option(fallback, ''), ...current.map((value, i) => new Option((i + 1) + '. ' + value, i)));
      select.value = index;
    }
    previous = current;
  }

  sync();
  first.required = true;
  first.value = routine?.primary ?? '';
  second.value = routine?.secondary ?? '';
  entries.addEventListener('input', sync);
  const controls = node('div', '', 'actions');
  const submit = node('button', 'Save routine', 'primary');
  submit.type = 'submit';
  controls.append(submit, button('Cancel', shelf, 'quiet'));
  if (routine) controls.append(button('Export', () => download([routine])), button('Delete', () => {
    popup('Delete routine?', node('p', routine.title + ' will be removed from this device.'), button('Delete routine', () => {
      try {
        save(routines.filter(item => item.id !== routine.id));
        dialog.close();
        notify('Routine deleted.');
      } catch (failure) {
        dialog.close();
        error.textContent = failure.message;
      }
    }, 'danger'));
  }, 'danger'));
  form.append(label('Note title', title), label('List entries', entries, 'Enter 2–100 items, one per line.'), label('Preset item', first), label('Second preset', second, 'Optional'), error, controls);
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const next = normalizeRoutine({
        id: routine?.id ?? crypto.randomUUID(),
        title: title.value,
        entries: getEntries(),
        primary: first.value === '' ? null : Number(first.value),
        secondary: second.value === '' ? null : Number(second.value)
      });
      save(routine ? routines.map(item => item.id === routine.id ? next : item) : [...routines, next]);
      notify('Routine saved.');
    } catch (failure) {
      error.textContent = failure.message;
    }
  });
  wrap.append(node('h1', routine ? 'Edit routine' : 'New routine'), form);
  show('editor', mast(button('Routines', shelf, 'quiet')), wrap);
}

function keypad(routine) {
  let first = null;
  let digits = '';
  const size = routine.entries.length;
  const wrap = node('section', '', 'panel private-controls');
  const heading = node('h1', 'First number');
  const subtitle = node('p', routine.title + ' · 1–' + size, 'subtle');
  const card = node('div', '', 'card');
  const display = node('output', '—', 'key-display');
  display.setAttribute('aria-live', 'polite');
  const grid = node('div', '', 'keypad');
  const actions = node('div', '', 'key-actions');
  const secondary = button('Add a second number', () => {
    if (secondary.disabled) return;
    first = Number(digits);
    digits = '';
    heading.textContent = 'Second number';
    subtitle.textContent = 'First number: ' + first + ' · 1–' + size;
    update();
  });
  const openNote = button('Open note', () => {
    if (openNote.disabled) return;
    const entries = first === null ? arrangeEntries(routine, Number(digits)) : arrangeEntries(routine, first, Number(digits));
    audienceNote(routine.title, entries);
  }, 'primary');

  function update() {
    display.textContent = digits || '—';
    const number = Number(digits);
    openNote.disabled = number < 1 || number > size || number === first;
    secondary.hidden = routine.secondary === null || first !== null;
    secondary.disabled = openNote.disabled;
  }

  function enter(value) {
    if (value === 'Clear') digits = '';
    else if (value === '⌫') digits = digits.slice(0, -1);
    else if (digits.length < 3) digits = (digits + value).replace(/^0+(?=\d)/, '');
    update();
  }

  for (const value of ['1','2','3','4','5','6','7','8','9','Clear','0','⌫']) {
    const control = button(value, () => enter(value));
    if (value === '⌫') control.setAttribute('aria-label', 'Delete last digit');
    grid.append(control);
  }
  actions.append(button('Reset', () => keypad(routine)), openNote);
  card.append(display, grid, actions);
  secondary.classList.add('shelf');
  wrap.append(heading, subtitle, card, secondary);
  update();
  show('keypad', mast(button('Routines', shelf, 'quiet')), wrap);
  wrap.tabIndex = -1;
  wrap.focus({ preventScroll: true });
  wrap.addEventListener('keydown', event => {
    if (/^[0-9]$/.test(event.key)) enter(event.key);
    else if (event.key === 'Backspace') enter('⌫');
    else if (event.key === 'Enter' && event.target === wrap) openNote.click();
    else return;
    event.preventDefault();
  });
}

function audienceNote(title, entries) {
  const note = node('article', '', 'note');
  const header = node('header', '', 'note-head');
  header.append(node('p', 'Notebook', 'note-label'), node('h1', title));
  const list = node('ol');
  list.setAttribute('role', 'list');
  entries.forEach((value, index) => {
    const item = node('li');
    const number = node('span', String(index + 1));
    item.append(number, node('span', value));
    list.append(item);
  });
  note.append(header, list);
  let hold;
  let start;
  let gestureY;
  returnToShelf = () => {
    clearTimeout(hold);
    shelf();
  };
  header.addEventListener('contextmenu', event => event.preventDefault());
  header.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = [event.clientX, event.clientY];
    hold = setTimeout(() => returnToShelf?.(), 950);
  });
  header.addEventListener('pointermove', event => {
    if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 12) clearTimeout(hold);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    header.addEventListener(type, () => { clearTimeout(hold); start = undefined; });
  }
  header.addEventListener('touchstart', event => {
    if (event.touches.length === 2) {
      clearTimeout(hold);
      gestureY = [...event.touches].map(touch => touch.clientY);
    }
  }, { passive: true });
  header.addEventListener('touchmove', event => {
    if (screen === 'note' && gestureY && event.touches.length === 2
        && [...event.touches].every((touch, index) => touch.clientY - gestureY[index] > 55)) returnToShelf?.();
  }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) header.addEventListener(type, () => { gestureY = undefined; });

  show('note', note);
  header.tabIndex = -1;
  header.focus({ preventScroll: true });
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && screen === 'note') returnToShelf?.();
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installEvent = event;
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline setup failed:', error));
}
shelf();
