import { computeNextSpin } from './compass.js';
import {
  drawQuoteForPhilosopher,
  loadQuotesForPhilosopher,
} from './quotes.js';

const SPIN_DURATION_MS = 2400;
const LONG_QUOTE_THRESHOLD = 200;

function renderDialTicks(ticksGroup) {
  if (!ticksGroup) {
    return;
  }
  const svgNs = 'http://www.w3.org/2000/svg';
  const fragment = document.createDocumentFragment();

  for (let deg = 0; deg < 360; deg += 5) {
    const isMajor = deg % 30 === 0;
    const isMedium = deg % 15 === 0;
    const innerRadius = isMajor ? 162 : isMedium ? 168 : 172;
    const outerRadius = 178;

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

async function animateNeedle(needle, startAngle, endAngle) {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion || typeof needle.animate !== 'function') {
    needle.style.transform = `rotate(${endAngle}deg)`;
    return;
  }

  const animation = needle.animate(
    [
      { transform: `rotate(${startAngle}deg)`, offset: 0 },
      {
        transform: `rotate(${endAngle + 3.2}deg)`,
        offset: 0.84,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      { transform: `rotate(${endAngle - 1.4}deg)`, offset: 0.93 },
      { transform: `rotate(${endAngle}deg)`, offset: 1 },
    ],
    {
      duration: SPIN_DURATION_MS,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'forwards',
    }
  );

  try {
    await animation.finished;
    animation.cancel();
  } catch {
    // Fallback if animation was interrupted
  }

  needle.style.transform = `rotate(${endAngle}deg)`;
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

    quoteTextEl.dataset.length =
      drawn.quote.quote.length > LONG_QUOTE_THRESHOLD ? 'long' : 'normal';
    quoteTextEl.textContent = `“${drawn.quote.quote}”`;
    quoteAuthorEl.textContent = `${philosopher.name} (${philosopher.direction})`;
    quoteStage.dataset.state = 'revealed';
  }

  async function handleSpin() {
    if (state.isSpinning) {
      return;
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
      await animateNeedle(needle, state.currentAngle, spinResult.targetAngle);
      state.currentAngle = spinResult.targetAngle;

      const quotesForAuthor = await quotesPromise;
      revealOutcome(spinResult.philosopher, quotesForAuthor);
    } catch (error) {
      setActivePhilosopherLabel(cardinalLabels, spinResult.philosopher.id);
      quoteStage.dataset.state = 'idle';
      quoteTextEl.dataset.length = 'normal';
      quoteTextEl.textContent =
        'Toque no centro da bússola para revelar um pensamento estóico.';
      quoteAuthorEl.textContent = '';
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
