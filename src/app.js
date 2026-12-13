import { computeNextSpin } from './compass.js';
import {
  drawQuoteForPhilosopher,
  loadQuotesForPhilosopher,
} from './quotes.js';

const SPIN_DURATION_MS = 3800;
const SETTLE_DURATION_MS = 240;
const SETTLE_OVERSHOOT_DEG = 2.2;
const LONG_QUOTE_THRESHOLD = 200;
const EXTRA_LONG_QUOTE_THRESHOLD = 420;

function resolveQuoteLengthCategory(quoteLength) {
  if (quoteLength > EXTRA_LONG_QUOTE_THRESHOLD) {
    return 'extra-long';
  }
  return quoteLength > LONG_QUOTE_THRESHOLD ? 'long' : 'normal';
}

function renderDialTicks(ticksGroup) {
  if (!ticksGroup) {
    return;
  }
  const svgNs = 'http://www.w3.org/2000/svg';
  const fragment = document.createDocumentFragment();

  for (let deg = 0; deg < 360; deg += 5) {
    const isMajor = deg % 30 === 0;
    const isMedium = deg % 15 === 0;
    const innerRadius = isMajor ? 164 : isMedium ? 171 : 175;
    const outerRadius = 180;

    const tick = document.createElementNS(svgNs, 'line');
    tick.setAttribute('x1', '200');
    tick.setAttribute('y1', String(200 - outerRadius));
    tick.setAttribute('x2', '200');
    tick.setAttribute('y2', String(200 - innerRadius));
    tick.setAttribute('stroke-width', isMajor ? '2' : '1');
    tick.setAttribute(
      'stroke-opacity',
      isMajor ? '0.85' : isMedium ? '0.5' : '0.28'
    );
    tick.setAttribute('transform', `rotate(${deg} 200 200)`);
    fragment.appendChild(tick);
  }

  ticksGroup.appendChild(fragment);
}

function setActivePhilosopherLabel(labels, activeId) {
  for (const label of labels) {
    const isActive = label.dataset.philosopher === activeId;
    label.dataset.active = isActive ? 'true' : 'false';
  }
}

async function runMainSpin(needle, startAngle, endAngle) {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion || typeof needle.animate !== 'function') {
    needle.style.transform = `rotate(${endAngle}deg)`;
    return false;
  }

  const overshootAngle = endAngle + SETTLE_OVERSHOOT_DEG;
  const mainSpin = needle.animate(
    [
      { transform: `rotate(${startAngle}deg)` },
      { transform: `rotate(${overshootAngle}deg)` },
    ],
    {
      duration: SPIN_DURATION_MS,
      easing: 'cubic-bezier(0.22, 0.68, 0.36, 1)',
      fill: 'forwards',
    }
  );

  try {
    await mainSpin.finished;
  } catch {
    // Fallback if animation was interrupted
  }

  needle.style.transform = `rotate(${overshootAngle}deg)`;
  mainSpin.cancel();
  return true;
}

function startSettleAnimation(needle, endAngle, onComplete) {
  const overshootAngle = endAngle + SETTLE_OVERSHOOT_DEG;
  const settle = needle.animate(
    [
      { transform: `rotate(${overshootAngle}deg)` },
      { transform: `rotate(${endAngle}deg)` },
    ],
    {
      duration: SETTLE_DURATION_MS,
      easing: 'ease-out',
      fill: 'forwards',
    }
  );

  needle.style.transform = `rotate(${endAngle}deg)`;

  settle.finished
    .then(() => {
      settle.cancel();
      onComplete(settle);
    })
    .catch(() => {
      onComplete(settle);
    });

  return settle;
}

function initApp() {
  const spinButton = document.getElementById('spin-button');
  const needle = document.getElementById('compass-needle');
  const ticksGroup = document.getElementById('dial-ticks');
  const quoteStage = document.getElementById('quote-stage');
  const quoteTextEl = document.getElementById('quote-text');
  const quoteAuthorEl = document.getElementById('quote-author');
  const errorBanner = document.getElementById('error-banner');
  const cardinalLabels = Array.from(
    document.querySelectorAll('[data-philosopher]')
  );

  renderDialTicks(ticksGroup);

  const state = {
    isSpinning: false,
    currentAngle: 0,
    settleAnimation: null,
    seenByAuthor: {},
    lastIndexByAuthor: {},
  };

  function revealOutcome(philosopher, quotesForAuthor) {
    setActivePhilosopherLabel(cardinalLabels, philosopher.id);

    const seen = state.seenByAuthor[philosopher.id] ?? new Set();
    const lastIndex = state.lastIndexByAuthor[philosopher.id] ?? -1;

    const drawn = drawQuoteForPhilosopher(quotesForAuthor, seen, lastIndex);
    state.seenByAuthor = {
      ...state.seenByAuthor,
      [philosopher.id]: drawn.nextSeenIndices,
    };
    state.lastIndexByAuthor = {
      ...state.lastIndexByAuthor,
      [philosopher.id]: drawn.index,
    };

    quoteTextEl.dataset.length = resolveQuoteLengthCategory(
      drawn.quote.quote.length
    );
    quoteTextEl.textContent = `“${drawn.quote.quote}”`;
    quoteAuthorEl.textContent = philosopher.name;
    quoteStage.dataset.state = 'revealed';
  }

  async function handleSpin() {
    if (state.isSpinning) {
      return;
    }

    if (state.settleAnimation) {
      state.settleAnimation.cancel();
      state.settleAnimation = null;
      needle.style.transform = `rotate(${state.currentAngle}deg)`;
    }

    state.isSpinning = true;
    errorBanner.hidden = true;
    errorBanner.textContent = '';

    spinButton.setAttribute('aria-disabled', 'true');
    spinButton.dataset.spinning = 'true';
    spinButton.textContent = 'Girando';
    quoteStage.dataset.state = 'spinning';
    setActivePhilosopherLabel(cardinalLabels, '');

    const spinResult = computeNextSpin(state.currentAngle);
    const quotesPromise = loadQuotesForPhilosopher(spinResult.philosopher);
    quotesPromise.catch(() => {});

    try {
      const shouldSettle = await runMainSpin(
        needle,
        state.currentAngle,
        spinResult.targetAngle
      );
      state.currentAngle = spinResult.targetAngle;

      if (shouldSettle) {
        state.settleAnimation = startSettleAnimation(
          needle,
          spinResult.targetAngle,
          (finishedSettle) => {
            if (state.settleAnimation === finishedSettle) {
              state.settleAnimation = null;
            }
          }
        );
      }

      const quotesForAuthor = await quotesPromise;
      revealOutcome(spinResult.philosopher, quotesForAuthor);
    } catch (error) {
      setActivePhilosopherLabel(cardinalLabels, spinResult.philosopher.id);
      quoteStage.dataset.state = 'idle';
      quoteTextEl.dataset.length = 'normal';
      quoteTextEl.textContent =
        'Destilado dos fragmentos de Epíteto, Sêneca, Marco Aurélio e Zenão.';
      quoteAuthorEl.textContent = 'Toque em Girar para revelar uma reflexão.';
      errorBanner.hidden = false;
      errorBanner.textContent =
        error instanceof Error
          ? `Não foi possível carregar as frases de ${spinResult.philosopher.name}: ${error.message}`
          : `Não foi possível carregar as frases de ${spinResult.philosopher.name}.`;
    } finally {
      state.isSpinning = false;
      spinButton.removeAttribute('aria-disabled');
      spinButton.dataset.spinning = 'false';
      spinButton.textContent = 'Girar';
    }
  }

  spinButton.addEventListener('click', handleSpin);
}

initApp();
