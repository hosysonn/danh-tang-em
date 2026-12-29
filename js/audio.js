/**
 * Hệ thống âm thanh vũ trụ & nhạc nền lãng mạn:
 * - Mặc định tích hợp bản Piano & Music Box nhẹ nhàng bài "Em Đồng Ý (I Do) - Đức Phúc x 911"
 * - Tự động ưu tiên phát file nhạc thật (./assets/music.mp3) nếu bạn chép file .mp3 vào thư mục assets/
 */
export class CosmicAudio {
  constructor(config) {
    this.masterVolume = config.audio.masterVolume ?? 0.34;
    this.ambientEnabled = config.audio.ambientMusic !== false;
    this.bgmUrl = config.audio.bgmUrl || "";

    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.muted = false;
    this.ambientStarted = false;
    this.loopTimer = null;

    // Kiểm tra nếu người dùng có bỏ sẵn file .mp3 vào ./assets/music.mp3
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

    // Kênh nhạc nền có lọc ấm (Felt Piano) + vang vọng không gian (Soft Delay Reverb)
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 1.0;

    const warmFilter = this.ctx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.value = 2300;

    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.29;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.24;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.28;

    this.musicBus.connect(warmFilter);
    warmFilter.connect(this.masterGain);

    // Vòng lặp tiếng vang nhẹ tạo độ sâu mơ màng
    warmFilter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(this.masterGain);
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
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  /** Phát một nốt Felt Piano pha Music Box êm dịu */
  _playPianoNote(freq, startTime, duration, volume = 0.14, isMelody = true) {
    if (!this.ctx || !this.musicBus) return;

    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = isMelody ? "sine" : "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);

    gain1.gain.setValueAtTime(0.0001, startTime);
    gain1.gain.linearRampToValueAtTime(volume, startTime + 0.032);
    gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(gain1);
    gain1.connect(this.musicBus);
    osc1.start(startTime);
    osc1.stop(startTime + duration + 0.06);

    if (isMelody) {
      // Âm bồi hộp nhạc nhẹ nhàng ở quãng trên
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      gain2.gain.setValueAtTime(0.0001, startTime);
      gain2.gain.linearRampToValueAtTime(volume * 0.13, startTime + 0.018);
      gain2.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + Math.min(0.95, duration * 0.6)
      );

      osc2.connect(gain2);
      gain2.connect(this.musicBus);
      osc2.start(startTime);
      osc2.stop(startTime + duration + 0.06);
    }
  }

