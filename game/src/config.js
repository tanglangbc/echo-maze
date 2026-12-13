// ECHO MAZE — configuration: canvas, difficulties, floors, themes.
// Every number the game balances on lives here so a floor can be retuned
// without touching the simulation.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 34;
export const STEP = 1 / 60;
export const MOVE_TIME = 0.13;
export const SENTINEL_STEP = 0.55;
export const VENT_PERIOD = 2.4;
export const INVULN_TIME = 1.1;
export const FLOOR_COUNT = 12;

// Tiles.
export const T_WALL = 1;
export const T_FLOOR = 0;
export const T_SPIKE = 2;
export const T_VENT = 3;
export const T_DOOR = 4;
export const T_EXIT = 5;

export const DIFFICULTIES = [
  { id: 'wanderer', name: 'Wanderer', blurb: 'Slow sentinels, few traps, 5 hearts', hearts: 5, sentinelSpeed: 1.0, trapDensity: 0.5, sentinelCount: 0 },
  { id: 'delver', name: 'Delver', blurb: 'The intended descent, 4 hearts', hearts: 4, sentinelSpeed: 1.25, trapDensity: 0.8, sentinelCount: 1 },
  { id: 'cartographer', name: 'Cartographer', blurb: 'Fast sentinels, dense traps, 3 hearts', hearts: 3, sentinelSpeed: 1.55, trapDensity: 1.1, sentinelCount: 2 },
  { id: 'legend', name: 'Legend', blurb: 'Relentless. 2 hearts, no mercy', hearts: 2, sentinelSpeed: 1.9, trapDensity: 1.4, sentinelCount: 3 },
];

// One row per floor: maze size in cells, keys to open the exit, trap and
// sentinel counts, and the theme index. Size grows, keys grow, then the
// last floors trade size for density.
export const FLOORS = [
  { w: 15, h: 11, keys: 1, traps: 3, sentinels: 0 },
  { w: 17, h: 11, keys: 1, traps: 4, sentinels: 1 },
  { w: 19, h: 13, keys: 2, traps: 5, sentinels: 1 },
  { w: 19, h: 13, keys: 2, traps: 6, sentinels: 2 },
  { w: 21, h: 15, keys: 2, traps: 7, sentinels: 2 },
  { w: 23, h: 15, keys: 3, traps: 8, sentinels: 2 },
  { w: 23, h: 17, keys: 3, traps: 9, sentinels: 3 },
  { w: 25, h: 17, keys: 3, traps: 10, sentinels: 3 },
  { w: 27, h: 19, keys: 4, traps: 11, sentinels: 3 },
  { w: 27, h: 19, keys: 4, traps: 12, sentinels: 3 },
  { w: 29, h: 21, keys: 4, traps: 13, sentinels: 4 },
  { w: 31, h: 23, keys: 5, traps: 14, sentinels: 4 },
];

export const THEMES = [
  { name: 'Mossgate', wall: '#2e3d33', wallEdge: '#4d6b52', floor: '#1c241f', floorAlt: '#202b24', accent: '#e8b64c', glow: '#ffd97a' },
  { name: 'Cinder Halls', wall: '#3d2f2a', wallEdge: '#6b4a3d', floor: '#241c19', floorAlt: '#2a211d', accent: '#e86a4c', glow: '#ff9a7a' },
  { name: 'Sunken Vault', wall: '#26333d', wallEdge: '#3d5a6b', floor: '#18222a', floorAlt: '#1d2831', accent: '#4cc3e8', glow: '#7ad9ff' },
  { name: 'Thorn Warren', wall: '#33302a', wallEdge: '#5a5240', floor: '#211f1a', floorAlt: '#26241e', accent: '#a8e84c', glow: '#c8ff7a' },
  { name: 'Ashen Deep', wall: '#383838', wallEdge: '#5c5c5c', floor: '#212121', floorAlt: '#262626', accent: '#d8d8d8', glow: '#ffffff' },
  { name: 'Ember Crypt', wall: '#3d2a33', wallEdge: '#6b3d4d', floor: '#241a20', floorAlt: '#2a1e25', accent: '#e84c8a', glow: '#ff7ab0' },
  { name: 'Frost Hollow', wall: '#2a3340', wallEdge: '#42566b', floor: '#1a2029', floorAlt: '#1f2733', accent: '#8ac8ff', glow: '#b8e0ff' },
  { name: 'Gilded Maze', wall: '#3d3524', wallEdge: '#6b5a33', floor: '#241f14', floorAlt: '#2a2418', accent: '#ffd24c', glow: '#ffe97a' },
  { name: 'Witchwood', wall: '#2f3d2a', wallEdge: '#4d6b40', floor: '#1d241a', floorAlt: '#222b1e', accent: '#7ae84c', glow: '#a5ff7a' },
  { name: 'Bone Gallery', wall: '#3a3630', wallEdge: '#615a4d', floor: '#232019', floorAlt: '#28251d', accent: '#e8d8a8', glow: '#fff2c8' },
  { name: 'Storm Cellar', wall: '#2c2f40', wallEdge: '#46506b', floor: '#1b1e29', floorAlt: '#20232f', accent: '#9a8cff', glow: '#c0b8ff' },
  { name: 'The Heart', wall: '#402626', wallEdge: '#6b3d3d', floor: '#281818', floorAlt: '#2e1c1c', accent: '#ff5c5c', glow: '#ff8a8a' },
];

export const GAME_TITLE = 'ECHO MAZE';
export const GAME_SUBTITLE = "The Cartographer's Descent";
export const GAME_TAGLINE = '12 floors. 5 keys. One way out. Map everything. Trust nothing that moves.';
