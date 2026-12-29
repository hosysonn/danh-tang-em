import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { CONFIG } from "./config.js?v=11";
import { CosmicAudio } from "./audio.js?v=11";
import { createGiftBox } from "./giftBox.js?v=11";
import { createGalaxy, createGlowTexture } from "./galaxy.js?v=11";
import { createLoveStars } from "./loveStars.js?v=11";
import { createCenterPhotos } from "./centerPhotos.js?v=11";

// --- 1. Đổ nội dung từ CONFIG ra giao diện ---
const container = document.getElementById("canvas-container");
const introUI = document.getElementById("intro-ui");
const messageUI = document.getElementById("message-ui");
const btnAudio = document.getElementById("btn-audio");
const btnClean = document.getElementById("btn-clean");
const btnReplay = document.getElementById("btn-replay");
const btnRestoreUI = document.getElementById("btn-restore-ui");
const introHintBtn = document.getElementById("intro-hint");
const toastEl = document.getElementById("toast");

const starHintBar = document.getElementById("star-hint-bar");
const starHintText = document.getElementById("star-hint-text");
const starProgressEl = document.getElementById("star-progress");
const starFocusDot = document.getElementById("star-focus-dot");
const loveNoteCard = document.getElementById("love-note-card");
const loveNoteBadge = document.getElementById("love-note-badge");
const loveNoteContent = document.getElementById("love-note-content");
const loveNoteClose = document.getElementById("love-note-close");
const loveNoteNext = document.getElementById("love-note-next");

const photoModal = document.getElementById("photo-modal");
const photoModalImg = document.getElementById("photo-modal-img");
const photoModalCaption = document.getElementById("photo-modal-caption");
const photoModalClose = document.getElementById("photo-modal-close");
const photoModalSwitch = document.getElementById("photo-modal-switch");

const introRecipientEl = document.getElementById("intro-recipient");
const msgSubtitleEl = document.getElementById("msg-subtitle");
const msgTitleEl = document.getElementById("msg-title");
const msgBodyEl = document.getElementById("msg-body");

introRecipientEl.textContent = CONFIG.text.introRecipient || "";
introRecipientEl.style.display = CONFIG.text.introRecipient ? "" : "none";
introHintBtn.textContent = CONFIG.text.introHint;

if (msgSubtitleEl) {
  msgSubtitleEl.textContent = CONFIG.text.subtitle || "";
  msgSubtitleEl.style.display = CONFIG.text.subtitle ? "" : "none";
}
msgTitleEl.textContent = CONFIG.text.title || "";
msgTitleEl.style.display = CONFIG.text.title ? "" : "none";
msgBodyEl.textContent = CONFIG.text.message || "";
msgBodyEl.style.display = CONFIG.text.message ? "" : "none";

if (CONFIG.text.starDiscoveryHint) {
  starHintText.textContent = CONFIG.text.starDiscoveryHint;
}