  /** Bắt đầu phát nhạc nền sau khi mở hộp quà */
  startAmbient() {
    if (!this.ambientEnabled || this.ambientStarted) return;
    this.init();
    this.ambientStarted = true;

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
          this._startIDoPianoMusicBox();
        });
      return;
    }

    this._startIDoPianoMusicBox();
  }

  /**
   * Bản phối Piano & Music Box dịu dàng bài "Em Đồng Ý (I Do) - Đức Phúc x 911"
   * Tông D Major ấm áp: [D] - [F#m] - [Bm] - [G]
   */
  _startIDoPianoMusicBox() {
    const N = {
      G2: 98.0, B2: 123.47,
      D3: 146.83, E3: 164.81, Fs3: 185.0, G3: 196.0, A3: 220.0, B3: 246.94,
      Cs4: 277.18, D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
      Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.0,
    };

    // 1 đơn vị = 1 móc đơn (~75 BPM ballad chậm rãi, sâu lắng)
    const unit = 0.39;

    // Giai điệu đầy đủ: Intro -> Lời Việt ("Giây phút ấy thật tuyệt vời...") -> Điệp khúc ("I'll be by your side... I Do")
    const melody = [
      // --- Cycle 0 (0..16): Intro guitar/piano đặc trưng của 911 ---
      [1.5, N.E5, 0.6], [2.0, N.Fs5, 1.2], [3.0, N.D5, 1.2],
      [6.0, N.Fs5, 1.1], [7.0, N.Cs5, 1.2],
      [10.0, N.D5, 1.1], [11.0, N.B4, 1.2],
      [13.5, N.D5, 0.8], [14.5, N.E5, 0.8], [15.25, N.D5, 0.9],

      // --- Cycle 1 (16..32): "Giây phút ấy thật tuyệt vời, khoảnh khắc ta có nhau trong đời..." ---
      [16.0, N.D5, 0.6], [16.5, N.Fs5, 1.0], [17.5, N.Fs5, 1.0], [18.5, N.E5, 0.75], [19.25, N.D5, 0.75],
      [20.0, N.Cs5, 1.5], [21.5, N.A4, 0.55], [22.0, N.Fs5, 0.75], [22.75, N.E5, 0.55], [23.25, N.Fs5, 0.75],
      [24.0, N.D5, 1.0], [25.0, N.D5, 0.75], [25.75, N.B4, 1.75],
      // "...Điều anh ước muốn bây giờ ngay đây rồi"
      [27.5, N.B4, 0.55], [28.0, N.D5, 0.55], [28.5, N.E5, 1.0], [29.5, N.E5, 0.75],
      [30.25, N.D5, 0.55], [30.75, N.B4, 0.55], [31.25, N.D5, 0.75],

      // --- Cycle 2 (32..48): "Dù cho trái đất có vỡ đôi, anh vẫn đứng nơi đây thôi..." ---
      [32.0, N.D5, 0.75], [32.75, N.A4, 1.75],
      [34.5, N.B4, 0.55], [35.0, N.D5, 0.55], [35.5, N.Fs5, 0.55],
      [36.0, N.Fs5, 0.75], [36.75, N.Fs5, 0.55], [37.25, N.E5, 0.75], [38.0, N.Cs5, 1.25], [39.25, N.A4, 0.75],
      [40.0, N.E5, 0.75], [40.75, N.Fs5, 0.75], [41.5, N.D5, 0.75], [42.25, N.D5, 0.75], [43.0, N.B4, 1.1],
      // "...Vẫn mãi thôi để con tim anh cất lời..."
      [44.0, N.D5, 0.75], [44.75, N.E5, 0.75], [45.5, N.D5, 0.75],
      [46.25, N.B4, 0.55], [46.75, N.D5, 0.55], [47.25, N.E5, 0.85],

      // --- Cycle 3 (48..64): Điệp khúc "I'll be by your side, 'til the day I die..." ---
      [48.0, N.D5, 1.35],
      [49.5, N.A5, 0.75], [50.25, N.A5, 0.55], [50.75, N.Fs5, 0.65], [51.4, N.A5, 0.65],
      [52.0, N.Fs5, 1.5], [53.5, N.Fs5, 0.65], [54.15, N.Fs5, 0.6], [54.75, N.G5, 0.65], [55.4, N.Fs5, 0.65],
      // "...die, I'll be waiting 'til I hear you say I..."
      [56.0, N.D5, 1.4], [57.4, N.D5, 0.55], [57.9, N.D5, 0.55], [58.4, N.E5, 0.65], [59.0, N.D5, 0.55], [59.5, N.B4, 0.55],
      [60.0, N.D5, 0.55], [60.5, N.E5, 1.0], [61.5, N.D5, 0.75], [62.25, N.B4, 0.9], [63.15, N.E5, 0.85],

      // --- Cycle 4 (64..80): "...Do / Something old, something new, something borrowed, something blue..." ---
      [64.0, N.D5, 1.45],
      [65.5, N.A5, 0.6], [66.1, N.A5, 0.5], [66.6, N.Fs5, 0.65], [67.25, N.A5, 0.45], [67.65, N.A5, 0.4],
      [68.0, N.Fs5, 1.45],
      [69.5, N.Fs5, 0.5], [70.0, N.Fs5, 0.5], [70.5, N.G5, 0.55], [71.0, N.Fs5, 0.45], [71.4, N.E5, 0.35], [71.7, N.Fs5, 0.35],
      // "...blue, I'll be waiting 'til I hear you say I..."
      [72.0, N.D5, 1.4], [73.4, N.D5, 0.55], [73.9, N.D5, 0.55], [74.4, N.E5, 0.65], [75.0, N.D5, 0.55], [75.5, N.B4, 0.55],
      [76.0, N.D5, 0.55], [76.5, N.E5, 1.0], [77.5, N.D5, 0.75], [78.25, N.B4, 0.9], [79.15, N.E5, 0.85],

      // --- Cycle 5 (80..88): "...Do" (Kết êm và nối vòng mượt mà) ---
      [80.0, N.D5, 3.6],
      [84.5, N.A4, 1.0], [85.5, N.B4, 1.0], [86.5, N.D5, 1.4],
    ];

    // Vòng hòa thanh rải mềm mại [D] - [F#m] - [Bm] - [G] xuyên suốt (mỗi hợp âm 4 móc đơn)
    const prog = [
      [N.D3, N.A3, N.D4, N.Fs4],  // D
      [N.Fs3, N.Cs4, N.Fs4, N.A4], // F#m
      [N.B2, N.Fs3, N.B3, N.D4],  // Bm
      [N.G2, N.D3, N.G3, N.B3],   // G
    ];

    const chords = [];
    // 5 chu kỳ đầu (0..80) lặp vòng D - F#m - Bm - G
    for (let cyc = 0; cyc < 5; cyc++) {
      for (let c = 0; c < 4; c++) {
        chords.push([cyc * 16 + c * 4, prog[c]]);
      }
    }
    // Chu kỳ kết (80..88): D -> Asus4
    chords.push([80, [N.D3, N.A3, N.D4, N.Fs4]]);
    chords.push([84, [N.A3, N.D4, N.E4, N.A4]]);

    const totalUnits = 88;
    const loopDurationSec = totalUnits * unit;

    const schedulePass = () => {
      if (!this.ctx) return;
      const baseTime = this.ctx.currentTime + 0.15;

      // Đệm tay trái rải piano 4 nốt dịu nhẹ
      chords.forEach(([step, notes]) => {
        notes.forEach((f, idx) => {
          const t = baseTime + (step + idx * 0.75) * unit;
          this._playPianoNote(f, t, unit * 4.5, 0.042, false);
        });
      });

      // Tay phải ngân giai điệu "Em Đồng Ý (I Do)"
      melody.forEach(([step, freq, len]) => {
        const t = baseTime + step * unit;
        this._playPianoNote(freq, t, Math.max(0.55, len * unit * 1.35), 0.125, true);
      });
    };

    // Chờ tiếng chuông mở hộp quà lắng xuống rồi bắt đầu dạo Intro bài I Do
    window.setTimeout(() => {
      schedulePass();
      this.loopTimer = window.setInterval(schedulePass, loopDurationSec * 1000);
    }, 1300);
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
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.1 : 0.075, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 1.6);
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
