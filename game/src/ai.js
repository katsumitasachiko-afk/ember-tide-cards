// Ember Tide Cards — opponent strategy.
// The Warden values chain breaks, so its scoring is intentionally more
// interested in color transitions than in the largest printed card.

import { cardCanBePlayed, endTurn, playCard, previewChainDamage } from './engine.js';

const AI_ACTOR = 'ai';

function effectValue(effect, state, wouldTransition) {
  if (!effect) return 0;
  if (effect.type === 'oppositeBonus') return wouldTransition ? effect.amount * 2.4 : 0;
  if (effect.type === 'burn') return effect.amount * 1.5;
  if (effect.type === 'armor') return effect.amount * 1.3;
  if (effect.type === 'heal') return effect.amount * 1.8;
  if (effect.type === 'draw') return effect.amount * 3.5;
  if (effect.type === 'futureOppositeBonus') return 4.5;
  if (effect.type === 'burnAndArmor') return effect.amount * 1.5 + effect.armor;
  if (effect.type === 'healAndArmor') return effect.amount * 1.8 + effect.armor * 1.3;
  return 0;
}

function scoreCandidate(card, state, chain) {
  const previous = chain[chain.length - 1];
  const previousSuit = previous ? previous.card.suit : null;
  const wouldTransition = Boolean(previousSuit && previousSuit !== card.suit);
  let score = card.power;

  // A color change is worth more than its literal +2 because it keeps
  // the next card eligible for another change.
  if (wouldTransition) score += 4.8;
  if (chain.length > 0 && !wouldTransition) score -= 3.2;

  // Starting with Tide gives the AI more access to draw and guard cards.
  if (chain.length === 0 && card.suit === 'tide') score += 1.1;
  if (chain.length === 0 && card.suit === 'ember') score += 0.3;

  score += effectValue(card.effect, state, wouldTransition);

  const rival = state.players.player;
  const ai = state.players.ai;
  if (card.effect?.type === 'armor' && rival.chain.length > 0) score += 2;
  if (card.effect?.type === 'heal' && ai.life <= 10) score += 5;
  if (card.effect?.type === 'burn' && rival.life <= 8) score += 4;

  // Prefer leaving one energy in reserve for a reactive turn.
  if (card.cost === ai.energy && ai.energy > 1 && !wouldTransition) score -= 0.8;
  return score;
}

function rankAiCards(state) {
  const ai = state.players.ai;
  return ai.hand
    .filter((card) => cardCanBePlayed(state, card, AI_ACTOR))
    .map((card) => ({
      card,
      score: scoreCandidate(card, state, ai.chain),
    }))
    .sort((left, right) => right.score - left.score
      || left.card.cost - right.card.cost
      || left.card.name.localeCompare(right.card.name));
}

function planAiTurn(state) {
  const plan = [];
  const simulatedChain = [...state.players.ai.chain];
  const used = new Set();
  let simulatedEnergy = state.players.ai.energy;

  // The Warden normally commits up to three cards, but stops when its best
  // remaining play is no better than passing.
  for (let step = 0; step < 3; step += 1) {
    const options = state.players.ai.hand
      .filter((card) => !used.has(card.instanceId) && card.cost <= simulatedEnergy)
      .map((card) => ({ card, score: scoreCandidate(card, state, simulatedChain) }))
      .sort((left, right) => right.score - left.score);

    if (options.length === 0) break;
    const best = options[0];
    if (step > 0 && best.score < 1.5) break;

    plan.push(best.card.instanceId);
    used.add(best.card.instanceId);
    simulatedEnergy -= best.card.cost;
    const previous = simulatedChain[simulatedChain.length - 1];
    const transition = Boolean(previous && previous.card.suit !== best.card.suit);
    simulatedChain.push({ card: best.card, bonus: transition ? 2 : 0, transition });
  }
  return plan;
}

function executeAiCard(state, instanceId) {
  return playCard(state, instanceId, AI_ACTOR);
}

function finishAiTurn(state) {
  endTurn(state);
  return state;
}

// A compact heuristic description used by the table's status strip.
function describeAiIntent(state) {
  const ranked = rankAiCards(state);
  if (ranked.length === 0) return 'Warden gathers the tide';
  const best = ranked[0];
  const previous = state.players.ai.chain.at(-1);
  const transition = previous && previous.card.suit !== best.card.suit;
  return transition ? 'Warden plans a color change' : 'Warden considers a break';
}

function chainQuality(state) {
  const damage = previewChainDamage(state.players.ai.chain);
  const transitions = state.players.ai.chain.filter((record) => record.transition).length;
  return { damage, transitions };
}

export {
  executeAiCard,
  finishAiTurn,
  planAiTurn,
};