// --- 2. Khởi tạo Scene, Camera, Renderer & Bloom ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.background);
scene.fog = new THREE.FogExp2(CONFIG.colors.background, 0.0022);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
const START_CAM_POS = new THREE.Vector3(0, 2.3, 7.8);
const GALAXY_CAM_POS = new THREE.Vector3(0, 7.6, 19.5);
camera.position.copy(START_CAM_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  CONFIG.bloom.strength,
  CONFIG.bloom.radius,
  CONFIG.bloom.threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enablePan = false;
controls.minDistance = 4.5;
controls.maxDistance = 42;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.4;

// --- 3. Ánh sáng ---
scene.add(new THREE.AmbientLight(0xffd6ec, 1.05));

const dirLight1 = new THREE.DirectionalLight(0xfff0f8, 1.9);
dirLight1.position.set(5, 8, 6);
scene.add(dirLight1);

const dirLight2 = new THREE.DirectionalLight(0xf6b8d0, 1.15);
dirLight2.position.set(-6, -3, -5);
scene.add(dirLight2);

// --- 4. Tạo các đối tượng 3D, Khung ảnh trung tâm, Vì sao tỏ tình & Âm thanh ---
const glowTex = createGlowTexture("#ffffff", "#ff9ed2");
const giftBox = createGiftBox(CONFIG, glowTex);
const galaxy = createGalaxy(CONFIG, glowTex);
const loveStars = createLoveStars(CONFIG, glowTex);
const centerPhotos = createCenterPhotos(CONFIG, glowTex, renderer);
const audio = new CosmicAudio(CONFIG);

galaxy.group.add(loveStars.group);
galaxy.group.add(centerPhotos.bloomGroup);

scene.add(giftBox.group);
scene.add(galaxy.group);

// --- 5. Quản lý trạng thái, ảnh trung tâm, vì sao lời nhắn & chuyển cảnh ---
let appState = "IDLE"; // 'IDLE' | 'OPENING' | 'GALAXY'
let transitionTime = 0;
const discoveredSet = new Set();
let camGlide = null;
let activePhotoIdx = -1;

function updateStarProgressUI() {
  const total = loveStars.items.length;
  const opened = discoveredSet.size;
  starProgressEl.textContent = `${opened}/${total}`;
  if (opened === total && total > 0) {
    starHintText.textContent = "Em đã mở trọn vẹn tất cả lời nhắn 💖";
  } else if (CONFIG.text.starDiscoveryHint) {
    starHintText.textContent = CONFIG.text.starDiscoveryHint;
  }
}
updateStarProgressUI();

function openPhotoModal(index) {
  const card = centerPhotos.cards[index];
  if (!card) return;

  closeLoveNote();
  activePhotoIdx = index;
  photoModalImg.src = card.src;
  photoModalCaption.textContent = card.caption || "";
  photoModalCaption.style.display = card.caption ? "" : "none";
  photoModalSwitch.style.display = centerPhotos.cards.length > 1 ? "" : "none";

  photoModal.classList.remove("hidden");
  messageUI.classList.add("soft-dim");
  controls.autoRotate = false;
  audio.playNoteChime(index + 3);
}

function closePhotoModal() {
  if (activePhotoIdx === -1) return;
  activePhotoIdx = -1;
  photoModal.classList.add("hidden");
  if (loveStars.getActive() === -1) {
    messageUI.classList.remove("soft-dim");
    if (appState === "GALAXY") controls.autoRotate = true;
  }
}

function switchPhotoModal() {
  if (centerPhotos.cards.length < 2) return;
  const next = (activePhotoIdx + 1) % centerPhotos.cards.length;
  openPhotoModal(next);
}

function closeLoveNote() {
  loveStars.setActive(-1);
  loveNoteCard.classList.add("hidden");
  starFocusDot.classList.add("hidden");
  if (activePhotoIdx === -1) {
    messageUI.classList.remove("soft-dim");
    if (appState === "GALAXY") {
      controls.autoRotate = true;
    }
  }
}

function openLoveStar(index, flyToStar = false) {
  const item = loveStars.items[index];
  if (!item) return;

  closePhotoModal();

  const wasAllOpened = discoveredSet.size === loveStars.items.length;
  discoveredSet.add(index);
  loveStars.markRead(index);
  loveStars.setActive(index);
  updateStarProgressUI();

  if (!wasAllOpened && discoveredSet.size === loveStars.items.length) {
    showToast("💖 Em đã khám phá đủ toàn bộ lời nhắn ẩn trong vũ trụ này!");
  }

  const numStr = String(index + 1).padStart(2, "0");
  const totalStr = String(loveStars.items.length).padStart(2, "0");
  loveNoteBadge.textContent = `✦ ${numStr} / ${totalStr}`;
  loveNoteContent.textContent = `“${item.note}”`;

  loveNoteCard.classList.remove("hidden");
  starFocusDot.classList.remove("hidden");
  messageUI.classList.add("soft-dim");
  controls.autoRotate = false;

  audio.playNoteChime(index);

  if (flyToStar) {
    const starPos = loveStars.getStarWorldPosition(index, new THREE.Vector3());
    const curDist = THREE.MathUtils.clamp(camera.position.length(), 16, 26);
    const dir = starPos.clone().setY(0);
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    dir.normalize();

    const targetCam = new THREE.Vector3(
      dir.x * curDist,
      THREE.MathUtils.clamp(starPos.y * 1.1 + 7.2, 4.0, 13.5),
      dir.z * curDist
    );
    camGlide = {
      start: camera.position.clone(),
      end: targetCam,
      elapsed: 0,
      duration: 0.75,
    };
  }
}

function openNextUnreadStar() {
  if (appState !== "GALAXY" || loveStars.items.length === 0) return;
  const current = loveStars.getActive();
  const total = loveStars.items.length;

  for (let offset = 1; offset <= total; offset++) {
    const idx = (current + offset + total) % total;
    if (!discoveredSet.has(idx)) {
      openLoveStar(idx, true);
      return;
    }
  }
  const nextIdx = (current + 1) % total;
  openLoveStar(nextIdx, true);
}

const _projVec = new THREE.Vector3();
const _worldStarVec = new THREE.Vector3();

function updateFloatingNotePosition() {
  const activeIdx = loveStars.getActive();
  if (activeIdx === -1 || appState !== "GALAXY") return;

  loveStars.getStarWorldPosition(activeIdx, _worldStarVec);
  _projVec.copy(_worldStarVec).project(camera);

  if (_projVec.z > 1.0) {
    starFocusDot.classList.add("hidden");
    return;
  }

  const screenX = (_projVec.x * 0.5 + 0.5) * window.innerWidth;
  const screenY = (-_projVec.y * 0.5 + 0.5) * window.innerHeight;

  starFocusDot.classList.remove("hidden");
  starFocusDot.style.left = `${screenX}px`;
  starFocusDot.style.top = `${screenY}px`;

  const cardW = Math.min(window.innerWidth * 0.88, 370);
  const halfW = cardW * 0.5 + 16;
  const clampedX = THREE.MathUtils.clamp(screenX, halfW, window.innerWidth - halfW);

  const showBelow = screenY < 220;
  loveNoteCard.classList.toggle("below-star", showBelow);

  const offsetY = showBelow
    ? Math.min(window.innerHeight - 190, screenY + 24)
    : Math.max(200, screenY - 22);

  loveNoteCard.style.left = `${clampedX}px`;
  loveNoteCard.style.top = `${offsetY}px`;
}

function openGiftSequence() {
  if (appState !== "IDLE") return;
  appState = "OPENING";
  transitionTime = 0;

  container.classList.remove("clickable");
  introUI.classList.add("hidden");

  audio.playOpenChime();
  audio.startAmbient();
  giftBox.triggerOpen();
}

function replaySequence() {
  appState = "IDLE";
  transitionTime = 0;
  camGlide = null;

  closePhotoModal();
  closeLoveNote();
  discoveredSet.clear();
  loveStars.resetAll();
  loveStars.setReveal(0);
  centerPhotos.setReveal(0);
  updateStarProgressUI();

  controls.autoRotate = false;
  controls.target.set(0, 0, 0);
  camera.position.copy(START_CAM_POS);

  giftBox.reset();
  galaxy.setReveal(0);

  starHintBar.classList.add("hidden");
  messageUI.classList.add("hidden");
  introUI.classList.remove("hidden");
}

// --- 6. Tương tác chuột / cảm ứng (hộp quà, ảnh trung tâm & vì sao lời nhắn) ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

window.addEventListener("pointermove", (e) => {
  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);

  if (appState === "IDLE") {
    const hits = raycaster.intersectObjects(giftBox.hitTargets, false);
    const isHit = hits.length > 0;
    giftBox.setHovered(isHit);
    container.classList.toggle("clickable", isHit);
    return;
  }

  if (appState === "GALAXY") {
    // Ưu tiên kiểm tra rê chuột vào 2 bức ảnh pha lê ở trung tâm
    const photoHits = raycaster.intersectObjects(centerPhotos.hitTargets, false);
    if (photoHits.length > 0) {
      centerPhotos.setHovered(photoHits[0].object.userData.photoIndex);
      loveStars.setHovered(-1);
      container.classList.add("clickable");
      return;
    }

    centerPhotos.setHovered(-1);
    const starHits = raycaster.intersectObjects(loveStars.hitTargets, false);
    const hitIdx = starHits.length > 0 ? starHits[0].object.userData.starIndex : -1;
    loveStars.setHovered(hitIdx);
    container.classList.toggle("clickable", hitIdx !== -1);
  }
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos.x = e.clientX;
  pointerDownPos.y = e.clientY;
  camGlide = null;

  if (appState === "IDLE") {
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(giftBox.hitTargets, false);
    if (hits.length > 0) {
      openGiftSequence();
    }
  }
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (appState !== "GALAXY") return;

  const moveDist = Math.hypot(
    e.clientX - pointerDownPos.x,
    e.clientY - pointerDownPos.y
  );
  if (moveDist > 7) return;

  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);

  // Nhấn vào 1 trong 2 khung ảnh ở trung tâm -> phóng to xem ảnh kỷ niệm
  const photoHits = raycaster.intersectObjects(centerPhotos.hitTargets, false);
  if (photoHits.length > 0) {
    openPhotoModal(photoHits[0].object.userData.photoIndex);
    return;
  }

  // Nhấn vào ngôi sao lời nhắn
  const starHits = raycaster.intersectObjects(loveStars.hitTargets, false);
  if (starHits.length > 0) {
    openLoveStar(starHits[0].object.userData.starIndex, false);
  } else if (loveStars.getActive() !== -1) {
    closeLoveNote();
  }
});

