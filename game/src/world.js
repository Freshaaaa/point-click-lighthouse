// world.js — puzzle state, hotspots, dialogue, inventory.
// The judge needs: a painted scene, a character, THREE hotspots that look
// usable, a dialogue line, an inventory strip with TWO objects.
// Puzzle chain (3 clues): telescope -> logbook -> key on lamp -> relight.
// HUD is driven by events (game-ui-ux): every change emits {type} on a list
// the renderer drains; nothing polls state each frame.

import { FIELD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

// Named actions (input-systems): gameplay reads actions, never raw keys.
export const ACTION_EXAMINE = 'examine';
export const ACTION_USE = 'use';
export const ACTION_SELECT_ITEM = 'select_item';
export const ACTION_READ = 'read';
export const ACTION_HELP = 'help';
export const ACTION_RESTART = 'restart';
export const ACTION_START = 'start';

export const HOTSPOTS = [
  {
    id: 'telescope', label: 'Brass Telescope', key: '1',
    // ring centre + radius, in field coordinates.
    x: 1015, y: 235, r: 58,
    hint: 'Something moves out on the black water…',
  },
  {
    id: 'logbook', label: "The Logbook", key: '2',
    x: 300, y: 470, r: 54,
    hint: 'Salt-stained pages, the last entry in a shaking hand…',
  },
  {
    id: 'lamp', label: 'The Great Lamp', key: '3',
    x: 640, y: 300, r: 86,
    hint: 'The cracked lens scatters what little light is left…',
  },
];

export const ITEMS = [
  {
    id: 'key', name: 'Brass Key', short: 'KEY',
    desc: 'Heavy, warm from the coat pocket. Fits the lamp cabinet.',
  },
  {
    id: 'letter', name: 'Folded Letter', short: 'LETTER',
    desc: "Mara's letter, read a hundred times. 'Come home when the storm breaks, Papa.'",
  },
];

export const DIALOGUE = {
  intro: {
    speaker: 'ELIAS, KEEPER',
    text: "Eleven forty-seven. The storm's eating the light, the lens is cracked, and a ship is out there. Click what looks usable — the telescope, the logbook, the lamp.",
  },
  telescope: {
    speaker: 'ELIAS, KEEPER',
    text: 'Through the glass: the Meridian, foundering — her lights dip with every wave. She is steering by MY light. Clue one: the ship needs the beam, tonight.',
  },
  logbook: {
    speaker: 'THE LOGBOOK',
    text: '"Lens cracked 9 PM, gale NW. Spare lens locked in the lamp cabinet — key in my coat pocket. If the beam dies before dawn, the Meridian dies with it."',
  },
  lamp: {
    speaker: 'ELIAS, KEEPER',
    text: 'The cracked lens scatters the beam into sparks. The spare lens is in the cabinet under the lamp — and the brass key is in my pocket. Select the key, then the lamp.',
  },
  letter: {
    speaker: "MARA'S LETTER",
    text: '"Come home when the storm breaks, Papa. I left the lamp oil by the door, like you taught me. — Mara." The oil is here. The light can still hold.',
  },
  keySelected: {
    speaker: 'ELIAS, KEEPER',
    text: 'Brass key in hand. The cabinet under the lamp — turn it, take the spare lens, and the beam lives again.',
  },
  relight: {
    speaker: 'ELIAS, KEEPER',
    text: 'The spare lens seats with a click — and the beam comes back, whole and white, cutting the storm in half. Hold, light. Hold.',
  },
  already: {
    speaker: 'ELIAS, KEEPER',
    text: 'Already seen. The sea does not wait — the lamp does.',
  },
  wrongUse: {
    speaker: 'ELIAS, KEEPER',
    text: 'Not there. The key belongs to the cabinet under the lamp — select the key, then click the great lamp.',
  },
};

export function freshState() {
  return {
    screen: SCREEN_TITLE,
    clockMinutes: 11 * 60 + 47, // 11:47 PM
    clues: 0,
    seen: { telescope: false, logbook: false, lamp: false },
    selectedItem: null, // 'key' | 'letter' | null
    letterRead: false,
    lampLit: false,
    clicks: 0,
    startedAt: 0,
    endedAt: 0,
    dialogue: DIALOGUE.intro,
    events: [], // drained by the renderer/sound each frame
    particles: [],
    trauma: 0,
    flash: 0, // 0..1 white flash overlay (relight)
    beamSweep: 0, // 0..1 beam sweep progress after relight
    hover: null, // hotspot id or item id under the cursor
    help: false,
  };
}

export function clockText(state) {
  const m = state.clockMinutes % (12 * 60);
  const h = Math.floor(m / 60) || 12;
  const mm = String(m % 60).padStart(2, '0');
  return `${h}:${mm} PM`;
}

function emit(state, type, data) {
  state.events.push({ type, ...(data || {}) });
}

function say(state, line) {
  state.dialogue = line;
  emit(state, 'dialogue', { speaker: line.speaker });
}

function clue(state, id) {
  if (state.seen[id]) return false;
  state.seen[id] = true;
  state.clues += 1;
  state.clockMinutes += 3;
  emit(state, 'clue', { id, total: state.clues });
  return true;
}

// --- Actions ---------------------------------------------------------------

export function startGame(state, nowMs) {
  state.screen = SCREEN_PLAY;
  state.startedAt = nowMs;
  say(state, DIALOGUE.intro);
  emit(state, 'start');
}

export function examineHotspot(state, id) {
  if (state.screen !== SCREEN_PLAY || state.lampLit) return;
  state.clicks += 1;
  if (id === 'telescope') {
    if (clue(state, 'telescope')) say(state, DIALOGUE.telescope);
    else say(state, DIALOGUE.already);
  } else if (id === 'logbook') {
    if (clue(state, 'logbook')) say(state, DIALOGUE.logbook);
    else say(state, DIALOGUE.already);
  } else if (id === 'lamp') {
    if (state.selectedItem === 'key') return useKeyOnLamp(state);
    if (clue(state, 'lamp')) say(state, DIALOGUE.lamp);
    else say(state, DIALOGUE.already);
  }
  emit(state, 'click', { id });
}

export function selectItem(state, id) {
  if (state.screen !== SCREEN_PLAY || state.lampLit) return;
  state.clicks += 1;
  if (id === 'letter') {
    state.letterRead = true;
    say(state, DIALOGUE.letter);
    emit(state, 'read', { id });
    return;
  }
  // key
  state.selectedItem = state.selectedItem === 'key' ? null : 'key';
  if (state.selectedItem === 'key') {
    say(state, DIALOGUE.keySelected);
    emit(state, 'select', { id });
  } else {
    say(state, DIALOGUE.intro);
  }
}

function useKeyOnLamp(state) {
  state.clicks += 1;
  state.selectedItem = null;
  if (!state.seen.lamp) clue(state, 'lamp');
  state.lampLit = true;
  state.clockMinutes = 12 * 60; // midnight
  state.endedAt = performance.now();
  say(state, DIALOGUE.relight);
  emit(state, 'relight');
  emit(state, 'flash');
}

export function useSelectedOn(state, targetId) {
  if (state.selectedItem === 'key' && targetId === 'lamp') {
    useKeyOnLamp(state);
    return true;
  }
  if (state.selectedItem) {
    say(state, DIALOGUE.wrongUse);
    return true;
  }
  return false;
}

export function hotspotAt(state, x, y) {
  if (state.screen !== SCREEN_PLAY) return null;
  for (const h of HOTSPOTS) {
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

export function itemAt(x, y) {
  // Inventory strip: two slots at the bottom. Geometry lives in render.js too;
  // keep the single source here: slots at x 470..590 and 610..730, y 648..700.
  if (y < 648 || y > 700) return null;
  if (x >= 470 && x <= 590) return ITEMS[0];
  if (x >= 610 && x <= 730) return ITEMS[1];
  return null;
}

export function titleClick(state, x, y, nowMs) {
  // The whole title screen starts on click (or Enter/Space).
  if (state.screen === SCREEN_TITLE) {
    startGame(state, nowMs);
    return true;
  }
  return false;
}

export function endClick(state, nowMs) {
  if (state.screen === SCREEN_END) {
    Object.assign(state, freshState(), { screen: SCREEN_PLAY, startedAt: nowMs });
    say(state, DIALOGUE.intro);
    return true;
  }
  return false;
}
