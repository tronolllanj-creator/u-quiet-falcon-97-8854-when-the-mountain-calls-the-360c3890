import { COLS, ROWS, REGION_NAMES, QUESTS, ENEMY_DEFS, GEAR_DEFS, LINES } from './config.js';
import { createRng } from './random.js';

export function createWorld(seed) {
  const rng = createRng(seed);
  const regions = [];
  const map = [];
  for (let r = 0; r < ROWS; r++) {
    map.push('#'.repeat(COLS));
  }

  // 9 regions in a 3x3 grid, each 20 wide, 12 high
  for (let id = 1; id <= 9; id++) {
    const rx = (id - 1) % 3;
    const ry = Math.floor((id - 1) / 3);
    const x0 = rx * 20;
    const y0 = ry * 12;
    regions.push({
      id,
      name: REGION_NAMES[id - 1],
      x0,
      y0,
      w: 20,
      h: 12,
      changed: false
    });

    // Carve room interior (x0+1..x0+18, y0+1..y0+10)
    for (let y = y0 + 1; y < y0 + 11; y++) {
      let rowStr = map[y];
      let left = rowStr.substring(0, x0 + 1);
      let mid = '.'.repeat(18);
      let right = rowStr.substring(x0 + 19);
      map[y] = left + mid + right;
    }
  }

  // Carve horizontal corridors (mid-height of each row: y = y0 + 6)
  // Row 1: regions 1-2, 2-3
  for (let x = 19; x < 21; x++) {
    carveCell(map, x, 0 * 12 + 6, '.');
  }
  for (let x = 39; x < 41; x++) {
    carveCell(map, x, 0 * 12 + 6, '.');
  }
  // Row 2: regions 4-5, 5-6
  for (let x = 19; x < 21; x++) {
    carveCell(map, x, 1 * 12 + 6, '.');
  }
  for (let x = 39; x < 41; x++) {
    carveCell(map, x, 1 * 12 + 6, '.');
  }
  // Row 3: regions 7-8, 8-9
  for (let x = 19; x < 21; x++) {
    carveCell(map, x, 2 * 12 + 6, '.');
  }
  for (let x = 39; x < 41; x++) {
    carveCell(map, x, 2 * 12 + 6, '.');
  }

  // Carve vertical corridors (mid-width: x = x0 + 10)
  // Top to middle: 1-4, 2-5, 3-6
  for (let regPair of [[1, 4], [2, 5], [3, 6]]) {
    const rx = (regPair[0] - 1) % 3;
    const cx = rx * 20 + 10;
    for (let y = 11; y < 13; y++) {
      carveCell(map, cx, y, '.');
    }
  }
  // Middle to bottom: 4-7, 5-8, 6-9
  // Band of chasm tiles '~' lies in the three vertical corridors between middle row and bottom row
  for (let regPair of [[4, 7], [5, 8], [6, 9]]) {
    const rx = (regPair[0] - 1) % 3;
    const cx = rx * 20 + 10;
    for (let y = 23; y < 25; y++) {
      carveCell(map, cx, y, '~');
    }
  }  // Populate terrain elements per region (pillars '^', scree ',', trees 'T' in region 2)
  for (const reg of regions) {
    // Pillars
    const pCount = rng.int(2, 4);
    for (let i = 0; i < pCount; i++) {
      const px = rng.int(reg.x0 + 2, reg.x0 + reg.w - 3);
      const py = rng.int(reg.y0 + 2, reg.y0 + reg.h - 3);
      if (tileAtMap(map, px, py) === '.') {
        carveCell(map, px, py, '^');
      }
    }
    // Scree
    const sCount = rng.int(6, 10);
    for (let i = 0; i < sCount; i++) {
      const sx = rng.int(reg.x0 + 1, reg.x0 + reg.w - 2);
      const sy = rng.int(reg.y0 + 1, reg.y0 + reg.h - 2);
      if (tileAtMap(map, sx, sy) === '.') {
        carveCell(map, sx, sy, ',');
      }
    }
    // Trees in region 2
    if (reg.id === 2) {
      for (let i = 0; i < 5; i++) {
        const tx = rng.int(reg.x0 + 1, reg.x0 + reg.w - 2);
        const ty = rng.int(reg.y0 + 1, reg.y0 + reg.h - 2);
        if (tileAtMap(map, tx, ty) === '.') {
          carveCell(map, tx, ty, 'T');
        }
      }
    }
  }

  // Quest assignment: seed % 3
  const qTypes = ['relic', 'curse', 'beast'];
  const qType = qTypes[seed % 3];
  const qDef = QUESTS[qType];

  const state = {
    seed,
    turn: 0,
    hp: 12,
    maxHp: 12,
    rations: 3,
    gear: { rope: false, torch: false, charm: false },
    quest: {
      type: qType,
      name: qDef.name,
      targetRegion: qDef.targetRegion,
      done: false
    },
    clue: {
      text: qDef.clue,
      found: false
    },
    player: {
      x: 9, // Centre of region 1 (x0=0, centre x=9, y=6)
      y: 6,
      face: { dx: 0, dy: 1 }
    },
    region: 1,
    maxRegion: 1,
    regions,
    map,
    enemies: [],
    items: [],
    lures: [],
    log: ['The mountain winds howl through the high pass.'],
    screen: 'title',
    outcome: null,
    encounter: null,
    hidden: 0,
    changedBanner: 0,
    stats: { kills: 0, steps: 0, luresUsed: 0, waits: 0 },
    causeOfDeath: ''
  };

  // Place items
  // Rope 'r' in region 3
  const rPos = randomFloorInRegion(state, 3, rng);
  state.items.push({ kind: 'rope', x: rPos.x, y: rPos.y, taken: false });

  // Torch 't' in region 6
  const tPos = randomFloorInRegion(state, 6, rng);
  state.items.push({ kind: 'torch', x: tPos.x, y: tPos.y, taken: false });

  // Moon Charm 'c' in region 5
  const cPos = randomFloorInRegion(state, 5, rng);
  state.items.push({ kind: 'charm', x: cPos.x, y: cPos.y, taken: false });

  // Waystone '?' in region 2
  const wPos = randomFloorInRegion(state, 2, rng);
  state.items.push({ kind: 'clue', x: wPos.x, y: wPos.y, taken: false });

  // Rations '%' in regions 2, 4, 7
  for (const regId of [2, 4, 7]) {
    const ratPos = randomFloorInRegion(state, regId, rng);
    state.items.push({ kind: 'ration', x: ratPos.x, y: ratPos.y, taken: false });
  }

  // Quest targets
  if (qType === 'relic') {
    const reg9 = state.regions[8];
    state.items.push({ kind: 'relic', x: reg9.x0 + 10, y: reg9.y0 + 6, taken: false });
  } else if (qType === 'curse') {
    const reg4 = state.regions[3];
    state.items.push({ kind: 'shrine', x: reg4.x0 + 10, y: reg4.y0 + 6, taken: false });
  }

  // Enemies
  // Wolf in regions 2, 3, 5, 8
  for (const regId of [2, 3, 5, 8]) {
    spawnEnemy(state, 'wolf', regId, rng);
  }
  // Bat in regions 6, 7
  for (const regId of [6, 7]) {
    spawnEnemy(state, 'bat', regId, rng);
  }
  // Bear in region 8 (Grey Beast if beast quest, else cave-bear)
  const bearReg8 = state.regions[7];
  const bearKind = qType === 'beast' ? 'beast' : 'bear';
  const bearDef = ENEMY_DEFS[bearKind];
  const bPos = randomFloorInRegion(state, 8, rng);
  state.enemies.push({
    kind: bearKind,
    name: bearDef.name,
    x: bPos.x,
    y: bPos.y,
    hp: bearDef.hp,
    maxHp: bearDef.hp,
    dmg: bearDef.dmg
  });

  // For relic and curse quests, one more bear in region 9
  if (qType === 'relic' || qType === 'curse') {
    spawnEnemy(state, 'bear', 9, rng);
  }

  refreshEncounter(state);
  return state;
}

