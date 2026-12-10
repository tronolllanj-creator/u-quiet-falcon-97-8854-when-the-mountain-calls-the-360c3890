export function createInput(canvas, dispatch) {
  const handler = (e) => {
    const key = e.code;
    const char = e.key;

    // Prevent page scroll for game keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyH', 'KeyW', 'KeyT', 'KeyA', 'KeyE', 'Enter', 'KeyR'].includes(key) ||
        ['h', 'j', 'k', 'l'].includes(char)) {
      e.preventDefault();
    }

    // We need to inspect state if we had it, but input doesn't hold state directly.
    // Instead, dispatch handles state validation, OR we check global state if available,
    // but the contract says dispatch(action). Let dispatch or the game logic handle context,
    // OR we can read a window or store state if accessible, but state is passed into render/step.
    // Wait, the prompt says: "Ignore keys when the screen is 'over' except R and Enter. Ignore keys when the screen is 'title' except Enter."
    // Since input doesn't take state directly in createInput(canvas, dispatch), we can check a global or let dispatch handle it, 
    // OR inspect window.__currentScreen if main exposes it, OR simply let dispatch handle it. 
    // Wait, let's look at how main might set up state. If we need to know screen here, we can check a global or attach to window, 
    // but to be safe and robust, let's check window.__gameState?.screen if it exists, or just send the action and let state/step ignore invalid actions.
    // However, the instructions specifically say: "Ignore keys when the screen is 'over' except R and Enter. Ignore keys when the screen is 'title' except Enter."
    // Let's check window.__gameState?.screen if available, otherwise default to allowing or filtering basic keys.
    const screen = window.__gameState?.screen;

    if (screen === 'over') {
      if (key === 'KeyR' || key === 'Enter') {
        dispatch({ type: 'restart' });
      }
      return;
    }

    if (screen === 'title') {
      if (key === 'Enter') {
        dispatch({ type: 'start' });
      }
      return;
    }

    // Play screen keys
    if (key === 'ArrowUp' || char === 'k') {
      dispatch({ type: 'move', dx: 0, dy: -1 });
    } else if (key === 'ArrowDown' || char === 'j') {
      dispatch({ type: 'move', dx: 0, dy: 1 });
    } else if (key === 'ArrowLeft' || char === 'h') {
      dispatch({ type: 'move', dx: -1, dy: 0 });
    } else if (key === 'ArrowRight' || char === 'l') {
      dispatch({ type: 'move', dx: 1, dy: 0 });
    } else if (key === 'KeyA' || char === 'a' || char === 'A') {
      dispatch({ type: 'attack' });
    } else if (key === 'KeyT' || char === 't' || char === 'T') {
      dispatch({ type: 'lure' });
    } else if (key === 'KeyH' || char === 'h' || char === 'H') {
      dispatch({ type: 'heal' });
    } else if (key === 'KeyW' || char === 'w' || char === 'W') {
      dispatch({ type: 'wait' });
    } else if (key === 'KeyE' || char === 'e' || char === 'E') {
      dispatch({ type: 'use' });
    } else if (key === 'Enter') {
      dispatch({ type: 'start' });
    } else if (key === 'KeyR' || char === 'r' || char === 'R') {
      dispatch({ type: 'restart' });
    }
  };

  window.addEventListener('keydown', handler);

  return {
    detach() {
      window.removeEventListener('keydown', handler);
    }
  };
}
