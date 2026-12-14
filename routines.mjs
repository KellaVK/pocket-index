export const MAX_ENTRIES = 100;
const towns = ('New Orleans|Lisbon|Kyoto|Chicago|Marrakesh|Havana|Montreal|Edinburgh|Oslo|Cape Town|Seoul|Buenos Aires|Lima|Melbourne|Dublin|Florence|Taipei|Helsinki|Mumbai|Reykjavík|Portland|Athens|Valencia|Dakar|Vancouver|Mexico City|Manila|Prague|Acapulco|Bangkok|Vienna|Brussels|Copenhagen|Berlin|Stockholm|Zurich|Geneva|Amsterdam|Rotterdam|Nice|Lyon|Paris|Bordeaux|Madrid|Seville|Barcelona|Porto|Faro|Rome|Milan|Naples|Turin|Venice|Palermo|Split|Dubrovnik|Ljubljana|Zagreb|Sarajevo|Belgrade|Sofia|Bucharest|Budapest|Kraków|Warsaw|Tallinn|Riga|Vilnius|Bergen|Tromsø|Gothenburg|Uppsala|Turku|Tampere|Glasgow|Belfast|Galway|Cork|Cardiff|Bath|Bristol|Oxford|London|Manchester|Liverpool|York|Leeds|Birmingham|Brighton|Plymouth|Toronto|Ottawa|Québec City|Halifax|Winnipeg|Calgary|Victoria|Seattle|Boston|Philadelphia').split('|');
const cards = ['Clubs', 'Hearts', 'Spades', 'Diamonds'].flatMap(suit =>
  ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King'].map(rank => rank + ' of ' + suit));
export const starters = [
  { id: 'cities', title: 'Cities to visit', entries: towns, primary: 2, secondary: 13 },
  { id: 'cards', title: 'Playing cards', entries: cards, primary: 27, secondary: 37 },
  { id: 'objects', title: 'Desk drawer', entries: ('Pencil|Paper clip|Ruler|Key|Compass|Rubber band|Button|Postcard|Stamp|Magnifying glass|Coin|Bookmark|Paintbrush|Highlighter|Eraser|Stapler|Scissors|Notebook|Envelope|String').split('|'), primary: 4, secondary: null }
];

function validIndex(index, size) {
  return Number.isInteger(index) && index >= 0 && index < size;
}

export function normalizeRoutine({ id, title, entries, primary, secondary }) {
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 90) {
    throw new Error('Enter a title between 1 and 90 characters.');
  }
  if (!Array.isArray(entries) || entries.length < 2 || entries.length > MAX_ENTRIES
      || entries.some(item => typeof item !== 'string' || !item.trim() || item.trim().length > 140 || /[\r\n]/.test(item))) {
    throw new Error('Use 2–100 entries, one per line, with up to 140 characters each.');
  }
  if (!validIndex(primary, entries.length)) throw new Error('Choose a preset item.');
  if (secondary != null && (!validIndex(secondary, entries.length) || primary === secondary)) {
    throw new Error('Choose a different item for the second preset.');
  }
  return { id, title: title.trim(), entries: entries.map(item => item.trim()), primary, secondary: secondary ?? null };
}

export function arrangeEntries(routine, first, second = null) {
  const entries = [...routine.entries];
  const positions = entries.map((_, i) => i);
  const destinations = [first - 1];
  const sources = [routine.primary];
  if (second !== null) {
    destinations.push(second - 1);
    sources.push(routine.secondary);
  }
  if (destinations.some(index => !validIndex(index, entries.length))
      || sources.some(index => !validIndex(index, entries.length))
      || new Set(destinations).size !== destinations.length || new Set(sources).size !== sources.length) {
    throw new Error('Enter distinct numbers within the list.');
  }
  for (const [i, destination] of destinations.entries()) {
    const source = positions.indexOf(sources[i]);
    [positions[destination], positions[source]] = [positions[source], positions[destination]];
  }
  return positions.map(index => entries[index]);
}

export function decodeBackup(text) {
  const data = JSON.parse(text);
  if (data?.format !== 'pocket-index' || data.version !== 1 || !Array.isArray(data.routines) || !data.routines.length) {
    throw new Error('Choose a Pocket Index routine backup.');
  }
  return data.routines.map(normalizeRoutine);
}
