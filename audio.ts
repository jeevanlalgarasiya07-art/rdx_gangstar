import { CharacterId, VehicleKind } from './types';

class GameAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous engine nodes
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private activeKind: VehicleKind = 'scorpio_black';

  // Police siren nodes
  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenActive = false;

  // Throttle timers to avoid spamming continuous sounds
  private lastScreechAt = 0;
  private lastHurtAt = 0;

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val && this.ctx) {
      if (this.engineGain) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      this.stopPoliceSiren();
    }
  }

  public unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private getVoiceBaseHz(charId?: CharacterId): number {
    if (charId === 'roshni') return 260;
    if (charId === 'payal') return 245;
    if (charId === 'monu') return 165;
    if (charId === 'ramu') return 128;
    return 118; // Jeevan Lal deep authoritative voice
  }

  public playClick() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFootstep(isRunning: boolean) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;
    const now = this.ctx.currentTime;

    // Pavement shoe tap
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isRunning ? 420 + Math.random() * 140 : 320 + Math.random() * 90, now);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isRunning ? 0.095 : 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isRunning ? 0.075 : 0.06));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.08);

    // Subtle sprint breathing exhale on fast run
    if (isRunning && Math.random() > 0.55) {
      const breath = this.ctx.createBufferSource();
      breath.buffer = buf;
      const bFilter = this.ctx.createBiquadFilter();
      bFilter.type = 'bandpass';
      bFilter.frequency.setValueAtTime(850, now);
      bFilter.Q.value = 2.0;
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.022, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      breath.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(this.ctx.destination);
      breath.start(now);
      breath.stop(now + 0.15);
    }
  }

  public playJump(charId?: CharacterId) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Upward air whoosh
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.15);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    // Short vocal effort grunt ("Huh!")
    const vOsc = this.ctx.createOscillator();
    const vFilter = this.ctx.createBiquadFilter();
    const vGain = this.ctx.createGain();
    const base = this.getVoiceBaseHz(charId);
    vOsc.type = 'sawtooth';
    vOsc.frequency.setValueAtTime(base * 1.05, now);
    vOsc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.09);
    vFilter.type = 'bandpass';
    vFilter.frequency.setValueAtTime(720, now);
    vFilter.Q.value = 3.2;
    vGain.gain.setValueAtTime(0.06, now);
    vGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    vOsc.connect(vFilter);
    vFilter.connect(vGain);
    vGain.connect(this.ctx.destination);
    vOsc.start(now);
    vOsc.stop(now + 0.12);
  }

  public playLand() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playPunch(hit = false, charId?: CharacterId) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = hit ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(hit ? 165 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
    gain.gain.setValueAtTime(hit ? 0.22 : 0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    if (hit) {
      // Opponent pain shout / grunt
      this.playHurt('ramu');
    } else if (Math.random() > 0.35) {
      // Attacker effort yell
      this.playShout(charId, true);
    }
  }

  public playShout(charId?: CharacterId, short = false) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = this.getVoiceBaseHz(charId);
    const dur = short ? 0.18 : 0.48;

    const osc = this.ctx.createOscillator();
    const f1 = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base * 1.1, now);
    osc.frequency.exponentialRampToValueAtTime(base * (short ? 1.45 : 1.75), now + dur * 0.35);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + dur);

    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(880, now);
    f1.frequency.linearRampToValueAtTime(1250, now + dur * 0.4);
    f1.Q.value = 3.0;

    gain.gain.setValueAtTime(0.005, now);
    gain.gain.linearRampToValueAtTime(short ? 0.08 : 0.13, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(f1);
    f1.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playHurt(charId?: CharacterId) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHurtAt < 0.35) return;
    this.lastHurtAt = now;

    const base = this.getVoiceBaseHz(charId);
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base * 1.25, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.28);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.value = 2.6;

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playCry(charId?: CharacterId) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = this.getVoiceBaseHz(charId) * 1.18;

    // 3 trembling sob/cry pulses descending in pitch
    [0, 0.24, 0.5].forEach((offset, idx) => {
      if (!this.ctx) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      const fStart = base * (1.28 - idx * 0.12);
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fStart * 0.74, t + 0.21);

      // Emotional vibrato wobble
      lfo.frequency.setValueAtTime(7.5, t);
      lfoGain.gain.setValueAtTime(12, t);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(780 - idx * 70, t);
      filter.Q.value = 3.6;

      gain.gain.setValueAtTime(0.005, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      lfo.start(t);
      osc.start(t);
      lfo.stop(t + 0.23);
      osc.stop(t + 0.23);
    });
  }

  public playVehicleEnter(kind: VehicleKind) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (kind === 'sports_bike') {
      // Kickstand clack + sharp sportbike exhaust blip
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(105, now + 0.36);
      gain.gain.setValueAtTime(0.11, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + 0.05);
      osc.stop(now + 0.4);
      return;
    }

    // Heavy metallic car door slam thud
    const doorOsc = this.ctx.createOscillator();
    const doorGain = this.ctx.createGain();
    doorOsc.type = 'triangle';
    doorOsc.frequency.setValueAtTime(115, now);
    doorOsc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
    doorGain.gain.setValueAtTime(0.2, now);
    doorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    doorOsc.connect(doorGain);
    doorGain.connect(this.ctx.destination);
    doorOsc.start(now);
    doorOsc.stop(now + 0.15);

    // Engine starter ignition crank & rev
    const startOsc = this.ctx.createOscillator();
    const startFilter = this.ctx.createBiquadFilter();
    const startGain = this.ctx.createGain();
    startOsc.type = 'sawtooth';
    const baseFreq = kind === 'scorpio_black' ? 46 : kind === 'thar_red' ? 52 : 58;
    startOsc.frequency.setValueAtTime(baseFreq * 0.7, now + 0.14);
    startOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.35);
    startOsc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.55);
    startFilter.type = 'lowpass';
    startFilter.frequency.setValueAtTime(280, now + 0.14);
    startGain.gain.setValueAtTime(0.09, now + 0.14);
    startGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    startOsc.connect(startFilter);
    startFilter.connect(startGain);
    startGain.connect(this.ctx.destination);
    startOsc.start(now + 0.14);
    startOsc.stop(now + 0.6);
  }

  public playVehicleExit(kind: VehicleKind) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    this.stopPoliceSiren();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(kind === 'sports_bike' ? 240 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.1);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playHorn(kind: VehicleKind = 'scorpio_black') {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    if (kind === 'police_car') {
      this.togglePoliceSiren();
      return;
    }

    const now = this.ctx.currentTime;
    const freqs =
      kind === 'sports_bike'
        ? [620]
        : kind === 'thar_red'
          ? [340, 428]
          : kind === 'scorpio_n'
            ? [325, 410]
            : [275, 348]; // Black Scorpio deep VIP horn

    freqs.forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'sports_bike' ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(kind === 'sports_bike' ? 0.045 : 0.06, now);
      gain.gain.setValueAtTime(kind === 'sports_bike' ? 0.045 : 0.06, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
    });
  }

  public togglePoliceSiren() {
    if (!this.ctx || !this.enabled) return;
    if (this.sirenActive) {
      this.stopPoliceSiren();
      return;
    }
    this.sirenActive = true;
    const now = this.ctx.currentTime;
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    this.sirenGain = this.ctx.createGain();

    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.setValueAtTime(760, now);
    this.sirenLfo.frequency.setValueAtTime(2.2, now);
    lfoGain.gain.setValueAtTime(220, now);
    this.sirenGain.gain.setValueAtTime(0.055, now);

    this.sirenLfo.connect(lfoGain);
    lfoGain.connect(this.sirenOsc.frequency);
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.ctx.destination);

    this.sirenLfo.start(now);
    this.sirenOsc.start(now);
  }

  public stopPoliceSiren() {
    this.sirenActive = false;
    if (this.sirenOsc) {
      try {
        this.sirenOsc.stop();
      } catch {
        // ignore
      }
      this.sirenOsc = null;
    }
    if (this.sirenLfo) {
      try {
        this.sirenLfo.stop();
      } catch {
        // ignore
      }
      this.sirenLfo = null;
    }
    if (this.sirenGain) {
      this.sirenGain.disconnect();
      this.sirenGain = null;
    }
  }

  public playBrakeScreech() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScreechAt < 0.25) return;
    this.lastScreechAt = now;

    const buf = this.getNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.Q.value = 6.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.21);
  }

  public playCrash(strength = 1) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.28, 0.1 + strength * 0.12);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);

    const buf = this.getNoiseBuffer();
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.85, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.25);
    }
  }

  public playMissionComplete() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.12, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.46);
    });
  }

  public updateEngineSound(active: boolean, kind: VehicleKind, speedRatio: number) {
    if (!this.ctx || !this.enabled) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (active && !this.engineOscA) {
      this.engineOscA = this.ctx.createOscillator();
      this.engineOscB = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();

      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;
      this.engineGain.gain.value = 0;

      this.engineOscA.connect(this.engineFilter);
      this.engineOscB.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.engineOscA.start();
      this.engineOscB.start();
    }

    if (this.engineOscA && this.engineOscB && this.engineFilter && this.engineGain) {
      if (kind !== this.activeKind) {
        this.activeKind = kind;
        if (kind === 'sports_bike') {
          this.engineOscA.type = 'sawtooth';
          this.engineOscB.type = 'triangle';
          this.engineFilter.frequency.setTargetAtTime(720, this.ctx.currentTime, 0.08);
        } else if (kind === 'thar_red') {
          this.engineOscA.type = 'sawtooth';
          this.engineOscB.type = 'square';
          this.engineFilter.frequency.setTargetAtTime(220, this.ctx.currentTime, 0.08);
        } else if (kind === 'police_car') {
          this.engineOscA.type = 'triangle';
          this.engineOscB.type = 'sawtooth';
          this.engineFilter.frequency.setTargetAtTime(310, this.ctx.currentTime, 0.08);
        } else {
          // Black Scorpio / Scorpio N deep muscular SUV diesel tone
          this.engineOscA.type = 'sawtooth';
          this.engineOscB.type = 'triangle';
          this.engineFilter.frequency.setTargetAtTime(240, this.ctx.currentTime, 0.08);
        }
      }

      const ratio = Math.min(1.2, Math.abs(speedRatio));
      let baseHz = 42;
      let maxAdd = 82;
      let subRatio = 1.5;

      if (kind === 'sports_bike') {
        baseHz = 94;
        maxAdd = 210;
        subRatio = 2.0;
      } else if (kind === 'thar_red') {
        baseHz = 45;
        maxAdd = 86;
        subRatio = 1.33;
      } else if (kind === 'police_car') {
        baseHz = 56;
        maxAdd = 105;
        subRatio = 1.5;
      } else if (kind === 'scorpio_n') {
        baseHz = 46;
        maxAdd = 90;
        subRatio = 1.5;
      }

      const freq = baseHz + ratio * maxAdd;
      const vol = active ? (kind === 'sports_bike' ? 0.032 : 0.042) + ratio * 0.045 : 0;

      this.engineOscA.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.07);
      this.engineOscB.frequency.setTargetAtTime(freq * subRatio, this.ctx.currentTime, 0.07);
      this.engineGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.07);
    }
  }

  public dispose() {
    this.stopPoliceSiren();
    if (this.engineOscA) {
      try {
        this.engineOscA.stop();
      } catch {
        // ignore
      }
      this.engineOscA = null;
    }
    if (this.engineOscB) {
      try {
        this.engineOscB.stop();
      } catch {
        // ignore
      }
      this.engineOscB = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const gameAudio = new GameAudio();