function carveCell(map, x, y, char) {
  if (y >= 0 && y < map.length && x >= 0 && x < map[0].length) {
    let row = map[y];
    map[y] = row.substring(0, x) + char + row.substring(x + 1);
  }
}

function tileAtMap(map, x, y) {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return '#';
  return map[y][x];
}

export function tileAt(state, x, y) {
  return tileAtMap(state.map, x, y);
}

export function regionAt(state, x, y) {
  for (const reg of state.regions) {
    if (x >= reg.x0 && x < reg.x0 + reg.w && y >= reg.y0 && y < reg.y0 + reg.h) {
      return reg.id;
    }
  }
  return 1;
}

function randomFloorInRegion(state, regId, rng) {
  const reg = state.regions[regId - 1];
  for (let i = 0; i < 100; i++) {
    const x = rng.int(reg.x0 + 1, reg.x0 + reg.w - 2);
    const y = rng.int(reg.y0 + 1, reg.y0 + reg.h - 2);
    if (tileAt(state, x, y) === '.') {
      // Check no item/enemy already there
      if (!state.items.some(it => it.x === x && it.y === y) &&
          !state.enemies.some(en => en.x === x && en.y === y)) {
        return { x, y };
      }
    }
  }
  return { x: reg.x0 + 1, y: reg.y0 + 1 };
}

