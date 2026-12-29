import * as THREE from "three";

/**
 * Tạo texture vòng hào quang mỏng + tia sao 4 cánh tinh tế
 * Giúp đối phương dễ dàng nhận ra các điểm sao chứa lời nhắn ẩn trên tinh vân
 */
function createBeaconRingTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const c = size / 2;

  // Hào quang mềm ở tâm
  const coreGrad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.55);
  coreGrad.addColorStop(0.0, "rgba(255, 255, 255, 0.95)");
  coreGrad.addColorStop(0.28, "rgba(255, 224, 195, 0.45)");
  coreGrad.addColorStop(1.0, "rgba(255, 160, 215, 0)");
  ctx.fillStyle = coreGrad;
  ctx.fillRect(0, 0, size, size);

  // Vòng nhẫn mảnh phát sáng bên ngoài gợi ý chạm vào
  ctx.beginPath();
  ctx.arc(c, c, c * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 232, 205, 0.78)";
  ctx.lineWidth = 3.2;
  ctx.shadowColor = "rgba(255, 185, 225, 0.9)";
  ctx.shadowBlur = 12;
  ctx.stroke();

  // Vòng phụ mờ bên ngoài
  ctx.beginPath();
  ctx.arc(c, c, c * 0.88, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 185, 225, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tia sao kim cương 4 hướng mảnh
  ctx.shadowBlur = 0;
  const drawRay = (rx, ry) => {
    const g = ctx.createRadialGradient(c, c, 0, c, c, c * 0.68);
    g.addColorStop(0, "rgba(255, 255, 255, 0.9)");
    g.addColorStop(1, "rgba(255, 220, 238, 0)");
    ctx.save();
    ctx.translate(c, c);
    ctx.scale(rx, ry);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, c * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawRay(1.0, 0.09);
  drawRay(0.09, 1.0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hệ thống các vì sao tâm tình ẩn dọc theo các nhánh Tinh Vân Anh Đào
 */
export function createLoveStars(config, glowTexture) {
  const group = new THREE.Group();
  const notes = config.loveNotes || [];
  const total = notes.length;
  const gCfg = config.galaxy;

  const beaconTex = createBeaconRingTexture();
  const hitGeo = new THREE.SphereGeometry(1.35, 10, 10);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const crystalGeo = new THREE.OctahedronGeometry(0.22, 0);

  const colorUnreadRing = new THREE.Color(0xffe6b8); // Vàng champagne ấm nổi bật cho sao chưa mở
  const colorReadRing = new THREE.Color(0xff8ec8);   // Hồng anh đào dịu cho sao đã đọc
  const colorActiveRing = new THREE.Color(0xffffff); // Sáng trắng ngọc khi đang mở

  const items = [];
  const hitTargets = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < total; i++) {
    const t = total > 1 ? i / (total - 1) : 0.5;
    // Trải đều từ vòng trong (6.0) ra nhánh ngoài tinh vân (25.5), lượn theo nhánh xoắn ốc
    const r = 6.0 + t * 19.5;
    const branchBase = ((i % gCfg.branches) / gCfg.branches) * Math.PI * 2;
    const spiralAng = branchBase + r * gCfg.spin * 0.16 + ((i * goldenAngle) % 0.65 - 0.32);
    const y = Math.sin(i * 1.9) * (1.4 + t * 2.4);

    const anchor = new THREE.Group();
    anchor.position.set(Math.cos(spiralAng) * r, y, Math.sin(spiralAng) * r);
    group.add(anchor);

    // Viên tinh thạch kim cương nhỏ ở lõi
    const crystalMat = new THREE.MeshBasicMaterial({
      color: 0xfff3dc,
      transparent: true,
      opacity: 0,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    anchor.add(crystal);

    // Đốm sáng mềm bao quanh lõi
    const glowMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffd2e8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(1.55, 1.55, 1);
    anchor.add(glowSprite);

    // Vòng hào quang + tia sao 4 cánh thở nhịp nhàng gợi ý click
    const ringMat = new THREE.SpriteMaterial({
      map: beaconTex,
      color: colorUnreadRing.clone(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const ringSprite = new THREE.Sprite(ringMat);
    ringSprite.scale.set(1.7, 1.7, 1);
    anchor.add(ringSprite);

    // Vùng chạm vô hình rộng rãi (dễ bấm trên cả chuột lẫn điện thoại)
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.starIndex = i;
    anchor.add(hitMesh);
    hitTargets.push(hitMesh);

    items.push({
      index: i,
      note: notes[i],
      anchor,
      baseY: y,
      crystal,
      crystalMat,
      glowSprite,
      glowMat,
      ringSprite,
      ringMat,
      phase: i * 0.85,
      read: false,
      pulseBoost: 0,
    });
  }

  let reveal = 0;
  let hoveredIndex = -1;
  let activeIndex = -1;

  function setReveal(val) {
    reveal = THREE.MathUtils.clamp(val, 0, 1);
    group.visible = reveal > 0.05;
  }

  function markRead(index) {
    const item = items[index];
    if (!item) return;
    item.read = true;
    item.pulseBoost = 1.0; // Hiệu ứng lóe nhẹ khi vừa chạm mở
  }

  function resetAll() {
    hoveredIndex = -1;
    activeIndex = -1;
    items.forEach((item) => {
      item.read = false;
      item.pulseBoost = 0;
      item.ringMat.color.copy(colorUnreadRing);
      item.crystalMat.color.setHex(0xfff3dc);
    });
  }

  function getStarWorldPosition(index, targetVec) {
    const item = items[index];
    if (!item) return targetVec.set(0, 0, 0);
    return item.anchor.getWorldPosition(targetVec);
  }

  function update(dt, elapsed) {
    if (!group.visible) return;

    // Xoay chậm đồng điệu với tinh vân; tạm dừng xoay khi người dùng đang rê chuột hoặc đọc lời nhắn
    if (hoveredIndex === -1 && activeIndex === -1) {
      group.rotation.y += dt * 0.036;
    }

    const vis = Math.pow(reveal, 2);

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const isHovered = i === hoveredIndex;
      const isActive = i === activeIndex;

      if (it.pulseBoost > 0) {
        it.pulseBoost = Math.max(0, it.pulseBoost - dt * 1.8);
      }

      // Chuyển động nhấp nhô không trọng lực & xoay viên tinh thạch
      it.anchor.position.y = it.baseY + Math.sin(elapsed * 1.6 + it.phase) * 0.18;
      it.crystal.rotation.y += dt * (isHovered || isActive ? 2.4 : 0.9);
      it.crystal.rotation.x += dt * 0.5;

      // Nhịp thở của vòng hào quang gợi ý
      const breathe = 0.5 + 0.5 * Math.sin(elapsed * 2.6 + it.phase);
      let targetScale = it.read ? 1.35 + breathe * 0.2 : 1.62 + breathe * 0.48;
      if (isHovered) targetScale = 2.35;
      if (isActive) targetScale = 2.55;
      targetScale += it.pulseBoost * 0.9;

      const curScale = THREE.MathUtils.lerp(it.ringSprite.scale.x, targetScale, dt * 8);
      it.ringSprite.scale.set(curScale, curScale, 1);

      const glowScale = isActive || isHovered ? 2.2 : it.read ? 1.25 : 1.55 + breathe * 0.25;
      it.glowSprite.scale.set(glowScale, glowScale, 1);

      // Màu sắc & độ sáng phân biệt rõ sao chưa mở / đã mở / đang xem
      if (isActive) {
        it.ringMat.color.lerp(colorActiveRing, dt * 10);
        it.crystalMat.color.setHex(0xffffff);
      } else if (it.read) {
        it.ringMat.color.lerp(colorReadRing, dt * 6);
        it.crystalMat.color.setHex(0xffb8df);
      } else {
        it.ringMat.color.lerp(colorUnreadRing, dt * 6);
        it.crystalMat.color.setHex(0xfff3dc);
      }

      const baseRingOpacity = isActive
        ? 0.98
        : isHovered
        ? 0.95
        : it.read
        ? 0.42 + breathe * 0.14
        : 0.66 + breathe * 0.28;

      it.ringMat.opacity = baseRingOpacity * vis;
      it.glowMat.opacity = (isActive || isHovered ? 0.72 : it.read ? 0.28 : 0.46) * vis;
      it.crystalMat.opacity = 0.95 * vis;
    }
  }

  return {
    group,
    items,
    hitTargets,
    setReveal,
    setHovered: (idx) => (hoveredIndex = idx),
    setActive: (idx) => (activeIndex = idx),
    getActive: () => activeIndex,
    markRead,
    resetAll,
    getStarWorldPosition,
    update,
  };
}
