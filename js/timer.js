/* ============================================================
   timer.js — Countdown timer for quiz questions
   ============================================================ */

export const Timer = (() => {

    let intervalId = null;
    let remaining = 0;
    let totalSeconds = 0;
    let onTick = null;   // fn(secondsLeft, fraction)
    let onExpire = null;   // fn()

    const CIRCUMFERENCE = 2 * Math.PI * 24; // radius=24 on a 60px ring

    /**
     * Start the timer.
     * @param {number}   seconds     — total duration
     * @param {Function} tickCb      — called each second with (secondsLeft, fraction 0–1)
     * @param {Function} expireCb   — called when timer reaches 0
     */
    function start(seconds, tickCb, expireCb) {
        stop();
        remaining = seconds;
        totalSeconds = seconds;
        onTick = tickCb;
        onExpire = expireCb;

        // Fire immediately for initial render
        tick();

        intervalId = setInterval(() => {
            remaining--;
            tick();
            if (remaining <= 0) {
                stop();
                if (onExpire) onExpire();
            }
        }, 1000);
    }

    function stop() {
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }

    function tick() {
        const fraction = totalSeconds > 0 ? remaining / totalSeconds : 0;
        if (onTick) onTick(remaining, fraction);
    }

    /**
     * Render the SVG ring into a container element.
     * @param {HTMLElement} container — element with class="timer-ring"
     * @param {number} seconds        — time to display
     * @param {number} fraction       — 0–1 fill fraction
     */
    function renderRing(container, seconds, fraction) {
        const arc = container.querySelector('#timer-arc');
        const val = container.querySelector('.timer-value');

        if (!arc || !val) return;

        const offset = CIRCUMFERENCE * (1 - fraction);
        arc.style.strokeDashoffset = offset;

        // Color shift: green → amber → red
        let color = '#1D9E75';
        if (fraction < 0.5) color = '#BA7517';
        if (fraction < 0.25) color = '#E24B4A';
        arc.style.stroke = color;

        if (seconds <= 0) {
            val.textContent = '✓';
            val.style.color = 'var(--color-text-muted)';
        } else {
            val.textContent = seconds;
            val.style.color = 'var(--color-text-primary)';
        }

        // Shake animation when almost out of time
        if (seconds <= 5 && seconds > 0) {
            container.classList.add('animate-timer-warn');
        } else {
            container.classList.remove('animate-timer-warn');
        }
    }

    /**
     * Build the timer ring HTML (to be injected into the DOM).
     */
    function buildHTML() {
        const c = CIRCUMFERENCE.toFixed(2);
        return `
      <div class="timer-ring" id="timer-ring">
        <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="24"
            fill="none" stroke="var(--color-border-med)" stroke-width="4"/>
          <circle id="timer-arc" cx="30" cy="30" r="24"
            fill="none" stroke="#1D9E75" stroke-width="4"
            stroke-linecap="round"
            stroke-dasharray="${c}"
            stroke-dashoffset="0"
            style="transform: rotate(-90deg); transform-origin: center;
                   transition: stroke-dashoffset 0.8s ease, stroke 0.4s ease;"/>
        </svg>
        <div class="timer-value" role="timer" aria-live="polite">20</div>
      </div>`;
    }

    return { start, stop, renderRing, buildHTML };
})();