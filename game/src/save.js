// Best runs, per difficulty: best score, best (lowest) clear time, floors
// reached, achievements unlocked. localStorage, guarded — the game plays
// fine with storage unavailable.
const KEY = 'echo-maze-save-v1';

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { best: {}, achievements: [] };
    const data = JSON.parse(raw);
    return { best: data.best || {}, achievements: data.achievements || [] };
  } catch {
    return { best: {}, achievements: [] };
  }
}

export function storeSave(save) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage unavailable: the run still counts, it just is not kept.
  }
}

export function recordRun(save, difficultyId, result) {
  const best = save.best[difficultyId] || { score: 0, time: 0, floor: 0 };
  if (result.score > best.score) best.score = result.score;
  if (result.win && (best.time === 0 || result.time < best.time)) best.time = result.time;
  if (result.floor > best.floor) best.floor = result.floor;
  save.best[difficultyId] = best;
  for (const id of result.achievements) {
    if (save.achievements.indexOf(id) === -1) save.achievements.push(id);
  }
  storeSave(save);
  return save;
}
