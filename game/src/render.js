// render.js — the painted scene. Everything is procedural canvas: layered
// gradients, grain, glow and ink outlines (create-game-assets: one visual
// system — warm amber lamp vs cold slate storm — kept invariant everywhere).
// HUD is anchored to the frame corners (game-ui-ux) at the fixed 1280x720
// reference; the canvas scales to the window.

import { FIELD, PALETTE, FONT, FONT_UI, TITLE, SUBTITLE, HOTSPOT } from './config.js';
import { HOTSPOTS, ITEMS, SCREEN_TITLE, SCREEN_END, clockText } from './world.js';

let grainCanvas = null;
function grain(ctx) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 256; grainCanvas.height = 256;
    const g = grainCanvas.getContext('2d');
    const img = g.createImageData(256, 256);
    let s = 1234567;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = (s >>> 24) % 48;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
  }
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = pat;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height); ctx.restore();
}

function vignette(ctx) {
  const g = ctx.createRadialGradient(640, 340, 260, 640, 360, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ink(ctx, w = 2) {
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = w; ctx.stroke();
}

// --- The room ---------------------------------------------------------------

function drawRoom(ctx, state, t) {
  // Stone walls.
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, PALETTE.wall);
  wall.addColorStop(1, PALETTE.wallDark);
  ctx.fillStyle = wall; ctx.fillRect(0, 0, FIELD.width, 560);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  for (let y = 64; y < 560; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
  }
  for (let y = 32; y < 560; y += 64) {
    for (let x = ((y / 64) % 2) * 90; x < FIELD.width; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
    }
  }
  // Wooden floor.
  const floor = ctx.createLinearGradient(0, 560, 0, 720);
  floor.addColorStop(0, PALETTE.floor);
  floor.addColorStop(1, PALETTE.floorDark);
  ctx.fillStyle = floor; ctx.fillRect(0, 560, FIELD.width, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x < FIELD.width; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x - 24, 720); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(FIELD.width, 560); ctx.stroke();
}

function drawWindow(ctx, state, t) {
  // Round storm window, upper left.
  const cx = 210, cy = 210, r = 128;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, PALETTE.stormSky);
  sky.addColorStop(0.55, '#0e1a2c');
  sky.addColorStop(1, PALETTE.stormSea);
  ctx.fillStyle = sky; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Moon, drowned by cloud.
  ctx.fillStyle = 'rgba(220,228,240,0.75)';
  ctx.beginPath(); ctx.arc(cx + 52, cy - 58, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(28,42,68,0.85)';
  ctx.beginPath(); ctx.arc(cx + 60, cy - 62, 18, 0, Math.PI * 2); ctx.fill();
  // Sea + waves.
  ctx.fillStyle = PALETTE.stormSea;
  ctx.fillRect(cx - r, cy + 34, r * 2, r);
  ctx.strokeStyle = 'rgba(157,184,214,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const yy = cy + 52 + i * 18;
    ctx.beginPath();
    for (let x = -r; x <= r; x += 8) {
      const xx = cx + x;
      const y = yy + Math.sin(x * 0.09 + t * 2.2 + i * 1.7) * 5;
      if (x === -r) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
    }
    ctx.stroke();
  }
  // The foundering ship (tiny lights, dipping with the waves).
  const shipY = cy + 44 + Math.sin(t * 1.4) * 7;
  ctx.strokeStyle = '#0a0f18'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - 34, shipY + 8); ctx.lineTo(cx + 34, shipY + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 6, shipY + 8); ctx.lineTo(cx - 6, shipY - 16); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(cx - 6, shipY - 19, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 18, shipY + 2, 2.5, 0, Math.PI * 2); ctx.fill();
  // Rain streaks.
  ctx.strokeStyle = 'rgba(157,184,214,0.55)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    const rx = cx - r + ((i * 47 + t * 260) % (r * 2));
    const ry = cy - r + ((i * 83 + t * 420) % (r * 2));
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16); ctx.stroke();
  }
  ctx.restore();
  // Brass ring + mullions.
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  // Lamp beam through the glass once lit.
  if (state.lampLit) {
    const sweep = Math.sin(state.beamSweep * Math.PI);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.3 * sweep;
    const beam = ctx.createLinearGradient(cx, cy, cx - r - 10, cy - 20);
    beam.addColorStop(0, 'rgba(255,243,196,0.9)');
    beam.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 14); ctx.lineTo(cx - r - 8, cy - 66);
    ctx.lineTo(cx - r - 8, cy + 30); ctx.lineTo(cx, cy + 14);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawDesk(ctx, state, t) {
  // Desk, lower left, with the logbook.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(180, 500, 260, 18);
  ctx.fillStyle = '#2c1f12';
  ctx.fillRect(196, 518, 14, 60);
  ctx.fillRect(410, 518, 14, 60);
  // Logbook (open, parchment).
  ctx.save(); ctx.translate(300, 470); ctx.rotate(-0.06);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(-52, -26, 104, 52);
  ctx.fillStyle = PALETTE.parchmentDark;
  ctx.fillRect(-52, -26, 104, 8);
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.strokeRect(-52, -26, 104, 52);
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(26,18,11,0.75)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-46, -14 + i * 9); ctx.lineTo(-6, -14 + i * 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -14 + i * 9); ctx.lineTo(46, -14 + i * 9); ctx.stroke();
  }
  ctx.restore();
  // Ink bottle + quill, sitting ON the desk (desk top is y 500).
  ctx.fillStyle = '#14100c';
  ctx.fillRect(384, 482, 13, 18);
  ctx.strokeStyle = '#e8d5a4'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(392, 482); ctx.quadraticCurveTo(408, 468, 420, 478); ctx.stroke();
}