introHintBtn.addEventListener("click", openGiftSequence);
starHintBar.addEventListener("click", openNextUnreadStar);
loveNoteClose.addEventListener("click", closeLoveNote);
loveNoteNext.addEventListener("click", openNextUnreadStar);

photoModalClose.addEventListener("click", closePhotoModal);
photoModalSwitch.addEventListener("click", switchPhotoModal);
photoModal.addEventListener("click", (e) => {
  if (e.target === photoModal) closePhotoModal();
});

// --- 7. Sự kiện thanh điều khiển & phím tắt ---
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
}

function toggleCleanMode() {
  const isClean = document.body.classList.toggle("clean-mode");
  if (isClean) {
    showToast("Đã ẩn giao diện — nhấn phím H hoặc góc trên phải để hiện lại");
  }
}

btnAudio.addEventListener("click", () => {
  const muted = audio.toggleMute();
  btnAudio.textContent = muted ? "🔇 Đã tắt" : "🔊 Âm thanh";
});

btnClean.addEventListener("click", toggleCleanMode);
btnRestoreUI.addEventListener("click", toggleCleanMode);
btnReplay.addEventListener("click", replaySequence);

window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "h") toggleCleanMode();
  if (e.key === "Escape") {
    if (activePhotoIdx !== -1) closePhotoModal();
    else if (loveStars.getActive() !== -1) closeLoveNote();
  }
  if ((e.key === "Enter" || e.key === " ") && appState === "IDLE") {
    openGiftSequence();
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// --- 8. Vòng lặp Render 60 FPS ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  giftBox.update(dt, elapsed);
  galaxy.update(dt, elapsed, camera.position);
  loveStars.update(dt, elapsed);

  if (appState === "OPENING") {
    transitionTime += dt;

    if (transitionTime > 0.65) {
      const p = Math.min(1, (transitionTime - 0.65) / 2.6);
      const smooth = p * p * (3 - 2 * p);

      galaxy.setReveal(smooth);
      loveStars.setReveal(smooth);
      centerPhotos.setReveal(smooth);
      camera.position.lerpVectors(START_CAM_POS, GALAXY_CAM_POS, smooth);

      if (p >= 1) {
        appState = "GALAXY";
        controls.autoRotate = true;
        messageUI.classList.remove("hidden");
        starHintBar.classList.remove("hidden");
      }
    }
  }

  if (camGlide) {
    camGlide.elapsed += dt;
    const t = Math.min(1, camGlide.elapsed / camGlide.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camGlide.start, camGlide.end, ease);
    if (t >= 1) camGlide = null;
  }

  controls.update();
  centerPhotos.update(dt, elapsed, camera);
  updateFloatingNotePosition();

  // Lớp 1: Vẽ toàn cảnh ngân hà lung linh với hiệu ứng phát sáng Bloom
  composer.render();

  // Lớp 2: Vẽ 2 khung ảnh pha lê trung tâm sắc nét 100% (không bị Bloom làm chói nhòe mặt ảnh)
  if (centerPhotos.isVisible()) {
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(centerPhotos.crispScene, camera);
    renderer.autoClear = true;
  }
}

animate();
