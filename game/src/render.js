// Ember Tide Cards — DOM rendering and visual templates.

import { SUITS, getCard } from './cards.js';
import { previewChainDamage, previewWeaveCount } from './engine.js';

const HAND_LIMIT = 9;

function suitMarkup(suit) {
  const info = SUITS[suit];
  return `<span class="suit-glyph ${info.className}">${info.glyph}</span>`;
}

function lifeMeter(actor) {
  const percent = Math.max(0, Math.min(100, (actor.life / actor.maxLife) * 100));
  return `
    <div class="life-line">
      <span class="life-label">LIFE</span>
      <strong class="life-number">${actor.life}<small>/${actor.maxLife}</small></strong>
      <div class="life-track"><span style="width:${percent}%"></span></div>
      ${actor.armor ? `<span class="guard-badge">◆ ${actor.armor}</span>` : ''}
    </div>`;
}

function miniCard(record, owner) {
  const card = record.card;
  const info = SUITS[card.suit];
  const bonus = record.bonus > 0 ? `<span class="mini-bonus">+${record.bonus}</span>` : '';
  return `
    <article class="mini-card ${info.className} ${record.transition ? 'mini-weave' : ''}" title="${card.name}: ${card.power} power${record.bonus ? `, +${record.bonus} weave` : ''}">
      <span class="mini-cost">${card.cost}</span>
      <span class="mini-suit">${info.glyph}</span>
      <strong class="mini-name">${card.name}</strong>
      <span class="mini-power">${card.power}</span>
      ${bonus}
      <small>${owner}</small>
    </article>`;
}

function faceDownCard(index) {
  return `<span class="card-back back-${index % 3}" aria-hidden="true"><i></i></span>`;
}

function playerCard(card, index, selected, disabled) {
  const info = SUITS[card.suit];
  const affordable = !disabled || card.cost <= disabled.energy;
  const classes = [
    'game-card', info.className, `rarity-${card.rarity}`,
    selected ? 'is-selected' : '', affordable ? '' : 'is-unaffordable',
  ].join(' ');
  return `
    <button class="${classes}" data-card-id="${card.instanceId}" data-hand-index="${index + 1}"
      aria-pressed="${selected}" aria-label="${index + 1}. ${card.name}, cost ${card.cost}, power ${card.power}. ${card.rules}">
      <span class="card-cost"><i>✦</i>${card.cost}</span>
      <span class="rarity-mark" aria-label="${card.rarity}">${'◆'.repeat(card.rarity === 'rare' ? 3 : card.rarity === 'uncommon' ? 2 : 1)}</span>
      <span class="card-suit">${info.glyph}<small>${info.name}</small></span>
      <span class="card-power"><b>${card.power}</b><small>POWER</small></span>
      <strong class="card-name">${card.name}</strong>
      <span class="card-rules">${card.rules}</span>
      <span class="card-key">${index + 1}</span>
    </button>`;
}

function combatant(actor, kind) {
  return `
    <div class="combatant combatant-${kind}">
      <div class="portrait ${kind}">
        <span>${kind === 'player' ? 'Y' : 'W'}</span>
        <i></i>
      </div>
      <div class="combatant-copy">
        <span class="combatant-kicker">${kind === 'player' ? 'RIVAL' : 'OPPONENT'}</span>
        <strong>${actor.name}</strong>
        ${lifeMeter(actor)}
      </div>
    </div>`;
}

function renderLog(state) {
  const lines = state.log.map((entry) => `
    <li class="log-${entry.kind}"><span>${entry.turn}</span>${entry.message}</li>`).join('');
  return `
    <aside class="combat-log panel">
      <div class="panel-heading"><span>COMBAT LOG</span><i></i></div>
      <ol aria-live="polite">${lines}</ol>
    </aside>`;
}

