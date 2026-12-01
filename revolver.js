import * as THREE from 'three';

function extr(pts, depth, bevel, holes = []) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  s.closePath();
  holes.forEach(h => {
    const p = new THREE.Path();
    h.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
    p.closePath();
    s.holes.push(p);
  });
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 20
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

export function createRevolver(mats, accentColor = 0xc9a24a) {
  const { metal, metalL, gripMat, blackM, lead } = mats;
  const gold = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 1.7
  });
  const blued = metal.clone();
  const brushed = metalL.clone();
  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a848,
    metalness: 1,
    roughness: 0.24,
    envMapIntensity: 1.6
  });

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(1.32);
  root.add(body);
  const inner = new THREE.Group();
  body.add(inner);

  const part = (geo, mat, x = 0, y = 0, z = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    m.castShadow = true;
    m.receiveShadow = true;
    inner.add(m);
    return m;
  };

  const RC = 0.033;

  // --- Barrel: tapered cylindrical core + chamfered full underlug + ventilated rib ---
  part(new THREE.CylinderGeometry(0.016, 0.0185, 0.315, 48), blued, 0.228, RC, 0, Math.PI / 2);
  // Deep recessed muzzle bore & crown
  part(new THREE.CylinderGeometry(0.0074, 0.0074, 0.008, 24), blackM, 0.384, RC, 0, Math.PI / 2);
  const crown = part(new THREE.TorusGeometry(0.0162, 0.0022, 12, 40), brushed, 0.384, RC, 0);
  crown.rotation.y = Math.PI / 2;

  // Full underlug (Colt Python style)
  part(
    extr(
      [[0.072, 0.028], [0.378, 0.028], [0.382, 0.002], [0.368, -0.013], [0.082, -0.013], [0.072, -0.004]],
      0.018,
      0.0032
    ),
    blued
  );
  // Ejector rod & knurled tip protruding slightly inside lug
  part(new THREE.CylinderGeometry(0.0055, 0.0055, 0.26, 16), brushed, 0.21, 0.003, 0, Math.PI / 2);
  part(new THREE.CylinderGeometry(0.007, 0.006, 0.014, 16), brushed, 0.384, 0.003, 0, Math.PI / 2);

  // Ventilated top rib + vent cutouts
  part(extr([[0.072, 0.047], [0.372, 0.047], [0.378, 0.056], [0.072, 0.056]], 0.012, 0.0014), blued);
  for (let i = 0; i < 6; i++) {
    part(new THREE.BoxGeometry(0.024, 0.0045, 0.016), blackM, 0.105 + i * 0.044, 0.0515, 0);
  }
  // Ramp front sight with luminous red insert
  part(extr([[0.348, 0.056], [0.376, 0.056], [0.376, 0.076], [0.365, 0.076]], 0.0045, 0.001), brushed);
  part(
    new THREE.BoxGeometry(0.005, 0.005, 0.0055),
    new THREE.MeshBasicMaterial({ color: 0xff3b20 }),
    0.367,
    0.073,
    0
  );

  // --- Sculpted Frame with Cylinder Window & Recoil Shield ---
  part(
    extr(
      [
        [0.088, 0.058], [0.074, 0.075], [-0.072, 0.075], [-0.086, 0.068],
        [-0.095, 0.048], [-0.102, 0.018], [-0.102, -0.048], [-0.072, -0.074],
        [0.042, -0.074], [0.074, -0.058], [0.088, -0.028]
      ],
      0.026,
      0.0042,
      [[[0.064, 0.06], [-0.064, 0.06], [-0.064, -0.059], [0.064, -0.059]]]
    ),
    blued
  );
  // Sculpted recoil shield dome behind cylinder
  const shield = part(new THREE.CylinderGeometry(0.056, 0.056, 0.014, 40, 1, false, -Math.PI * 0.55, Math.PI * 1.1), blued, -0.068, 0, 0, Math.PI / 2);
  shield.rotation.x = Math.PI / 2;
  // Adjustable rear sight
  part(
    extr([[-0.088, 0.074], [-0.056, 0.074], [-0.056, 0.084], [-0.068, 0.084], [-0.071, 0.079], [-0.075, 0.079], [-0.078, 0.084], [-0.088, 0.084]], 0.013, 0.001),
    blued
  );

  // Sideplate inlays, screws, and thumb latch
  [1, -1].forEach(s => {
    for (const [x, y, w, r] of [[-0.018, -0.046, 0.085, 0], [0, 0.067, 0.125, 0], [-0.086, 0, 0.082, Math.PI / 2]]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0018, 0.001), gold);
      l.position.set(x, y, s * 0.0178);
      l.rotation.z = r;
      inner.add(l);
    }
    for (const [sx, sy] of [[-0.042, -0.046], [0.048, -0.05], [-0.078, -0.048]]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0025, 16), brushed);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(sx, sy, s * 0.0175);
      inner.add(sc);
    }
  });
  // Left-side cylinder release latch (checkered thumb piece)
  const latch = new THREE.Mesh(
    extr([[-0.082, 0.024], [-0.058, 0.024], [-0.056, 0.036], [-0.082, 0.036]], 0.0045, 0.0012),
    brushed
  );
  latch.position.z = 0.0175;
  inner.add(latch);

  // --- Ergonomic Contoured Walnut Grip + Steel Backstrap & Medallions ---
  const gripShape = new THREE.Shape();
  gripShape.moveTo(-0.095, -0.046);
  gripShape.quadraticCurveTo(-0.062, -0.058, -0.066, -0.085);
  gripShape.quadraticCurveTo(-0.074, -0.14, -0.084, -0.205);
  gripShape.quadraticCurveTo(-0.11, -0.222, -0.148, -0.202);
  gripShape.quadraticCurveTo(-0.16, -0.185, -0.14, -0.125);
  gripShape.quadraticCurveTo(-0.128, -0.08, -0.118, -0.05);
  gripShape.closePath();
  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 6,
    curveSegments: 20
  });
  gripGeo.translate(0, 0, -0.014);
  gripGeo.computeVertexNormals();
  part(gripGeo, gripMat);
  // Steel backstrap & butt cap
  part(extr([[-0.12, -0.048], [-0.112, -0.052], [-0.142, -0.194], [-0.152, -0.198]], 0.022, 0.0025), blued);
  part(extr([[-0.146, -0.204], [-0.083, -0.202], [-0.084, -0.212], [-0.148, -0.214]], 0.03, 0.0025), blued);
  [1, -1].forEach(s => {
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.003, 24), gold);
    med.rotation.x = Math.PI / 2;
    med.position.set(-0.106, -0.108, s * 0.0225);
    inner.add(med);
  });

  // --- Trigger Guard & Trigger ---
  part(new THREE.TorusGeometry(0.032, 0.0044, 14, 36, Math.PI), blued, -0.022, -0.073, 0, Math.PI);
  const trigP = new THREE.Group();
  trigP.position.set(-0.01, -0.069, 0);
  inner.add(trigP);
  const trig = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0042, 10, 20, Math.PI * 0.58), brushed);
  trig.rotation.z = Math.PI * 1.24;
  trig.position.set(0.012, -0.005, 0);
  trig.scale.z = 1.45;
  trig.castShadow = true;
  trigP.add(trig);
  const trigHit = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.035), new THREE.MeshBasicMaterial({ visible: false }));
  trigHit.position.set(-0.002, -0.02, 0);
  trigP.add(trigHit);

  // --- Hammer with Checkered Spur & Firing Pin ---
  const hamP = new THREE.Group();
  hamP.position.set(-0.088, 0.05, 0);
  inner.add(hamP);
  const ham = new THREE.Mesh(
    extr([[0.005, 0], [0.007, 0.022], [0.002, 0.032], [-0.012, 0.038], [-0.034, 0.042], [-0.036, 0.033], [-0.014, 0.027], [-0.009, 0]], 0.0075, 0.0016),
    blued
  );
  ham.castShadow = true;
  hamP.add(ham);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0032, 0.0115), brushed);
    r.position.set(-0.014 - i * 0.0038, 0.037 + i * 0.0008, 0);
    hamP.add(r);
  }
  const fpin = new THREE.Mesh(new THREE.ConeGeometry(0.0022, 0.009, 8), brushed);
  fpin.rotation.z = -Math.PI / 2;
  fpin.position.set(0.009, 0.022, 0);
  hamP.add(fpin);
  const hamHit = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.045), new THREE.MeshBasicMaterial({ visible: false }));
  hamHit.position.set(-0.012, 0.02, 0);
  hamP.add(hamHit);

  // --- Swing-Out Crane/Yoke + True Fluted 6-Chamber Cylinder ---
  const cylHolder = new THREE.Group();
  inner.add(cylHolder);
  // Crane arm connecting cylinder axis to lower frame
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.058, 0.012), blued);
  crane.position.set(0.066, -0.024, 0);
  cylHolder.add(crane);
  const cyl = new THREE.Group();
  cylHolder.add(cyl);

  // True fluted cylinder cross-section with 6 circular bore holes
  {
    const sh = new THREE.Shape();
    const N = 240, R = 0.0555, Rc = 0.061, rn = 0.0108;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      let r = R;
      for (let f = 0; f < 6; f++) {
        let d = th - (f + 0.5) * (Math.PI / 3);
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const disc = rn * rn - Rc * Rc * Math.sin(d) ** 2;
        if (disc >= 0 && Math.abs(d) < 1) {
          r = Math.min(r, Rc * Math.cos(d) - Math.sqrt(disc));
        }
      }
      const x = -r * Math.sin(th), y = r * Math.cos(th);
      i ? sh.lineTo(x, y) : sh.moveTo(x, y);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * (Math.PI / 3);
      const p = new THREE.Path();
      p.absarc(-RC * Math.sin(a), RC * Math.cos(a), 0.0126, 0, Math.PI * 2, true);
      sh.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.112,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 5,
      curveSegments: 24
    });
    g.translate(0, 0, -0.056);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    const cb = new THREE.Mesh(g, Object.assign(blued.clone(), { color: new THREE.Color(0x212630) }));
    cb.castShadow = true;
    cb.receiveShadow = true;
    cyl.add(cb);
  }
  // Cylinder stop notches
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * (Math.PI / 3);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.0032, 0.0065), blackM);
    st.position.set(-0.036, 0.0558 * Math.cos(a), 0.0558 * Math.sin(a));
    st.rotation.x = -a;
    cyl.add(st);
  }
  // Center pin & extractor star
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 16), brushed);
  pin.rotation.z = Math.PI / 2;
  cyl.add(pin);
  const star = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.0025, 6), brushed);
  star.rotation.z = Math.PI / 2;
  star.position.x = -0.0605;
  cyl.add(star);

  const bullets = [], chHits = [];
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI / 3), y = RC * Math.cos(a), z = RC * Math.sin(a);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.116, 24), blackM);
    hole.rotation.z = Math.PI / 2;
    hole.position.set(0, y, z);
    cyl.add(hole);

    const b = new THREE.Group();
    b.position.set(0, y, z);
    const rimM = new THREE.Mesh(new THREE.CylinderGeometry(0.0138, 0.0138, 0.0042, 24), brass);
    rimM.rotation.z = Math.PI / 2;
    rimM.position.x = -0.062;
    b.add(rimM);
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0022, 16), brushed);
    pr.rotation.z = Math.PI / 2;
    pr.position.x = -0.0645;
    b.add(pr);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0106, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), lead);
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = 0.058;
    b.add(tip);
    b.visible = false;
    cyl.add(b);
    bullets.push(b);

    const h = new THREE.Mesh(
      new THREE.CircleGeometry(0.016, 24),
      new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, depthWrite: false })
    );
    h.position.set(-0.066, y, z);
    h.rotation.y = -Math.PI / 2;
    h.userData.idx = i;
    cyl.add(h);
    chHits.push(h);
  }

  // --- Muzzle Flash ---
  const MUZZLE = new THREE.Vector3(0.4, RC, 0);
  const flashG = new THREE.Group();
  flashG.position.copy(MUZZLE);
  inner.add(flashG);
  const fMat = new THREE.MeshBasicMaterial({
    color: 0xffc870,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fCone = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.25, 14, 1, true), fMat);
  fCone.rotation.z = Math.PI / 2;
  fCone.position.x = 0.125;
  flashG.add(fCone);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.052), fMat);
    p.position.x = 0.105;
    p.rotation.x = (i * Math.PI) / 4;
    flashG.add(p);
  }
  flashG.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), fMat));

  // Animation state per gun
  const state = {
    root,
    body,
    inner,
    cylHolder,
    cyl,
    hamP,
    trigP,
    hamHit,
    trigHit,
    bullets,
    chHits,
    flashG,
    fMat,
    MUZZLE,
    tPos: new THREE.Vector3(),
    tQ: new THREE.Quaternion(),
    cylTarget: 0,
    cylRate: 14,
    cylOut: 0,
    hamT: 0,
    trigT: 0,
    recoil: 0,
    flashT: 0,
    jitter: 0,
    snap() {
      root.position.copy(this.tPos);
      root.quaternion.copy(this.tQ);
    },
    setPose(pos, dir, roll = 0) {
      const UP = new THREE.Vector3(0, 1, 0);
      const x = dir.clone().normalize();
      const z = new THREE.Vector3().crossVectors(x, UP).normalize();
      const y = new THREE.Vector3().crossVectors(z, x);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll));
      this.tPos.copy(pos);
      this.tQ.copy(q);
    },
    aimAt(pos, target) {
      this.setPose(pos, new THREE.Vector3().subVectors(target, pos));
    },
    update(dt, t) {
      const k = 1 - Math.exp(-dt * 5.5);
      root.position.lerp(this.tPos, k);
      root.quaternion.slerp(this.tQ, k);
      this.recoil += (0 - this.recoil) * (1 - Math.exp(-dt * 7));
      const j = this.jitter;
      inner.position.set(
        -this.recoil * 0.075 + (Math.random() - 0.5) * j,
        (Math.random() - 0.5) * j + Math.sin(t * 23) * j * 0.5,
        (Math.random() - 0.5) * j
      );
      inner.rotation.set(
        (Math.random() - 0.5) * j * 3,
        0,
        this.recoil * 0.72 + (Math.random() - 0.5) * j * 4
      );
      cyl.rotation.x += (this.cylTarget - cyl.rotation.x) * (1 - Math.exp(-dt * this.cylRate));
      cylHolder.position.z += (this.cylOut * 0.085 - cylHolder.position.z) * (1 - Math.exp(-dt * 8));
      cylHolder.rotation.x += (this.cylOut * -0.5 - cylHolder.rotation.x) * (1 - Math.exp(-dt * 8));
      hamP.rotation.z += (this.hamT * 0.75 - hamP.rotation.z) * (1 - Math.exp(-dt * (this.hamT ? 14 : 45)));
      trigP.rotation.z += (this.trigT * -0.45 - trigP.rotation.z) * (1 - Math.exp(-dt * 25));
      this.flashT += (0 - this.flashT) * (1 - Math.exp(-dt * 24));
      fMat.opacity = this.flashT > 0.04 ? this.flashT : 0;
    }
  };
  return state;
}