function spawnEnemy(state, kind, regId, rng) {
  const def = ENEMY_DEFS[kind];
  const pos = randomFloorInRegion(state, regId, rng);
  state.enemies.push({
    kind,
    name: def.name,
    x: pos.x,
    y: pos.y,
    hp: def.hp,
    maxHp: def.hp,
    dmg: def.dmg
  });
}

function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 40) {
    state.log.shift();
  }
}

export function isPassable(state, x, y, forEnemy = false) {
  const t = tileAt(state, x, y);
  if (t === '#' || t === '^' || t === 'T' || t === 'x') return false;
  if (t === '~') {
    if (forEnemy) return false;
    if (!state.gear.rope) return false;
  }
  const regId = regionAt(state, x, y);
  if (regId === 7) {
    if (forEnemy) {
      // Enemies never enter region 7 without the player having a torch
      if (!state.gear.torch) return false;
    } else {
      if (!state.gear.torch) return false;
    }
  }
  return true;
}

export function findPath(state, sx, sy, tx, ty) {
  const queue = [{ x: sx, y: sy, path: [] }];
  const visited = new Set();
  visited.add(`${sx},${sy}`);

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr.x === tx && curr.y === ty) {
      return curr.path;
    }

    const neighbors = [
      { x: curr.x + 1, y: curr.y },
      { x: curr.x - 1, y: curr.y },
      { x: curr.x, y: curr.y + 1 },
      { x: curr.x, y: curr.y - 1 }
    ];

    for (const n of neighbors) {
      const key = `${n.x},${n.y}`;
      if (!visited.has(key)) {
        if (isPassable(state, n.x, n.y, false) || (n.x === tx && n.y === ty)) {
          visited.add(key);
          queue.push({
            x: n.x,
            y: n.y,
            path: [...curr.path, { x: n.x, y: n.y }]
          });
        }
      }
    }
  }
  return null;
}

function refreshEncounter(state) {
  const adjEnemies = state.enemies.filter(en => {
    return Math.abs(en.x - state.player.x) <= 1 && Math.abs(en.y - state.player.y) <= 1 &&
           !(en.x === state.player.x && en.y === state.player.y);
  });
  if (adjEnemies.length === 0) {
    state.encounter = null;
  } else {
    // Pick the one with lowest HP
    adjEnemies.sort((a, b) => a.hp - b.hp);
    state.encounter = { enemy: adjEnemies[0] };
  }
}

