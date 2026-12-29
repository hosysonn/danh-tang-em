/**
 * Hệ thống âm thanh tổng hợp trực tiếp bằng Web Audio API
 * Không cần file .mp3 bên ngoài, tự tạo hợp âm vũ trụ & tiếng chuông mở quà
 */
export class CosmicAudio {
  constructor(config) {
    this.masterVolume = config.audio.masterVolume;
    this.ambientEnabled = Boolean(config.audio.ambientMusic);
    this.ctx = null;
    this.masterGain = null;
    this.padOscillators = [];
    this.chimeTimer = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
    this.masterGain.connect(this.ctx.destination);
  }

  /** Hiệu ứng chuông lấp lánh khi mở hộp quà */
  playOpenChime() {
    this.init();
    if (this.muted) return;

    const now = this.ctx.currentTime;
    // Hợp âm rải Dmaj9 mơ mộng
    const notes = [587.33, 739.99, 880.0, 1108.73, 1318.51, 1479.98];

    notes.forEach((freq, index) => {
      const start = now + index * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 2.5);
    });
  }

  /** Nhạc nền không gian (chỉ chạy khi config.audio.ambientMusic = true) */
  startAmbient() {
    if (!this.ambientEnabled) return;
    this.init();
    if (this.ambientStarted) return;
    this.ambientStarted = true;

    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.24, now + 3.0);

    filter.connect(padGain);
    padGain.connect(this.masterGain);

    // Các nốt nền ấm áp (D3, A3, F#4)
    const freqs = [146.83, 220.0, 369.99, 293.66];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx - 1.5) * 4, now);
      osc.connect(filter);
      osc.start(now);
      this.padOscillators.push(osc);
    });

    // Tiếng chuông sao rơi ngẫu nhiên mỗi 2.6 giây
    const pentatonic = [587.33, 659.25, 739.99, 880.0, 1108.73, 1174.66];
    this.chimeTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime;
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 2.9);
    }, 2600);
  }

  /** Tiếng chuông hộp nhạc thanh thoát mỗi khi chạm mở một vì sao lời nhắn */
  playNoteChime(index = 0) {
    this.init();
    if (this.muted) return;

    const now = this.ctx.currentTime;
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1108.73, 1174.66, 1318.51];
    const f1 = scale[index % scale.length];
    const f2 = scale[(index + 2) % scale.length];

    [f1, f2].forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.12 : 0.09, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 1.9);
    });
  }

  toggleMute() {
    this.init();
    this.muted = !this.muted;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(
      this.muted ? 0 : this.masterVolume,
      now + 0.25
    );
    return this.muted;
  }

  get isMuted() {
    return this.muted;
  }
}
