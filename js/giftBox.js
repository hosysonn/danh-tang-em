import * as THREE from "three";

/**
 * Tạo hộp quà 3D màu hồng pastel thắt nơ vàng hồng
 * Kèm hệ thống bụi sao vỡ tan khi mở nắp
 */
export function createGiftBox(config, glowTexture) {
  const group = new THREE.Group();
  const boxVisuals = new THREE.Group();
  const lidGroup = new THREE.Group();
  group.add(boxVisuals);

  // Vật liệu thân hộp, nắp hộp và ruy băng vàng hồng
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: config.colors.boxBase,
    roughness: 0.32,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: 1,
  });

  const lidMat = new THREE.MeshPhysicalMaterial({
    color: config.colors.boxLid,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.6,
    transparent: true,
    opacity: 1,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: config.colors.ribbon,
    roughness: 0.22,
    metalness: 0.85,
    emissive: 0x3b1824,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 1,
  });

  const allMaterials = [baseMat, lidMat, ribbonMat];

  // --- 1. Thân hộp quà ---
  const baseGeo = new THREE.BoxGeometry(2.4, 2.0, 2.4);
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.1;
  boxVisuals.add(baseMesh);

  // Dải ruy băng quấn chữ thập trên thân hộp
  const bandX = new THREE.Mesh(new THREE.BoxGeometry(2.46, 2.02, 0.36), ribbonMat);
  bandX.position.y = -0.1;
  const bandZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.02, 2.46), ribbonMat);
  bandZ.position.y = -0.1;
  boxVisuals.add(bandX, bandZ);

  // Lõi sáng bên trong hộp (lóe lên khi mở nắp)
  const coreLight = new THREE.PointLight(config.colors.innerGlow, 0.8, 14);
  coreLight.position.set(0, 0.3, 0);
  boxVisuals.add(coreLight);

  const coreOrbMat = new THREE.MeshBasicMaterial({
    color: config.colors.innerGlow,
    transparent: true,
    opacity: 0.0,
  });
  const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 24), coreOrbMat);
  coreOrb.position.set(0, 0.3, 0);
  boxVisuals.add(coreOrb);

  // --- 2. Nắp hộp + Nơ vàng hồng ---
  lidGroup.position.set(0, 0.96, 0);
  boxVisuals.add(lidGroup);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 2.6), lidMat);
  lidGroup.add(lidMesh);

  const lidBandX = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.47, 0.36), ribbonMat);
  const lidBandZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.47, 2.65), ribbonMat);
  lidGroup.add(lidBandX, lidBandZ);

  // Tạo chiếc nơ 4 cánh mềm mại trên đỉnh nắp
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.32, 0);
  lidGroup.add(bowGroup);

  const loopGeo = new THREE.TorusGeometry(0.42, 0.1, 16, 40);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    loop.rotation.y = angle;
    loop.rotation.x = Math.PI / 2.6;
    loop.scale.set(1.25, 0.72, 1);
    loop.position.set(Math.sin(angle) * 0.28, 0.16, Math.cos(angle) * 0.28);
    bowGroup.add(loop);
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 20), ribbonMat);
  knot.position.y = 0.14;
  bowGroup.add(knot);

  // --- 3. Hạt lấp lánh xoay quanh hộp khi chờ mở ---
  const haloCount = 120;
  const haloPos = new Float32Array(haloCount * 3);
  for (let i = 0; i < haloCount; i++) {
    const r = 1.9 + Math.random() * 1.4;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 2.8;
    haloPos[i * 3] = Math.cos(theta) * r;
    haloPos[i * 3 + 1] = y;
    haloPos[i * 3 + 2] = Math.sin(theta) * r;
  }
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute("position", new THREE.BufferAttribute(haloPos, 3));
  const haloMat = new THREE.PointsMaterial({
    size: 0.22,
    map: glowTexture,
    color: 0xffcde6,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloPoints = new THREE.Points(haloGeo, haloMat);
  group.add(haloPoints);

  // --- 4. Hệ thống bụi sao vỡ tan từ bề mặt hộp quà ---
  const burstCount = 2600;
  const startPositions = new Float32Array(burstCount * 3);
  const currentPositions = new Float32Array(burstCount * 3);
  const velocities = new Float32Array(burstCount * 3);
  const burstColors = new Float32Array(burstCount * 3);

  const cPink = new THREE.Color(config.colors.boxBase);
  const cGold = new THREE.Color(config.colors.ribbon);
  const cWhite = new THREE.Color(0xfff0f8);

  for (let i = 0; i < burstCount; i++) {
    // Rải hạt lên 6 mặt hộp
    const face = Math.floor(Math.random() * 6);
    let x = (Math.random() - 0.5) * 2.5;
    let y = (Math.random() - 0.5) * 2.4;
    let z = (Math.random() - 0.5) * 2.5;
    if (face === 0) x = 1.25;
    else if (face === 1) x = -1.25;
    else if (face === 2) y = 1.2;
    else if (face === 3) y = -1.1;
    else if (face === 4) z = 1.25;
    else z = -1.25;

    startPositions[i * 3] = x;
    startPositions[i * 3 + 1] = y;
    startPositions[i * 3 + 2] = z;

    currentPositions[i * 3] = x;
    currentPositions[i * 3 + 1] = y;
    currentPositions[i * 3 + 2] = z;

    // Vận tốc bung tỏa xoáy lên trời
    const dir = new THREE.Vector3(x, y + 0.5, z).normalize();
    const speed = 1.8 + Math.random() * 5.2;
    velocities[i * 3] = dir.x * speed + (Math.random() - 0.5) * 1.4;
    velocities[i * 3 + 1] = dir.y * speed + 1.0 + Math.random() * 2.5;
    velocities[i * 3 + 2] = dir.z * speed + (Math.random() - 0.5) * 1.4;

    const pick = Math.random();
    const col = pick < 0.55 ? cPink : pick < 0.85 ? cGold : cWhite;
    burstColors[i * 3] = col.r;
    burstColors[i * 3 + 1] = col.g;
    burstColors[i * 3 + 2] = col.b;
  }

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(currentPositions, 3));
  burstGeo.setAttribute("color", new THREE.BufferAttribute(burstColors, 3));

  const burstMat = new THREE.PointsMaterial({
    size: 0.24,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.visible = false;
  group.add(burstPoints);

  // Trạng thái nội bộ
  let hovered = false;
  let opening = false;
  let openElapsed = 0;

  function triggerOpen() {
    if (opening) return;
    opening = true;
    openElapsed = 0;
    burstPoints.visible = true;
  }

  function reset() {
    opening = false;
    openElapsed = 0;
    group.visible = true;
    boxVisuals.visible = true;
    boxVisuals.scale.setScalar(1);
    boxVisuals.position.set(0, 0, 0);

    lidGroup.position.set(0, 0.96, 0);
    lidGroup.rotation.set(0, 0, 0);

    allMaterials.forEach((m) => (m.opacity = 1));
    coreOrbMat.opacity = 0;
    coreLight.intensity = 0.8;
    haloMat.opacity = 0.85;
    haloPoints.visible = true;

    burstPoints.visible = false;
    burstMat.opacity = 0;
    const posArr = burstGeo.attributes.position.array;
    posArr.set(startPositions);
    burstGeo.attributes.position.needsUpdate = true;
  }

  function update(dt, elapsed) {
    if (!group.visible) return;

    if (!opening) {
      // Hộp quà lơ lửng & xoay nhẹ dịu dàng
      group.position.y = Math.sin(elapsed * 1.5) * 0.18;
      boxVisuals.rotation.y += dt * (hovered ? 0.85 : 0.38);

      const targetScale = hovered ? 1.07 : 1.0;
      boxVisuals.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        dt * 6
      );

      haloPoints.rotation.y -= dt * 0.25;
      return;
    }

    // Hoạt ảnh mở nắp -> lóe sáng -> vỡ tan thành bụi sao
    openElapsed += dt;

    // Giai đoạn 1 (0 -> 0.85s): Rung nhẹ & bật nắp
    const lidT = Math.min(openElapsed / 0.85, 1);
    const easeOut = 1 - Math.pow(1 - lidT, 3);
    lidGroup.position.y = 0.96 + easeOut * 1.45;
    lidGroup.position.z = -easeOut * 0.7;
    lidGroup.rotation.x = -easeOut * 0.72;

    coreLight.intensity = 0.8 + easeOut * 7.5;
    coreOrbMat.opacity = Math.sin(Math.min(openElapsed / 1.4, 1) * Math.PI) * 0.95;
    coreOrb.scale.setScalar(1 + easeOut * 2.2);

    // Giai đoạn 2 (0.55s -> 2.8s): Hộp tan biến thành dòng bụi sao xoắn ốc
    if (openElapsed > 0.55) {
      const burstT = openElapsed - 0.55;
      const fadeBox = Math.max(0, 1 - burstT / 0.65);
      allMaterials.forEach((m) => (m.opacity = fadeBox));
      haloMat.opacity = fadeBox * 0.85;

      if (fadeBox <= 0.01) {
        boxVisuals.visible = false;
        haloPoints.visible = false;
      }

      // Cập nhật vị trí bụi sao bay xoáy
      const posArr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        const ix = i * 3;
        const x = posArr[ix];
        const z = posArr[ix + 2];
        const swirl = dt * 1.1;

        posArr[ix] = x * Math.cos(swirl) - z * Math.sin(swirl) + velocities[ix] * dt;
        posArr[ix + 1] += velocities[ix + 1] * dt;
        posArr[ix + 2] = x * Math.sin(swirl) + z * Math.cos(swirl) + velocities[ix + 2] * dt;

        // Giảm dần vận tốc cho cảm giác không trọng lực
        velocities[ix] *= 0.985;
        velocities[ix + 1] *= 0.985;
        velocities[ix + 2] *= 0.985;
      }
      burstGeo.attributes.position.needsUpdate = true;

      if (burstT < 0.4) {
        burstMat.opacity = burstT / 0.4;
      } else {
        burstMat.opacity = Math.max(0, 1 - (burstT - 0.4) / 2.2);
      }

      if (burstT > 2.7) {
        group.visible = false;
      }
    }
  }

  return {
    group,
    hitTargets: [baseMesh, lidMesh],
    setHovered: (val) => (hovered = val),
    triggerOpen,
    reset,
    update,
  };
}
