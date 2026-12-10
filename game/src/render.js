import {
  COLS,
  ROWS,
  CELL,
  MAP_X,
  MAP_Y,
  PANEL_X,
  PANEL_W,
  SIGHT,
  SIGHT_CHANGED,
  REGION_NAMES,
  ENEMY_DEFS,
  GEAR_DEFS,
  PALETTE,
  TERRAIN,
  LINES
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  function dimColor(hex, factor = 0.35) {
    if (!hex || hex[0] !== '#') return '#666666';
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.floor(r * factor);
    g = Math.floor(g * factor);
    b = Math.floor(b * factor);
    return `rgb(${r},${g},${b})`;
  }

  function wrapText(text, maxWidth, font = '13px "Courier New", monospace') {
    ctx.font = font;
    const words = String(text || '').split(' ');
    const lines = [];
    let currentLine = words[0] || '';

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + ' ' + word).width;
      if (width < maxWidth) {
        currentLine += ' ' + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
    return lines;
  }

  function drawText(text, x, y, color = PALETTE.text, font = '13px "Courier New", monospace', align = 'left') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
  }

  function fillBox(x, y, w, h, bg, border = null) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  function draw(state, screen) {
    // 1. Background
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Top Title Bar
    fillBox(0, 0, canvas.width, 40, PALETTE.panelBg, PALETTE.panelBorder);
    drawText('WHEN THE MOUNTAIN CALLS', 20, 12, PALETTE.gold, 'bold 16px "Courier New", monospace');
    drawText(`SEED ${state.seed}`, canvas.width - 20, 12, PALETTE.dim, '14px "Courier New", monospace', 'right');

    // 3. Map Grid
    const curRegion = state.regions.find(r => r.id === state.region) || state.regions[0];
    const sightRadius = curRegion && curRegion.changed ? SIGHT_CHANGED : SIGHT;

    // Cache entities for quick lookup
    const itemMap = new Map();
    for (const item of state.items) {
      if (!item.taken) {
        itemMap.set(`${item.x},${item.y}`, item);
      }
    }

    const enemyMap = new Map();
    for (const en of state.enemies) {
      if (en.hp > 0) {
        enemyMap.set(`${en.x},${en.y}`, en);
      }
    }

    for (let ry = 0; ry < ROWS; ry++) {
      for (let rx = 0; rx < COLS; rx++) {
        const px = MAP_X + rx * CELL;
        const py = MAP_Y + ry * CELL;

        // Calculate distance for sight
        const dx = rx - state.player.x;
        const dy = ry - state.player.y;
        const distSq = dx * dx + dy * dy;
        const visible = distSq <= sightRadius * sightRadius;

        // Default floor tile background or base color
        let glyph = ' ';
        let color = PALETTE.dim;
        let isBright = visible;

        // Check player
        if (rx === state.player.x && ry === state.player.y) {
          glyph = '@';
          color = PALETTE.gold;
          isBright = true;
        } else if (enemyMap.has(`${rx},${ry}`) && visible) {
          const en = enemyMap.get(`${rx},${ry}`);
          const def = ENEMY_DEFS[en.kind];
          glyph = def.glyph;
          color = def.color;
        } else if (itemMap.has(`${rx},${ry}`) && visible) {
          const it = itemMap.get(`${rx},${ry}`);
          if (it.kind === 'rope') { glyph = GEAR_DEFS.rope.glyph; color = '#d4a373'; }
          else if (it.kind === 'torch') { glyph = GEAR_DEFS.torch.glyph; color = '#ffb703'; }
          else if (it.kind === 'charm') { glyph = GEAR_DEFS.charm.glyph; color = '#b5179e'; }
          else if (it.kind === 'ration') { glyph = '%'; color = '#52b788'; }
          else if (it.kind === 'clue') { glyph = '?'; color = '#4ea8de'; }
          else if (it.kind === 'relic') { glyph = 'D'; color = '#ffd166'; }
          else if (it.kind === 'shrine') { glyph = 'n'; color = '#2a9d8f'; }
        } else {
          const char = state.map[ry] ? state.map[ry][rx] || ' ' : ' ';
          const terr = TERRAIN[char] || { glyph: char, color: PALETTE.dim };
          glyph = terr.glyph;
          color = terr.color;
        }

        // If not visible, darken glyph and color
        const renderColor = isBright ? color : dimColor(color, 0.35);

        ctx.font = 'bold 15px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = renderColor;
        ctx.fillText(glyph, px + CELL / 2, py + CELL / 2);
      }
    }

    // 4. Right Panel
    fillBox(PANEL_X, MAP_Y, PANEL_W, ROWS * CELL, PALETTE.panelBg, PALETTE.panelBorder);
    
    let py = MAP_Y + 12;
    const pxLeft = PANEL_X + 12;
    const contentW = PANEL_W - 24;

    drawText(`SEED: ${state.seed}`, pxLeft, py, PALETTE.gold, '13px "Courier New", monospace');
    py += 22;

    const regObj = state.regions.find(r => r.id === state.region);
    const regName = regObj ? regObj.name : 'Unknown';
    drawText(`REGION ${state.region}/9`, pxLeft, py, PALETTE.text, 'bold 13px "Courier New", monospace');
    py += 16;
    drawText(regName, pxLeft, py, PALETTE.dim, '13px "Courier New", monospace');
    py += 26;

    drawText('QUEST', pxLeft, py, PALETTE.gold, 'bold 13px "Courier New", monospace');
    py += 18;
    const questLines = wrapText(state.quest.name, contentW, '13px "Courier New", monospace');
    for (const ql of questLines) {
      drawText(ql, pxLeft, py, PALETTE.text, '13px "Courier New", monospace');
      py += 16;
    }
    drawText(`Target: Region ${state.quest.targetRegion}`, pxLeft, py, PALETTE.dim, '13px "Courier New", monospace');
    py += 24;

    drawText('CLUE', pxLeft, py, PALETTE.gold, 'bold 13px "Courier New", monospace');
    py += 18;
    const clueText = state.clue.found ? state.clue.text : 'Seek the waystone (region 2)';
    const clueLines = wrapText(clueText, contentW, '13px "Courier New", monospace');
    for (const cl of clueLines) {
      drawText(cl, pxLeft, py, state.clue.found ? PALETTE.text : PALETTE.dim, '13px "Courier New", monospace');
      py += 16;
    }
    py += 12;

    drawText('GEAR', pxLeft, py, PALETTE.gold, 'bold 13px "Courier New", monospace');
    py += 18;
    for (const [key, def] of Object.entries(GEAR_DEFS)) {
      const held = state.gear[key];
      const mark = held ? '[X]' : '[ ]';
      drawText(`${mark} ${def.label}`, pxLeft, py, held ? PALETTE.text : PALETTE.dim, '12px "Courier New", monospace');
      py += 16;
      const opensLines = wrapText(`  - ${def.opens}`, contentW, '11px "Courier New", monospace');
      for (const ol of opensLines) {
        drawText(ol, pxLeft, py, PALETTE.dim, '11px "Courier New", monospace');
        py += 14;
      }
    }
    py += 10;

    // HP Bar
    drawText(`HP ${state.hp}/${state.maxHp}`, pxLeft, py, PALETTE.text, '13px "Courier New", monospace');
    py += 18;
    const barW = contentW;
    const barH = 12;
    fillBox(pxLeft, py, barW, barH, '#222222', PALETTE.panelBorder);
    const filledW = Math.floor((state.hp / state.maxHp) * barW);
    if (filledW > 0) {
      const hpColor = state.hp > 4 ? '#2a9d8f' : '#e76f51';
      fillBox(pxLeft, py, filledW, barH, hpColor);
    }
    py += 22;

    drawText(`RATIONS: ${state.rations}`, pxLeft, py, PALETTE.text, '13px "Courier New", monospace');
    py += 18;
    drawText(`TURN: ${state.turn}`, pxLeft, py, PALETTE.text, '13px "Courier New", monospace');
    py += 18;
    drawText(`KILLS: ${state.stats.kills}`, pxLeft, py, PALETTE.text, '13px "Courier New", monospace');
    py += 24;

    // 5. Encounter Panel (if encounter active)
    if (state.encounter && state.encounter.enemy) {
      const en = state.encounter.enemy;
      const def = ENEMY_DEFS[en.kind];
      const encH = 190;
      const encY = MAP_Y + (ROWS * CELL) - encH - 10;
      fillBox(PANEL_X + 5, encY, PANEL_W - 10, encH, '#181a1b', PALETTE.gold);

      let ey = encY + 8;
      drawText(`ENCOUNTER: ${def.name}`, pxLeft + 5, ey, PALETTE.gold, 'bold 13px "Courier New", monospace');
      ey += 18;
      drawText(`HP: ${en.hp}/${en.maxHp}`, pxLeft + 5, ey, PALETTE.text, '13px "Courier New", monospace');
      ey += 20;

      const opts = [
        '[A] Attack with axe (75% hit, 2 dmg; miss: bites back)',
        `[T] Toss ration (${state.rations} left): lure for 3 turns`,
        '[W] Wait in shadow: enemy may lose scent',
        '[R] Retreat: step back, enemy follows'
      ];
      for (const opt of opts) {
        const oLines = wrapText(opt, PANEL_W - 20, '11px "Courier New", monospace');
        for (const ol of oLines) {
          drawText(ol, pxLeft + 5, ey, PALETTE.text, '11px "Courier New", monospace');
          ey += 14;
        }
        ey += 2;
      }
    }

    // 6. Log lines (bottom under map)
    const logY = MAP_Y + ROWS * CELL + 8;
    const recentLogs = state.log.slice(-3);
    for (let i = 0; i < recentLogs.length; i++) {
      const alpha = 0.4 + (i * 0.3); // newest brightest
      const logText = recentLogs[i];
      drawText(logText, MAP_X, logY + (i * 18), i === recentLogs.length - 1 ? PALETTE.text : PALETTE.dim, '13px "Courier New", monospace');
    }

    // 7. Changed Banner
    if (state.changedBanner > 0) {
      const bannerW = 600;
      const bannerH = 36;
      const bannerX = MAP_X + (COLS * CELL - bannerW) / 2;
      const bannerY = MAP_Y + 10;
      fillBox(bannerX, bannerY, bannerW, bannerH, '#111111', PALETTE.banner);
      drawText('THE PASS HAS CHANGED BEHIND YOU', bannerX + bannerW / 2, bannerY + 10, PALETTE.banner, 'bold 15px "Courier New", monospace', 'center');
    }

    // 8. Title Screen
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const boxW = 760;
      const boxH = 500;
      const boxX = MAP_X + (PANEL_X - MAP_X - boxW) / 2;
      const boxY = (canvas.height - boxH) / 2;
      fillBox(boxX, boxY, boxW, boxH, PALETTE.panelBg, PALETTE.gold);

      let ty = boxY + 40;
      drawText('WHEN THE MOUNTAIN CALLS', boxX + boxW / 2, ty, PALETTE.gold, 'bold 28px "Courier New", monospace', 'center');
      ty += 45;

      drawText(`Quest: ${state.quest.name}`, boxX + boxW / 2, ty, PALETTE.text, 'bold 16px "Courier New", monospace', 'center');
      ty += 35;

      drawText('One adventurer. Nine regions. One quest.', boxX + boxW / 2, ty, PALETTE.dim, '15px "Courier New", monospace', 'center');
      ty += 50;

      const instructions = [
        'CONTROLS:',
        'Arrows or HJKL / YUBN / NumPad to move',
        'A - Attack adjacent enemy',
        'T - Toss ration lure',
        'W - Wait in shadow',
        'H - Eat ration (heal 4 HP)',
        'E - Use gear / item / shrine',
        'R - Restart with new mountain'
      ];

      for (const ins of instructions) {
        drawText(ins, boxX + boxW / 2, ty, ins.startsWith('CONTROLS') ? PALETTE.gold : PALETTE.text, '14px "Courier New", monospace', 'center');
        ty += 22;
      }

      ty += 20;
      drawText('Press ENTER to climb', boxX + boxW / 2, ty, PALETTE.gold, 'bold 18px "Courier New", monospace', 'center');
      ty += 40;
      drawText('Original ASCII roguelike - no external art', boxX + boxW / 2, ty, PALETTE.dim, '12px "Courier New", monospace', 'center');
    }

    // 9. End Screen
    if (screen === SCREEN_OVER && state.outcome) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const boxW = 700;
      const boxH = 450;
      const boxX = MAP_X + (PANEL_X - MAP_X - boxW) / 2;
      const boxY = (canvas.height - boxH) / 2;
      const isVictory = state.outcome.kind === 'victory';
      fillBox(boxX, boxY, boxW, boxH, PALETTE.panelBg, isVictory ? PALETTE.gold : '#e76f51');

      let ey = boxY + 40;
      drawText(state.outcome.title, boxX + boxW / 2, ey, isVictory ? PALETTE.gold : '#e76f51', 'bold 24px "Courier New", monospace', 'center');
      ey += 40;

      const textLines = wrapText(state.outcome.text, boxW - 80, '15px "Courier New", monospace');
      for (const tl of textLines) {
        drawText(tl, boxX + boxW / 2, ey, PALETTE.text, '15px "Courier New", monospace', 'center');
        ey += 22;
      }
      ey += 20;

      const statsLines = [
        `Turns: ${state.turn}`,
        `Kills: ${state.stats.kills}`,
        `Regions Reached: ${state.maxRegion}/9`,
        `Quest: ${state.quest.done ? 'COMPLETED' : 'FAILED'}`
      ];

      for (const sl of statsLines) {
        drawText(sl, boxX + boxW / 2, ey, PALETTE.dim, '14px "Courier New", monospace', 'center');
        ey += 22;
      }

      ey += 30;
      drawText('Press R for a new mountain', boxX + boxW / 2, ey, PALETTE.gold, 'bold 16px "Courier New", monospace', 'center');
    }
  }

  return {
    draw
  };
}
