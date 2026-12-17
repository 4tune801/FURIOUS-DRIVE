window.FDCars3D = (function () {
  function createWheel(rimStyle, rimColorHex) {
    const wheelGroup = new THREE.Group();

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.78, metalness: 0.1 });
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(rimColorHex || '#cbd5e1'),
      metalness: 0.88,
      roughness: 0.18
    });

    // Rim inner barrel
    const rimRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.33, 20), rimMat);
    rimRing.rotation.z = Math.PI / 2;
    wheelGroup.add(rimRing);

    // Brake disc & caliper
    const discMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 16), discMat);
    disc.rotation.z = Math.PI / 2;
    wheelGroup.add(disc);

    // Spoke pattern based on selected rim
    const spokeCount = rimStyle === 'black_turb' ? 8 : rimStyle === 'gold_split' ? 10 : 5;
    for (let i = 0; i < spokeCount; i++) {
      const angle = (i / spokeCount) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.055, 0.48), rimMat);
      spoke.rotation.x = angle;
      wheelGroup.add(spoke);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);

    return wheelGroup;
  }

  function buildCarMesh(carConfig, custom) {
    const group = new THREE.Group();
    const paintColor = (custom && custom.color) || carConfig.defaultColor;
    const rimId = (custom && custom.rim) || 'spoke5';
    const rimInfo = window.FDData.RIMS.find(r => r.id === rimId) || window.FDData.RIMS[0];

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paintColor),
      metalness: 0.65,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });

    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.45 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x09111f,
      metalness: 0.2,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88
    });

    const isMuscle = carConfig.category === 'MUSCLE';
    const isHyper = carConfig.id === 'kronos_x';
    const bodyWidth = isMuscle ? 2.15 : 2.08;
    const bodyLen = isMuscle ? 4.75 : 4.65;

    // Lower chassis & aero skirt
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth, 0.56, bodyLen), paintMat);
    chassis.position.set(0, 0.58, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Front splitter & hood slope
    const hood = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.94, 0.28, 1.55), paintMat);
    hood.position.set(0, 0.82, 1.38);
    hood.rotation.x = isMuscle ? 0.06 : 0.16;
    hood.castShadow = true;
    group.add(hood);

    // Carbon front lip
    const lip = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.12, 0.45), carbonMat);
    lip.position.set(0, 0.33, bodyLen / 2 - 0.05);
    group.add(lip);

    // Cabin canopy
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(bodyWidth * 0.78, 0.52, isMuscle ? 1.95 : 2.05),
      glassMat
    );
    cabin.position.set(0, 1.08, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    // Roof scoop / stripe accent
    if (isHyper) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 1.55), carbonMat);
      scoop.position.set(0, 1.24, -0.45);
      group.add(scoop);
    } else if (isMuscle) {
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, bodyLen * 0.95), stripeMat);
      stripeL.position.set(-0.22, 0.98, 0.05);
      const stripeR = stripeL.clone();
      stripeR.position.x = 0.22;
      group.add(stripeL, stripeR);
    }

    // Rear diffuser & exhausts
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.92, 0.26, 0.35), carbonMat);
    diffuser.position.set(0, 0.38, -bodyLen / 2 + 0.02);
    group.add(diffuser);

    // Rear wing spoiler
    const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.05, 0.08, 0.44), carbonMat);
    wing.position.set(0, isHyper ? 1.32 : 1.18, -bodyLen / 2 + 0.28);
    wing.rotation.x = -0.12;
    wing.castShadow = true;
    group.add(wing);

    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.2), carbonMat);
    strutL.position.set(-0.65, 1.05, -bodyLen / 2 + 0.3);
    const strutR = strutL.clone();
    strutR.position.x = 0.65;
    group.add(strutL, strutR);

    // Headlights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), headMat);
    headL.position.set(-0.68, 0.68, bodyLen / 2 + 0.01);
    const headR = headL.clone();
    headR.position.x = 0.68;
    group.add(headL, headR);

    // Tail lights (stored for brake glow)
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.08), tailMat);
    tailL.position.set(-0.64, 0.72, -bodyLen / 2 - 0.01);
    const tailR = tailL.clone();
    tailR.position.x = 0.64;
    group.add(tailL, tailR);

    // Nitro Exhaust Flames
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9
    });
    const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 10), flameMat);
    flameL.rotation.x = -Math.PI / 2;
    flameL.position.set(-0.42, 0.42, -bodyLen / 2 - 0.55);
    flameL.visible = false;

    const flameR = flameL.clone();
    flameR.position.x = 0.42;
    flameR.visible = false;
    group.add(flameL, flameR);

    // 4 Wheels
    const wheelOffsets = [
      [-bodyWidth / 2 - 0.04, 0.42, 1.42],
      [bodyWidth / 2 + 0.04, 0.42, 1.42],
      [-bodyWidth / 2 - 0.04, 0.42, -1.42],
      [bodyWidth / 2 + 0.04, 0.42, -1.42]
    ];
    const wheels = wheelOffsets.map(([wx, wy, wz]) => {
      const w = createWheel(rimId, rimInfo.color);
      w.position.set(wx, wy, wz);
      group.add(w);
      return w;
    });

    group.userData = {
      wheels,
      flames: [flameL, flameR],
      tailMat
    };

    return group;
  }

  function buildTrafficCar(colorHex) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.4 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.65, 4.2), mat);
    body.position.y = 0.58;
    body.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 2.2), glass);
    top.position.set(0, 1.12, -0.1);
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.08), tailMat);
    tail.position.set(0, 0.68, -2.11);
    group.add(body, top, tail);
    return group;
  }

  return { buildCarMesh, buildTrafficCar };
})();
