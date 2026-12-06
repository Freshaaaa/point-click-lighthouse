// input.js — named actions over raw keys (input-systems).
// Gameplay reads actions (examine/use/select/read/help/restart/start);
// bindings from mouse, touch and keyboard are data. Edge reads for discrete
// actions; hover is continuous. No required chords; every mouse action has a
// keyboard twin (1/2/3 examine, Enter/Space start, H help, R restart).

import { ACTION_EXAMINE, ACTION_USE, ACTION_SELECT_ITEM, ACTION_READ, ACTION_HELP, ACTION_RESTART, ACTION_START, hotspotAt, itemAt, titleClick, endClick, examineHotspot, selectItem, startGame } from './world.js';
import { FIELD } from './config.js';

export function toField(clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

export function bindInput(canvas, state, onAction) {
  let lastMove = { x: -1, y: -1 };

  function hoverAt(clientX, clientY) {
    const p = toField(clientX, clientY, canvas);
    lastMove = p;
    if (state.screen !== 'play') { state.hover = null; return; }
    const h = hotspotAt(state, p.x, p.y);
    const item = h ? null : itemAt(p.x, p.y);
    state.hover = h ? h.id : item ? item.id : null;
    canvas.style.cursor = state.hover ? 'pointer' : 'default';
  }

  function clickAt(clientX, clientY) {
    const now = performance.now();
    const p = toField(clientX, clientY, canvas);
    if (state.screen === 'title') { titleClick(state, p.x, p.y, now); onAction(ACTION_START); return; }
    if (state.screen === 'end') { endClick(state, now); onAction(ACTION_RESTART); return; }
    if (state.screen !== 'play') return;
    const h = hotspotAt(state, p.x, p.y);
    if (h) {
      examineHotspot(state, h.id);
      onAction(h.id === 'lamp' && state.selectedItem === 'key' ? ACTION_USE : ACTION_EXAMINE, h.id);
      return;
    }
    const item = itemAt(p.x, p.y);
    if (item) {
      selectItem(state, item.id);
      onAction(item.id === 'letter' ? ACTION_READ : ACTION_SELECT_ITEM, item.id);
    }
  }

  canvas.addEventListener('mousemove', (e) => hoverAt(e.clientX, e.clientY));
  canvas.addEventListener('click', (e) => clickAt(e.clientX, e.clientY));
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    hoverAt(t.clientX, t.clientY);
    clickAt(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const now = performance.now();
    if (e.repeat) return;
    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      startGame(state, now); onAction(ACTION_START); return;
    }
    if (state.screen === 'end' && (e.key === 'Enter' || e.key === 'r' || e.key === 'R')) {
      endClick(state, now); onAction(ACTION_RESTART); return;
    }
    if (state.screen !== 'play') return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const id = ['telescope', 'logbook', 'lamp'][Number(e.key) - 1];
      examineHotspot(state, id);
      onAction(ACTION_EXAMINE, id);
    } else if (e.key === 'h' || e.key === 'H' || e.key === '?') {
      state.help = !state.help; onAction(ACTION_HELP);
    } else if (e.key === 'r' || e.key === 'R') {
      onAction(ACTION_RESTART);
    } else if (e.key === 'Escape' && state.selectedItem) {
      state.selectedItem = null;
    }
  });

  return { lastMove: () => lastMove };
}