function renderTitle() {
  const fanCards = [
    getCard('cinderLash'), getCard('tidecaller'),
    getCard('emberwake'), getCard('coldCurrent'), getCard('forgeheart'),
  ];
  return `
    <main class="title-screen">
      <div class="title-stars" aria-hidden="true"></div>
      <section class="title-copy">
        <div class="eyebrow"><span></span> AN ORIGINAL DUEL OF SEQUENCED CURRENTS <span></span></div>
        <h1><em>EMBER</em> <strong>TIDE</strong></h1>
        <p class="title-tagline">Weave heat into water. Every color change adds <b>+2 damage.</b></p>
        <div class="rule-ribbon">
          <span><i>◆</i><b>EMBER</b> Strike fast</span>
          <span class="ribbon-link">CHANGE COLOR</span>
          <span><i>◈</i><b>TIDE</b> Draw & guard</span>
          <span class="plus-ribbon">+2</span>
        </div>
        <div class="title-actions">
          <button class="primary-button begin-button" data-action="begin"><span>BEGIN DUEL</span><small>ENTER</small></button>
          <div class="title-controls"><kbd>1–9</kbd> select <kbd>ENTER</kbd> play <kbd>E</kbd> end turn</div>
        </div>
      </section>
      <section class="title-visual" aria-label="Featured cards">
        <div class="orbital-ring ring-one"></div><div class="orbital-ring ring-two"></div>
        <div class="title-card-fan">
          ${fanCards.map((card, index) => `
            <article class="showcase-card suit-${card.suit} fan-${index + 1}">
              <span class="showcase-cost">${card.cost}</span><span class="showcase-suit">${SUITS[card.suit].glyph}</span>
              <strong>${card.name}</strong><b>${card.power}</b><small>${card.rules}</small>
            </article>`).join('')}
        </div>
        <div class="title-card-label">20 CARD DUEL DECK <span>•</span> 30 LIFE EACH <span>•</span> ONE PERFECT WEAVE</div>
      </section>
    </main>`;
}

function renderResult(state) {
  const won = state.phase === 'win';
  const player = state.players.player;
  const ai = state.players.ai;
  return `
    <main class="result-screen ${won ? 'result-win' : 'result-loss'}">
      <div class="result-backdrop"></div>
      <section class="result-card">
        <div class="result-rune">${won ? '✦' : '◇'}</div>
        <span class="result-kicker">DUEL COMPLETE</span>
        <h1>${won ? 'CURRENT ASCENDANT' : 'THE TIDE TURNS'}</h1>
        <p>${won ? 'Your weave breaks the Warden’s defenses.' : 'The Warden outweaves your final current.'}</p>
        <div class="result-score">
          <div><span>YOU</span><strong>${player.life}</strong></div>
          <i>:</i>
          <div><span>WARDEN</span><strong>${ai.life}</strong></div>
        </div>
        <div class="result-stats"><span>${state.turnNumber} TURNS</span><span>${state.log.length} LOGGED CUES</span><span>${player.deck.length} CARDS LEFT</span></div>
        <button class="primary-button result-button" data-action="restart"><span>DUEL AGAIN</span><small>ENTER</small></button>
      </section>
    </main>`;
}

