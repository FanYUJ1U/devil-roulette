import * as THREE from 'three';

const CARD_W = 0.135;
const CARD_H = 0.195;
const CARD_T = 0.0022;

const cardGeo = new THREE.BoxGeometry(CARD_W, CARD_T, CARD_H);
const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.7 });

function makeBackMat() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 368;
  const g = c.getContext('2d');
  g.fillStyle = '#180608';
  g.fillRect(0, 0, 256, 368);
  g.strokeStyle = '#c89b48';
  g.lineWidth = 8;
  g.strokeRect(14, 14, 228, 340);
  g.lineWidth = 2;
  g.strokeRect(26, 26, 204, 316);
  // Diamond lattice
  g.strokeStyle = 'rgba(200,155,72,0.32)';
  g.lineWidth = 1.5;
  for (let y = 30; y < 340; y += 22) {
    for (let x = 30; x < 230; x += 22) {
      g.beginPath();
      g.moveTo(x + 11, y); g.lineTo(x + 22, y + 11);
      g.lineTo(x + 11, y + 22); g.lineTo(x, y + 11);
      g.closePath(); g.stroke();
    }
  }
  // Center devil emblem
  g.fillStyle = '#6e0d12';
  g.beginPath(); g.arc(128, 184, 48, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d9ae5a'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#f0cf80';
  g.font = 'bold 54px serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('♠', 128, 186);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.08 });
}

const backMat = makeBackMat();
const faceCache = new Map();

function getFaceMat(card) {
  const key = card.rank + card.suit;
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 368;
  const g = c.getContext('2d');
  // Aged ivory card stock
  g.fillStyle = '#f5efe2';
  g.fillRect(0, 0, 256, 368);
  g.strokeStyle = '#d2c7b0';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 244, 356);

  const col = card.red ? '#a81414' : '#141418';
  g.fillStyle = col;
  // Top-left corner
  g.font = 'bold 46px Georgia, serif';
  g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(card.rank, 18, 16);
  g.font = '40px serif';
  g.fillText(card.suit, 20, 62);

  // Bottom-right corner (inverted)
  g.save();
  g.translate(256, 368);
  g.rotate(Math.PI);
  g.font = 'bold 46px Georgia, serif';
  g.fillText(card.rank, 18, 16);
  g.font = '40px serif';
  g.fillText(card.suit, 20, 62);
  g.restore();

  // Center emblem
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (card.r >= 9 && card.r <= 11) {
    g.strokeStyle = col; g.lineWidth = 2.5;
    g.strokeRect(54, 88, 148, 192);
    g.font = 'bold 92px Georgia, serif';
    g.fillText(card.rank, 128, 162);
    g.font = '56px serif';
    g.fillText(card.suit, 128, 232);
  } else {
    g.font = '112px serif';
    g.fillText(card.suit, 128, 188);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.02 });
  faceCache.set(key, mat);
  return mat;
}

export class CardTable {
  constructor(scene, tableY = 1.02) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.tableY = tableY;
    this.meshes = [];
    this.deckPos = new THREE.Vector3(-0.78, tableY + 0.025, -0.05);

    // Decorative deck stack on table (shown during card modes)
    this.deckStack = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, backMat, backMat, edgeMat, edgeMat]);
      m.position.set(this.deckPos.x, tableY + CARD_T * (i + 0.5), this.deckPos.z);
      m.rotation.y = (Math.random() - 0.5) * 0.05;
      m.castShadow = m.receiveShadow = true;
      this.deckStack.add(m);
    }
    this.deckStack.visible = false;
    this.group.add(this.deckStack);
  }

  setDeckVisible(v) {
    this.deckStack.visible = v;
  }

  clear() {
    for (const m of this.meshes) this.group.remove(m);
    this.meshes = [];
  }

  spawnCard(card, targetPos, faceUp = true, tiltX = 0) {
    const face = getFaceMat(card);
    // BoxGeometry faces: +x, -x, +y (top), -y (bottom), +z, -z
    const mesh = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, face, backMat, edgeMat, edgeMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(this.deckPos);
    mesh.rotation.set(0, 0, Math.PI); // starts face down
    mesh.userData = {
      card,
      faceUp,
      targetPos: targetPos.clone(),
      targetRotZ: faceUp ? 0 : Math.PI,
      targetRotX: tiltX,
      targetRotY: (Math.random() - 0.5) * 0.06
    };
    this.group.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  flipCard(mesh, faceUp = true) {
    mesh.userData.faceUp = faceUp;
    mesh.userData.targetRotZ = faceUp ? 0 : Math.PI;
  }

  update(dt) {
    const k = 1 - Math.exp(-dt * 9);
    for (const m of this.meshes) {
      const u = m.userData;
      m.position.lerp(u.targetPos, k);
      m.rotation.x += (u.targetRotX - m.rotation.x) * k;
      m.rotation.y += (u.targetRotY - m.rotation.y) * k;
      m.rotation.z += (u.targetRotZ - m.rotation.z) * k;
    }
  }
}
