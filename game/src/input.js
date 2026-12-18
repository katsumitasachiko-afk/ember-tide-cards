// Ember Tide Cards — pointer and keyboard input.
// A single delegated listener keeps the static page small and consistent.

export function bindInput(root, getState, actions) {
  const findAction = (target) => target.closest('[data-action]')?.dataset.action ?? null;

  root.addEventListener('click', (event) => {
    const action = findAction(event.target);
    if (action) {
      event.preventDefault();
      actions[action]?.();
      return;
    }
    const cardButton = event.target.closest('[data-card-id]');
    if (cardButton && root.contains(cardButton)) {
      event.preventDefault();
      actions.selectCard?.(cardButton.dataset.cardId);
    }
  });

  root.addEventListener('pointerover', (event) => {
    const cardButton = event.target.closest('[data-card-id]');
    if (cardButton && root.contains(cardButton)) {
      actions.hoverCard?.(cardButton.dataset.cardId);
    }
  });

  root.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.repeat) return;
    const key = event.key.toLowerCase();

    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      if (state.phase === 'title') {
        actions.begin?.();
      } else if (state.phase === 'win' || state.phase === 'loss') {
        actions.restart?.();
      } else {
        actions.play?.();
      }
      return;
    }

    if (key === 'e') {
      event.preventDefault();
      actions.end?.();
      return;
    }

    if (key === 'escape') {
      actions.clearSelection?.();
      return;
    }

    if (key === 'm') {
      actions.sound?.();
      return;
    }

    if (/^[1-9]$/.test(key) && state.phase === 'player') {
      const index = Number(key) - 1;
      const card = state.players.player.hand[index];
      if (card) {
        event.preventDefault();
        actions.selectCard?.(card.instanceId);
      }
    }
  });

  // Prevent the browser's context menu from interrupting a card click.
  root.addEventListener('contextmenu', (event) => {
    if (event.target.closest('[data-card-id]')) event.preventDefault();
  });

  return () => {
    // The listener is intentionally attached to the root for the life of the
    // page; this no-op disposer documents that lifecycle for embedders.
  };
}

function getVisibleHandIndex(root, instanceId) {
  const button = root.querySelector(`[data-card-id="${CSS.escape(instanceId)}"]`);
  if (!button) return -1;
  return Number(button.dataset.handIndex) - 1;
}

function focusFirstCard(root) {
  const first = root.querySelector('.player-hand .game-card');
  if (first) first.focus({ preventScroll: true });
}

function announce(root, message) {
  const live = root.querySelector('[aria-live="polite"]');
  if (live) live.textContent = message;
}