export function step(state, action) {
  if (state.screen === 'over') {
    if (action.type === 'restart') {
      return createWorld(state.seed + 1);
    }
    return state;
  }

  if (action.type === 'start') {
    state.screen = 'play';
    log(state, 'You step forward into the chilling mountain pass.');
    refreshEncounter(state);
    return state;
  }

  if (action.type === 'restart') {
    return createWorld(state.seed + 1);
  }

  let acted = false;

  if (action.type === 'move') {
    state.player.face = { dx: action.dx, dy: action.dy };
    const nx = state.player.x + action.dx;
    const ny = state.player.y + action.dy;

    // Check enemy bump (attack)
    const enemyAtDest = state.enemies.find(e => e.x === nx && e.y === ny);
    if (enemyAtDest) {
      resolveAttack(state, enemyAtDest);
      acted = true;
    } else {
      const t = tileAt(state, nx, ny);
      if (t === '#' || t === '^' || t === 'T' || t === 'x') {
        log(state, 'Blocked.');
      } else if (t === '~' && !state.gear.rope) {
        log(state, LINES.needRope);
      } else if (regionAt(state, nx, ny) === 7 && !state.gear.torch) {
        log(state, LINES.needTorch);
      } else {
        state.player.x = nx;
        state.player.y = ny;
        state.stats.steps++;
        acted = true;

        // Pick up items
        const itemIdx = state.items.findIndex(it => it.x === nx && it.y === ny && !it.taken);
        if (itemIdx !== -1) {
          const item = state.items[itemIdx];
          if (item.kind === 'rope') {
            item.taken = true;
            state.gear.rope = true;
            log(state, `Found Rope - ${GEAR_DEFS.rope.opens}`);
          } else if (item.kind === 'torch') {
            item.taken = true;
            state.gear.torch = true;
            log(state, `Found Torch - ${GEAR_DEFS.torch.opens}`);
          } else if (item.kind === 'charm') {
            item.taken = true;
            state.gear.charm = true;
            log(state, `Found Moon Charm - ${GEAR_DEFS.charm.opens}`);
          } else if (item.kind === 'ration') {
            item.taken = true;
            state.rations++;
            log(state, 'Found a ration of dried meat.');
          } else if (item.kind === 'clue') {
            item.taken = true;
            state.clue.found = true;
            log(state, state.clue.text);
          } else if (item.kind === 'relic') {
            if (state.quest.type === 'relic') {
              item.taken = true;
              state.quest.done = true;
              log(state, LINES.relicTaken);
            }
          }
        }
      }
    }
  } else if (action.type === 'attack') {
    let target = null;
    if (state.encounter) {
      target = state.encounter.enemy;
    } else {
      // Find adjacent enemy in facing direction or any adjacent
      const fdx = state.player.face.dx;
      const fdy = state.player.face.dy;
      target = state.enemies.find(e => e.x === state.player.x + fdx && e.y === state.player.y + fdy);
      if (!target) {
        const adj = state.enemies.find(e => Math.abs(e.x - state.player.x) <= 1 && Math.abs(e.y - state.player.y) <= 1);
        if (adj) target = adj;
      }
    }

    if (target) {
      resolveAttack(state, target);
      acted = true;
    } else {
      log(state, 'Nothing to strike.');
    }
  } else if (action.type === 'lure') {
    if (state.rations > 0) {
      state.rations--;
      state.stats.luresUsed++;
      // Place lure 2 tiles from player toward nearest enemy or facing
      let lx = state.player.x + state.player.face.dx * 2;
      let ly = state.player.y + state.player.face.dy * 2;
      if (!isPassable(state, lx, ly, false)) {
        lx = state.player.x + state.player.face.dx;
        ly = state.player.y + state.player.face.dy;
        if (!isPassable(state, lx, ly, false)) {
          lx = state.player.x;
          ly = state.player.y;
        }
      }
      state.lures.push({ x: lx, y: ly, turns: 3 });
      log(state, LINES.lureThrown);
      acted = true;
    } else {
      log(state, 'No rations left to throw.');
    }
  } else if (action.type === 'wait') {
    state.stats.waits++;
    if (!state.encounter) {
      state.hidden++;
    } else {
      state.hidden = 0;
    }
    if (state.hidden >= 2) {
      log(state, 'You blend into the shadows; distant enemies lose your scent.');
    } else {
      log(state, 'You wait and listen to the freezing wind.');
    }
    acted = true;
  } else if (action.type === 'heal') {
    if (state.rations > 0) {
      if (state.hp < state.maxHp) {
        state.rations--;
        state.hp = Math.min(state.maxHp, state.hp + 4);
        log(state, LINES.healed);
        acted = true;
      } else {
        log(state, 'Already hale.');
      }
    } else {
      log(state, 'Nothing to eat.');
    }
  } else if (action.type === 'use') {
    // Check if adjacent to shrine
    const sx = state.player.x;
    const sy = state.player.y;
    let nearShrine = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        const item = state.items.find(i => i.kind === 'shrine' && i.x === tx && i.y === ty && !i.taken);
        if (item) nearShrine = true;
      }
    }

    if (nearShrine) {
      if (state.quest.type === 'curse') {
        if (state.gear.charm) {
          state.quest.done = true;
          log(state, LINES.curseBroken);
          acted = true;
        } else {
          log(state, LINES.needCharm);
        }
      } else {
        log(state, 'The shrine rests silent.');
      }
    } else {
      log(state, 'No shrine nearby.');
    }
  }

  if (acted) {
    state.turn++;
    if (state.changedBanner > 0) {
      state.changedBanner--;
    }

    // Run enemy turns
    runEnemyTurns(state);

    // Update region
    const currReg = regionAt(state, state.player.x, state.player.y);
    state.region = currReg;

    if (currReg > state.maxRegion) {
      state.maxRegion = currReg;
    } else if (currReg < state.maxRegion) {
      const regObj = state.regions[currReg - 1];
      if (!regObj.changed) {
        regObj.changed = true;
        state.changedBanner = 8;
        log(state, LINES.passChanged);

        // Spawn 1-2 new enemies in region
        const rng = createRng(state.seed + state.turn + currReg);
        const count = rng.int(1, 2);
        for (let i = 0; i < count; i++) {
          const kind = rng.range(0, 1) < 0.5 ? 'wolf' : 'bat';
          spawnEnemy(state, kind, currReg, rng);
        }

        // Add 3 rubble tiles 'x' on random floor tiles
        for (let i = 0; i < 3; i++) {
          const pos = randomFloorInRegion(state, currReg, rng);
          carveCell(state.map, pos.x, pos.y, 'x');
        }
      }
    }

    // Decrement lures
    for (let i = state.lures.length - 1; i >= 0; i--) {
      state.lures[i].turns--;
      if (state.lures[i].turns <= 0) {
        state.lures.splice(i, 1);
      }
    }

    refreshEncounter(state);

    // Check win condition
    if (state.quest.done && currReg === 1) {
      state.screen = 'over';
      state.outcome = {
        kind: 'victory',
        title: 'THE QUEST IS DONE',
        text: LINES.victory
      };
    }
  }

  return state;
}

