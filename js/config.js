export const CONFIG = {
  // 1. Tùy chỉnh nội dung chữ hiển thị chính (để chuỗi rỗng "" nếu muốn ẩn dòng đó)
  text: {
    introRecipient: "Dành riêng cho em ✨",
    introHint: "Chạm vào hộp quà để mở...",
    subtitle: "",
    title: "Cả Vũ Trụ Màu Hồng Này Là Của Em",
    message:
      "Chúc những ngày sắp tới của em luôn dịu dàng,\nrực rỡ và lấp lánh như dải ngân hà này nhé.",
    starDiscoveryHint: "Chạm vào ảnh ở trung tâm hoặc các vì sao có vòng sáng để xem lời nhắn",
  },

  // 2. Hai bức ảnh kỷ niệm bay đôi ở trái tim tinh vân (nhấn vào ảnh để phóng to)
  centerPhotos: [
    {
      src: "./assets/photos/photo1.jpg",
      caption: "Cô gái dễ thương của anh ✨",
    },
    {
      src: "./assets/photos/photo2.jpg",
      caption: "Hoa anh tặng & quà em tặng 🌸",
    },
  ],

  // 3. Danh sách 16 lời nhắn ngắn gọn, tự nhiên, không sến ẩn sau các vì sao
  // (Bạn có thể thêm, bớt hoặc sửa nội dung tùy ý)
  loveNotes: [
    "I love you 3000 ❤️",
    "Anh biết mình hơi nhạt, chẳng giỏi pha trò, nhưng yêu em là thật 100%.",
    "Xin lỗi em vì những lần anh vô tâm làm em không vui nhé.",
    "Cảm ơn em vì vẫn luôn kiên nhẫn với một đứa nhiều thiếu sót như anh.",
    "Có em ở cạnh tự nhiên thấy bình yên lắm.",
    "Anh hơi khô khan, không giỏi nói lời hoa mỹ, nhưng trong lòng lúc nào cũng có em.",
    "Mỗi lúc mệt mỏi, chỉ cần nghĩ tới em là thấy đỡ hẳn.",
    "Hay làm em buồn với dỗi vậy thôi, chứ thật tâm anh thương em nhiều lắm.",
    "Chúc cô gái của anh ngày nào cũng vui vẻ và cười thật nhiều nhé.",
    "Dù bận mấy thì em vẫn luôn là ưu tiên số 1 của anh.",
    "Tương lai không ai biết trước, nhưng vẫn hy vọng thời gian tới sẽ có nhiều điều tốt đẹp hơn.",
    "Anh chưa hoàn hảo đâu, nhưng anh sẽ luôn cố gắng tốt hơn vì em.",
    "Đừng giận anh lâu nhé, anh biết lỗi rồi mà.",
    "Cảm ơn em đã đến bên anh nha ✨",
    "Thương em nhất trên đời.",
    "Yêu em rất nhiều!",
  ],

  // 3. Bảng màu chủ đạo (Hex)
  colors: {
    background: 0x07030c,      // Nền vũ trụ tím đêm sâu
    boxBase: 0xffb3d6,         // Thân hộp quà hồng pastel
    boxLid: 0xffc7e2,          // Nắp hộp quà hồng sáng hơn nhẹ
    ribbon: 0xebb0a0,          // Ruy băng & nơ vàng hồng (Rose Gold)
    innerGlow: 0xffd1eb,       // Ánh sáng phát ra từ trong hộp

    galaxyInside: 0xfff0f8,    // Tâm dải ngân hà (trắng hồng rực rỡ)
    galaxyMid: 0xff66b2,       // Giữa nhánh xoắn ốc (hồng anh đào)
    galaxyOutside: 0x8a3ab9,   // Rìa ngoài (tím lavender vũ trụ)

    planetCore: 0xff9bd2,      // Hành tinh pha lê trung tâm
    planetAura: 0xffc6e8,      // Quầng khí quyển hành tinh
    ringInner: 0xffd4eb,       // Vành đai pha lê trong
    ringOuter: 0xf7c59f,       // Vành đai ánh vàng hồng ngoài
  },

  // 4. Thông số vũ trụ (mật độ siêu dày >120.000 sao & hệ hành tinh đa dạng)
  galaxy: {
    starCount: 82000,          // 82.000 sao phủ kín nhánh xoắn ốc, đĩa bụi & cụm sao tinh vân
    branches: 6,               // Số nhánh xoắn ốc
    radius: 36,                // Bán kính ngân hà chính mở rộng nối liền tinh vân
    spin: 1.38,                // Độ xoắn của các nhánh
    randomness: 0.78,          // Độ tản dày mượt lấp kín khe tối giữa các nhánh
    bgStarCount: 32000,        // 32.000 sao bầu trời đêm sâu & dải Ngân Hà
    nebulaClouds: 220,         // Đám mây tinh vân anh đào dày nhiều tầng
    planetCount: 15,           // 15 hành tinh lớn nhỏ, hành tinh có vành đai & mặt trăng bay quanh tinh vân
    distantNebulaCount: 28,    // 28 quần thể tinh vân & thiên hà xa phủ kín 360 độ (trên, ngang, dưới)
    meteorCount: 15,           // Mưa sao băng dịu mắt ở tầng trời xa
  },

  // 5. Hiệu ứng phát sáng (đã giảm chói vùng tâm để tôn 2 khung ảnh kỷ niệm)
  bloom: {
    strength: 0.6,
    radius: 0.5,
    threshold: 0.24,
  },

  // 6. Âm thanh & Nhạc nền
  // Bỏ file nhạc có lời đặt tên "music.mp3" vào thư mục assets/ để phát bản hát thật!
  audio: {
    masterVolume: 0.45,
    ambientMusic: true,
    bgmUrl: "./assets/music.mp3",
    bgmStartTime: 0, // Số giây bắt đầu phát (tăng lên ví dụ 12 nếu file nhạc dạo đầu quá dài)
  },
};