function renderTable(state) {
  const player = state.players.player;
  const ai = state.players.ai;
  const selected = player.hand.find((card) => card.instanceId === state.selectedId);
  const playerDamage = previewChainDamage(player.chain);
  const aiDamage = previewChainDamage(ai.chain);
  const playerWeaves = previewWeaveCount(player.chain);
  const aiWeaves = previewWeaveCount(ai.chain);
  const isPlayerTurn = state.phase === 'player';
  const event = state.lastEvent;

  return `
    <main class="game-screen ${isPlayerTurn ? 'player-turn' : 'ai-turn'}">
      <header class="topbar">
        <div class="mini-brand"><span>◆</span><b>EMBER TIDE</b><small>WEAVE DUEL</small></div>
        <div class="turn-banner"><i></i><span>${isPlayerTurn ? 'YOUR CURRENT' : 'WARDEN CURRENT'}</span><b>${isPlayerTurn ? `TURN ${state.turnNumber}` : 'THINKING'}</b></div>
        <div class="top-actions">
          <button data-action="sound" aria-label="Toggle sound" title="Toggle sound">♪</button>
          <button data-action="restart" aria-label="Restart duel" title="Restart duel">↻</button>
        </div>
      </header>

      <section class="duel-grid">
        <aside class="opponent-zone">
          ${combatant(ai, 'ai')}
          <div class="hand-count-row"><span>WARDEN HAND</span><b>${ai.hand.length}</b></div>
          <div class="opponent-hand" aria-label="Opponent has ${ai.hand.length} cards">
            ${ai.hand.slice(0, 6).map((card, index) => faceDownCard(index)).join('')}
            ${ai.hand.length > 6 ? `<span class="more-cards">+${ai.hand.length - 6}</span>` : ''}
          </div>
          <div class="energy-pips" aria-label="Opponent energy">
            <span>ENERGY</span>${Array.from({ length: ai.maxEnergy }, (_, index) => `<i class="${index < ai.energy ? 'filled' : ''}"></i>`).join('')}
          </div>
        </aside>

        <section class="current-field">
          <div class="field-rune rune-top">◆</div>
          <div class="current-row opponent-current">
            <div class="current-label"><span>WARDEN CURRENT</span><b>${aiDamage}<small> DMG</small></b></div>
            <div class="chain-row ai-chain">${ai.chain.length ? ai.chain.map((record) => miniCard(record, 'WARDEN')).join('') : '<span class="empty-chain">NO CURRENT</span>'}</div>
            <div class="weave-count">${aiWeaves} WEAVE${aiWeaves === 1 ? '' : 'S'}</div>
          </div>
          <div class="current-seam"><span></span><b>EMBER  ◆  ◈  TIDE</b><i></i></div>
          <div class="current-row player-current">
            <div class="current-label"><span>YOUR CURRENT</span><b>${playerDamage}<small> DMG</small></b></div>
            <div class="chain-row player-chain">${player.chain.length ? player.chain.map((record) => miniCard(record, 'YOU')).join('') : '<span class="empty-chain">PLAY A CARD TO BEGIN</span>'}</div>
            <div class="weave-count">${playerWeaves} WEAVE${playerWeaves === 1 ? '' : 'S'}</div>
          </div>
          <div class="field-rune rune-bottom">◈</div>
          ${event?.type === 'strike' ? `<span class="damage-float">-${event.amount}</span>` : ''}
        </section>

        ${renderLog(state)}
      </section>

      <section class="player-zone">
        <div class="player-summary">
          ${combatant(player, 'player')}
          <div class="energy-pips player-energy"><span>ENERGY</span>${Array.from({ length: player.maxEnergy }, (_, index) => `<i class="${index < player.energy ? 'filled' : ''}"></i>`).join('')}</div>
        </div>
        <div class="player-hand-wrap">
          <div class="hand-caption"><span>YOUR HAND</span><b>${player.hand.length} CARDS</b><small>CLICK, OR PRESS 1–9</small></div>
          <div class="player-hand">
            ${player.hand.slice(0, HAND_LIMIT).map((card, index) => playerCard(card, index, card.instanceId === state.selectedId, player)).join('')}
          </div>
        </div>
        <div class="action-panel">
          <div class="detail-panel ${selected ? 'has-card' : ''}">
            ${selected ? `<span class="detail-suit ${SUITS[selected.suit].className}">${SUITS[selected.suit].glyph} ${SUITS[selected.suit].name}</span><strong>${selected.name}</strong><p>${selected.rules}</p><small>POWER ${selected.power} · COST ${selected.cost}</small>` : '<span>SELECTED CARD</span><strong>Choose a card</strong><p>Inspect its rider and weave value.</p>'}
          </div>
          <div class="action-buttons">
            <button class="play-button" data-action="play" ${selected && isPlayerTurn && selected.cost <= player.energy ? '' : 'disabled'}><span>PLAY</span><kbd>ENTER</kbd></button>
            <button class="end-button" data-action="end" ${isPlayerTurn ? '' : 'disabled'}><span>END TURN</span><kbd>E</kbd></button>
          </div>
        </div>
      </section>
    </main>`;
}

function renderGame(root, state) {
  if (state.phase === 'title') {
    root.innerHTML = renderTitle();
  } else if (state.phase === 'win' || state.phase === 'loss') {
    root.innerHTML = renderResult(state);
  } else {
    root.innerHTML = renderTable(state);
  }
  root.dataset.phase = state.phase;
}

export { renderGame };