function resolveAttack(state, enemy) {
  // 75% hit rate, 2 damage
  const rng = createRng(state.seed + state.turn * 37 + enemy.x * 13 + enemy.y);
  if (rng.range(0, 1) < 0.75) {
    enemy.hp -= 2;
    log(state, `You strike the ${enemy.name} with your axe.`);
    if (enemy.hp <= 0) {
      log(state, `The ${enemy.name} falls.`);
      state.stats.kills++;
      if (state.quest.type === 'beast' && enemy.kind === 'beast') {
        state.quest.done = true;
        log(state, LINES.beastDriven);
      }
      // Remove enemy
      const idx = state.enemies.indexOf(enemy);
      if (idx !== -1) state.enemies.splice(idx, 1);
    }
  } else {
    log(state, `Your axe swings wide! The ${enemy.name} bites back instantly.`);
    state.hp -= enemy.dmg;
    if (state.hp <= 0) {
      triggerDeath(state, enemy.name, regionAt(state, enemy.x, enemy.y));
    }
  }
}

function triggerDeath(state, killerName, regId) {
  state.hp = 0;
  state.screen = 'over';
  state.causeOfDeath = `Slain by a ${killerName} in region ${regId} (${REGION_NAMES[regId - 1]})`;
  state.outcome = {
    kind: 'death',
    title: 'THE MOUNTAIN KEEPS YOU',
    text: state.causeOfDeath
  };
}

