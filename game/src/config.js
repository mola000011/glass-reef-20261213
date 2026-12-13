// The Glass Reef — tuning constants. One clear-water cove, one pier, one day.
export const W = 1280;
export const H = 480;
export const WATER_Y = 196;
export const ROD_TIP = { x: 332, y: 76 };
export const DAY_SECONDS = 210;
export const BEST_KEY = 'glass-reef-best-v1';

// Eight original species. depth: 0 shallow .. 1 deep. fight: stamina+surge.
export const SPECIES = [
  { id: 'minnow',  name: 'Glass Minnow',    color: '#bfe9ff', belly: '#eaf9ff', size: 15, value: 4,   depth: 0.18, fight: 0.35, rarity: 'Common' },
  { id: 'perch',   name: 'Coral Perch',     color: '#ff9d5c', belly: '#ffe3c2', size: 21, value: 9,   depth: 0.34, fight: 0.55, rarity: 'Common' },
  { id: 'tang',    name: 'Indigo Tang',     color: '#4f7cff', belly: '#bcd2ff', size: 23, value: 14,  depth: 0.45, fight: 0.7,  rarity: 'Uncommon' },
  { id: 'eel',     name: 'Ribbon Eel',      color: '#37d99a', belly: '#d2ffe9', size: 30, value: 20,  depth: 0.62, fight: 0.9,  rarity: 'Uncommon' },
  { id: 'koi',     name: 'Ember Koi',       color: '#ff5d47', belly: '#fff1d6', size: 28, value: 32,  depth: 0.5,  fight: 1.05, rarity: 'Rare' },
  { id: 'ray',     name: 'Moon Ray',        color: '#9a7bff', belly: '#e6ddff', size: 40, value: 48,  depth: 0.74, fight: 1.25, rarity: 'Rare' },
  { id: 'marlin',  name: 'Sun Marlin',      color: '#ffc53d', belly: '#fff3cf', size: 46, value: 75,  depth: 0.4,  fight: 1.5,  rarity: 'Epic' },
  { id: 'levi',    name: 'Glass Leviathan', color: '#7ef0e2', belly: '#ffffff', size: 58, value: 150, depth: 0.86, fight: 1.9,  rarity: 'Legendary' },
];

export const UPGRADES = [
  { id: 'rod',   name: 'Carbon Rod',  desc: '+reel power, wider safe tension', base: 40 },
  { id: 'lure',  name: 'Prism Lure',  desc: 'rarer fish notice your bobber',   base: 55 },
  { id: 'sonar', name: 'Sonar Charm', desc: 'ping reveals species + value',    base: 35 },
];

export const QUESTS = [
  { text: 'Catch 3 fish before dusk',   goal: 3,   kind: 'catch', reward: 25 },
  { text: 'Land a Rare or better fish', goal: 1,   kind: 'rare',  reward: 40 },
  { text: 'Earn 120 coins in one day',  goal: 120, kind: 'coins', reward: 50 },
];
