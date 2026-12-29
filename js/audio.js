/**
 * Hệ thống âm thanh & Piano Solo chuẩn bản ký âm 30 ô nhịp:
 * "EM ĐỒNG Ý (I DO) — ĐỨC PHÚC x 911 x KHẮC HƯNG" (Tông C Major, ♩ = 94)
 * - Tự động ưu tiên phát file ./assets/music.mp3 nếu có file nhạc có lời trong thư mục assets/
 */
export class CosmicAudio {
  constructor(config) {
    this.masterVolume = config.audio.masterVolume ?? 0.45;
    this.ambientEnabled = config.audio.ambientMusic !== false;
    this.bgmUrl = config.audio.bgmUrl || "";
    this.bgmStartTime = config.audio.bgmStartTime || 0;

    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.muted = false;
    this.ambientStarted = false;
    this.schedulerTimer = null;

    // Kiểm tra file .mp3 có lời (nếu người dùng chép music.mp3 vào assets/)
    this.bgmAudio = null;
    this.bgmSourceConnected = false;
    this.hasExternalMp3 = false;
    if (this.bgmUrl) {
      fetch(this.bgmUrl, { method: "HEAD", cache: "no-store" })
        .then((res) => {
          if (res.ok) {
            this.hasExternalMp3 = true;
            this.bgmAudio = new Audio(this.bgmUrl);
            this.bgmAudio.loop = true;
            this.bgmAudio.preload = "auto";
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

    // Bus tiếng đàn Grand Piano ấm áp kèm hiệu ứng Pedal vang nhẹ trong không gian
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.95;

    const eqFilter = this.ctx.createBiquadFilter();
    eqFilter.type = "lowpass";
    eqFilter.frequency.value = 2850;

    const delay1 = this.ctx.createDelay(1.0);
    delay1.delayTime.value = 0.24;
    const fb1 = this.ctx.createGain();
    fb1.gain.value = 0.22;
    const wet1 = this.ctx.createGain();
    wet1.gain.value = 0.24;

    this.musicBus.connect(eqFilter);
    eqFilter.connect(this.masterGain);

    eqFilter.connect(delay1);
    delay1.connect(fb1);
    fb1.connect(delay1);
    delay1.connect(wet1);
    wet1.connect(this.masterGain);
  }

  /** Chuông mở hộp quà (Hợp âm Cmaj9 đồng điệu cùng tông C Major với bài I Do) */
  playOpenChime() {
    this.init();
    if (this.muted) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];

    notes.forEach((freq, index) => {
      const start = now + index * 0.08;
      this._strikePianoString(freq, start, 2.2, 0.11, true);
    });
  }

  /**
   * Tổng hợp tiếng búa gõ dây đàn Acoustic Felt Piano chân thực:
   * Kết hợp sóng cơ bản + bồi âm quãng 8 & quãng 12 + lọc âm búa gõ mềm dần theo thời gian
   */
  _strikePianoString(freq, startTime, duration, velocity = 0.14, isRightHand = true) {
    if (!this.ctx || !this.musicBus) return;

    const noteFilter = this.ctx.createBiquadFilter();
    noteFilter.type = "lowpass";
    const peakCutoff = Math.min(5200, freq * (isRightHand ? 5.5 : 3.8));
    const endCutoff = Math.max(320, freq * 1.35);
    noteFilter.frequency.setValueAtTime(peakCutoff, startTime);
    noteFilter.frequency.exponentialRampToValueAtTime(endCutoff, startTime + Math.min(1.4, duration));

    const env = this.ctx.createGain();
    const sustainDur = Math.max(0.45, duration);
    env.gain.setValueAtTime(0.0001, startTime);
    // Tiếng gõ đầu búa đàn nhanh (9ms), ngân sang giai đoạn dây đàn rung ấm
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.009);
    env.gain.exponentialRampToValueAtTime(velocity * 0.52, startTime + 0.16);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + sustainDur);

    noteFilter.connect(env);
    env.connect(this.musicBus);

    // Dây chính (Triangle + Sine tạo âm sắc gỗ ấm của đàn Piano)
    const oscFund = this.ctx.createOscillator();
    oscFund.type = "triangle";
    oscFund.frequency.setValueAtTime(freq, startTime);
    oscFund.connect(noteFilter);

    // Dây đôi lệch nhẹ 2.2 cents + bồi âm quãng 8 tạo độ dày ngân vang như đàn thật
    const oscOct = this.ctx.createOscillator();
    const octGain = this.ctx.createGain();
    oscOct.type = "sine";
    oscOct.frequency.setValueAtTime(freq * 2, startTime);
    oscOct.detune.setValueAtTime(2.2, startTime);
    octGain.gain.setValueAtTime(isRightHand ? 0.24 : 0.16, startTime);
    octGain.gain.exponentialRampToValueAtTime(0.01, startTime + sustainDur * 0.7);
    oscOct.connect(octGain);
    octGain.connect(noteFilter);

    oscFund.start(startTime);
    oscOct.start(startTime);
    oscFund.stop(startTime + sustainDur + 0.05);
    oscOct.stop(startTime + sustainDur + 0.05);
  }

  /** Phát nhạc nền sau khi mở hộp quà */
  startAmbient() {
    if (!this.ambientEnabled || this.ambientStarted) return;
    this.init();
    this.ambientStarted = true;

    if (this.hasExternalMp3 && this.bgmAudio) {
      if (this.bgmStartTime > 0) {
        this.bgmAudio.currentTime = this.bgmStartTime;
      }
      if (!this.bgmSourceConnected) {
        try {
          const mediaSource = this.ctx.createMediaElementSource(this.bgmAudio);
          const fadeGain = this.ctx.createGain();
          const now = this.ctx.currentTime;
          fadeGain.gain.setValueAtTime(0.0001, now);
          fadeGain.gain.linearRampToValueAtTime(1.0, now + 2.2);
          mediaSource.connect(fadeGain);
          fadeGain.connect(this.masterGain);
          this.bgmSourceConnected = true;
        } catch (_) {}
      }
      this.bgmAudio.play().catch(() => {
        this._startIDoExactSheetScore();
      });
      return;
    }

    this._startIDoExactSheetScore();
  }

  /**
   * Bản ký âm chuẩn 100% theo Sheet Piano 30 ô nhịp "EM ĐỒNG Ý (I DO) - Đức Phúc x 911"
   * Nhịp 4/4 (8 móc đơn / ô nhịp), Tông C Major:
   * - Intro (Ô 1-4): Câu móc chuông đặc trưng E5-G5-E5-G5 | E5-B4-E5-G5 | E5-A5-E5-A5 | F5-A5-F5-A5
   * - Verse 911 (Ô 5-12): "My whole world changed from the moment I met you..." (C - Em - Am - F)
   * - Verse Đức Phúc (Ô 13-20): "Giây phút ấy thật tuyệt vời, khoảnh khắc ta có nhau trong đời..."
   * - Điệp khúc (Ô 21-30): "I'll be by your side till the day I die... say I Do" (C - G - Am - F)
   */
  _startIDoExactSheetScore() {
    // Bảng tần số chuẩn 12-TET từ C2 đến C6
    const P = {
      C2: 65.41, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
      C6: 1046.5,
    };

    // Mỗi ô nhịp gồm { lh: [[phách_móc_đơn, nốt, độ_dài]], rh: [[phách_móc_đơn, nốt, độ_dài]] }
    const bars = [
      // === INTRO (Bars 1 - 4) ===
      { // Bar 1 [C]
        lh: [[0, P.C3, 6], [1, P.G3, 5], [2, P.C4, 4], [3, P.D4, 1.5], [4, P.E4, 2.2], [6, P.E4, 2.2]],
        rh: [[0, P.E4, 2.2], [0, P.G4, 2.2], [0, P.E5, 2.4], [2, P.C5, 2.2], [2, P.G5, 2.4], [4, P.C5, 2.2], [4, P.E5, 2.4], [6, P.C5, 2.2], [6, P.G5, 2.4]],
      },
      { // Bar 2 [Em]
        lh: [[0, P.E2, 7], [1, P.B2, 6], [2, P.E3, 5], [3, P.G3, 5]],
        rh: [[0, P.G4, 2.2], [0, P.E5, 2.4], [2, P.G4, 2.2], [2, P.B4, 2.4], [4, P.G4, 2.2], [4, P.E5, 2.4], [6, P.B4, 2.2], [6, P.G5, 2.4]],
      },
      { // Bar 3 [Am]
        lh: [[0, P.A2, 7], [1, P.E3, 6], [2, P.A3, 4], [3, P.B3, 1.5], [4, P.C4, 2.2], [6, P.B3, 2.2]],
        rh: [[0, P.E4, 2.2], [0, P.A4, 2.2], [0, P.C5, 2.2], [0, P.E5, 2.4], [2, P.C5, 2.2], [2, P.A5, 2.4], [4, P.A4, 2.2], [4, P.E5, 2.4], [6, P.C5, 2.2], [6, P.A5, 2.4]],
      },
      { // Bar 4 [F]
        lh: [[0, P.F2, 7], [1, P.C3, 6], [2, P.F3, 4], [3, P.G3, 1.5], [4, P.A3, 2.2], [6, P.A3, 2.2]],
        rh: [[0, P.A4, 2.2], [0, P.F5, 2.4], [2, P.C5, 2.2], [2, P.A5, 2.4], [4, P.A4, 2.2], [4, P.F5, 2.4], [6, P.C5, 2.2], [6, P.A5, 2.4]],
      },

      // === VERSE 1 - 911 (Bars 5 - 12): "My whole world changed..." ===
      { // Bar 5 [C]: "... My whole world"
        lh: [[0, P.C3, 6], [1, P.G3, 4], [2, P.C4, 3], [3, P.G3, 2], [4, P.E4, 2.5], [6, P.C4, 1.5], [7, P.G3, 1.5]],
        rh: [[0, P.G4, 2.2], [0, P.C5, 2.2], [0, P.E5, 2.2], [2, P.C5, 2.2], [4, P.C5, 2.2], [6, P.D5, 2.2]],
      },
      { // Bar 6 [Em]: "changed from the moment I met..."
        lh: [[0, P.E2, 7], [1, P.B2, 6], [2, P.E3, 5], [3, P.G3, 3], [4, P.B3, 4]],
        rh: [[0, P.D5, 2.2], [2, P.E5, 1.2], [3, P.E5, 1.2], [4, P.E5, 1.2], [5, P.D5, 1.2], [6, P.C5, 1.2], [7, P.D5, 2.2]],
      },
      { // Bar 7 [Am]: "...you, And it would"
        lh: [[0, P.A2, 7], [1, P.E3, 6], [2, P.A3, 5], [3, P.C4, 3], [4, P.E4, 4]],
        rh: [[1, P.A4, 4.2], [5, P.A4, 1.2], [6, P.C5, 1.2], [7, P.F5, 1.2]],
      },
      { // Bar 8 [F]: "never be the same..."
        lh: [[0, P.F2, 7], [1, P.C3, 6], [2, P.F3, 5], [3, P.A3, 3], [4, P.C4, 4]],
        rh: [[0, P.E5, 1.2], [1, P.D5, 3.2], [4, P.C5, 2.2], [6, P.A4, 1.2], [7, P.G4, 4.2]],
      },
      { // Bar 9 [C]: "...Felt like I knew"
        lh: [[0, P.C3, 7], [1, P.G3, 6], [2, P.C4, 5], [3, P.E4, 3], [4, P.G4, 4]],
        rh: [[3, P.G4, 1.2], [4, P.C5, 2.2], [6, P.D5, 1.2], [7, P.D5, 1.2]],
      },
      { // Bar 10 [Em]: "that I'd always love..."
        lh: [[0, P.E2, 7], [1, P.B2, 6], [2, P.E3, 5], [3, P.G3, 3], [4, P.B3, 4]],
        rh: [[0, P.D5, 2.2], [2, P.E5, 1.2], [3, P.E5, 1.2], [4, P.E5, 1.2], [5, P.D5, 1.2], [6, P.C5, 1.2], [7, P.D5, 2.2]],
      },
      { // Bar 11 [Am]: "...you, From the"
        lh: [[0, P.A2, 7], [1, P.E3, 6], [2, P.A3, 5], [3, P.C4, 3], [4, P.E4, 4]],
        rh: [[1, P.A4, 4.8], [6, P.C5, 1.2], [7, P.D5, 1.2]],
      },
      { // Bar 12 [F]: "moment I heard your name..."
        lh: [[0, P.F2, 7], [1, P.C3, 6], [2, P.F3, 5], [3, P.A3, 3], [4, P.C4, 4]],
        rh: [[0, P.E5, 1.2], [1, P.D5, 3.2], [4, P.C5, 2.2], [6, P.G5, 1.2], [7, P.G5, 5.2]],
      },

      // === VERSE 1B - ĐỨC PHÚC (Bars 13 - 20): "Giây phút ấy thật tuyệt vời..." ===
      { // Bar 13 [C]: "... Giây phút ấy thật"
        lh: [[0, P.C3, 6], [1, P.G3, 5], [2, P.C4, 4], [3, P.E4, 3], [4, P.E4, 2.2], [6, P.C4, 2.2]],
        rh: [[4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.F5, 1.2], [7, P.E5, 1.2]],
      },
      { // Bar 14 [Em]: "tuyệt vời, khoảnh khắc ta có nhau trong"
        lh: [[0, P.E2, 5], [1, P.B2, 4], [2, P.E3, 3], [3, P.G3, 3], [4, P.G2, 3], [6, P.C3, 2.5]],
        rh: [[0, P.D5, 1.6], [1.5, P.C5, 2.1], [3.5, P.B4, 0.7], [4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.E5, 0.6], [6.5, P.G5, 0.6], [7, P.F5, 1.2]],
      },
      { // Bar 15 [Am]: "đời... Điều anh"
        lh: [[0, P.A2, 6], [1, P.E3, 5], [2, P.A3, 4], [3, P.C4, 3], [4, P.E4, 2.5], [6, P.C4, 2.2]],
        rh: [[0, P.D5, 1.6], [1.5, P.C5, 1.6], [3, P.B4, 1.2], [4, P.A4, 2.2], [6, P.C5, 1.2], [7, P.D5, 1.2]],
      },
      { // Bar 16 [F]: "ước muốn bây giờ ngay đây rồi..."
        lh: [[0, P.F2, 6], [1, P.C3, 5], [2, P.F3, 4], [3, P.A3, 3], [4, P.C4, 2.5], [6, P.A3, 2.2]],
        rh: [[0, P.E5, 0.6], [0.5, P.G5, 0.6], [1, P.F5, 1.2], [2, P.D5, 2.2], [4, P.A4, 2.2], [6, P.C5, 1.2], [7, P.A4, 2.2]],
      },
      { // Bar 17 [C]: "... Dù cho trái đất"
        lh: [[0, P.C3, 6], [1, P.G3, 5], [2, P.C4, 4], [3, P.E4, 3], [4, P.E4, 2.5], [6, P.A2, 2.2]],
        rh: [[1, P.G4, 2.6], [3.5, P.G4, 0.6], [4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.F5, 1.2], [7, P.E5, 1.2]],
      },
      { // Bar 18 [Em]: "có vỡ đôi, anh vẫn đứng nơi"
        lh: [[0, P.E2, 5], [1, P.G2, 4], [2, P.B2, 3], [3, P.E3, 3], [4, P.G2, 3], [6, P.C3, 2.5]],
        rh: [[0, P.D5, 1.6], [1.5, P.C5, 2.6], [4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.F5, 1.2], [7, P.E5, 1.2]],
      },
      { // Bar 19 [Am]: "đây thôi, vẫn mãi thôi để"
        lh: [[0, P.A2, 6], [1, P.E3, 5], [2, P.A3, 4], [3, P.C4, 3], [4, P.E4, 2.5], [6, P.C4, 2.2]],
        rh: [[0, P.E5, 1.6], [1.5, P.C5, 1.6], [3, P.C5, 1.1], [4, P.E5, 1.6], [5.5, P.C5, 1.6], [7, P.E5, 1.2]],
      },
      { // Bar 20 [F]: "con tim anh cất lời..."
        lh: [[0, P.F2, 6], [1, P.C3, 5], [2, P.F3, 4], [3, P.A3, 3], [4, P.C4, 2.5], [6, P.F3, 2.2]],
        rh: [[0, P.F5, 2.2], [2, P.F5, 2.2], [4, P.F5, 2.2], [6, P.G5, 1.2], [7, P.E5, 3.2]],
      },

      // === CHORUS - ĐIỆP KHÚC (Bars 21 - 30): "I'll be by your side..." ===
      { // Bar 21 [C]: "... I'll be by your side"
        lh: [[0, P.C3, 6], [1, P.G3, 4], [2, P.C4, 3], [3, P.G3, 2], [4, P.E4, 2.5], [5, P.G3, 2], [6, P.C3, 2.5]],
        rh: [[2, P.G5, 1.2], [3, P.G5, 1.2], [4, P.G5, 2.2], [6, P.C5, 1.2], [7, P.B4, 3.2]],
      },
      { // Bar 22 [G]: "... till the day I die"
        lh: [[0, P.G2, 6], [1, P.D3, 4], [2, P.G3, 3], [3, P.D3, 2], [4, P.B3, 2.5], [5, P.D3, 2], [6, P.G2, 2.5]],
        rh: [[2, P.G5, 1.2], [3, P.G5, 1.2], [4, P.G5, 2.2], [6, P.B4, 1.2], [7, P.A4, 3.2]],
      },
      { // Bar 23 [Am]: "... I'll be waiting till I"
        lh: [[0, P.A2, 6], [1, P.E3, 5], [2, P.A3, 4], [3, P.C4, 3], [4, P.E4, 2.5], [6, P.C4, 2.2]],
        rh: [[2, P.E5, 1.2], [3, P.E5, 1.2], [4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.D5, 1.2], [7, P.C5, 1.2]],
      },
      { // Bar 24 [F]: "hear you say 'I Do'"
        lh: [[0, P.F2, 6], [1, P.A2, 4], [2, P.C3, 3], [3, P.A2, 2], [4, P.F3, 2.5], [5, P.A2, 2], [6, P.C3, 2.5]],
        rh: [[0, P.F5, 2.2], [2, P.E5, 2.2], [4, P.F5, 2.2], [6, P.E5, 1.2], [7, P.D5, 3.2]],
      },
      { // Bar 25 [C]: "... Something old, something"
        lh: [[0, P.C3, 6], [1, P.G3, 4], [2, P.C4, 3], [3, P.G3, 2], [4, P.E4, 2.5], [5, P.G3, 2], [6, P.C3, 2.5]],
        rh: [[2, P.G5, 1.2], [3, P.G5, 1.2], [4, P.G5, 2.2], [6, P.C5, 1.2], [7, P.C5, 1.2]],
      },
      { // Bar 26 [G]: "new, Something borrowed, something"
        lh: [[0, P.G2, 6], [1, P.D3, 4], [2, P.G3, 3], [3, P.D3, 2], [4, P.B3, 2.5], [5, P.D3, 2], [6, P.G2, 2.5]],
        rh: [[0, P.B4, 2.2], [2, P.G5, 1.2], [3, P.G5, 1.2], [4, P.G5, 2.2], [6, P.C5, 1.2], [7, P.B4, 1.2]],
      },
      { // Bar 27 [Am]: "blue, I'll be waiting till I"
        lh: [[0, P.A2, 6], [1, P.E3, 5], [2, P.A3, 4], [3, P.C4, 3], [4, P.E4, 2.5], [6, P.C4, 2.2]],
        rh: [[0, P.A4, 2.2], [2, P.E5, 1.2], [3, P.E5, 1.2], [4, P.E5, 1.2], [5, P.E5, 1.2], [6, P.D5, 1.2], [7, P.C5, 1.2]],
      },
      { // Bar 28 [F]: "hear you say 'I Do...'"
        lh: [[0, P.F2, 6], [1, P.A2, 4], [2, P.C3, 3], [3, P.A2, 2], [4, P.F3, 2.5], [5, P.A2, 2], [6, P.C3, 2.5]],
        rh: [[0, P.F5, 2.2], [2, P.E5, 2.2], [4, P.F5, 2.2], [6, P.E5, 1.2], [7, P.D5, 3.2]],
      },
      { // Bar 29 [C]: "...Do" & câu lót chuyển đoạn mượt mà
        lh: [[0, P.C3, 6], [1, P.G3, 5], [2, P.B3, 5], [3, P.C4, 5]],
        rh: [[0, P.C5, 4.2], [4, P.E4, 1.2], [5, P.G4, 1.2], [6, P.A4, 1.2], [7, P.B4, 1.2]],
      },
      { // Bar 30 [Cmaj]: Hợp âm rải ngân kết trước khi lặp lại từ Intro
        lh: [[0, P.C2, 8], [0.15, P.C3, 8]],
        rh: [[0.3, P.C5, 7.5], [0.45, P.E5, 7.5], [0.6, P.G5, 7.5], [0.75, P.C6, 7.5]],
      },
    ];

    // ♩ = 94 BPM -> 1 móc đơn = 60 / 94 / 2 = 0.31915s, 1 ô nhịp (8 móc đơn) = 2.5532s
    const eighthSec = 60 / 94 / 2;
    const barDuration = 8 * eighthSec;

    let currentBarIdx = 0;
    let nextBarTime = 0;

    const scheduleLookahead = () => {
      if (!this.ctx) return;
      // Nếu tab từng bị ẩn lâu khiến nextBarTime tụt lại phía sau, kéo về hiện tại mượt mà
      if (nextBarTime < this.ctx.currentTime - 0.5) {
        nextBarTime = this.ctx.currentTime + 0.1;
      }

      while (nextBarTime < this.ctx.currentTime + 1.4) {
        const bar = bars[currentBarIdx];
        const bStart = nextBarTime;

        // Tay trái (đệm Bass & hợp âm rải êm)
        bar.lh.forEach(([step, freq, len]) => {
          this._strikePianoString(freq, bStart + step * eighthSec, len * eighthSec * 1.15, 0.068, false);
        });

        // Tay phải (giai điệu chính & bè)
        bar.rh.forEach(([step, freq, len]) => {
          const isTopMelody = freq >= P.G4;
          const vel = isTopMelody ? 0.145 : 0.082;
          this._strikePianoString(freq, bStart + step * eighthSec, len * eighthSec * 1.2, vel, true);
        });

        nextBarTime += barDuration;
        currentBarIdx = (currentBarIdx + 1) % bars.length;
      }
    };

    window.setTimeout(() => {
      if (!this.ctx) return;
      nextBarTime = this.ctx.currentTime + 0.12;
      scheduleLookahead();
      this.schedulerTimer = window.setInterval(scheduleLookahead, 260);
    }, 1150);
  }

  /** Tiếng chuông hộp nhạc thanh thoát mỗi khi chạm mở một vì sao lời nhắn (Ngũ cung C Major) */
  playNoteChime(index = 0) {
    this.init();
    if (this.muted) return;

    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const f1 = scale[index % scale.length];
    const f2 = scale[(index + 2) % scale.length];

    this._strikePianoString(f1, now, 1.4, 0.095, true);
    this._strikePianoString(f2, now + 0.085, 1.5, 0.075, true);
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
    if (this.bgmAudio && !this.bgmSourceConnected) {
      this.bgmAudio.volume = this.muted ? 0 : this.masterVolume;
    }
    return this.muted;
  }

  get isMuted() {
    return this.muted;
  }
}