function runEnemyTurns(state) {
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const en = state.enemies[i];
    if (!en) continue;

    // Check adjacency to player
    const distToPlayerX = Math.abs(en.x - state.player.x);
    const distToPlayerY = Math.abs(en.y - state.player.y);

    if (distToPlayerX <= 1 && distToPlayerY <= 1 && !(distToPlayerX === 0 && distToPlayerY === 0)) {
      // Attack player
      const rng = createRng(state.seed + state.turn * 11 + i);
      let hitChance = 0.8;
      if (en.kind === 'bat') hitChance = 0.6;
      if (en.kind === 'bear' || en.kind === 'beast') hitChance = 0.7;

      if (rng.range(0, 1) < hitChance) {
        state.hp -= en.dmg;
        log(state, `The ${en.name} strikes you for ${en.dmg} damage!`);
        if (state.hp <= 0) {
          triggerDeath(state, en.name, regionAt(state, en.x, en.y));
          return;
        }
      } else {
        log(state, `The ${en.name} misses its strike.`);
      }
    } else {
      // Bear moves every other turn
      if ((en.kind === 'bear' || en.kind === 'beast') && state.turn % 2 === 0) {
        continue;
      }

      // Check lures within 5 tiles
      let nearestLure = null;
      let minDist = 999;
      for (const lure of state.lures) {
        const d = Math.abs(lure.x - en.x) + Math.abs(lure.y - en.y);
        if (d <= 5 && d < minDist) {
          minDist = d;
          nearestLure = lure;
        }
      }

      let targetX = null;
      let targetY = null;

      if (nearestLure) {
        // Move toward lure
        const path = findPath(state, en.x, en.y, nearestLure.x, nearestLure.y);
        if (path && path.length > 0) {
          targetX = path[0].x;
          targetY = path[0].y;
        }
      } else if (en.kind === 'bat') {
        // Cave-bat moves erratically
        const rng = createRng(state.seed + state.turn * 53 + i);
        const dirs = [{dx:1, dy:0}, {dx:-1, dy:0}, {dx:0, dy:1}, {dx:0, dy:-1}];
        const d = rng.pick(dirs);
        targetX = en.x + d.dx;
        targetY = en.y + d.dy;
      } else if (state.hidden < 2 && (distToPlayerX + distToPlayerY <= 8)) {
        // Chase player within 8 tiles
        const path = findPath(state, en.x, en.y, state.player.x, state.player.y);
        if (path && path.length > 0) {
          targetX = path[0].x;
          targetY = path[0].y;
        }
      } else {
        // Wander randomly
        const rng = createRng(state.seed + state.turn * 79 + i);
        const dirs = [{dx:1, dy:0}, {dx:-1, dy:0}, {dx:0, dy:1}, {dx:0, dy:-1}];
        const d = rng.pick(dirs);
        targetX = en.x + d.dx;
        targetY = en.y + d.dy;
      }

      if (targetX !== null && targetY !== null) {
        // Validate enemy step (cannot step on chasm, shrine, relic, waystone, or region 7 without torch)
        if (isPassable(state, targetX, targetY, true)) {
          const t = tileAt(state, targetX, targetY);
          if (t !== '~' && t !== 'n' && t !== 'D' && t !== '?') {
            // Also check no other enemy is there
            if (!state.enemies.some(other => other.x === targetX && other.y === targetY)) {
              en.x = targetX;
              en.y = targetY;
            }
          }
        }
      }
    }
  }
}
