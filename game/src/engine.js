// Ember Tide Cards — deterministic rules engine.
// The engine owns state transitions; rendering and input remain separate.

import {
  MAX_ENERGY,
  STARTING_HAND_SIZE,
  STARTING_LIFE,
  createDeck,
  createRng,
  drawCards,
  getCard,
  shuffle,
} from './cards.js';

const WEAVE_BONUS = 2;
const PLAYER = 'player';
const OPPONENT = 'ai';

function makeCard(cardId, suffix) {
  const card = getCard(cardId);
  return {
    ...card,
    effect: card.effect ? { ...card.effect } : null,
    instanceId: `${card.id}-${suffix}`,
  };
}

function makeActor(name, deck, random) {
  const actor = {
    name,
    life: STARTING_LIFE,
    maxLife: STARTING_LIFE,
    energy: 1,
    maxEnergy: MAX_ENERGY,
    armor: 0,
    deck,
    hand: [],
    chain: [],
  };
  actor.hand = drawCards(actor.deck, STARTING_HAND_SIZE, random);
  return actor;
}

function createGame(seed = 20261218) {
  const random = createRng(seed);
  const playerDeck = shuffle(createDeck(), random);
  const aiDeck = shuffle(createDeck(), random);
  const state = {
    seed,
    phase: 'title',
    turnNumber: 1,
    activePlayer: PLAYER,
    winner: null,
    selectedId: null,
    players: {
      player: makeActor('You', playerDeck, random),
      ai: makeActor('The Tide Warden', aiDeck, random),
    },
    log: [],
    lastEvent: null,
  };
  addLog(state, 'The currents settle. First spark is yours.', 'system');
  return state;
}

function startGame(seed = 20261218) {
  const state = createGame(seed);
  state.phase = 'player';
  state.turnNumber = 1;
  state.activePlayer = PLAYER;
  addLog(state, 'Your turn — begin a current.', 'turn');
  return state;
}

function getActor(state, actorId) {
  return state.players[actorId];
}

function getOpponent(state, actorId) {
  return actorId === PLAYER ? state.players.ai : state.players.player;
}

function addLog(state, message, kind = 'info') {
  state.log.push({ message, kind, turn: state.turnNumber });
  if (state.log.length > 8) state.log.shift();
}

function selectCard(state, instanceId) {
  if (state.phase !== 'player' || state.activePlayer !== PLAYER) return false;
  const card = state.players.player.hand.find((item) => item.instanceId === instanceId);
  if (!card) return false;
  state.selectedId = state.selectedId === instanceId ? null : instanceId;
  return true;
}

function cardCanBePlayed(state, card, actorId = PLAYER) {
  const actor = getActor(state, actorId);
  return Boolean(card && actor.hand.some((item) => item.instanceId === card.instanceId)
    && card.cost <= actor.energy);
}

function previewChainDamage(chain) {
  return chain.reduce((total, record) => total + record.card.power + record.bonus, 0);
}

function previewWeaveCount(chain) {
  return chain.filter((record) => record.bonus >= WEAVE_BONUS).length;
}

function applyDamage(state, target, amount, source = 'impact') {
  if (amount <= 0) return { damage: 0, absorbed: 0 };
  const absorbed = Math.min(target.armor, amount);
  target.armor -= absorbed;
  const damage = amount - absorbed;
  target.life = Math.max(0, target.life - damage);
  state.lastEvent = { type: source, amount: damage, absorbed, turn: state.turnNumber };
  return { damage, absorbed };
}

function applyHeal(actor, amount) {
  const before = actor.life;
  actor.life = Math.min(actor.maxLife, actor.life + amount);
  return actor.life - before;
}

function applyEffect(state, actorId, record, previousSuit) {
  const actor = getActor(state, actorId);
  const rival = getOpponent(state, actorId);
  const effect = record.card.effect;
  if (!effect) return;

  if (effect.type === 'oppositeBonus' && previousSuit
      && previousSuit !== record.card.suit) {
    record.bonus += effect.amount;
  }
  if (effect.type === 'burn') {
    const result = applyDamage(state, rival, effect.amount, 'burn');
    addLog(state, `${record.card.name} burns for ${result.damage}.`, 'damage');
  }
  if (effect.type === 'armor') {
    actor.armor += effect.amount;
    addLog(state, `${record.card.name} raises ${effect.amount} guard.`, 'guard');
  }
  if (effect.type === 'heal') {
    const healed = applyHeal(actor, effect.amount);
    addLog(state, `${record.card.name} restores ${healed} life.`, 'heal');
  }
  if (effect.type === 'draw') {
    const random = createRng(state.seed + state.turnNumber * 101 + actor.hand.length);
    const drawn = drawCards(actor.deck, effect.amount, random);
    actor.hand.push(...drawn);
    addLog(state, `${record.card.name} draws ${drawn.length} card${drawn.length === 1 ? '' : 's'}.`, 'draw');
  }
  if (effect.type === 'burnAndArmor') {
    const result = applyDamage(state, rival, effect.amount, 'burn');
    actor.armor += effect.armor;
    addLog(state, `${record.card.name} burns for ${result.damage}; guard rises.`, 'damage');
  }
  if (effect.type === 'healAndArmor') {
    const healed = applyHeal(actor, effect.amount);
    actor.armor += effect.armor;
    addLog(state, `${record.card.name} restores ${healed} and raises ${effect.armor} guard.`, 'heal');
  }
}