function drawTelescope(ctx, state, t) {
  // Brass telescope on a tripod, right of the window.
  ctx.save(); ctx.translate(1015, 235);
  ctx.strokeStyle = '#2c1f12'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(-42, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(42, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, 128); ctx.stroke();
  ctx.rotate(-0.5);
  const tube = ctx.createLinearGradient(-90, 0, 90, 0);
  tube.addColorStop(0, PALETTE.brassDark);
  tube.addColorStop(0.5, PALETTE.brassBright);
  tube.addColorStop(1, PALETTE.brassDark);
  ctx.fillStyle = tube;
  roundRect(ctx, -92, -16, 184, 32, 14); ctx.fill(); ink(ctx, 2);
  ctx.fillStyle = '#0e1a2c';
  ctx.beginPath(); ctx.arc(-92, 0, 15, 0, Math.PI * 2); ctx.fill(); ink(ctx, 2);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath(); ctx.arc(92, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLamp(ctx, state, t) {
  // The great lamp: pedestal, cabinet, Fresnel lens drum.
  const cx = 640, cy = 300;
  // Cabinet under the lamp.
  ctx.fillStyle = '#3a2a1a';
  roundRect(ctx, cx - 88, 430, 176, 92, 8); ctx.fill(); ink(ctx, 2);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.strokeRect(cx - 70, 448, 140, 56);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath(); ctx.arc(cx, 476, 7, 0, Math.PI * 2); ctx.fill();
  // Pedestal.
  ctx.fillStyle = '#2c1f12';
  ctx.fillRect(cx - 26, 380, 52, 52);
  // Glow.
  const glowR = state.lampLit ? 260 : 150;
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, glowR);
  glow.addColorStop(0, state.lampLit ? 'rgba(255,243,196,0.85)' : 'rgba(255,179,71,0.5)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, Math.PI * 2); ctx.fill();
  // Lens drum.
  ctx.fillStyle = '#20262e';
  roundRect(ctx, cx - 78, cy - 92, 156, 184, 26); ctx.fill(); ink(ctx, 3);
  // Fresnel rings.
  ctx.strokeStyle = state.lampLit ? PALETTE.lampCore : 'rgba(255,179,71,0.55)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(cx, cy, 26 + i * 16, 0, Math.PI * 2); ctx.stroke();
  }
  // Core.
  ctx.fillStyle = state.lampLit ? PALETTE.lampCore : '#3a2a1a';
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
  // Crack (before relight).
  if (!state.lampLit) {
    ctx.strokeStyle = 'rgba(240,240,240,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy - 70); ctx.lineTo(cx - 8, cy - 30);
    ctx.lineTo(cx - 26, cy + 6); ctx.lineTo(cx + 4, cy + 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 30); ctx.lineTo(cx + 22, cy - 44);
    ctx.stroke();
  }
  // Brass cap + base rings.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(cx - 88, cy - 104, 176, 12);
  ctx.fillRect(cx - 88, cy + 92, 176, 12);
}

// --- The keeper ---------------------------------------------------------------

function drawKeeper(ctx, state, t) {
  // Elias, the keeper: oilskin coat, beard, cap, lantern in hand. He stands
  // left of the lamp, looking out at the storm — the character in the scene.
  const x = 470, y = 560; // feet
  const sway = Math.sin(t * 0.9) * 2;
  ctx.save(); ctx.translate(x + sway, y);
  // Coat.
  const coat = ctx.createLinearGradient(0, -150, 0, 0);
  coat.addColorStop(0, '#3d4a2e');
  coat.addColorStop(1, '#232b1a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(-26, -110); ctx.lineTo(-16, -150);
  ctx.lineTo(16, -150); ctx.lineTo(26, -110); ctx.lineTo(34, 0);
  ctx.closePath(); ctx.fill(); ink(ctx, 2);
  // Coat buttons + collar.
  ctx.fillStyle = PALETTE.brassBright;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(0, -120 + i * 26, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Head + beard + cap.
  ctx.fillStyle = '#d9a986';
  ctx.beginPath(); ctx.arc(0, -168, 20, 0, Math.PI * 2); ctx.fill(); ink(ctx, 2);
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.arc(0, -156, 17, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#2c3a22';
  ctx.beginPath(); ctx.arc(0, -180, 21, Math.PI, 0); ctx.fill();
  ctx.fillRect(-22, -184, 44, 8);
  // Arm + lantern (warm light), hanging from the hand.
  ctx.strokeStyle = '#232b1a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(18, -132); ctx.lineTo(52, -96); ctx.stroke();
  const lg = ctx.createRadialGradient(58, -72, 4, 58, -72, 48);
  lg.addColorStop(0, 'rgba(255,179,71,0.8)');
  lg.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(58, -72, 48, 0, Math.PI * 2); ctx.fill();
  // Handle from the hand down to the lantern.
  ctx.strokeStyle = '#1a120b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(54, -96); ctx.lineTo(54, -88); ctx.stroke();
  ctx.fillStyle = '#1a120b';
  roundRect(ctx, 44, -88, 26, 40, 5); ctx.fill(); ink(ctx, 2);
  ctx.fillStyle = PALETTE.lampCore;
  ctx.fillRect(49, -82, 16, 26);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(44, -88, 26, 5);
  ctx.restore();
}

// --- Hotspots, HUD, dialogue, inventory ------------------------------------

function drawHotspots(ctx, state, t) {
  for (const h of HOTSPOTS) {
    const seen = state.seen[h.id];
    const hovered = state.hover === h.id;
    const pulse = 0.5 + 0.5 * Math.sin(t * (Math.PI * 2 / HOTSPOT.pulseSeconds));
    // The ring encircles the object it marks (the lamp's ring is wide so it
    // frames the drum instead of sitting inside it).
    const r = h.r + pulse * 10;
    ctx.save();
    ctx.globalAlpha = seen ? 0.45 : 0.75 + 0.25 * pulse;
    ctx.strokeStyle = seen ? PALETTE.ok : PALETTE.hotspot;
    ctx.lineWidth = hovered ? 5 : 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Centre dot.
    ctx.fillStyle = seen ? PALETTE.ok : PALETTE.hotspot;
    ctx.beginPath(); ctx.arc(h.x, h.y, hovered ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    // Label.
    ctx.font = `600 ${hovered ? 17 : 15}px ${'system-ui, sans-serif'}`;
    const label = `${h.key}. ${h.label}${seen ? '  ✓' : ''}`;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(10,6,3,0.85)';
    roundRect(ctx, h.x - w / 2 - 10, h.y - r - 34, w + 20, 26, 6); ctx.fill();
    ctx.fillStyle = seen ? PALETTE.ok : PALETTE.text;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, h.x, h.y - r - 20);
    ctx.restore();
  }
}

function drawHud(ctx, state, t) {
  // Top bar: title left, clock + storm + clues right (anchored corners).
  ctx.fillStyle = 'rgba(10,6,3,0.88)';
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 52, FIELD.width, 2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `700 21px ${'Georgia, serif'}`;
  ctx.fillText('THE LIGHTHOUSE KEEPER', 18, 27);
  const titleW = ctx.measureText('THE LIGHTHOUSE KEEPER').width;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${'system-ui, sans-serif'}`;
  ctx.fillText('  ·  the last night', 18 + titleW + 6, 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 17px ${'system-ui, sans-serif'}`;
  ctx.fillText(
    `${clockText(state)}   🌊 STORM 9   ◆ CLUES ${state.clues}/3   🖱 ${state.clicks} clicks`,
    FIELD.width - 18, 27,
  );
  // Objective line under the bar.
  ctx.textAlign = 'left';
  ctx.fillStyle = state.lampLit ? PALETTE.ok : PALETTE.brassBright;
  ctx.font = `600 15px ${'system-ui, sans-serif'}`;
  const obj = state.lampLit
    ? '✓ The beam is lit — the Meridian is safe. Dawn is coming.'
    : state.clues < 2
      ? 'OBJECTIVE: find what the storm is hiding — examine the telescope, the logbook, the lamp.'
      : 'OBJECTIVE: select the brass key, then click the great lamp.';
  ctx.fillText(obj, 18, 76);
}

function drawDialogue(ctx, state) {
  const d = state.dialogue;
  const x = 18, y = 566, w = 760, h = 74;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `700 12px ${'system-ui, sans-serif'}`;
  ctx.fillText(d.speaker, x + 16, y + 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${'Georgia, serif'}`;
  wrapText(ctx, d.text, x + 16, y + 44, w - 32, 20);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}

function drawInventory(ctx, state) {
  // Inventory strip, bottom right: two objects, always visible.
  const x = 800, y = 566, w = 462, h = 74;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 11px ${'system-ui, sans-serif'}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('INVENTORY — click to use', x + 14, y + 20);
  for (let i = 0; i < ITEMS.length; i++) {
    const item = ITEMS[i];
    const sx = 814 + i * 150, sy = y + 28, sw = 132, sh = 36;
    const selected = state.selectedItem === item.id;
    const hovered = state.hover === item.id;
    ctx.fillStyle = selected ? 'rgba(242,201,76,0.28)' : hovered ? 'rgba(242,201,76,0.14)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, sx, sy, sw, sh, 7); ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.brassBright : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, sx, sy, sw, sh, 7); ctx.stroke();
    // Icon: key / letter, drawn.
    if (item.id === 'key') drawKeyIcon(ctx, sx + 20, sy + 18);
    else drawLetterIcon(ctx, sx + 20, sy + 18);
    ctx.fillStyle = selected ? PALETTE.brassBright : PALETTE.text;
    ctx.font = `600 14px ${'system-ui, sans-serif'}`;
    ctx.fillText(item.name, sx + 38, sy + 23);
  }
}

function drawKeyIcon(ctx, x, y) {
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x - 6, y, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 9, y); ctx.lineTo(x + 9, y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, y); ctx.lineTo(x + 13, y + 6); ctx.stroke();
}

function drawLetterIcon(ctx, x, y) {
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(x - 9, y - 8, 18, 16);
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 9, y - 8, 18, 16);
  ctx.strokeStyle = 'rgba(26,18,11,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 6, y - 3); ctx.lineTo(x + 6, y - 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.lineTo(x + 3, y + 2); ctx.stroke();
}

// --- Particles, flash, screens ----------------------------------------------

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(5,8,16,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `700 15px ${'system-ui, sans-serif'}`;
  ctx.fillText('A POINT-AND-CLICK MYSTERY  ·  ONE ROOM  ·  ONE STORM  ·  ONE LIGHT', 640, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 64px ${'Georgia, serif'}`;
  ctx.fillText("The Lighthouse Keeper's", 640, 252);
  ctx.fillText('Last Night', 640, 326);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `600 22px ${'Georgia, serif'}`;
  ctx.fillText(SUBTITLE, 640, 380);
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  ctx.save(); ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 20px ${'system-ui, sans-serif'}`;
  ctx.fillText('Click anywhere to begin  ·  1 / 2 / 3 examine  ·  H help', 640, 452);
  ctx.restore();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${'Georgia, serif'}`;
  ctx.fillText('Painted scene, three hotspots, one dialogue, two objects — and a ship that cannot wait.', 640, 500);
}

function drawEnd(ctx, state, t) {
  // Dawn breaks over the sea.
  const dawn = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  dawn.addColorStop(0, '#f7c873');
  dawn.addColorStop(0.55, '#e8906b');
  dawn.addColorStop(1, '#274b63');
  ctx.fillStyle = dawn; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e6';
  ctx.font = `700 58px ${'Georgia, serif'}`;
  ctx.fillText('THE LIGHT HOLDS', 640, 240);
  ctx.font = `20px ${'Georgia, serif'}`;
  ctx.fillText('Dawn breaks. The Meridian steadies her course and makes for harbour.', 640, 296);
  ctx.fillStyle = 'rgba(255,248,230,0.9)';
  ctx.font = `600 18px ${'system-ui, sans-serif'}`;
  const secs = Math.max(1, Math.round((state.endedAt - state.startedAt) / 1000));
  ctx.fillText(`3/3 clues  ·  ${state.clicks} clicks  ·  ${secs}s to first light  ·  click to play again`, 640, 352);
}

// --- Main render --------------------------------------------------------------

export function render(ctx, state, t, dt) {
  ctx.save();
  // Trauma shake (game-feel: camera offset only, never the simulation).
  if (state.trauma > 0.001) {
    const s = state.trauma * state.trauma;
    ctx.translate(
      Math.sin(t * 47) * 14 * s,
      Math.sin(t * 39) * 10 * s,
    );
  }
  drawRoom(ctx, state, t);
  drawWindow(ctx, state, t);
  drawDesk(ctx, state, t);
  drawTelescope(ctx, state, t);
  drawLamp(ctx, state, t);
  drawKeeper(ctx, state, t);
  if (state.screen === SCREEN_TITLE) {
    // Title over a dimmed live scene.
  } else {
    drawHotspots(ctx, state, t);
    drawHud(ctx, state, t);
    drawDialogue(ctx, state);
    drawInventory(ctx, state);
  }
  drawParticles(ctx, state);
  grain(ctx);
  vignette(ctx);
  // Relight flash.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,243,196,${state.flash * 0.85})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state, t);
  if (state.screen === SCREEN_END) drawEnd(ctx, state, t);
  // Help overlay.
  if (state.help && state.screen !== SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(5,8,16,0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text; ctx.textAlign = 'center';
    ctx.font = `700 30px ${'Georgia, serif'}`;
    ctx.fillText('How to play', 640, 200);
    ctx.font = `18px ${'Georgia, serif'}`;
    const lines = [
      'Click a glowing ring — or press 1, 2, 3 — to examine the telescope, the logbook, the lamp.',
      'Click an inventory object to use it. The letter reads; the key opens the lamp cabinet.',
      'Find all 3 clues, then select the brass key and click the great lamp to relight the beam.',
      'R restarts. H closes this help.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 640, 260 + i * 36));
  }
  ctx.restore();
}
