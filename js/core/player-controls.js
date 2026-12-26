/**
 * Shared Step-by-Step Simulation Player Controller.
 * Drives Play, Pause, Step Next, Step Back, Reset, Timeline Slider, Speed, and Keyboard shortcuts.
 */

const BASE_INTERVAL_MS = 1000;

export class PlayerControls {
  constructor(elements) {
    this.el = elements;
    this.steps = [];
    this.currentIndex = -1;
    this.isPlaying = false;
    this.speed = 1;
    this._timer = null;
    this._stepListener = null;

    this._bindEvents();
    this._syncUI();
  }

  onStepChange(fn) {
    this._stepListener = fn;
  }

  setSteps(steps = [], { goToFirst = false } = {}) {
    this.pause();
    this.steps = Array.isArray(steps) ? steps : [];
    this.currentIndex = goToFirst && this.steps.length > 0 ? 0 : -1;
    this._syncUI();
    if (this.currentIndex >= 0) {
      this._notify();
    }
  }

  play() {
    if (!this.steps.length) return;
    if (this.currentIndex >= this.steps.length - 1) {
      this.currentIndex = -1;
    }
    this.isPlaying = true;
    this._syncUI();
    this._tick();
  }

  pause() {
    this.isPlaying = false;
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    this._syncUI();
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  stepNext() {
    if (!this.steps.length) return;
    this.pause();
    if (this.currentIndex < this.steps.length - 1) {
      this.currentIndex += 1;
      this._syncUI();
      this._notify();
    }
  }

  stepBack() {
    if (!this.steps.length) return;
    this.pause();
    if (this.currentIndex > 0) {
      this.currentIndex -= 1;
      this._syncUI();
      this._notify();
    } else if (this.currentIndex === 0) {
      this.reset();
    }
  }

  goToStep(index) {
    if (!this.steps.length) return;
    this.pause();
    const clamped = Math.max(-1, Math.min(this.steps.length - 1, index));
    this.currentIndex = clamped;
    this._syncUI();
    this._notify();
  }

  reset() {
    this.pause();
    this.currentIndex = -1;
    this._syncUI();
    this._notify();
  }

  setSpeed(multiplier) {
    const val = Number(multiplier);
    if (!Number.isFinite(val) || val <= 0) return;
    this.speed = val;
    if (this.el.speedSelect) this.el.speedSelect.value = String(val);
    if (this.el.speedButtons) {
      this.el.speedButtons.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === val));
    }
  }

  _tick() {
    if (!this.isPlaying) return;
    if (this.currentIndex < this.steps.length - 1) {
      this.currentIndex += 1;
      this._syncUI();
      this._notify();
      const delay = Math.round(BASE_INTERVAL_MS / this.speed);
      this._timer = setTimeout(() => this._tick(), delay);
    } else {
      this.pause();
    }
  }

  _notify() {
    if (!this._stepListener) return;
    const step = this.currentIndex >= 0 ? this.steps[this.currentIndex] : null;
    this._stepListener(step, this.currentIndex, this.steps.length);
  }

  _syncUI() {
    const total = this.steps.length;
    const displayStep = this.currentIndex + 1;
    const hasSteps = total > 0;

    if (this.el.btnPlay) this.el.btnPlay.disabled = !hasSteps;
    if (this.el.btnReset) this.el.btnReset.disabled = !hasSteps || this.currentIndex < 0;
    if (this.el.btnPrev) this.el.btnPrev.disabled = !hasSteps || this.currentIndex < 0;
    if (this.el.btnNext) this.el.btnNext.disabled = !hasSteps || this.currentIndex >= total - 1;

    if (this.el.iconPlay) this.el.iconPlay.classList.toggle('hidden', this.isPlaying);
    if (this.el.iconPause) this.el.iconPause.classList.toggle('hidden', !this.isPlaying);
    if (this.el.labelPlay) this.el.labelPlay.textContent = this.isPlaying ? 'Tạm dừng' : 'Chạy';

    if (this.el.slider) {
      this.el.slider.min = '0';
      this.el.slider.max = String(total);
      this.el.slider.value = String(displayStep);
      this.el.slider.disabled = !hasSteps;
      const pct = total > 0 ? Math.round((displayStep / total) * 100) : 0;
      this.el.slider.style.setProperty('--progress', `${pct}%`);
    }

    if (this.el.counter) {
      this.el.counter.textContent = `Bước ${displayStep} / ${total}`;
    }
  }

  _bindEvents() {
    this.el.btnPlay?.addEventListener('click', () => this.togglePlay());
    this.el.btnNext?.addEventListener('click', () => this.stepNext());
    this.el.btnPrev?.addEventListener('click', () => this.stepBack());
    this.el.btnReset?.addEventListener('click', () => this.reset());

    this.el.slider?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.goToStep(val - 1);
    });

    this.el.speedSelect?.addEventListener('change', (e) => {
      this.setSpeed(e.target.value);
    });

    this.el.speedButtons?.forEach((btn) => {
      btn.addEventListener('click', () => this.setSpeed(btn.dataset.speed));
    });

    this._onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.stepNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.stepBack();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  destroy() {
    this.pause();
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