function playCard(state, instanceId, actorId = state.activePlayer) {
  if ((actorId === PLAYER && state.phase !== 'player')
      || (actorId === OPPONENT && state.phase !== 'ai')) return false;
  const actor = getActor(state, actorId);
  const cardIndex = actor.hand.findIndex((item) => item.instanceId === instanceId);
  if (cardIndex < 0) return false;
  const card = actor.hand[cardIndex];
  if (card.cost > actor.energy) return false;

  actor.hand.splice(cardIndex, 1);
  actor.energy -= card.cost;
  if (actorId === PLAYER) state.selectedId = null;

  const previous = actor.chain[actor.chain.length - 1];
  const previousSuit = previous ? previous.card.suit : null;
  const transition = Boolean(previousSuit && previousSuit !== card.suit);
  const record = {
    card: { ...card, effect: card.effect ? { ...card.effect } : null },
    bonus: transition ? WEAVE_BONUS : 0,
    transition,
  };

  if (transition && previous) {
    const pending = previous.card.effect;
    if (pending?.type === 'futureOppositeBonus') {
      previous.bonus += pending.amount;
      previous.pendingTriggered = true;
      addLog(state, `${previous.card.name} surges for +${pending.amount}.`, 'surge');
    }
  }

  actor.chain.push(record);
  applyEffect(state, actorId, record, previousSuit);
  const suffix = transition ? ' (+2 weave)' : '';
  addLog(state, `${actor.name} plays ${card.name}${suffix}.`, actorId === PLAYER ? 'player' : 'ai');
  state.lastEvent = { type: 'play', cardId: card.id, transition, turn: state.turnNumber };

  checkForWinner(state);
  return true;
}

function endTurn(state) {
  const actorId = state.activePlayer;
  const actor = getActor(state, actorId);
  const rival = getOpponent(state, actorId);
  const damage = previewChainDamage(actor.chain);
  if (damage > 0) {
    const result = applyDamage(state, rival, damage, 'strike');
    const weaveCount = previewWeaveCount(actor.chain);
    addLog(state, `${actor.name}'s current strikes for ${result.damage}${weaveCount ? ` · ${weaveCount} weave` : ''}.`, 'strike');
  } else {
    addLog(state, `${actor.name} passes without a strike.`, 'pass');
  }
  actor.chain = [];
  actor.armor = 0;
  checkForWinner(state);
  if (state.phase === 'win' || state.phase === 'loss') return state;

  if (actorId === PLAYER) {
    state.phase = 'ai';
    state.activePlayer = OPPONENT;
  } else {
    state.phase = 'player';
    state.activePlayer = PLAYER;
  }
  state.turnNumber += 1;
  const nextActor = getActor(state, state.activePlayer);
  nextActor.energy = Math.min(nextActor.maxEnergy, nextActor.energy + 1);
  addLog(state, state.phase === 'player' ? 'Your turn — weave the current.' : 'The Tide Warden moves.', 'turn');
  return state;
}

function checkForWinner(state) {
  const playerDead = state.players.player.life <= 0;
  const aiDead = state.players.ai.life <= 0;
  if (!playerDead && !aiDead) return;
  state.winner = aiDead ? PLAYER : OPPONENT;
  state.phase = state.winner === PLAYER ? 'win' : 'loss';
  state.selectedId = null;
  addLog(state, state.winner === PLAYER ? 'Your current breaks the Warden.' : 'The Warden drowns your current.', 'result');
}

function restartGame(state, seed = state.seed) {
  return startGame(seed);
}

function makeShotState(kind) {
  const state = startGame(20261218);
  const player = state.players.player;
  const ai = state.players.ai;
  player.life = 22;
  ai.life = 17;
  player.energy = 7;
  ai.energy = 5;
  player.armor = 2;
  ai.armor = 1;
  player.hand = [
    makeCard('tidecaller', 'p1'), makeCard('kindling', 'p2'),
    makeCard('reefWard', 'p3'), makeCard('wildfire', 'p4'),
    makeCard('undertow', 'p5'),
  ];
  ai.hand = [
    makeCard('cinderLash', 'a1'), makeCard('coldCurrent', 'a2'),
    makeCard('forgeheart', 'a3'), makeCard('abyssPull', 'a4'),
  ];
  player.chain = [
    { card: makeCard('undertow', 'pc1'), bonus: 0, transition: false },
    { card: makeCard('emberwake', 'pc2'), bonus: 2, transition: true },
    { card: makeCard('tidecaller', 'pc3'), bonus: 2, transition: true },
  ];
  ai.chain = [
    { card: makeCard('pyre', 'ac1'), bonus: 0, transition: false },
    { card: makeCard('coldCurrent', 'ac2'), bonus: 2, transition: true },
  ];
  state.log = [
    { message: 'Emberwake locks to Tide (+2).', kind: 'surge', turn: 3 },
    { message: 'Tidecaller draws a card.', kind: 'draw', turn: 3 },
    { message: 'The Warden answers with Cold Current.', kind: 'ai', turn: 3 },
    { message: 'Your current surges for 11.', kind: 'strike', turn: 3 },
  ];
  if (kind === 'win') {
    ai.life = 0;
    state.winner = PLAYER;
    state.phase = 'win';
  } else if (kind === 'loss') {
    player.life = 0;
    state.winner = OPPONENT;
    state.phase = 'loss';
  }
  return state;
}

export {
  cardCanBePlayed,
  createGame,
  endTurn,
  makeShotState,
  playCard,
  previewChainDamage,
  previewWeaveCount,
  selectCard,
  startGame,
};
