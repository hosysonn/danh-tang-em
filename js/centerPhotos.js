import * as THREE from "three";

/**
 * Vẽ khung ảnh pha lê bo góc cao cấp (Retina 768x880) trên Canvas 2D
 * Kèm viền vàng hồng mảnh, lớp kính phản quang nhẹ và dòng chú thích nhỏ
 */
function buildCrystalCardTexture(image, captionText, maxAnisotropy = 4) {
  const w = 768;
  const h = captionText ? 888 : 792;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const roundRect = (x, y, rw, rh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, r);
    ctx.arcTo(x + rw, y + rh, x, y + rh, r);
    ctx.arcTo(x, y + rh, x, y, r);
    ctx.arcTo(x, y, x + rw, y, r);
    ctx.closePath();
  };

  const pad = 10;
  const outerR = 56;

  // 1. Nền thẻ kính tối pha tím hồng sang trọng
  roundRect(pad, pad, w - pad * 2, h - pad * 2, outerR);
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, "rgba(34, 15, 44, 0.94)");
  bgGrad.addColorStop(0.5, "rgba(22, 9, 32, 0.96)");
  bgGrad.addColorStop(1, "rgba(38, 16, 46, 0.94)");
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Viền kim loại vàng hồng (Rose Gold) bên ngoài
  const borderGrad = ctx.createLinearGradient(0, 0, w, h);
  borderGrad.addColorStop(0, "#ffe6f2");
  borderGrad.addColorStop(0.35, "#f5c2ab");
  borderGrad.addColorStop(0.7, "#ff9fd0");
  borderGrad.addColorStop(1, "#fbe0c4");
  ctx.lineWidth = 7;
  ctx.strokeStyle = borderGrad;
  ctx.stroke();

  // 2. Vùng hiển thị bức ảnh bo góc mượt mà
  const imgMargin = 34;
  const imgW = w - imgMargin * 2;
  const imgH = w - imgMargin * 2;
  const imgR = 38;

  if (image) {
    ctx.save();
    roundRect(imgMargin, imgMargin, imgW, imgH, imgR);
    ctx.clip();

    // Crop căn giữa chuẩn tỷ lệ vuông để không bị méo hình
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    const side = Math.min(iw, ih);
    const sx = (iw - side) * 0.5;
    const sy = (ih - side) * 0.5;
    ctx.drawImage(image, sx, sy, side, side, imgMargin, imgMargin, imgW, imgH);

    // Ánh phản chiếu mặt kính pha lê chéo rất nhẹ ở góc trên
    const sheen = ctx.createLinearGradient(imgMargin, imgMargin, imgMargin + imgW * 0.75, imgMargin + imgH * 0.75);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    sheen.addColorStop(0.32, "rgba(255, 255, 255, 0.03)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(imgMargin, imgMargin, imgW, imgH);
    ctx.restore();

    // Viền sáng mảnh ôm sát bức ảnh
    roundRect(imgMargin, imgMargin, imgW, imgH, imgR);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(255, 228, 240, 0.45)";
    ctx.stroke();
  }

  // 3. Dòng chữ chú thích nhỏ thanh lịch bên dưới khung Polaroid pha lê
  if (captionText) {
    ctx.fillStyle = "#fff5fa";
    ctx.font = 'italic 500 33px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255, 165, 215, 0.45)";
    ctx.shadowBlur = 10;
    ctx.fillText(captionText, w / 2, imgMargin + imgH + (h - (imgMargin + imgH) - pad) * 0.5);
    ctx.shadowBlur = 0;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hệ đôi Khung Ảnh Pha Lê Kỷ Niệm bay lượn ở trung tâm Tinh Vân
 * - Phần hào quang & hạt bụi vàng hồng nằm trong galaxy.group (có hiệu ứng Bloom)
 * - Phần mặt ảnh rõ nét nằm trong crispScene (vẽ sau Bloom để ảnh sắc nét 100%, không bị chói trắng)
 */
export function createCenterPhotos(config, glowTexture, renderer) {
  const bloomGroup = new THREE.Group(); // Gắn vào tâm galaxy.group
  const crispScene = new THREE.Scene(); // Vẽ sắc nét không bị lóa Bloom

  const photoConfigs = config.centerPhotos || [];
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;

  // Vòng quỹ đạo kim loại mảnh nối nhịp điệu giữa 2 bức ảnh ở trung tâm
  const orbitTrack = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.012, 12, 96),
    new THREE.MeshBasicMaterial({
      color: 0xf7c6b5,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  orbitTrack.rotation.x = Math.PI / 2;
  bloomGroup.add(orbitTrack);

  // Hạt bụi sao nhỏ lấp lánh bay quanh 2 khung ảnh
  const moteCount = 48;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2;
    const r = 0.8 + Math.random() * 2.1;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.14,
    map: glowTexture,
    color: 0xffe2c8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  bloomGroup.add(motes);

  const cards = [];
  const hitTargets = [];
  const loader = new THREE.TextureLoader();

  photoConfigs.forEach((item, idx) => {
    const hasCaption = Boolean(item.caption);
    const cardW = 1.92;
    const cardH = hasCaption ? 2.22 : 1.98;

    // Neo tọa độ 3D bên trong galaxy.group
    const anchor = new THREE.Group();
    bloomGroup.add(anchor);

    // Quầng sáng hồng đào dịu phía sau khung ảnh (nằm trong lớp Bloom)
    const backHaloMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: idx % 2 === 0 ? 0xffa6d6 : 0xf7c5a8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const backHalo = new THREE.Sprite(backHaloMat);
    backHalo.scale.set(3.4, 3.6, 1);
    anchor.add(backHalo);

    // Vùng chạm Raycast để rê chuột & nhấn phóng to xem ảnh
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(cardW * 1.12, cardH * 1.12, 0.35),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitMesh.userData.photoIndex = idx;
    anchor.add(hitMesh);
    hitTargets.push(hitMesh);

    // Khung ảnh 2 mặt sắc nét (không bị lật ngược chữ ở mặt sau) trong crispScene
    const crispHolder = new THREE.Group();
    crispScene.add(crispHolder);

    const placeholderTex = buildCrystalCardTexture(null, item.caption, maxAniso);
    const cardMat = new THREE.MeshBasicMaterial({
      map: placeholderTex,
      transparent: true,
      opacity: 0,
      alphaTest: 0.03,
      toneMapped: false, // Giữ màu da, hoa & ánh sáng ảnh chân thực 100%
    });

    const planeGeo = new THREE.PlaneGeometry(cardW, cardH);
    const frontMesh = new THREE.Mesh(planeGeo, cardMat);
    frontMesh.position.z = 0.012;

    const backMesh = new THREE.Mesh(planeGeo, cardMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.012;

    crispHolder.add(frontMesh, backMesh);

    // Tải ảnh thật và vẽ lên khung pha lê Retina
    loader.load(item.src, (loadedTex) => {
      const finalTex = buildCrystalCardTexture(loadedTex.image, item.caption, maxAniso);
      cardMat.map.dispose();
      cardMat.map = finalTex;
      cardMat.needsUpdate = true;
    });

    cards.push({
      index: idx,
      src: item.src,
      caption: item.caption || "",
      anchor,
      backHaloMat,
      crispHolder,
      cardMat,
      hoverScale: 1,
    });
  });

  let reveal = 0;
  let orbitAngle = 0.35;
  let hoveredIndex = -1;

  const _worldPos = new THREE.Vector3();
  const _worldQuat = new THREE.Quaternion();
  const _worldScale = new THREE.Vector3();
  const _lookMat = new THREE.Matrix4();
  const _targetQuat = new THREE.Quaternion();
  const _upVec = new THREE.Vector3(0, 1, 0);

  function setReveal(val) {
    reveal = THREE.MathUtils.clamp(val, 0, 1);
    bloomGroup.visible = reveal > 0.05;
    crispScene.visible = reveal > 0.18;
  }

  function update(dt, elapsed, camera) {
    if (!bloomGroup.visible) return;

    // Quỹ đạo đôi xoay chậm quanh tâm ngân hà (tạm dừng khi rê chuột vào ảnh để dễ ngắm & click)
    if (hoveredIndex === -1) {
      orbitAngle += dt * 0.28;
    }

    motes.rotation.y += dt * 0.22;
    orbitTrack.rotation.z = Math.sin(elapsed * 0.5) * 0.12;

    // Độ rõ mượt mà sau khi hộp quà đã tan thành bụi sao
    const photoFade = THREE.MathUtils.smoothstep(reveal, 0.22, 0.92);
    moteMat.opacity = 0.55 * photoFade;
    orbitTrack.material.opacity = 0.28 * photoFade;

    const count = cards.length;
    const orbitRadius = count > 1 ? 1.62 : 0;

    for (let i = 0; i < count; i++) {
      const c = cards[i];
      const isHovered = i === hoveredIndex;

      const angle = orbitAngle + (i / Math.max(1, count)) * Math.PI * 2;
      const bobY = Math.sin(elapsed * 1.45 + i * Math.PI) * 0.22;

      c.anchor.position.set(
        Math.cos(angle) * orbitRadius,
        bobY + (i % 2 === 0 ? 0.12 : -0.12),
        Math.sin(angle) * orbitRadius * 0.78
      );

      // Phóng nhẹ khung ảnh khi rê chuột vào
      const targetScale = isHovered ? 1.18 : 1.0;
      c.hoverScale = THREE.MathUtils.lerp(c.hoverScale, targetScale, dt * 8);
      c.anchor.scale.setScalar(c.hoverScale);

      // Hướng mặt khung ảnh dịu dàng về phía người xem kèm độ nghiêng lơ lửng tự nhiên
      if (camera) {
        c.anchor.getWorldPosition(_worldPos);
        _lookMat.lookAt(camera.position, _worldPos, _upVec);
        _targetQuat.setFromRotationMatrix(_lookMat);

        // Chuyển về hệ quy chiếu cục bộ của bloomGroup và thêm độ nghiêng thơ mộng
        if (bloomGroup.parent) {
          const parentQuat = new THREE.Quaternion();
          bloomGroup.getWorldQuaternion(parentQuat);
          parentQuat.invert();
          _targetQuat.premultiply(parentQuat);
        }

        c.anchor.quaternion.copy(_targetQuat);
        const tiltZ = isHovered ? 0 : (i % 2 === 0 ? -0.075 : 0.075) + Math.sin(elapsed * 1.1 + i) * 0.035;
        const tiltY = isHovered ? 0 : Math.sin(elapsed * 0.9 + i * 2.1) * 0.16;
        c.anchor.rotateY(tiltY);
        c.anchor.rotateZ(tiltZ);
      }

      c.backHaloMat.opacity = (isHovered ? 0.52 : 0.26) * photoFade;
      c.cardMat.opacity = 0.98 * photoFade;

      // Đồng bộ chính xác tọa độ 3D thế giới sang lớp vẽ sắc nét crispScene
      c.anchor.updateWorldMatrix(true, false);
      c.anchor.getWorldPosition(_worldPos);
      c.anchor.getWorldQuaternion(_worldQuat);
      c.anchor.getWorldScale(_worldScale);

      c.crispHolder.position.copy(_worldPos);
      c.crispHolder.quaternion.copy(_worldQuat);
      c.crispHolder.scale.copy(_worldScale);
    }
  }

  return {
    bloomGroup,
    crispScene,
    cards,
    hitTargets,
    setReveal,
    setHovered: (idx) => (hoveredIndex = idx),
    isVisible: () => crispScene.visible && reveal > 0.18,
    update,
  };
}
