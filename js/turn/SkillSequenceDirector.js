export const SION_SEQUENCES = Object.freeze({
  1: { name: '전광', impact: .10, duration: .46, flash: .04, stop: 2, trauma: .15, dim: 0, particles: 5, radius: 0 },
  2: { name: '뇌정의 궤적', impact: .15, duration: .84, flash: .06, stop: 4, trauma: .4, dim: 0, particles: 12, radius: 160 },
  3: { name: '심판의 벼락', impact: .25, duration: 1.16, flash: .08, stop: 6, trauma: .7, dim: 0, particles: 20, radius: 300 },
  ultimate: { name: '절멸: 뇌신강림', impact: 1.6, duration: 3.3, flash: .08, stop: 8, trauma: 1, dim: .78, particles: 36, radius: 800 },
});

export function sionTier(command) {
  return ({ 'sion-strike': 1, 'sion-moon': 2, 'sion-revelation': 3, 'sion-ultimate': 'ultimate' })[command] ?? null;
}

// Visual time continues through hitstop; only the simulation/actor clock freezes.
export class SkillSequenceDirector {
  constructor({ renderer, raf = fn => requestAnimationFrame(fn), cancel = id => cancelAnimationFrame(id), reduced = false,
    onImpact = () => {}, onUpdate = () => {}, onError = error => console.warn('Sion sequence:', error) } = {}) {
    Object.assign(this, { renderer, raf, cancel, reduced, onImpact, onUpdate, onError });
    this.token = 0;
    this.id = null;
    this.active = false;
  }

  play(skillTier, target, onComplete = () => {}) {
    const tier = skillTier === 4 ? 'ultimate' : skillTier;
    const sequence = SION_SEQUENCES[tier];
    if (!sequence) throw new RangeError(`Unknown Sion skill tier: ${skillTier}`);
    this.stop();
    this.renderer?.setTarget?.(target);
    this.active = true;
    const token = this.token;
    let last = null, time = 0, actorTime = 0, freeze = 0, impacted = false, flashFrames = 0;
    const finish = () => {
      if (token !== this.token || !this.active) return;
      this.active = false;
      this.id = null;
      this.renderer?.clear();
      onComplete();
    };
    const tick = now => {
      if (!this.active || token !== this.token) return;
      const dt = last === null ? 0 : Math.max(0, Math.min((now - last) / 1000, .05));
      last = now;
      time = this.reduced ? sequence.duration : time + dt;
      const frozen = freeze > 0;
      const simulationDt = frozen ? 0 : dt;
      if (frozen) freeze--;
      actorTime += simulationDt;
      let impact = false;
      if (!impacted && time + 1e-8 >= sequence.impact) {
        impacted = impact = true;
        freeze = this.reduced ? 0 : sequence.stop;
        flashFrames = tier === 3 && !this.reduced ? 1 : 0;
      }
      const age = impacted ? Math.max(0, time - sequence.impact) : -1;
      const ultimate = tier === 'ultimate';
      const state = {
        tier, sequence, target, time, dt, simulationDt, actorTime, frozen, impact, age,
        reduced: this.reduced,
        whiteout: flashFrames > 0,
        whiteFlash: age >= 0 && age < sequence.flash,
        dim: time < sequence.impact ? sequence.dim : sequence.dim * Math.max(0, 1 - age / (ultimate ? 1.2 : .6)),
        inversion: ultimate && age >= 0 && age + 1e-8 < .1,
        desaturation: ultimate && age >= 0 && age + 1e-8 < .1 ? 1 : 0,
        shock: sequence.radius && age >= (ultimate ? .15 : 0) ? age - (ultimate ? .15 : 0) : -1,
        trauma: impacted ? sequence.trauma * Math.max(0, 1 - age / (ultimate ? .55 : .3)) : 0,
        cutin: false,
        vignette: ultimate ? Math.max(0, 1 - time / sequence.duration) : 0,
      };
      try {
        this.onUpdate(state);
        if (token !== this.token || !this.active) return;
        if (impact) this.onImpact(state);
        if (token !== this.token || !this.active) return;
        if (!this.reduced) this.renderer?.render(state);
      } catch (error) {
        this.onError(error);
        finish();
        return;
      }
      if (flashFrames > 0) flashFrames--;
      if (time + 1e-8 >= sequence.duration && freeze === 0) { finish(); return; }
      if (token === this.token && this.active) this.id = this.raf(tick);
    };
    this.id = this.raf(tick);
  }

  stop() {
    this.token++;
    this.active = false;
    if (this.id !== null) this.cancel(this.id);
    this.id = null;
    this.renderer?.clear();
  }

  dispose() { this.stop(); this.renderer?.dispose(); }
}

