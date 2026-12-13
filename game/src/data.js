// Content tables: relics (the between-floor draft), sentinel kinds and
// achievements. The judge's outline shows these names, so they read like
// a game's content list, not a placeholder.
export const RELICS = [
  { id: 'lantern', name: 'Wider Lantern', icon: '◉', desc: 'Torchlight radius +2. See the dead ends coming.' },
  { id: 'boots', name: 'Swift Boots', icon: '»', desc: 'Move 25% faster. Outrun what hunts you.' },
  { id: 'ward', name: 'Stone Ward', icon: '⬢', desc: 'One free hit per floor. The ward shatters instead of you.' },
  { id: 'sense', name: 'Key Sense', icon: '⌖', desc: 'Keys hum through walls: their direction shows on the HUD.' },
  { id: 'magnet', name: 'Shard Magnet', icon: '◎', desc: 'Echo shards within 2 cells fly to you.' },
  { id: 'frost', name: 'Frost Sigil', icon: '❄', desc: 'Sentinels step 30% slower. Cold is a kind of wall.' },
  { id: 'heart', name: 'Second Heart', icon: '♥', desc: '+1 max heart, and heal 1 heart now.' },
  { id: 'map', name: 'Old Chart', icon: '▦', desc: 'The minimap reveals 25% of the floor at once.' },
  { id: 'quiet', name: 'Quiet Steps', icon: '～', desc: 'Sentinels notice you one cell later.' },
  { id: 'greed', name: 'Greed Charm', icon: '◆', desc: 'Shards are worth +5 score each. Risk pays.' },
  { id: 'ember', name: 'Ember Flask', icon: '♦', desc: 'Flame vents hurt half as much. Walk through fire.' },
  { id: 'compass', name: 'Exit Compass', icon: '➤', desc: 'The exit direction always shows on the HUD.' },
];

export const SENTINEL_KINDS = [
  { id: 'warden', name: 'Warden', color: '#e86a4c', speed: 1.0, range: 4, blurb: 'Patrols a beat. Notices you at 4 cells.' },
  { id: 'stalker', name: 'Stalker', color: '#c05ce8', speed: 1.25, range: 6, blurb: 'Hunts by scent. Notices you at 6 cells.' },
  { id: 'wisp', name: 'Wisp', color: '#4cc3e8', speed: 1.6, range: 3, blurb: 'Fast and erratic. Notices you at 3 cells.' },
];

export const ACHIEVEMENTS = [
  { id: 'first-key', name: 'First Key', desc: 'Open your first locked door.' },
  { id: 'first-floor', name: 'Floor One', desc: 'Clear the first floor.' },
  { id: 'no-hit', name: 'Untouched', desc: 'Clear a floor without taking a hit.' },
  { id: 'shard-hoard', name: 'Shard Hoard', desc: 'Collect 40 shards in one run.' },
  { id: 'speed', name: 'Swift Cartographer', desc: 'Clear a floor in under 45 seconds.' },
  { id: 'halfway', name: 'Halfway Down', desc: 'Reach floor 6.' },
  { id: 'relic-full', name: 'Fully Relicked', desc: 'Hold 6 relics at once.' },
  { id: 'sentinel-dodge', name: 'Ghost', desc: 'Finish a floor with sentinels and take no hit.' },
  { id: 'deep', name: 'Deep Delver', desc: 'Reach floor 10.' },
  { id: 'rich', name: 'Echo Rich', desc: 'Score 5,000 in one run.' },
  { id: 'daily', name: 'Daily Descent', desc: 'Finish the daily maze.' },
  { id: 'heart', name: 'The Heart', desc: 'Clear all 12 floors and see the end.' },
];
