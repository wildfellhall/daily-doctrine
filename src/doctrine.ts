export type DoctrineId = 'philosophy' | 'constitution' | 'personal-code';
export type Paper = 'vellum' | 'cotton' | 'parchment';
export type Ink = 'iron' | 'sepia' | 'indigo';
export type Seal = 'gold' | 'wax' | 'blind';
export type Entry = { body: string; updatedAt: string; sealedAt?: string; revision?: string };
export type Manuscript = { order: string[]; assignments: Record<string, string>; entries: Record<string, Entry> };
export type AppState = {
  version: 1;
  settings: { doctrine: DoctrineId; paper: Paper; ink: Ink; seal: Seal; texture: boolean };
  manuscripts: Record<DoctrineId, Manuscript>;
};

export const DOCTRINES = [
  {
    id: 'philosophy' as const,
    name: 'Philosophy',
    title: 'A Philosophical Doctrine',
    shortTitle: 'Philosophical Doctrine',
    numeral: 'I',
    topics: ['Being', 'Consciousness', 'Identity', 'Time', 'Memory', 'Perception', 'Knowledge', 'Truth', 'Doubt', 'Reason', 'Belief', 'Language', 'Nature', 'Beauty', 'Art', 'Freedom', 'Choice', 'Desire', 'Pleasure', 'Suffering', 'Virtue', 'Duty', 'Justice', 'Power', 'Friendship', 'Love', 'Solitude', 'Community', 'Work', 'Leisure', 'Change', 'Mortality', 'Meaning', 'Hope', 'Wisdom', 'The Good Life'],
  },
  {
    id: 'constitution' as const,
    name: 'Constitution',
    title: 'A Constitution',
    shortTitle: 'Constitution',
    numeral: 'II',
    topics: ['Sovereignty', 'Citizenship', 'Equality', 'Liberty', 'Conscience', 'Expression', 'Assembly', 'Privacy', 'Property', 'Suffrage', 'Representation', 'Legislation', 'Executive Power', 'The Courts', 'Due Process', 'Local Government', 'Taxation', 'Public Resources', 'Education', 'Public Welfare', 'Defense', 'Foreign Relations', 'Accountability', 'Amendment'],
  },
  {
    id: 'personal-code' as const,
    name: 'Personal Code',
    title: 'A Personal Code',
    shortTitle: 'Personal Code',
    numeral: 'III',
    topics: ['Character', 'Honesty', 'Courage', 'Discipline', 'Attention', 'Time', 'Learning', 'Work', 'Rest', 'Health', 'Possessions', 'Money', 'Family', 'Friendship', 'Love', 'Boundaries', 'Generosity', 'Conflict', 'Forgiveness', 'Failure', 'Ambition', 'Responsibility', 'Change', 'Legacy'],
  },
];

export const STORAGE_KEY = 'daily-doctrine.v1';
export const definition = (id: DoctrineId) => DOCTRINES.find(d => d.id === id)!;
export const topicId = (index: number) => String(index + 1);
export const topicName = (id: DoctrineId, topic: string) => `On ${definition(id).topics[Number(topic) - 1]}`;
export const wordCount = (text: string) => text.trim() ? text.trim().split(/\s+/u).length : 0;
export const completeCount = (manuscript: Manuscript) => Object.values(manuscript.entries).filter(e => e.sealedAt).length;
export const percentage = (id: DoctrineId, manuscript: Manuscript) => Math.round(completeCount(manuscript) / definition(id).topics.length * 100);
export const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const roman = (n: number): string => {
  const pairs: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let result = '';
  for (const [value, symbol] of pairs) while (n >= value) { result += symbol; n -= value; }
  return result;
};

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createState(): AppState {
  return {
    version: 1,
    settings: { doctrine: 'philosophy', paper: 'vellum', ink: 'iron', seal: 'gold', texture: true },
    manuscripts: Object.fromEntries(DOCTRINES.map(d => [d.id, { order: shuffle(d.topics.map((_, i) => topicId(i))), assignments: {}, entries: {} }])) as AppState['manuscripts'],
  };
}

export function assignToday(state: AppState, day = localDay()): AppState {
  let result = state;
  for (const d of DOCTRINES) {
    const manuscript = result.manuscripts[d.id];
    if (manuscript.assignments[day]) continue;
    const presented = new Set(Object.values(manuscript.assignments));
    const available = manuscript.order.filter(id => !manuscript.entries[id]?.sealedAt);
    const lastPresented = Object.entries(manuscript.assignments).reduce<Record<string, string>>((seen, [date, id]) => {
      if (!seen[id] || seen[id] < date) seen[id] = date;
      return seen;
    }, {});
    const next = available.find(id => !presented.has(id)) ?? [...available].sort((a, b) => (lastPresented[a] ?? '').localeCompare(lastPresented[b] ?? ''))[0];
    if (!next) continue;
    result = { ...result, manuscripts: { ...result.manuscripts, [d.id]: { ...manuscript, assignments: { ...manuscript.assignments, [day]: next } } } };
  }
  return result;
}

export function writeEntry(state: AppState, id: DoctrineId, topic: string, body: string, seal = false): AppState {
  const manuscript = state.manuscripts[id];
  const old = manuscript.entries[topic];
  const now = new Date().toISOString();
  if (seal && !body.trim()) return state;
  const entry: Entry = old?.sealedAt && !seal
    ? { ...old, revision: body, updatedAt: now }
    : { body, updatedAt: now, ...(old?.sealedAt ? { sealedAt: old.sealedAt } : {}), ...(seal ? { sealedAt: old?.sealedAt ?? now } : {}) };
  return { ...state, manuscripts: { ...state.manuscripts, [id]: { ...manuscript, entries: { ...manuscript.entries, [topic]: entry } } } };
}

export function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const s = value as AppState;
  if (s.version !== 1 || !s.settings || !s.manuscripts) return false;
  if (!DOCTRINES.some(d => d.id === s.settings.doctrine) || !['vellum', 'cotton', 'parchment'].includes(s.settings.paper) || !['iron', 'sepia', 'indigo'].includes(s.settings.ink) || !['gold', 'wax', 'blind'].includes(s.settings.seal) || typeof s.settings.texture !== 'boolean') return false;
  return DOCTRINES.every(d => {
    const m = s.manuscripts[d.id];
    const valid = new Set(d.topics.map((_, i) => topicId(i)));
    return m && Array.isArray(m.order) && m.order.length === valid.size && new Set(m.order).size === valid.size && m.order.every(id => valid.has(id))
      && m.assignments && typeof m.assignments === 'object' && Object.entries(m.assignments).every(([day, id]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && valid.has(id))
      && m.entries && typeof m.entries === 'object' && Object.entries(m.entries).every(([id, e]) => valid.has(id) && e && typeof e.body === 'string' && typeof e.updatedAt === 'string' && (!e.sealedAt || typeof e.sealedAt === 'string') && (e.revision === undefined || typeof e.revision === 'string'));
  });
}

export function exportMarkdown(id: DoctrineId, manuscript: Manuscript): string {
  const d = definition(id);
  const sections = d.topics.map((_, i) => {
    const topic = topicId(i);
    const entry = manuscript.entries[topic];
    if (!entry?.body.trim()) return '';
    return `## ${roman(i + 1)}. ${topicName(id, topic)}${entry.sealedAt ? '' : ' (Draft)'}\n\n${entry.body.trim()}\n`;
  }).filter(Boolean);
  return `# ${d.title}\n\n${completeCount(manuscript)} of ${d.topics.length} sections complete.\n\n${sections.join('\n')}`;
}
