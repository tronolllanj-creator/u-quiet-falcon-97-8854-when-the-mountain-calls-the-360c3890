import { mulberry32, createRng } from './random.js';
import { createWorld, step } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

window.onerror = function(msg, url, line) {
  window.__shotError = `${msg} at ${url}:${line}`;
};

const params = new URLSearchParams(window.location.search);
const rawSeed = params.get('seed');
let seed = rawSeed !== null ? parseInt(rawSeed, 10) : Math.floor(Math.random() * 2147483647);
if (isNaN(seed)) seed = 12345;

const shotName = params.get('shot');

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

let state = createWorld(seed);
const renderer = createRenderer(canvas);

function announce() {
  if (!statusEl) return;
  const lastLog = state.log.length > 0 ? state.log[state.log.length - 1] : '';
  statusEl.textContent = `screen: ${state.screen} | log: ${lastLog}`;
}

if (shotName) {
  try {
    const targetScreen = stageShot(shotName, state);
    renderer.draw(state, targetScreen);
    requestAnimationFrame(() => {
      renderer.draw(state, targetScreen);
      announce();
      window.__shotReady = true;
    });
  } catch (err) {
    window.__shotError = err.toString() + ' ' + (err.stack || '');
  }
} else {
  const dispatch = (action) => {
    if (action.type === 'restart') {
      seed = seed + 1;
      state = createWorld(seed);
    } else {
      step(state, action);
    }
    renderer.draw(state, state.screen);
    announce();
  };

  createInput(canvas, dispatch);

  renderer.draw(state, SCREEN_TITLE);
  announce();
}
