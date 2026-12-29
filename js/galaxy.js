import * as THREE from "three";

/** Tạo texture đốm sáng tròn mềm bằng Canvas (không cần ảnh ngoài) */
export function createGlowTexture(
  inner = "#ffffff",
  mid = "#ffb3dc",
  outer = "rgba(255, 110, 185, 0.18)"
) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, inner);
  grad.addColorStop(0.26, mid);
  grad.addColorStop(0.62, outer);
  grad.addColorStop(1.0, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tạo vân bề mặt hành tinh (vân mây khí quyển lượn sóng pastel mượt mà) */
function createPlanetSurfaceTexture(c1, c2, c3) {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, c1);
  baseGrad.addColorStop(0.32, c2);
  baseGrad.addColorStop(0.52, c3);
  baseGrad.addColorStop(0.74, c2);
  baseGrad.addColorStop(1.0, c1);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Vẽ các dải mây xoáy mềm trên bề mặt hành tinh
  for (let i = 0; i < 22; i++) {
    const y = (i / 22) * h;
    const bandH = 2 + Math.random() * 7;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.16)" : "rgba(90, 20, 80, 0.14)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) {
      const wave = Math.sin((x / w) * Math.PI * 2 + i * 1.3) * 3.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(w, y + bandH);
    ctx.lineTo(0, y + bandH);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tạo texture vành đai hành tinh nhiều vòng đồng tâm tinh xảo */
function createPlanetRingTexture(innerHex, outerHex) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const cx = size / 2;

  const grad = ctx.createRadialGradient(cx, cx, cx * 0.42, cx, cx, cx * 0.98);
  grad.addColorStop(0.0, "rgba(255, 255, 255, 0)");
  grad.addColorStop(0.12, innerHex);
  grad.addColorStop(0.36, "rgba(255, 220, 240, 0.18)");
  grad.addColorStop(0.46, outerHex);
  grad.addColorStop(0.74, innerHex);
  grad.addColorStop(0.86, "rgba(247, 197, 159, 0.25)");
  grad.addColorStop(1.0, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tạo texture vệt đuôi sao băng mảnh mai, dịu mắt */
function createMeteorStreakTexture() {
  const w = 256;
  const h = 48;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.0, "rgba(255, 226, 242, 0.85)");
  hGrad.addColorStop(0.18, "rgba(255, 178, 218, 0.62)");
  hGrad.addColorStop(0.5, "rgba(242, 145, 200, 0.28)");
  hGrad.addColorStop(1.0, "rgba(190, 100, 185, 0.0)");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "destination-in";
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, "rgba(0, 0, 0, 0)");
  vGrad.addColorStop(0.35, "rgba(0, 0, 0, 0.7)");
  vGrad.addColorStop(0.5, "rgba(0, 0, 0, 1)");
  vGrad.addColorStop(0.65, "rgba(0, 0, 0, 0.7)");
  vGrad.addColorStop(1.0, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shader sao lấp lánh kết hợp tia sao chữ thập 4 cánh trên các ngôi sao sáng */
function createStarShaderMaterial(basePointSize = 42.0) {
  return new THREE.ShaderMaterial({
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    transparent: true,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uBaseSize: { value: basePointSize },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aScale;
      attribute float aPhase;
      uniform float uTime;
      uniform float uReveal;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vSparkle;

      void main() {
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.65 + 0.35 * sin(uTime * 2.6 + aPhase);
        vAlpha = twinkle * uReveal;
        vSparkle = step(2.1, aScale);
        float dist = max(1.2, -mvPosition.z);
        gl_PointSize = clamp(aScale * uBaseSize * uPixelRatio / dist, 1.45, 68.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vSparkle;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float core = pow(1.0 - d * 2.0, 2.0);
        // Thêm tia sao 4 cánh lấp lánh cho những ngôi sao lớn nổi bật
        float edgeFade = smoothstep(0.48, 0.1, d);
        float rays = vSparkle * edgeFade * (
          exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.0) +
          exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.0)
        ) * 0.55;

        float glow = clamp(core + rays, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0), glow * 0.55);
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
  });
}

/**
 * Xây dựng trọn bộ vũ trụ siêu dày & hệ hành tinh phong phú:
 * 1. Ngân hà chính 82.000 sao (nhánh xoắn ốc + đĩa sao phủ kín khe tối + 45 cụm sao tinh vân)
 * 2. Tinh vân Anh Đào 220 đám mây nhiều tầng
 * 3. Hành tinh pha lê trung tâm + vành đai kép
 * 4. Hệ 15 Hành Tinh & Vệ Tinh (hành tinh khí quyển vân mây, hành tinh có vành đai nghiêng, mặt trăng) bay quanh khắp tinh vân
 * 5. Bầu trời sao 32.000 sao + 28 quần thể tinh vân & thiên hà xa phủ kín 360 độ
 * 6. Mưa sao băng dịu mắt
 */
export function createGalaxy(config, glowTexture) {
  const group = new THREE.Group();
  const gCfg = config.galaxy;

  // =========================================================================
  // 1. DẢI NGÂN HÀ & CỤM SAO TINH VÂN DÀY ĐẶC (82.000 SAO)
  // =========================================================================
  const count = gCfg.starCount;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);

  const colorInside = new THREE.Color(config.colors.galaxyInside);
  const colorMid = new THREE.Color(config.colors.galaxyMid);
  const colorOutside = new THREE.Color(config.colors.galaxyOutside);
  const colorGold = new THREE.Color(0xffe3ad);
  const colorLavender = new THREE.Color(0xd2a8ff);

  // Tạo sẵn 45 tâm cụm sao sáng (Star Clusters) rải quanh tinh vân để sao tụ dày tự nhiên
  const clusterCenters = [];
  for (let c = 0; c < 45; c++) {
    const cr = 4.5 + Math.random() * (gCfg.radius * 0.95);
    const cBranch = ((c % gCfg.branches) / gCfg.branches) * Math.PI * 2;
    const cAng = cBranch + cr * gCfg.spin * 0.16 + (Math.random() - 0.5) * 0.7;
    clusterCenters.push(
      new THREE.Vector3(
        Math.cos(cAng) * cr,
        (Math.random() - 0.5) * 4.5,
        Math.sin(cAng) * cr
      )
    );
  }

  for (let i = 0; i < count; i++) {
    const mode = i % 10;
    let x, y, z, r;

    if (mode < 5) {
      // 50%: Các nhánh xoắn ốc mềm rộng (chừa khoảng êm dịu ở tâm cho 2 khung ảnh)
      r = Math.pow(Math.random(), 1.12) * (gCfg.radius - 2.0) + 3.8;
      const branchAngle = ((i % gCfg.branches) / gCfg.branches) * Math.PI * 2;
      const spinAngle = r * gCfg.spin * 0.16;
      const spread = gCfg.randomness * (0.42 + r * 0.13);

      const randX = Math.pow(Math.random(), 1.75) * (Math.random() < 0.5 ? 1 : -1) * spread;
      const randY = Math.pow(Math.random(), 2.2) * (Math.random() < 0.5 ? 1 : -1) * spread * 0.52;
      const randZ = Math.pow(Math.random(), 1.75) * (Math.random() < 0.5 ? 1 : -1) * spread;

      x = Math.cos(branchAngle + spinAngle) * r + randX;
      y = randY;
      z = Math.sin(branchAngle + spinAngle) * r + randZ;
    } else if (mode < 8) {
      // 30%: Đĩa sao nền & hào quang tinh vân rộng lấp kín khoảng đen giữa các nhánh
      r = Math.pow(Math.random(), 1.05) * (gCfg.radius * 1.2) + 3.6;
      const theta = Math.random() * Math.PI * 2;
      const heightSpread = (1.6 + r * 0.14) * (Math.random() + Math.random() - 1);
      x = Math.cos(theta) * r;
      y = heightSpread;
      z = Math.sin(theta) * r;
    } else {
      // 20%: Quần tụ dày đặc trong 45 cụm sao tinh vân lấp lánh
      const center = clusterCenters[i % clusterCenters.length];
      const cr = Math.pow(Math.random(), 1.8) * 3.8;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      x = center.x + cr * Math.sin(ph) * Math.cos(th);
      y = center.y + cr * Math.cos(ph) * 0.72;
      z = center.z + cr * Math.sin(ph) * Math.sin(th);
      r = Math.sqrt(x * x + z * z);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const ratio = Math.min(1, Math.max(0, (r - 2.0) / gCfg.radius));
    const mixed = new THREE.Color();
    if (ratio < 0.42) {
      mixed.copy(colorInside).lerp(colorMid, ratio / 0.42);
    } else {
      mixed.copy(colorMid).lerp(colorOutside, (ratio - 0.42) / 0.58);
    }

    const tintPick = Math.random();
    if (tintPick < 0.14) mixed.lerp(colorGold, 0.65);
    else if (tintPick < 0.24) mixed.lerp(colorLavender, 0.55);

    // Giảm độ chói các ngôi sao gần tâm ngân hà để nhìn rõ 2 bức ảnh trung tâm
    const centerDim = THREE.MathUtils.smoothstep(r, 2.8, 8.5) * 0.58 + 0.42;
    colors[i * 3] = mixed.r * centerDim;
    colors[i * 3 + 1] = mixed.g * centerDim;
    colors[i * 3 + 2] = mixed.b * centerDim;

    scales[i] =
      (Math.random() < 0.09 ? 2.2 + Math.random() * 1.8 : 0.72 + Math.random() * 1.55) *
      (0.6 + 0.4 * centerDim);
    phases[i] = Math.random() * Math.PI * 2;
  }

  const spiralGeo = new THREE.BufferGeometry();
  spiralGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  spiralGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  spiralGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  spiralGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

  const spiralMat = createStarShaderMaterial(42.0);
  const spiralPoints = new THREE.Points(spiralGeo, spiralMat);
  group.add(spiralPoints);

  // =========================================================================
  // 2. TINH VÂN ANH ĐÀO NHIỀU TẦNG (220 ĐÁM MÂY MỀM)
  // =========================================================================
  const nebulaTex = createGlowTexture(
    "rgba(255, 195, 232, 0.42)",
    "rgba(255, 95, 178, 0.18)",
    "rgba(145, 60, 195, 0.06)"
  );
  const nebulaGroup = new THREE.Group();
  const nebulaPalette = [0xff7ec4, 0xffb5e0, 0x9e47d4, 0xf7b9a1, 0xd86bff];
  const sharedNebulaMats = nebulaPalette.map(
    (col) =>
      new THREE.SpriteMaterial({
        map: nebulaTex,
        color: col,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
  );

  for (let i = 0; i < gCfg.nebulaClouds; i++) {
    const r = 4.6 + Math.random() * (gCfg.radius * 1.02);
    const angle =
      i % 3 === 0
        ? Math.random() * Math.PI * 2
        : ((i % gCfg.branches) / gCfg.branches) * Math.PI * 2 +
          r * gCfg.spin * 0.16 +
          (Math.random() - 0.5) * 1.0;
    const sprite = new THREE.Sprite(sharedNebulaMats[i % sharedNebulaMats.length]);
    const size = 5.0 + Math.random() * 8.2;
    sprite.scale.set(size, size, 1);
    sprite.position.set(
      Math.cos(angle) * r,
      (Math.random() - 0.5) * 5.2,
      Math.sin(angle) * r
    );
    nebulaGroup.add(sprite);
  }
  group.add(nebulaGroup);

  // =========================================================================
  // 3. VÒNG THIÊN CẦU VÀNG HỒNG & VÀNH ĐAI PHA LÊ ÔM LẤY 2 KHUNG ẢNH TRUNG TÂM
  // (Đã hạ hẳn độ sáng khối cầu trung tâm để không còn chói mắt)
  // =========================================================================
  const planetGroup = new THREE.Group();
  group.add(planetGroup);

  // Lõi tinh thạch hồng nhỏ dịu nằm giữa 2 bức ảnh (không còn quả cầu trắng lớn gây lóa)
  const planetMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb8dc,
    emissive: 0x6e1b47,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const planetMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    planetMat
  );
  planetGroup.add(planetMesh);

  // Hai vòng thiên cầu Astrolabe mảnh ánh vàng hồng xoay nhẹ ôm lấy 2 bức ảnh
  const astroMat = new THREE.MeshBasicMaterial({
    color: 0xf6c4b2,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crystalWire = new THREE.Group();
  const astroRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.014, 12, 110), astroMat);
  astroRing1.rotation.x = 0.55;
  const astroRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.011, 12, 110), astroMat);
  astroRing2.rotation.x = -0.48;
  astroRing2.rotation.y = 0.65;
  crystalWire.add(astroRing1, astroRing2);
  planetGroup.add(crystalWire);

  // Quầng sáng nền cực dịu ở tâm (opacity chỉ 0.14, hết hẳn chói lóa)
  const auraSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xff9fd0,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraSprite.scale.set(5.4, 5.4, 1);
  planetGroup.add(auraSprite);

  const ringCount = 4200;
  const ringPos = new Float32Array(ringCount * 3);
  const ringCol = new Float32Array(ringCount * 3);
  const rInner = new THREE.Color(config.colors.ringInner);
  const rOuter = new THREE.Color(config.colors.ringOuter);

  for (let i = 0; i < ringCount; i++) {
    const t = Math.random();
    const radius = 3.55 + t * 2.55;
    const angle = Math.random() * Math.PI * 2;
    ringPos[i * 3] = Math.cos(angle) * radius;
    ringPos[i * 3 + 1] = (Math.random() - 0.5) * 0.12;
    ringPos[i * 3 + 2] = Math.sin(angle) * radius;

    const c = rInner.clone().lerp(rOuter, t);
    ringCol[i * 3] = c.r;
    ringCol[i * 3 + 1] = c.g;
    ringCol[i * 3 + 2] = c.b;
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute("position", new THREE.BufferAttribute(ringPos, 3));
  ringGeo.setAttribute("color", new THREE.BufferAttribute(ringCol, 3));

  const ringPoints = new THREE.Points(
    ringGeo,
    new THREE.PointsMaterial({
      size: 0.1,
      map: glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ringPoints.rotation.x = 0.42;
  ringPoints.rotation.z = 0.18;
  planetGroup.add(ringPoints);

  // =========================================================================
  // 4. HỆ 15 HÀNH TINH & VỆ TINH ĐA DẠNG BAY QUANH KHẮP TINH VÂN
  // =========================================================================
  const orbitingPlanetsGroup = new THREE.Group();
  group.add(orbitingPlanetsGroup);

  const planetArchetypes = [
    { c1: "#ffe8f5", c2: "#ff88c2", c3: "#c95bb8", emissive: 0x5c163d, aura: 0xffaad8, ring: ["rgba(255,215,238,0.72)", "rgba(247,195,155,0.55)"] },
    { c1: "#fff3de", c2: "#f7b29c", c3: "#d96b98", emissive: 0x59231e, aura: 0xffcfb3, ring: ["rgba(255,232,195,0.68)", "rgba(255,168,208,0.48)"] },
    { c1: "#f3e6ff", c2: "#b97aff", c3: "#6b3fa8", emissive: 0x2f155e, aura: 0xd5adff, ring: null },
    { c1: "#e6f4ff", c2: "#b8c4ff", c3: "#e88cd8", emissive: 0x262866, aura: 0xc9d6ff, ring: ["rgba(220,235,255,0.65)", "rgba(240,175,230,0.48)"] },
    { c1: "#ffe0ec", c2: "#ff6ea8", c3: "#f5b895", emissive: 0x611838, aura: 0xff9ec9, ring: null },
  ];

  const planetTextures = planetArchetypes.map((p) => ({
    ...p,
    surface: createPlanetSurfaceTexture(p.c1, p.c2, p.c3),
    ringTex: p.ring ? createPlanetRingTexture(p.ring[0], p.ring[1]) : null,
  }));

  const orbitingBodies = [];
  const totalPlanets = gCfg.planetCount || 15;

  for (let i = 0; i < totalPlanets; i++) {
    const arch = planetTextures[i % planetTextures.length];
    const orbitPivot = new THREE.Group();

    // Phân bố quỹ đạo từ gần tâm (6.2) ra tới rìa ngoài tinh vân (39) và ở nhiều độ cao 3D khác nhau
    const orbitRadius = 6.2 + (i / (totalPlanets - 1)) * 32.5 + (Math.random() - 0.5) * 1.6;
    const startAngle = i * 2.39996 + (Math.random() - 0.5) * 0.4; // Góc vàng giúp phân tán đều 360 độ
    const tiltX = (Math.random() - 0.5) * 0.52;
    const tiltZ = (Math.random() - 0.5) * 0.52;
    orbitPivot.rotation.set(tiltX, startAngle, tiltZ);

    // Kích thước hành tinh đa dạng: hành tinh ngọc nhỏ, hành tinh khí trung bình & hành tinh khổng lồ có vành đai
    const hasRing = arch.ringTex !== null && (i % 2 === 0 || i % 5 === 3);
    const radius = hasRing
      ? 0.52 + (i % 3) * 0.24
      : 0.34 + (i % 4) * 0.17;

    const bodyHolder = new THREE.Group();
    const yOffset = (Math.random() - 0.5) * (2.5 + orbitRadius * 0.14);
    bodyHolder.position.set(orbitRadius, yOffset, 0);
    orbitPivot.add(bodyHolder);

    const pMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 32),
      new THREE.MeshPhysicalMaterial({
        map: arch.surface,
        color: 0xffffff,
        emissive: arch.emissive,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.1,
        clearcoat: 0.8,
      })
    );
    bodyHolder.add(pMesh);

    // Quầng khí quyển phát sáng mềm bao quanh từng hành tinh
    const pAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: arch.aura,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pAura.scale.set(radius * 4.2, radius * 4.2, 1);
    bodyHolder.add(pAura);

    // Thêm vành đai nghiêng lấp lánh cho các hành tinh lớn
    if (hasRing) {
      const rGeo = new THREE.PlaneGeometry(radius * 4.6, radius * 4.6);
      const rMat = new THREE.MeshBasicMaterial({
        map: arch.ringTex,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = Math.PI / 2 - 0.38 + (i % 3) * 0.15;
      rMesh.rotation.y = (i % 4) * 0.3;
      bodyHolder.add(rMesh);
    }

    // Một số hành tinh có mặt trăng pha lê nhỏ quay quanh riêng
    let moonPivot = null;
    if (i % 2 === 1) {
      moonPivot = new THREE.Group();
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.24, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff0f8 })
      );
      moonMesh.position.set(radius * 2.3, radius * 0.3, 0);
      moonPivot.add(moonMesh);
      bodyHolder.add(moonPivot);
    }

    orbitingPlanetsGroup.add(orbitPivot);
    orbitingBodies.push({
      orbitPivot,
      pMesh,
      moonPivot,
      orbitSpeed: (0.09 + Math.random() * 0.08) / Math.pow(orbitRadius * 0.15, 0.65) * (i % 4 === 0 ? -1 : 1),
      selfSpeed: 0.35 + Math.random() * 0.45,
      moonSpeed: 1.1 + Math.random() * 0.9,
    });
  }

  // =========================================================================
  // 5. BẦU TRỜI SAO ĐÊM DÀY ĐẶC (32.000 SAO) & 28 QUẦN THỂ TINH VÂN XA 360°
  // =========================================================================
  const bgCount = gCfg.bgStarCount;
  const bgPos = new Float32Array(bgCount * 3);
  const bgCol = new Float32Array(bgCount * 3);
  const bgScale = new Float32Array(bgCount);
  const bgPhase = new Float32Array(bgCount);

  const skyStarPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffd6ec),
    new THREE.Color(0xffe6b3),
    new THREE.Color(0xdcb8ff),
    new THREE.Color(0xffa8d8),
  ];

  for (let i = 0; i < bgCount; i++) {
    const r = 50 + Math.random() * 92;
    const theta = Math.random() * Math.PI * 2;
    let phi;

    if (i < bgCount * 0.4) {
      const bandOffset = (Math.random() + Math.random() - 1) * 0.44;
      phi = Math.PI * 0.5 + Math.sin(theta) * 0.58 + bandOffset;
    } else {
      phi = Math.acos(2 * Math.random() - 1);
    }

    bgPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    bgPos[i * 3 + 1] = r * Math.cos(phi);
    bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = skyStarPalette[i % skyStarPalette.length];
    bgCol[i * 3] = c.r;
    bgCol[i * 3 + 1] = c.g;
    bgCol[i * 3 + 2] = c.b;

    bgScale[i] = Math.random() < 0.14 ? 3.4 + Math.random() * 3.2 : 1.15 + Math.random() * 2.2;
    bgPhase[i] = Math.random() * Math.PI * 2;
  }

  const bgGeo = new THREE.BufferGeometry();
  bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
  bgGeo.setAttribute("aColor", new THREE.BufferAttribute(bgCol, 3));
  bgGeo.setAttribute("aScale", new THREE.BufferAttribute(bgScale, 1));
  bgGeo.setAttribute("aPhase", new THREE.BufferAttribute(bgPhase, 1));

  const bgMat = createStarShaderMaterial(54.0);
  const bgStars = new THREE.Points(bgGeo, bgMat);
  group.add(bgStars);

  // 28 Quần thể Tinh vân & Thiên hà xoắn ốc ở xa phủ kín trên, xung quanh và phía dưới
  const distantGroup = new THREE.Group();
  group.add(distantGroup);

  const distantCloudTex = createGlowTexture(
    "rgba(255, 215, 242, 0.55)",
    "rgba(235, 105, 195, 0.25)",
    "rgba(115, 55, 190, 0.08)"
  );

  const regionThemes = [
    { core: 0xffe6f5, mid: 0xff62b0, outer: 0x8b2fc9 },
    { core: 0xfff0d6, mid: 0xf7a0bd, outer: 0x9c4dcc },
    { core: 0xf2e6ff, mid: 0xc56bff, outer: 0x5c34a8 },
    { core: 0xffe3f0, mid: 0xff7eb6, outer: 0x6a4bc4 },
  ];

  const distantSpriteMats = [];
  const distantStarPositions = [];
  const distantStarColors = [];
  const distantStarScales = [];
  const distantStarPhases = [];

  const totalRegions = gCfg.distantNebulaCount || 28;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let rIdx = 0; rIdx < totalRegions; rIdx++) {
    const theme = regionThemes[rIdx % regionThemes.length];
    const yNorm = 0.88 - (rIdx / Math.max(1, totalRegions - 1)) * 1.76;
    const radiusAtY = Math.sqrt(Math.max(0.05, 1 - yNorm * yNorm));
    const az = rIdx * goldenAngle + (Math.random() - 0.5) * 0.22;
    const dist = 55 + (rIdx % 3) * 13 + Math.random() * 8;

    const center = new THREE.Vector3(
      Math.cos(az) * radiusAtY * dist,
      yNorm * dist,
      Math.sin(az) * radiusAtY * dist
    );

    const isMiniGalaxy = rIdx % 3 === 1;

    const cloudMatMid = new THREE.SpriteMaterial({
      map: distantCloudTex,
      color: theme.mid,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const cloudMatOuter = new THREE.SpriteMaterial({
      map: distantCloudTex,
      color: theme.outer,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    distantSpriteMats.push(
      { mat: cloudMatMid, target: isMiniGalaxy ? 0.42 : 0.36 },
      { mat: cloudMatOuter, target: 0.32 }
    );

    if (isMiniGalaxy) {
      const coreSprite = new THREE.Sprite(cloudMatMid);
      coreSprite.position.copy(center);
      coreSprite.scale.set(14, 9, 1);
      distantGroup.add(coreSprite);

      const haloSprite = new THREE.Sprite(cloudMatOuter);
      haloSprite.position.copy(center);
      haloSprite.scale.set(24, 16, 1);
      distantGroup.add(haloSprite);

      const tiltQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.65 + rIdx * 0.35, az, 0.45 - (rIdx % 3) * 0.35)
      );
      const cCore = new THREE.Color(theme.core);
      const cMid = new THREE.Color(theme.mid);
      const cOut = new THREE.Color(theme.outer);
      const miniRadius = 8.5 + (rIdx % 3) * 2.5;

      for (let s = 0; s < 1300; s++) {
        const sr = Math.pow(Math.random(), 1.4) * miniRadius;
        const arm = ((s % 3) / 3) * Math.PI * 2 + sr * 0.42;
        const local = new THREE.Vector3(
          Math.cos(arm) * sr + (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 0.7,
          Math.sin(arm) * sr + (Math.random() - 0.5) * 1.4
        )
          .applyQuaternion(tiltQuat)
          .add(center);

        distantStarPositions.push(local.x, local.y, local.z);
        const col = cCore
          .clone()
          .lerp(cMid, Math.min(1, sr / (miniRadius * 0.5)))
          .lerp(cOut, Math.max(0, (sr - miniRadius * 0.5) / (miniRadius * 0.5)));
        distantStarColors.push(col.r, col.g, col.b);
        distantStarScales.push(1.3 + Math.random() * 2.3);
        distantStarPhases.push(Math.random() * Math.PI * 2);
      }
    } else {
      const axis = new THREE.Vector3(
        Math.random() - 0.5,
        (Math.random() - 0.5) * 0.6,
        Math.random() - 0.5
      ).normalize();

      for (let c = 0; c < 11; c++) {
        const along = (c / 10 - 0.5) * 18;
        const sp = new THREE.Sprite(c % 2 === 0 ? cloudMatMid : cloudMatOuter);
        sp.position
          .copy(center)
          .addScaledVector(axis, along)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 6
            )
          );
        const sz = 11 + Math.random() * 14;
        sp.scale.set(sz, sz * (0.75 + Math.random() * 0.4), 1);
        distantGroup.add(sp);
      }

      const cCore = new THREE.Color(theme.core);
      const cMid = new THREE.Color(theme.mid);
      for (let s = 0; s < 850; s++) {
        const along = (Math.random() - 0.5) * 20;
        const pos = center
          .clone()
          .addScaledVector(axis, along)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 8.5,
              (Math.random() - 0.5) * 6.5,
              (Math.random() - 0.5) * 8.5
            )
          );
        distantStarPositions.push(pos.x, pos.y, pos.z);
        const col = cCore.clone().lerp(cMid, Math.random() * 0.85);
        distantStarColors.push(col.r, col.g, col.b);
        distantStarScales.push(1.25 + Math.random() * 2.6);
        distantStarPhases.push(Math.random() * Math.PI * 2);
      }
    }
  }

  const distantStarsGeo = new THREE.BufferGeometry();
  distantStarsGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(distantStarPositions, 3)
  );
  distantStarsGeo.setAttribute(
    "aColor",
    new THREE.Float32BufferAttribute(distantStarColors, 3)
  );
  distantStarsGeo.setAttribute(
    "aScale",
    new THREE.Float32BufferAttribute(distantStarScales, 1)
  );
  distantStarsGeo.setAttribute(
    "aPhase",
    new THREE.Float32BufferAttribute(distantStarPhases, 1)
  );

  const distantStarsMat = createStarShaderMaterial(52.0);
  const distantStarsPoints = new THREE.Points(distantStarsGeo, distantStarsMat);
  distantGroup.add(distantStarsPoints);

  // =========================================================================
  // 6. MƯA SAO BĂNG DỊU MẮT Ở TẦNG TRỜI XA
  // =========================================================================
  const meteors = [];
  const meteorGroup = new THREE.Group();
  group.add(meteorGroup);

  const streakTexture = createMeteorStreakTexture();

  function spawnMeteor(m, initialStagger = false) {
    const az = Math.random() * Math.PI * 2;
    const dist = 42 + Math.random() * 34;
    const yStart = -14 + Math.random() * 44;
    m.pos.set(Math.cos(az) * dist, yStart, Math.sin(az) * dist);

    const tangentX = -Math.sin(az) * (Math.random() < 0.5 ? 1 : -1);
    const tangentZ = Math.cos(az) * (Math.random() < 0.5 ? 1 : -1);
    const dirY = -0.32 - Math.random() * 0.35;

    m.speed = 16 + Math.random() * 11;
    m.dir.set(tangentX, dirY, tangentZ).normalize();
    m.vel.copy(m.dir).multiplyScalar(m.speed);

    m.tailLength = 4.8 + Math.random() * 4.0;
    m.halfWidth = 0.08 + Math.random() * 0.06;
    m.life = 0;
    m.maxLife = 1.3 + Math.random() * 1.1;
    m.delay = initialStagger ? Math.random() * 3.5 : 0.6 + Math.random() * 2.8;
  }

  for (let i = 0; i < gCfg.meteorCount; i++) {
    const quadGeo = new THREE.BufferGeometry();
    const quadPos = new Float32Array(12);
    const quadUV = new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]);
    quadGeo.setAttribute("position", new THREE.BufferAttribute(quadPos, 3));
    quadGeo.setAttribute("uv", new THREE.BufferAttribute(quadUV, 2));
    quadGeo.setIndex([0, 1, 2, 2, 1, 3]);

    const streakMat = new THREE.MeshBasicMaterial({
      map: streakTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const streakMesh = new THREE.Mesh(quadGeo, streakMat);
    streakMesh.frustumCulled = false;
    meteorGroup.add(streakMesh);

    const headMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffcce6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const headSprite = new THREE.Sprite(headMat);
    const headSize = 0.42 + Math.random() * 0.22;
    headSprite.scale.set(headSize, headSize, 1);
    meteorGroup.add(headSprite);

    const m = {
      streakMesh,
      streakMat,
      headSprite,
      headMat,
      pos: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      speed: 20,
      tailLength: 6,
      halfWidth: 0.1,
      life: 0,
      maxLife: 1.6,
      delay: 0,
    };
    spawnMeteor(m, true);
    meteors.push(m);
  }

  const _tail = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _side = new THREE.Vector3();

  let revealProgress = 0;
  group.scale.setScalar(0.01);
  group.visible = false;

  function setReveal(value) {
    revealProgress = THREE.MathUtils.clamp(value, 0, 1);
    group.visible = revealProgress > 0.001;

    const ease = 1 - Math.pow(1 - revealProgress, 3);
    group.scale.setScalar(0.05 + ease * 0.95);

    spiralMat.uniforms.uReveal.value = ease;
    bgMat.uniforms.uReveal.value = ease;
    distantStarsMat.uniforms.uReveal.value = ease;

    sharedNebulaMats.forEach((m) => {
      m.opacity = 0.21 * ease;
    });
    distantSpriteMats.forEach((item) => {
      item.mat.opacity = item.target * ease;
    });
  }

  function update(dt, elapsed, cameraPosition) {
    if (!group.visible) return;

    spiralMat.uniforms.uTime.value = elapsed;
    bgMat.uniforms.uTime.value = elapsed;
    distantStarsMat.uniforms.uTime.value = elapsed;

    spiralPoints.rotation.y += dt * 0.042;
    nebulaGroup.rotation.y += dt * 0.028;

    planetMesh.rotation.y += dt * 0.18;
    crystalWire.rotation.y -= dt * 0.09;
    crystalWire.rotation.x += dt * 0.04;
    ringPoints.rotation.y += dt * 0.12;

    // Cập nhật chuyển động quỹ đạo & tự quay của hệ 15 hành tinh quanh tinh vân
    orbitingBodies.forEach((b) => {
      b.orbitPivot.rotation.y += dt * b.orbitSpeed;
      b.pMesh.rotation.y += dt * b.selfSpeed;
      if (b.moonPivot) {
        b.moonPivot.rotation.y += dt * b.moonSpeed;
      }
    });

    bgStars.rotation.y += dt * 0.005;
    distantGroup.rotation.y += dt * 0.006;

    const camPos = cameraPosition || _toCam.set(0, 8, 20);
    meteors.forEach((m) => {
      if (m.delay > 0) {
        m.delay -= dt;
        m.streakMat.opacity = 0;
        m.headMat.opacity = 0;
        return;
      }

      m.life += dt;
      if (m.life >= m.maxLife) {
        spawnMeteor(m, false);
        return;
      }

      m.pos.addScaledVector(m.vel, dt);
      m.headSprite.position.copy(m.pos);

      const progress = m.life / m.maxLife;
      const curLength = m.tailLength * Math.min(1, progress * 3.2);
      _tail.copy(m.pos).addScaledVector(m.dir, -curLength);

      _toCam.subVectors(camPos, m.pos).normalize();
      _side.crossVectors(m.dir, _toCam);
      if (_side.lengthSq() < 0.0001) _side.set(0, 1, 0);
      else _side.normalize();
      _side.multiplyScalar(m.halfWidth);

      const arr = m.streakMesh.geometry.attributes.position.array;
      arr[0] = m.pos.x + _side.x;
      arr[1] = m.pos.y + _side.y;
      arr[2] = m.pos.z + _side.z;
      arr[3] = m.pos.x - _side.x;
      arr[4] = m.pos.y - _side.y;
      arr[5] = m.pos.z - _side.z;
      arr[6] = _tail.x + _side.x * 0.08;
      arr[7] = _tail.y + _side.y * 0.08;
      arr[8] = _tail.z + _side.z * 0.08;
      arr[9] = _tail.x - _side.x * 0.08;
      arr[10] = _tail.y - _side.y * 0.08;
      arr[11] = _tail.z - _side.z * 0.08;
      m.streakMesh.geometry.attributes.position.needsUpdate = true;

      const fade = Math.sin(progress * Math.PI);
      m.streakMat.opacity = fade * 0.44 * revealProgress;
      m.headMat.opacity = fade * 0.52 * revealProgress;
    });
  }

  return { group, setReveal, update };
}
