// shots.js — the screenshot scenes behind ?shot=start|play|end.
// Each one sets a deterministic state directly (no autopilot: this is a
// point-and-click game, so the shot IS a puzzle state), so the frame is what
// a real session looks like and the same seed always gives the same frame.
import { SCREEN_PLAY, SCREEN_END, DIALOGUE } from './world.js';

export function stageShot(name, state) {
  if (name === 'play') {
    // Mid-puzzle: telescope + logbook examined, key selected, lamp examined.
    state.screen = SCREEN_PLAY;
    state.seen = { telescope: true, logbook: true, lamp: true };
    state.clues = 3;
    state.selectedItem = 'key';
    state.clockMinutes = 11 * 60 + 56;
    state.clicks = 7;
    state.dialogue = DIALOGUE.keySelected;
    state.hover = 'lamp';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The relight, resolved: the dawn ending screen with real stats.
    state.screen = SCREEN_END;
    state.seen = { telescope: true, logbook: true, lamp: true };
    state.clues = 3;
    state.lampLit = true;
    state.beamSweep = 1;
    state.clockMinutes = 12 * 60;
    state.clicks = 9;
    state.startedAt = 0;
    state.endedAt = 95000;
    state.dialogue = DIALOGUE.relight;
    return { screen: SCREEN_END };
  }
  // start (default): fresh scene, intro dialogue, nothing examined yet.
  state.screen = SCREEN_PLAY;
  state.dialogue = DIALOGUE.intro;
  state.hover = 'telescope';
  return { screen: SCREEN_PLAY };
}
