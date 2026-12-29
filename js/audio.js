/**
 * Hệ thống âm thanh vũ trụ & nhạc nền lãng mạn:
 * - Tự động ưu tiên phát file nhạc thật (./assets/music.mp3) nếu bạn chép file .mp3 vào thư mục assets/
 * - Mặc định tích hợp sẵn bản Music Box & Soft Piano giai điệu "Can't Help Falling in Love" êm dịu
 */
export class CosmicAudio {
  constructor(config) {
    this.masterVolume = config.audio.masterVolume ?? 0.34;
    this.ambientEnabled = config.audio.ambientMusic !== false;
    this.bgmUrl = config.audio.bgmUrl || "";

    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.ambientStarted = false;
    this.loopTimer = null;

    // Kiểm tra xem có file .mp3 thật trong thư mục assets không
    this.bgmAudio = null;
    this.hasExternalMp3 = false;
    if (this.bgmUrl) {
      fetch(this.bgmUrl, { method: "HEAD" })
        .then((res) => {
          if (res.ok) {
            this.hasExternalMp3 = true;
            this.bgmAudio = new Audio(this.bgmUrl);
            this.bgmAudio.loop = true;
            this.bgmAudio.preload = "auto";
            this.bgmAudio.volume = 0;
          }
        })
        .catch(() => {});
    }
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
    const notes = [587.33, 739.99, 880.0, 1108.73, 1318.51, 1479.98];

    notes.forEach((freq, index) => {
      const start = now + index * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.15, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  /** Phát một nốt hộp nhạc pha piano ấm áp */
  _playMusicBoxNote(freq, startTime, duration, volume = 0.16, isMelody = true) {
    if (!this.ctx) return;

    // Âm chính (Sine ấm như piano nỉ / hộp nhạc)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = isMelody ? "sine" : "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);

    gain1.gain.setValueAtTime(0.0001, startTime);
    gain1.gain.linearRampToValueAtTime(volume, startTime + 0.028);
    gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(startTime);
    osc1.stop(startTime + duration + 0.05);

    // Âm bồi chuông pha lê rất nhẹ ở quãng tám trên cho nốt giai điệu
    if (isMelody) {
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      gain2.gain.setValueAtTime(0.0001, startTime);
      gain2.gain.linearRampToValueAtTime(volume * 0.16, startTime + 0.015);
      gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(1.1, duration * 0.65));

      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(startTime);
      osc2.stop(startTime + duration + 0.05);
    }
  }

  /**
   * Bắt đầu phát nhạc nền:
   * 1. Nếu có file ./assets/music.mp3 -> phát bản nhạc MP3 thật với hiệu ứng fade-in mượt
   * 2. Nếu chưa có file MP3 -> phát bản Music Box giai điệu "Can't Help Falling in Love" (D Major)
   */
  startAmbient() {
    if (!this.ambientEnabled || this.ambientStarted) return;
    this.init();
    this.ambientStarted = true;

    // Ưu tiên 1: Phát file MP3 nếu người dùng đã bỏ nhạc vào ./assets/music.mp3
    if (this.hasExternalMp3 && this.bgmAudio) {
      this.bgmAudio.volume = 0;
      this.bgmAudio
        .play()
        .then(() => {
          let v = 0;
          const fade = window.setInterval(() => {
            if (this.muted) {
              this.bgmAudio.volume = 0;
              window.clearInterval(fade);
              return;
            }
            v = Math.min(this.masterVolume, v + 0.025);
            this.bgmAudio.volume = v;
            if (v >= this.masterVolume) window.clearInterval(fade);
          }, 120);
        })
        .catch(() => {
          this._startFallingInLoveMusicBox();
        });
      return;
    }

    // Ưu tiên 2: Giai điệu hộp nhạc "Can't Help Falling in Love"
    this._startFallingInLoveMusicBox();
  }

  _startFallingInLoveMusicBox() {
    // Tần số các nốt chuẩn giọng Rê Trưởng (D Major)
    const N = {
      D3: 146.83, E3: 164.81, Fs3: 185.0, G3: 196.0, A3: 220.0, B3: 246.94,
      Cs4: 277.18, D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
      Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.0,
    };

    // Nhịp 6/8 chậm rãi mơ màng (1 đơn vị móc đơn = 0.37s, 1 ô nhịp = 6 đơn vị)
    const unit = 0.37;

    // Giai điệu: "Wise men say, only fools rush in, But I can't help falling in love with you..."
    // [phách bắt đầu, tần số, độ ngân (đơn vị)]
    const melody = [
      // Bar 1-2: "Wise men say..."
      [0, N.D5, 3.2],
      [3, N.A5, 3.2],
      [6, N.D5, 5.5],

      // Bar 3-5: "...on-ly fools rush in..."
      [16, N.E5, 1.1],
      [17, N.Fs5, 1.1],
      [18, N.G5, 3.2],
      [21, N.Fs5, 3.2],
      [24, N.E5, 5.6],

      // Bar 6-11: "...But I can't help fal-ling in love with you..."
      [34, N.G4, 1.1],
      [35, N.A4, 1.1],
      [36, N.B4, 3.2],
      [39, N.Cs5, 3.2],
      [42, N.D5, 3.2],
      [45, N.E5, 2.1],
      [47, N.G5, 1.1],
      [48, N.Fs5, 3.2],
      [51, N.E5, 3.2],
      [54, N.D5, 8.5],
    ];

    // Hợp âm rải đệm nhẹ phía dưới mỗi ô nhịp (6 đơn vị / ô nhịp)
    const chords = [
      [0, [N.D3, N.A3, N.Fs4]],       // D
      [6, [N.Fs3, N.Cs4, N.A4]],      // F#m
      [12, [N.B3, N.Fs4, N.D4]],      // Bm
      [18, [N.G3, N.D4, N.B4]],       // G
      [24, [N.D3, N.A3, N.Fs4]],      // D
      [30, [N.A3, N.E4, N.Cs5]],      // A
      [36, [N.G3, N.D4, N.B4]],       // G
      [39, [N.A3, N.E4, N.Cs4]],      // A
      [42, [N.B3, N.Fs4, N.D4]],      // Bm
      [45, [N.G3, N.D4, N.B3]],       // G
      [48, [N.D3, N.A3, N.Fs4]],      // D/A
      [51, [N.A3, N.E4, N.Cs4]],      // A7
      [54, [N.D3, N.A3, N.Fs4]],      // D
      [60, [N.D3, N.A3, N.D4]],       // D kết nhẹ
    ];

    const totalUnits = 66;
    const loopDurationSec = totalUnits * unit;

    const schedulePass = () => {
      if (!this.ctx) return;
      const baseTime = this.ctx.currentTime + 0.15;

      // Rải hợp âm nền thật khẽ
      chords.forEach(([step, triad]) => {
        triad.forEach((f, idx) => {
          const t = baseTime + (step + idx * 0.85) * unit;
          this._playMusicBoxNote(f, t, unit * 5.2, 0.048, false);
        });
      });

      // Phát giai điệu chính trong trẻo
      melody.forEach(([step, freq, len]) => {
        const t = baseTime + step * unit;
        this._playMusicBoxNote(freq, t, len * unit * 1.25, 0.135, true);
      });
    };

    // Đợi tiếng chuông mở hộp quà ngân xong (~1.4s) rồi mới cất tiếng nhạc du dương
    window.setTimeout(() => {
      schedulePass();
      this.loopTimer = window.setInterval(schedulePass, loopDurationSec * 1000);
    }, 1350);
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
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.11 : 0.08, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 1.7);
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
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.muted ? 0 : this.masterVolume;
    }
    return this.muted;
  }

  get isMuted() {
    return this.muted;
  }
}
