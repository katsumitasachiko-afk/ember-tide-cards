// Ember Tide Cards — application entry point.
// The URL can request deterministic review states; normal play begins at title.

import {
  createGame,
  endTurn,
  makeShotState,
  playCard,
  selectCard,
  startGame,
} from './engine.js';
import { executeAiCard, finishAiTurn, planAiTurn } from './ai.js';
import { sound } from './audio.js';
import { renderGame } from './render.js';
import { bindInput } from './input.js';

const root = document.querySelector('#app');
const query = new URLSearchParams(window.location.search);
const requestedShot = query.get('shot');
const validShots = new Set(['title', 'table', 'win', 'loss']);
const shot = validShots.has(requestedShot) ? requestedShot : null;

let state = shot && shot !== 'title' ? makeShotState(shot) : createGame(20261218);
if (shot === 'title') {
  state = createGame(20261218);
  state.phase = 'title';
}
let soundOn = true;
let generation = 0;

function render() {
  renderGame(root, state);
  root.dataset.sound = soundOn ? 'on' : 'off';
}

function scheduleEventClear() {
  const eventTurn = state.lastEvent?.turn;
  window.setTimeout(() => {
    if (state.lastEvent?.turn === eventTurn && state.phase === 'player') {
      state.lastEvent = null;
      render();
    }
  }, 720);
}

function playSelectedCard() {
  if (state.phase !== 'player' || state.activePlayer !== 'player') return;
  const card = state.players.player.hand.find((item) => item.instanceId === state.selectedId);
  if (!card) {
    sound.button();
    return;
  }
  if (card.cost > state.players.player.energy) {
    sound.button();
    state.lastEvent = { type: 'error', message: 'Not enough energy', turn: state.turnNumber };
    render();
    window.setTimeout(() => {
      if (state.lastEvent?.type === 'error') {
        state.lastEvent = null;
        render();
      }
    }, 650);
    return;
  }

  const previous = state.players.player.chain.at(-1);
  const transition = Boolean(previous && previous.card.suit !== card.suit);
  const played = playCard(state, card.instanceId, 'player');
  if (!played) return;
  sound.play(card.suit, transition);
  if (card.effect?.type === 'burn' || card.effect?.type === 'burnAndArmor') sound.burn();
  if (card.effect?.type === 'armor' || card.effect?.type === 'burnAndArmor') sound.guard();
  if (card.effect?.type === 'heal' || card.effect?.type === 'healAndArmor') sound.heal();
  render();
  scheduleEventClear();
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.activePlayer !== 'player') return;
  endTurn(state);
  sound.endTurn();
  render();
  if (state.phase === 'ai') {
    scheduleAiTurn();
  }
}

function scheduleAiTurn() {
  const currentGeneration = ++generation;
  const plan = planAiTurn(state);
  if (plan.length === 0) {
    window.setTimeout(() => {
      if (currentGeneration !== generation) return;
      finishAiTurn(state);
      sound.endTurn();
      render();
    }, 460);
    return;
  }

  plan.forEach((instanceId, index) => {
    window.setTimeout(() => {
      if (currentGeneration !== generation || state.phase !== 'ai') return;
      const card = state.players.ai.hand.find((item) => item.instanceId === instanceId);
      const previous = state.players.ai.chain.at(-1);
      const transition = Boolean(previous && previous.card.suit !== card?.suit);
      const played = executeAiCard(state, instanceId);
      if (!played) return;
      sound.play(card?.suit ?? 'ember', transition);
      if (card?.effect?.type === 'burn' || card?.effect?.type === 'burnAndArmor') sound.burn();
      render();
    }, 620 + index * 560);
  });

  window.setTimeout(() => {
    if (currentGeneration !== generation || state.phase !== 'ai') return;
    finishAiTurn(state);
    sound.endTurn();
    render();
  }, 720 + plan.length * 560);
}

const actions = {
  begin: () => {
    sound.unlock();
    generation += 1;
    state = startGame(state.seed);
    sound.button();
    render();
  },
  restart: () => {
    sound.unlock();
    generation += 1;
    state = startGame(state.seed);
    sound.button();
    render();
  },
  selectCard: (instanceId) => {
    const card = state.players.player.hand.find((item) => item.instanceId === instanceId);
    if (selectCard(state, instanceId) && card) sound.select(card.suit);
    render();
  },
  play: playSelectedCard,
  end: endPlayerTurn,
  sound: () => {
    soundOn = !soundOn;
    sound.setEnabled(soundOn);
    if (soundOn) sound.button();
    render();
  },
  clearSelection: () => {
    if (state.phase === 'player') {
      state.selectedId = null;
      render();
    }
  },
  hoverCard: () => {},
};

bindInput(root, () => state, actions);
render();
document.body.dataset.ready = 'true';
window.EmberTide = {
  getState: () => state,
  begin: actions.begin,
  restart: actions.restart,
};
