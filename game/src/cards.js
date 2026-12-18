// Ember Tide Cards — immutable card pool and deck construction.
// Every rules-facing label used by the UI lives here so the source outline
// remains easy to follow.

export const SUITS = Object.freeze({
  ember: {
    name: 'Ember',
    glyph: '◆',
    className: 'suit-ember',
    currentWord: 'heat',
    oppositeWord: 'water',
  },
  tide: {
    name: 'Tide',
    glyph: '◈',
    className: 'suit-tide',
    currentWord: 'water',
    oppositeWord: 'heat',
  },
});

export const RARITIES = Object.freeze({
  common: { name: 'Common', className: 'rarity-common' },
  uncommon: { name: 'Uncommon', className: 'rarity-uncommon' },
  rare: { name: 'Rare', className: 'rarity-rare' },
});

export const CARD_LIBRARY = Object.freeze({
  cinderLash: {
    id: 'cinderLash',
    name: 'Cinder Lash',
    suit: 'ember',
    cost: 1,
    power: 3,
    rarity: 'common',
    rules: 'A quick ember strike. No extra rider.',
  },
  emberwake: {
    id: 'emberwake',
    name: 'Emberwake',
    suit: 'ember',
    cost: 2,
    power: 4,
    rarity: 'common',
    rules: 'Rises sharply when a Tide card precedes it.',
  },
  kindling: {
    id: 'kindling',
    name: 'Kindling',
    suit: 'ember',
    cost: 1,
    power: 2,
    rarity: 'uncommon',
    rules: 'After Tide: this gains +3 damage.',
    effect: { type: 'oppositeBonus', amount: 3 },
  },
  pyre: {
    id: 'pyre',
    name: 'Pyre',
    suit: 'ember',
    cost: 2,
    power: 2,
    rarity: 'common',
    rules: 'Burns the rival for 2 now.',
    effect: { type: 'burn', amount: 2 },
  },
  flareguard: {
    id: 'flareguard',
    name: 'Flareguard',
    suit: 'ember',
    cost: 2,
    power: 1,
    rarity: 'uncommon',
    rules: 'Gains 2 guard against incoming damage.',
    effect: { type: 'armor', amount: 2 },
  },
  forgeheart: {
    id: 'forgeheart',
    name: 'Forgeheart',
    suit: 'ember',
    cost: 3,
    power: 5,
    rarity: 'rare',
    rules: 'Forges hot: deal 2 damage now.',
    effect: { type: 'burn', amount: 2 },
  },
  magmaCoil: {
    id: 'magmaCoil',
    name: 'Magma Coil',
    suit: 'ember',
    cost: 3,
    power: 3,
    rarity: 'uncommon',
    rules: 'When Tide follows it, this gains +3 damage.',
    effect: { type: 'futureOppositeBonus', amount: 3 },
  },
  wildfire: {
    id: 'wildfire',
    name: 'Wildfire',
    suit: 'ember',
    cost: 4,
    power: 6,
    rarity: 'rare',
    rules: 'Deal 2 damage now and gain 1 guard.',
    effect: { type: 'burnAndArmor', amount: 2, armor: 1 },
  },

  undertow: {
    id: 'undertow',
    name: 'Undertow',
    suit: 'tide',
    cost: 1,
    power: 2,
    rarity: 'common',
    rules: 'A steady pull that begins a Tide current.',
  },
  tidecaller: {
    id: 'tidecaller',
    name: 'Tidecaller',
    suit: 'tide',
    cost: 1,
    power: 2,
    rarity: 'common',
    rules: 'Draw 1 card when played.',
    effect: { type: 'draw', amount: 1 },
  },
  reefWard: {
    id: 'reefWard',
    name: 'Reef Ward',
    suit: 'tide',
    cost: 2,
    power: 1,
    rarity: 'uncommon',
    rules: 'Raises 3 guard against incoming damage.',
    effect: { type: 'armor', amount: 3 },
  },
  coldCurrent: {
    id: 'coldCurrent',
    name: 'Cold Current',
    suit: 'tide',
    cost: 2,
    power: 3,
    rarity: 'common',
    rules: 'Cools a burning current without wasting power.',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral',
    suit: 'tide',
    cost: 2,
    power: 2,
    rarity: 'uncommon',
    rules: 'Restore 2 life to the current bearer.',
    effect: { type: 'heal', amount: 2 },
  },
  deepDraw: {
    id: 'deepDraw',
    name: 'Deep Draw',
    suit: 'tide',
    cost: 3,
    power: 2,
    rarity: 'uncommon',
    rules: 'Draw 2 cards when played.',
    effect: { type: 'draw', amount: 2 },
  },
  moonwake: {
    id: 'moonwake',
    name: 'Moonwake',
    suit: 'tide',
    cost: 3,
    power: 4,
    rarity: 'rare',
    rules: 'A deep surge that rewards a Tide-led current.',
  },
  abyssPull: {
    id: 'abyssPull',
    name: 'Abyss Pull',
    suit: 'tide',
    cost: 4,
    power: 5,
    rarity: 'rare',
    rules: 'Restore 3 life and gain 2 guard.',
    effect: { type: 'healAndArmor', amount: 3, armor: 2 },
  },
});

export const DECK_RECIPE = Object.freeze([
  'cinderLash', 'cinderLash', 'emberwake', 'kindling', 'pyre',
  'flareguard', 'forgeheart', 'magmaCoil', 'wildfire',
  'undertow', 'undertow', 'tidecaller', 'reefWard', 'coldCurrent',
  'mistral', 'deepDraw', 'moonwake', 'abyssPull',
]);

export const STARTING_LIFE = 30;
export const STARTING_HAND_SIZE = 4;
export const MAX_ENERGY = 10;

export function getCard(cardId) {
  const card = CARD_LIBRARY[cardId];
  if (!card) {
    throw new Error(`Unknown card id: ${cardId}`);
  }
  return card;
}

export function createDeck() {
  return DECK_RECIPE.map((id) => {
    const source = getCard(id);
    return {
      ...source,
      effect: source.effect ? { ...source.effect } : null,
      instanceId: `${source.id}-deck`,
    };
  });
}

export function cloneCard(cardId) {
  const source = getCard(cardId);
  return {
    ...source,
    effect: source.effect ? { ...source.effect } : null,
    instanceId: `${source.id}-clone`,
  };
}

// A deterministic RNG keeps shuffled games and test shots reproducible.
export function createRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, random) {
  const result = [...cards];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function drawCards(deck, count, random) {
  const drawn = [];
  for (let index = 0; index < count; index += 1) {
    if (deck.length === 0) {
      break;
    }
    const card = deck.pop();
    card.instanceId = `${card.id}-${drawn.length}-${Math.floor(random() * 100000)}`;
    drawn.push(card);
  }
  return drawn;
}

export function cardByInstance(card) {
  return card ? getCard(card.id) : null;
}
