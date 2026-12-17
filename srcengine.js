(function () {
  const Data = window.FDData;
  const Audio = window.FDAudio;
  const Cars3D = window.FDCars3D;

  let state = Data.loadSave();
  Audio.setMuted(state.muted);

  // ---------- DOM HELPERS ----------
  const $ = (id) => document.getElementById(id);
  const screens = {
    home: $('screenHome'),
    garage: $('screenGarage'),
    leaderboard: $('screenLeaderboard'),
    race: $('screenRace')
  };

  let activeScreen = 'home';
  let garageTab = 'cars';
  let garagePreviewCarId = state.selectedCarId;
  let garageYaw = 0.65;
  let isDraggingGarage = false;
  let dragStartX = 0;

  // ---------- THREE.JS CORE ----------
  const canvas = $('gameCanvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 650);

  function resizeRenderer() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resizeRenderer);
  resizeRenderer();

  // ---------- SHARED SCENE CLEANUP ----------
  let sceneRoot = new THREE.Group();
  scene.add(sceneRoot);

  function clearScene() {
    scene.remove(sceneRoot);
    sceneRoot = new THREE.Group();
    scene.add(sceneRoot);
    clearRivalTags();
  }

  // ---------- TOAST & ORIENTATION ----------
  let toastTimer = null;
  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  $('btnForceLandscape').addEventListener('click', async () => {
    Audio.unlock();
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch (e) {
      showToast('Rotate your phone sideways to play');
    }
  });

  // ---------- CURRENCY & HEADER SYNC ----------
  function syncGlobalUI() {
    $('homePlayerName').textContent = state.playerName;
    $('lbPlayerName').textContent = state.playerName;
    $('homeLevel').textContent = state.level;
    $('homeTrophies').textContent = state.trophies.toLocaleString();
    $('uiGC').textContent = state.gc;
    $('uiCC').textContent = state.cc;
    $('garGC').textContent = state.gc;
    $('garCC').textContent = state.cc;
    $('wGC').textContent = state.gc;
    $('wCC').textContent = state.cc;

    const selCar = Data.getCarById(state.selectedCarId);
    $('homeCarLabel').textContent = selCar.name;
    $('tcCarName').textContent = selCar.name;
    $('tcLevel').textContent = state.level;
    $('tcXP').textContent = '+' + state.xp;
    $('tcBestPos').textContent = state.bestPos ? '#' + state.bestPos : '--';

    // Daily 5 GC status
    const msLeft = 86400000 - (Date.now() - (state.lastDailyClaim || 0));
    const dailyBtn = $('btnDailyReward');
    if (msLeft <= 0) {
      dailyBtn.classList.add('notify');
      $('dailyStatus').textContent = 'Ready to claim +5 GC!';
    } else {
      dailyBtn.classList.remove('notify');
      const hrs = Math.ceil(msLeft / 3600000);
      $('dailyStatus').textContent = 'Next claim in ~' + hrs + 'h';
    }
  }

  function claimDailyGC() {
    Audio.unlock();
    const now = Date.now();
    if (now - (state.lastDailyClaim || 0) < 86400000) {
      showToast('Daily 5 GC already claimed today');
      return;
    }
    state.gc += 5;
    state.lastDailyClaim = now;
    Data.writeSave(state);
    Audio.playCoin();
    syncGlobalUI();
    showToast('+5 GC Daily Reward Claimed!');
  }

  // ---------- SCREEN SWITCHER ----------
  function goToScreen(name) {
    Audio.unlock();
    Object.keys(screens).forEach(k => screens[k].classList.remove('active'));
    screens[name].classList.add('active');
    activeScreen = name;

    if (name !== 'race') {
      Audio.stopLoop();
    }

    if (name === 'home') {
      buildHomeScene();
    } else if (name === 'garage') {
      garagePreviewCarId = state.selectedCarId;
      buildGarageScene();
      renderGarageUI();
    } else if (name === 'leaderboard') {
      renderLeaderboardUI();
      renderModesUI();
    } else if (name === 'race') {
      startRaceScene();
    }
    syncGlobalUI();
  }

  // ==========================================================
  // 1. HOME 3D SHOWCASE (Screenshot 4)
  // ==========================================================
  let homeCars = [];
  function buildHomeScene() {
    clearScene();
    scene.background = new THREE.Color(0x1b263b);
    scene.fog = new THREE.FogExp2(0x2d243b, 0.012);

    const hemi = new THREE.HemisphereLight(0xffd6a5, 0x1e293b, 1.0);
    const sun = new THREE.DirectionalLight(0xffb703, 1.9);
    sun.position.set(16, 18, -22);
    sun.castShadow = true;
    sceneRoot.add(hemi, sun);

    // Sunset sky glow disc
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    sunDisc.position.set(18, 14, -95);
    sceneRoot.add(sunDisc);

    // Reflective wet showcase tarmac
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.16, metalness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    sceneRoot.add(floor);

    // Palm tree silhouettes
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 7.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x2b211b })
      );
      trunk.position.set(i * 9, 3.7, -20 - Math.abs(i) * 3);
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 1.6, 7),
        new THREE.MeshStandardMaterial({ color: 0x14331d })
      );
      crown.position.set(trunk.position.x, 7.6, trunk.position.z);
      sceneRoot.add(trunk, crown);
    }

    // Active car + showcase lineup
    homeCars = [];
    const selected = Data.getCarById(state.selectedCarId);
    const others = Data.CARS.filter(c => c.id !== selected.id);
    const lineup = [
      { car: selected, x: 0, z: 0, ry: -0.45 },
      { car: others[0], x: -4.2, z: -2.2, ry: -0.2 },
      { car: others[1], x: 4.3, z: -2.4, ry: -0.7 }
    ];

    lineup.forEach((slot) => {
      if (!slot.car) return;
      const mesh = Cars3D.buildCarMesh(slot.car, state.carCustom[slot.car.id]);
      mesh.position.set(slot.x, 0, slot.z);
      mesh.rotation.y = slot.ry;
      sceneRoot.add(mesh);
      homeCars.push(mesh);
    });

    camera.fov = 52;
    camera.updateProjectionMatrix();
    camera.position.set(0, 2.5, 8.6);
    camera.lookAt(0, 0.85, -1);
  }

  // ==========================================================
  // 2. 3D GARAGE & UPGRADES (Screenshot 3)
  // ==========================================================
  let garageCarMesh = null;
  let garageTurntable = null;

  function buildGarageScene() {
    clearScene();
    scene.background = new THREE.Color(0x0c131f);
    scene.fog = new THREE.FogExp2(0x0c131f, 0.024);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
    const spot1 = new THREE.SpotLight(0xffffff, 2.3, 40, Math.PI / 4, 0.35);
    spot1.position.set(4, 9, 6);
    spot1.castShadow = true;
    const rimLight = new THREE.PointLight(0x38bdf8, 1.5, 22);
    rimLight.position.set(-5, 3, -4);
    sceneRoot.add(hemi, spot1, rimLight);

    // Workshop floor & lift pad
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 50),
      new THREE.MeshStandardMaterial({ color: 0x161f2e, roughness: 0.32, metalness: 0.5 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    sceneRoot.add(floor);

    garageTurntable = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.65, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.7 })
    );
    pad.position.y = 0.07;
    const neonRing = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.58, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    neonRing.rotation.x = -Math.PI / 2;
    neonRing.position.y = 0.15;
    garageTurntable.add(pad, neonRing);

    const carObj = Data.getCarById(garagePreviewCarId);
    garageCarMesh = Cars3D.buildCarMesh(carObj, state.carCustom[carObj.id]);
    garageCarMesh.position.y = 0.14;
    garageTurntable.add(garageCarMesh);
    garageTurntable.rotation.y = garageYaw;
    sceneRoot.add(garageTurntable);

    camera.fov = 48;
    camera.updateProjectionMatrix();
    camera.position.set(-1.3, 2.05, 6.2);
    camera.lookAt(0.85, 0.85, 0);
  }

  function renderGarageUI() {
    const car = Data.getCarById(garagePreviewCarId);
    const stats = Data.getCarStats(state, car.id);
    const owned = state.ownedCars.includes(car.id);

    $('garCarName').textContent = car.name;
    $('garCarClass').textContent = `${car.category} • TIER ${car.tier}`;
    $('garStars').textContent = '★'.repeat(car.stars) + '☆'.repeat(5 - car.stars);

    const upgSum = stats.upgrades.drift + stats.upgrades.power + stats.upgrades.armor + stats.upgrades.nitro;
    $('garUpgradeSum').textContent = `${upgSum}/${car.maxUpgrade * 4}`;

    const statKeys = [
      ['drift', 'Drift', 260],
      ['power', 'Power', 380],
      ['armor', 'Armor', 320],
      ['nitro', 'Nitro', 260]
    ];

    statKeys.forEach(([key, label, maxScale]) => {
      $('val' + label).textContent = stats.base[key];
      $('bonus' + label).textContent = '+' + stats.bonus[key];
      $('bar' + label + 'Base').style.width = Math.min(80, (stats.base[key] / maxScale) * 100) + '%';
      $('bar' + label + 'Bonus').style.width = Math.min(25, (stats.bonus[key] / maxScale) * 100) + '%';

      const lvl = stats.upgrades[key];
      const cost = Data.getUpgradeCost(lvl);
      const btn = document.querySelector(`.btn-upg[data-upg="${key}"]`);
      if (!owned) {
        btn.textContent = 'LOCKED';
        btn.disabled = true;
      } else if (lvl >= car.maxUpgrade) {
        btn.textContent = 'MAXED';
        btn.disabled = true;
      } else {
        btn.textContent = `+ UPG (${cost} GC)`;
        btn.disabled = false;
        $('cost' + label) && ($('cost' + label).textContent = cost);
      }
    });

    const selectBtn = $('btnBuyOrSelectCar');
    if (!owned) {
      selectBtn.textContent = `BUY (${car.priceGC} GC)`;
      selectBtn.className = 'btn-cyan full';
    } else if (state.selectedCarId === car.id) {
      selectBtn.textContent = 'SELECTED ✓';
      selectBtn.className = 'btn-lime full';
    } else {
      selectBtn.textContent = 'SELECT CAR';
      selectBtn.className = 'btn-lime full';
    }

    // Bottom Strip
    const strip = $('garageStrip');
    strip.innerHTML = '';

    if (garageTab === 'cars' || garageTab === 'upgrade') {
      Data.CARS.forEach(c => {
        const isOwned = state.ownedCars.includes(c.id);
        const div = document.createElement('button');
        div.className = 'strip-card' + (c.id === garagePreviewCarId ? ' active' : '');
        div.innerHTML = `<span>${c.name}</span><small style="color:${isOwned ? '#a3e635' : '#facc15'}">${isOwned ? (state.selectedCarId === c.id ? 'EQUIPPED' : 'OWNED') : c.priceGC + ' GC'}</small>`;
        div.onclick = () => {
          Audio.playBeep(620, 0.05);
          garagePreviewCarId = c.id;
          buildGarageScene();
          renderGarageUI();
        };
        strip.appendChild(div);
      });
    } else if (garageTab === 'rims') {
      const curRim = (state.carCustom[garagePreviewCarId] || {}).rim;
      Data.RIMS.forEach(r => {
        const isOwned = state.ownedRims.includes(r.id);
        const div = document.createElement('button');
        div.className = 'strip-card' + (curRim === r.id ? ' active' : '');
        div.innerHTML = `<div class="swatch" style="background:${r.color}"></div><span>${r.name}</span><small style="color:#facc15">${isOwned ? (curRim === r.id ? 'ON' : 'OWNED') : r.priceGC + ' GC'}</small>`;
        div.onclick = () => {
          if (!state.ownedCars.includes(garagePreviewCarId)) return showToast('Unlock this car first');
          if (!isOwned) {
            if (state.gc < r.priceGC) return showToast('Need ' + r.priceGC + ' GC');
            state.gc -= r.priceGC;
            state.ownedRims.push(r.id);
            Audio.playCoin();
          } else {
            Audio.playBeep(700, 0.05);
          }
          state.carCustom[garagePreviewCarId].rim = r.id;
          Data.writeSave(state);
          buildGarageScene();
          renderGarageUI();
          syncGlobalUI();
        };
        strip.appendChild(div);
      });
    } else if (garageTab === 'paint') {
      const curColor = (state.carCustom[garagePreviewCarId] || {}).color;
      Data.PAINTS.forEach(p => {
        const isOwned = state.ownedPaints.includes(p.id);
        const div = document.createElement('button');
        div.className = 'strip-card' + (curColor === p.hex ? ' active' : '');
        div.innerHTML = `<div class="swatch" style="background:${p.hex}"></div><span>${p.name}</span><small style="color:#facc15">${isOwned ? (curColor === p.hex ? 'ON' : 'OWNED') : p.priceGC + ' GC'}</small>`;
        div.onclick = () => {
          if (!state.ownedCars.includes(garagePreviewCarId)) return showToast('Unlock this car first');
          if (!isOwned) {
            if (state.gc < p.priceGC) return showToast('Need ' + p.priceGC + ' GC');
            state.gc -= p.priceGC;
            state.ownedPaints.push(p.id);
            Audio.playCoin();
          } else {
            Audio.playBeep(700, 0.05);
          }
          state.carCustom[garagePreviewCarId].color = p.hex;
          Data.writeSave(state);
          buildGarageScene();
          renderGarageUI();
          syncGlobalUI();
        };
        strip.appendChild(div);
      });
    }
  }

  // Touch drag to spin 3D Garage car
  canvas.addEventListener('pointerdown', (e) => {
    if (activeScreen !== 'garage') return;
    isDraggingGarage = true;
    dragStartX = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDraggingGarage || activeScreen !== 'garage') return;
    const dx = e.clientX - dragStartX;
    dragStartX = e.clientX;
    garageYaw += dx * 0.01;
    if (garageTurntable) garageTurntable.rotation.y = garageYaw;
  });
  window.addEventListener('pointerup', () => { isDraggingGarage = false; });

  // ==========================================================
  // 3. LEADERBOARD & MODES UI (Screenshot 2)
  // ==========================================================
  function renderLeaderboardUI() {
    const sorted = state.leaderboard.slice().sort((a, b) => a.timeMs - b.timeMs);
    const wrap = $('lbRows');
    wrap.innerHTML = '';
    sorted.forEach((row, idx) => {
      const rank = idx + 1;
      const isMe = row.name === state.playerName;
      const el = document.createElement('div');
      el.className = `lb-row rank-${rank}` + (isMe ? ' me' : '');
      el.innerHTML = `<span>${rank}</span><span>${row.name}</span><span>${row.car}</span><span>${Data.formatTime(row.timeMs)}</span>`;
      wrap.appendChild(el);
    });
  }

  function renderModesUI() {
    const grid = $('modesGrid');
    grid.innerHTML = '';
    Data.MODES.forEach(m => {
      const card = document.createElement('button');
      card.className = 'mode-card' + (state.selectedModeId === m.id ? ' selected' : '');
      card.innerHTML = `
        <h4>${m.name}</h4>
        <p>${m.desc}</p>
        <div class="mode-reward">${m.type} • +${m.rewardGC} GC / +${m.rewardXP} XP</div>
      `;
      card.onclick = () => {
        Audio.playBeep(680, 0.05);
        state.selectedModeId = m.id;
        Data.writeSave(state);
        renderModesUI();
      };
      grid.appendChild(card);
    });

    const curMode = Data.MODES.find(m => m.id === state.selectedModeId) || Data.MODES[0];
    $('tcTrackName').textContent = curMode.name;
    $('tcTrackLoc').textContent = `${curMode.laps} LAPS • ${curMode.type}`;
    $('tcStars').textContent = curMode.aiSkill >= 1 ? '★★★★☆' : '★★★☆☆';
  }

  // ==========================================================
  // 4. 3D HIGHWAY RACING ENGINE (Screenshot 1)
  // ==========================================================
  const ROAD_WIDTH = 14.5;
  const SEG_LEN = 12;
  const VISIBLE_SEGS = 42;
  let raceState = null;
  let rivalTagEls = [];

  function clearRivalTags() {
    rivalTagEls.forEach(el => el.remove());
    rivalTagEls = [];
  }

  function roadCurveAt(z) {
    return Math.sin(z * 0.008) * 7.5 + Math.cos(z * 0.0035) * 4.5;
  }

  const input = { left: false, right: false, gas: false, brake: false, nitro: false, rear: false };

  function bindHoldButton(el, key) {
    const onDown = (e) => {
      e.preventDefault();
      Audio.unlock();
      input[key] = true;
      el.classList.add('pressed', 'active');
    };
    const onUp = (e) => {
      e.preventDefault();
      input[key] = false;
      el.classList.remove('pressed', 'active');
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointerleave', onUp);
    el.addEventListener('pointercancel', onUp);
  }

  bindHoldButton($('btnSteerLeft'), 'left');
  bindHoldButton($('btnSteerRight'), 'right');
  bindHoldButton($('btnGas'), 'gas');
  bindHoldButton($('btnBrake'), 'brake');
  bindHoldButton($('btnNitro'), 'nitro');

  $('btnRearCam').addEventListener('pointerdown', (e) => { e.preventDefault(); input.rear = true; });
  $('btnRearCam').addEventListener('pointerup', () => { input.rear = false; });
  $('btnRearCam').addEventListener('pointerleave', () => { input.rear = false; });

  window.addEventListener('keydown', (e) => {
    if (activeScreen !== 'race') return;
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w') input.gas = true;
    if (e.key === 'ArrowDown' || e.key === 's') input.brake = true;
    if (e.key === ' ' || e.key === 'Shift') input.nitro = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w') input.gas = false;
    if (e.key === 'ArrowDown' || e.key === 's') input.brake = false;
    if (e.key === ' ' || e.key === 'Shift') input.nitro = false;
  });

  function showRaceAlert(text) {
    const el = $('raceAlert');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 1700);
  }

  function startRaceScene() {
    clearScene();
    $('raceModal').classList.remove('show');
    input.left = input.right = input.gas = input.brake = input.nitro = input.rear = false;

    const mode = Data.MODES.find(m => m.id === state.selectedModeId) || Data.MODES[0];
    const carCfg = Data.getCarById(state.selectedCarId);
    const carStats = Data.getCarStats(state, carCfg.id).total;

    // Bright coastal daylight sky & sunlight (Screenshot 1)
    scene.background = new THREE.Color(0x7cc6fe);
    scene.fog = new THREE.Fog(0x9bd7ff, 110, 420);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x5c7a52, 1.05);
    const sun = new THREE.DirectionalLight(0xfff1c9, 1.6);
    sun.position.set(25, 38, 40);
    sun.castShadow = true;
    sceneRoot.add(hemi, sun);

    // Sun glow orb
    const sunOrb = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc })
    );
    sunOrb.position.set(35, 58, 360);
    sceneRoot.add(sunOrb);

    // Build Player 3D Car
    const playerMesh = Cars3D.buildCarMesh(carCfg, state.carCustom[carCfg.id]);
    sceneRoot.add(playerMesh);

    // Build Road Segment Pool
    const roadSegs = [];
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x383e47, roughness: 0.55 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7744, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.65, roughness: 0.35 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
    const treeTopMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f });
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
    const signMat = new THREE.MeshBasicMaterial({ color: 0x15803d });

    for (let i = 0; i < VISIBLE_SEGS; i++) {
      const seg = new THREE.Group();

      const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, SEG_LEN + 0.3), roadMat);
      asphalt.rotation.x = -Math.PI / 2;
      asphalt.receiveShadow = true;
      seg.add(asphalt);

      const terrain = new THREE.Mesh(new THREE.PlaneGeometry(140, SEG_LEN + 0.3), grassMat);
      terrain.rotation.x = -Math.PI / 2;
      terrain.position.y = -0.04;
      seg.add(terrain);

      // Lane dashes
      if (i % 2 === 0) {
        const dashL = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 5), lineMat);
        dashL.rotation.x = -Math.PI / 2;
        dashL.position.set(-ROAD_WIDTH / 6, 0.02, 0);
        const dashR = dashL.clone();
        dashR.position.x = ROAD_WIDTH / 6;
        seg.add(dashL, dashR);
      }

      // Guardrails
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.7, SEG_LEN + 0.2), railMat);
      railL.position.set(-ROAD_WIDTH / 2 - 0.3, 0.45, 0);
      const railR = railL.clone();
      railR.position.x = ROAD_WIDTH / 2 + 0.3;
      seg.add(railL, railR);

      // Roadside trees / hill rocks
      if (i % 3 === 0) {
        const side = i % 2 === 0 ? 1 : -1;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.2, 6), treeTrunkMat);
        trunk.position.set(side * (ROAD_WIDTH / 2 + 4.5), 1.6, 0);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2), treeTopMat);
        foliage.position.set(trunk.position.x, 4.1, 0);
        seg.add(trunk, foliage);
      }

      // Overhead Highway Gantry every 14 segments
      if (i % 14 === 0) {
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.5, 0.4), gantryMat);
        postL.position.set(-ROAD_WIDTH / 2 - 0.9, 3.2, 0);
        const postR = postL.clone();
        postR.position.x = ROAD_WIDTH / 2 + 0.9;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 2.2, 0.45, 0.45), gantryMat);
        beam.position.set(0, 6.2, 0);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 0.2), signMat);
        signBoard.position.set(0, 6.1, -0.25);
        seg.add(postL, postR, beam, signBoard);
      }

      sceneRoot.add(seg);
      roadSegs.push(seg);
    }

    // Spawn 3 AI Rivals
    const rivalNames = ['SKYLIGHT', 'JUSTIN COREY', 'EUGENE MEND.'];
    const rivalCarIds = ['kronos_x', 'solaris_gt', 'viper_v8'];
    const rivalColors = ['#f8fafc', '#f97316', '#38bdf8'];

    const rivals = rivalNames.map((name, idx) => {
      const rCar = Data.getCarById(rivalCarIds[idx]);
      const rMesh = Cars3D.buildCarMesh(rCar, { color: rivalColors[idx], rim: 'spoke5' });
      sceneRoot.add(rMesh);

      const tag = document.createElement('div');
      tag.style.cssText = 'position:fixed;z-index:12;pointer-events:none;font-size:11px;font-weight:900;text-shadow:0 2px 5px #000;color:#fff;transform:translate(-50%,-100%);white-space:nowrap;';
      screens.race.appendChild(tag);
      rivalTagEls.push(tag);

      return {
        name,
        mesh: rMesh,
        tag,
        z: 18 + idx * 14,
        laneX: (idx - 1) * 3.4,
        speed: (60 + idx * 4) * mode.aiSkill,
        baseTarget: (68 + (2 - idx) * 3.5) * mode.aiSkill
      };
    });

    // Spawn Highway Traffic
    const trafficColors = [0xe11d48, 0x2563eb, 0xfacc15, 0x10b981, 0x94a3b8];
    const traffic = [];
    for (let i = 0; i < mode.trafficDensity; i++) {
      const tMesh = Cars3D.buildTrafficCar(trafficColors[i % trafficColors.length]);
      sceneRoot.add(tMesh);
      traffic.push({
        mesh: tMesh,
        z: 75 + i * 62,
        laneX: ((i % 3) - 1) * 4.2,
        speed: 24 + (i % 3) * 5,
        nearMissed: false
      });
    }

    const maxSpeedMPS = (240 + (carStats.power - 195) * 0.65) / 3.6;
    const accelRate = 22 + (carStats.power - 195) * 0.11;
    const handlingRate = 11.5 + (carStats.drift - 105) * 0.08;
    const armorFactor = Math.max(0.35, 1 - (carStats.armor - 150) * 0.0022);
    const nitroCap = 100 + (carStats.nitro - 105) * 0.4;

    $('hudTotalLaps').textContent = mode.laps;
    $('hudMissionBanner').textContent = mode.missionText;
    $('btnAutoGas').textContent = 'AUTO GAS: ' + (state.autoGas ? 'ON' : 'OFF');
    $('btnAutoGas').classList.toggle('on', state.autoGas);

    raceState = {
      mode,
      paused: false,
      finished: false,
      elapsedMs: 0,
      playerZ: 0,
      playerX: 0,
      speed: 0,
      maxSpeedMPS,
      accelRate,
      handlingRate,
      armorFactor,
      nos: nitroCap,
      nosMax: nitroCap,
      driftPoints: 0,
      topSpeedKPH: 0,
      speedtrapHit: false,
      speedtrapZ: mode.trackLen * 0.65,
      shake: 0,
      playerMesh,
      roadSegs,
      rivals,
      traffic
    };

    showRaceAlert('3... 2... 1... GO!');
    Audio.playBeep(880, 0.18);
  }

  function finishRace(pos) {
    if (!raceState || raceState.finished) return;
    raceState.finished = true;
    Audio.stopLoop();
    Audio.playCoin();

    const m = raceState.mode;
    let missionSuccess = true;
    if (m.targetSpeed && raceState.topSpeedKPH < m.targetSpeed) missionSuccess = false;
    if (m.targetDrift && raceState.driftPoints < m.targetDrift) missionSuccess = false;
    if (m.targetSpeed && pos > 2) missionSuccess = false;

    const posMulti = pos === 1 ? 1 : pos === 2 ? 0.7 : pos === 3 ? 0.45 : 0.25;
    const earnedGC = Math.round(m.rewardGC * posMulti) + (missionSuccess && (m.targetSpeed || m.targetDrift) ? 12 : 0);
    const earnedXP = Math.round(m.rewardXP * posMulti);

    state.gc += earnedGC;
    state.xp += earnedXP;
    while (state.xp >= state.level * 120) {
      state.xp -= state.level * 120;
      state.level += 1;
    }
    if (!state.bestPos || pos < state.bestPos) state.bestPos = pos;
    if (pos === 1) state.trophies += 25;

    // Update Leaderboard
    const carName = Data.getCarById(state.selectedCarId).name;
    const existing = state.leaderboard.find(r => r.name === state.playerName);
    if (!existing) {
      state.leaderboard.push({ name: state.playerName, car: carName, timeMs: raceState.elapsedMs });
    } else if (raceState.elapsedMs < existing.timeMs) {
      existing.timeMs = raceState.elapsedMs;
      existing.car = carName;
    }
    Data.writeSave(state);
    syncGlobalUI();

    $('modalTitle').textContent = pos === 1 ? '🏆 1ST PLACE VICTORY!' : `FINISHED #${pos}`;
    $('modalBody').innerHTML = `
      <div>TIME: <b>${Data.formatTime(raceState.elapsedMs)}</b></div>
      <div>TOP SPEED: <b>${Math.round(raceState.topSpeedKPH)} KPH</b> • DRIFT: <b>${Math.round(raceState.driftPoints)}</b></div>
      <div style="margin-top:8px;color:#a3e635;font-weight:900;">+${earnedGC} GC &nbsp;|&nbsp; +${earnedXP} XP</div>
      ${!missionSuccess ? '<div style="color:#f87171;font-size:11px;margin-top:4px;">Mission target missed — bonus skipped</div>' : ''}
    `;
    $('btnModalResume').style.display = 'none';
    $('raceModal').classList.add('show');
  }

  function drawMinimap(playerProgress, rivalsProgress) {
    const mc = $('minimapCanvas');
    const mctx = mc.getContext('2d');
    mctx.clearRect(0, 0, mc.width, mc.height);

    // Loop path
    mctx.strokeStyle = 'rgba(255,255,255,0.45)';
    mctx.lineWidth = 4;
    mctx.beginPath();
    mctx.ellipse(48, 48, 34, 24, -0.35, 0, Math.PI * 2);
    mctx.stroke();

    function ptOnLoop(t) {
      const ang = t * Math.PI * 2 - Math.PI / 2;
      const lx = Math.cos(ang) * 34;
      const ly = Math.sin(ang) * 24;
      const rot = -0.35;
      return [
        48 + lx * Math.cos(rot) - ly * Math.sin(rot),
        48 + lx * Math.sin(rot) + ly * Math.cos(rot)
      ];
    }

    rivalsProgress.forEach((rp) => {
      const [rx, ry] = ptOnLoop(rp % 1);
      mctx.fillStyle = '#38bdf8';
      mctx.beginPath();
      mctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      mctx.fill();
    });

    const [px, py] = ptOnLoop(playerProgress % 1);
    mctx.fillStyle = '#facc15';
    mctx.beginPath();
    mctx.arc(px, py, 5, 0, Math.PI * 2);
    mctx.fill();
  }

  // ==========================================================
  // 5. MAIN ANIMATION LOOP
  // ==========================================================
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (activeScreen === 'home') {
      camera.position.x = Math.sin(now * 0.00045) * 1.4;
      camera.lookAt(0, 0.85, -1);
    } else if (activeScreen === 'garage' && garageTurntable && !isDraggingGarage) {
      garageYaw += dt * 0.35;
      garageTurntable.rotation.y = garageYaw;
    } else if (activeScreen === 'race' && raceState && !raceState.paused && !raceState.finished) {
      updateRace(dt);
    }

    renderer.render(scene, camera);
  }

  function updateRace(dt) {
    const rs = raceState;
    rs.elapsedMs += dt * 1000;

    const throttle = input.gas || state.autoGas;
    const isNitro = input.nitro && rs.nos > 1 && rs.speed > 10;

    if (isNitro) {
      rs.nos = Math.max(0, rs.nos - dt * 28);
    } else {
      rs.nos = Math.min(rs.nosMax, rs.nos + dt * 7.5);
    }

    const boostMult = isNitro ? 1.24 : 1.0;
    const topSpeed = rs.maxSpeedMPS * boostMult;

    if (input.brake) {
      rs.speed = Math.max(0, rs.speed - 44 * dt);
    } else if (throttle) {
      rs.speed = Math.min(topSpeed, rs.speed + rs.accelRate * (isNitro ? 1.65 : 1) * dt);
    } else {
      rs.speed = Math.max(0, rs.speed - 12 * dt);
    }

    // Steering & Drift
    const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const speedFactor = Math.min(1, rs.speed / 28);
    rs.playerX += steerDir * rs.handlingRate * speedFactor * dt;

    // Drift points when cornering fast
    const isDrifting = Math.abs(steerDir) > 0 && rs.speed > 36;
    if (isDrifting) {
      rs.driftPoints += dt * 110 * speedFactor;
    }

    // Guardrail collision clamp
    const halfLimit = ROAD_WIDTH / 2 - 1.25;
    if (Math.abs(rs.playerX) > halfLimit) {
      rs.playerX = Math.sign(rs.playerX) * halfLimit;
      if (rs.speed > 20) {
        rs.speed *= 0.96;
        rs.shake = 0.25;
      }
    }

    rs.playerZ += rs.speed * dt;
    const curveOffset = roadCurveAt(rs.playerZ);

    // Position player car & animate wheels/flames/brake lights
    rs.playerMesh.position.set(curveOffset + rs.playerX, 0, rs.playerZ);
    rs.playerMesh.rotation.y = steerDir * 0.14;
    rs.playerMesh.rotation.z = -steerDir * 0.05;

    const ud = rs.playerMesh.userData;
    ud.wheels.forEach(w => { w.rotation.x += rs.speed * dt * 1.4; });
    ud.flames.forEach(f => {
      f.visible = isNitro;
      if (isNitro) f.scale.y = 0.8 + Math.random() * 0.5;
    });
    ud.tailMat.color.setHex(input.brake ? 0xff6b6b : 0xdc2626);

    // Position Road Segments relative to playerZ
    const baseSegIdx = Math.floor(rs.playerZ / SEG_LEN) - 4;
    for (let i = 0; i < rs.roadSegs.length; i++) {
      const segZ = (baseSegIdx + i) * SEG_LEN;
      const cx = roadCurveAt(segZ);
      const nextCx = roadCurveAt(segZ + SEG_LEN);
      const seg = rs.roadSegs[i];
      seg.position.set(cx, 0, segZ);
      seg.rotation.y = Math.atan2(nextCx - cx, SEG_LEN);
    }

    // Update AI Rivals
    rs.rivals.forEach((rv, i) => {
      const rubberBand = rv.z < rs.playerZ - 35 ? 1.12 : rv.z > rs.playerZ + 60 ? 0.9 : 1.0;
      const targetSpd = rv.baseTarget * rubberBand;
      rv.speed += (targetSpd - rv.speed) * dt * 1.5;
      rv.z += rv.speed * dt;

      const rCurve = roadCurveAt(rv.z);
      rv.mesh.position.set(rCurve + rv.laneX, 0, rv.z);
      rv.mesh.userData.wheels.forEach(w => { w.rotation.x += rv.speed * dt * 1.4; });

      // Rival collision check
      if (Math.abs(rv.z - rs.playerZ) < 4.2 && Math.abs((rCurve + rv.laneX) - (curveOffset + rs.playerX)) < 2.1) {
        rs.speed *= 0.82;
        rs.playerX += Math.sign(rs.playerX - rv.laneX || 1) * 1.2;
        rs.shake = 0.4;
        Audio.playCrash();
      }
    });

    // Update Traffic Cars
    rs.traffic.forEach((tr) => {
      tr.z += tr.speed * dt;
      if (tr.z < rs.playerZ - 25) {
        tr.z = rs.playerZ + 260 + Math.random() * 140;
        tr.laneX = (Math.floor(Math.random() * 3) - 1) * 4.2;
        tr.nearMissed = false;
      }
      const tCurve = roadCurveAt(tr.z);
      tr.mesh.position.set(tCurve + tr.laneX, 0, tr.z);

      const dz = Math.abs(tr.z - rs.playerZ);
      const dx = Math.abs(tr.laneX - rs.playerX);
      if (dz < 4.0 && dx < 1.95) {
        rs.speed *= (1 - 0.45 * rs.armorFactor);
        rs.shake = 0.6;
        tr.z += 22;
        Audio.playCrash();
        showRaceAlert('COLLISION!');
      } else if (!tr.nearMissed && dz < 4.5 && dx < 3.1 && rs.speed > 42) {
        tr.nearMissed = true;
        rs.driftPoints += 120;
        rs.nos = Math.min(rs.nosMax, rs.nos + 12);
        showRaceAlert('NEAR MISS +120!');
      }
    });

    // Speed & Lap Stats
    const kph = rs.speed * 3.6;
    if (kph > rs.topSpeedKPH) rs.topSpeedKPH = kph;

    const totalDist = rs.mode.trackLen * rs.mode.laps;
    const lapLen = rs.mode.trackLen;
    const currentLap = Math.min(rs.mode.laps, Math.floor(rs.playerZ / lapLen) + 1);

    if (!rs.speedtrapHit && (rs.playerZ % lapLen) > rs.speedtrapZ * 0.5) {
      rs.speedtrapHit = true;
      showRaceAlert(`SPEEDTRAP ${Math.round(kph)} KM/H!`);
    }

    // Calculate Race Position & Floating Rival Tags
    const standings = [{ name: state.playerName, z: rs.playerZ, spd: kph, me: true }];
    rs.rivals.forEach(rv => standings.push({ name: rv.name, z: rv.z, spd: rv.speed * 3.6, me: false, rv }));
    standings.sort((a, b) => b.z - a.z);

    const myRank = standings.findIndex(s => s.me) + 1;

    // Camera Follow (with FOV speed pull & rear mirror support)
    const targetFov = isNitro ? 73 : 56 + (kph / 320) * 10;
    camera.fov += (targetFov - camera.fov) * 0.1;
    camera.updateProjectionMatrix();

    rs.shake = Math.max(0, rs.shake - dt * 2.2);
    const sx = (Math.random() - 0.5) * rs.shake;
    const sy = (Math.random() - 0.5) * rs.shake;

    if (input.rear) {
      camera.position.set(curveOffset + rs.playerX, 2.35, rs.playerZ + 5.2);
      camera.lookAt(curveOffset + rs.playerX, 1.0, rs.playerZ - 25);
    } else {
      camera.position.set(curveOffset + rs.playerX * 0.8 + sx, 2.45 + sy, rs.playerZ - 6.8);
      camera.lookAt(curveOffset + rs.playerX * 0.9, 1.15, rs.playerZ + 18);
    }

    // Project 3D Rival Position Tags onto Screen (Screenshot 1)
    const w = window.innerWidth;
    const h = window.innerHeight;
    standings.forEach((s, idx) => {
      if (s.me || !s.rv) return;
      const dist = s.rv.z - rs.playerZ;
      if (dist > 2 && dist < 130 && !input.rear) {
        const posVec = s.rv.mesh.position.clone();
        posVec.y += 2.1;
        posVec.project(camera);
        if (posVec.z < 1) {
          s.rv.tag.style.display = 'block';
          s.rv.tag.style.left = ((posVec.x * 0.5 + 0.5) * w) + 'px';
          s.rv.tag.style.top = ((-posVec.y * 0.5 + 0.5) * h) + 'px';
          s.rv.tag.textContent = `${idx + 1} • ${s.name}`;
          return;
        }
      }
      s.rv.tag.style.display = 'none';
    });

    // Update HUD
    const gear = Math.min(6, Math.max(1, Math.ceil((kph / 310) * 6)));
    $('hudSpeed').textContent = Math.round(kph);
    $('hudGear').textContent = gear;
    $('hudPos').textContent = myRank;
    $('hudLap').textContent = currentLap;
    $('hudTime').textContent = Data.formatTime(rs.elapsedMs);
    $('hudDriftPts').textContent = Math.round(rs.driftPoints);

    const rpmRatio = Math.min(1, ((kph / 310) * 6) % 1 || (kph > 270 ? 0.95 : 0.15));
    const needleAngle = -125 + rpmRatio * 250;
    $('rpmNeedle').setAttribute('transform', `rotate(${needleAngle} 80 80)`);

    const nosFrac = rs.nos / rs.nosMax;
    $('nosArc').setAttribute('stroke-dashoffset', String(452 * (1 - nosFrac * 0.72)));

    const stWrap = $('hudStandings');
    stWrap.innerHTML = standings.map((s, idx) =>
      `<div class="standing-row${s.me ? ' me' : ''}"><span>${idx + 1}</span><span>${s.name}</span><span>${Math.round(s.spd)}</span></div>`
    ).join('');

    drawMinimap(rs.playerZ / lapLen, rs.rivals.map(r => r.z / lapLen));
    Audio.updateRaceAudio(Math.min(1, kph / 300), gear, isNitro, isDrifting ? 0.7 : 0);

    if (rs.playerZ >= totalDist) {
      finishRace(myRank);
    }
  }

  // ==========================================================
  // BUTTON EVENT WIRING
  // ==========================================================
  document.querySelectorAll('.hex-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = btn.dataset.nav;
      if (nav === 'shop' || nav === 'garage') garageTab = 'cars';
      if (nav === 'customise') garageTab = 'paint';
      if (nav === 'upgrade') garageTab = 'upgrade';
      document.querySelectorAll('.g-tab').forEach(t => t.classList.toggle('active', t.dataset.gtab === garageTab));
      goToScreen('garage');
    });
  });

  $('btnHomeRace').addEventListener('click', () => goToScreen('race'));
  $('btnGarageRace').addEventListener('click', () => goToScreen('race'));
  $('btnGarageBack').addEventListener('click', () => goToScreen('home'));
  $('btnDailyReward').addEventListener('click', claimDailyGC);
  $('btnClaimDaily').addEventListener('click', claimDailyGC);

  $('btnOpenLeaderboard').addEventListener('click', () => {
    goToScreen('leaderboard');
    document.querySelector('.c-tab[data-ctab="leaderboard"]').click();
  });

  $('btnOpenWallet').addEventListener('click', () => {
    goToScreen('leaderboard');
    document.querySelector('.c-tab[data-ctab="wallet"]').click();
  });

  $('btnOpenSettings').addEventListener('click', () => {
    Audio.unlock();
    state.muted = !state.muted;
    Audio.setMuted(state.muted);
    Data.writeSave(state);
    showToast(state.muted ? 'Audio Muted' : 'Audio Enabled');
  });

  document.querySelectorAll('.g-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      garageTab = tab.dataset.gtab;
      document.querySelectorAll('.g-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderGarageUI();
    });
  });

  document.querySelectorAll('.btn-upg').forEach(btn => {
    btn.addEventListener('click', () => {
      Audio.unlock();
      const key = btn.dataset.upg;
      const car = Data.getCarById(garagePreviewCarId);
      const u = state.carCustom[car.id].upgrades;
      if (!state.ownedCars.includes(car.id)) return showToast('Unlock car first');
      if (u[key] >= car.maxUpgrade) return showToast('Already maxed');
      const cost = Data.getUpgradeCost(u[key]);
      if (state.gc < cost) return showToast('Not enough GC');
      state.gc -= cost;
      u[key] += 1;
      Data.writeSave(state);
      Audio.playCoin();
      renderGarageUI();
      syncGlobalUI();
      showToast(`${key.toUpperCase()} upgraded!`);
    });
  });

  $('btnBuyOrSelectCar').addEventListener('click', () => {
    Audio.unlock();
    const car = Data.getCarById(garagePreviewCarId);
    if (!state.ownedCars.includes(car.id)) {
      if (state.gc < car.priceGC) return showToast(`Need ${car.priceGC} GC`);
      state.gc -= car.priceGC;
      state.ownedCars.push(car.id);
      state.selectedCarId = car.id;
      Audio.playCoin();
      showToast(`${car.name} Unlocked!`);
    } else {
      state.selectedCarId = car.id;
      Audio.playBeep(760, 0.08);
      showToast(`${car.name} Selected`);
    }
    Data.writeSave(state);
    renderGarageUI();
    syncGlobalUI();
  });

  document.querySelectorAll('.c-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.ctab;
      if (target === 'home') return goToScreen('home');
      document.querySelectorAll('.c-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      $('panelLeaderboard').classList.toggle('active', target === 'leaderboard');
      $('panelModes').classList.toggle('active', target === 'modes');
      $('panelWallet').classList.toggle('active', target === 'wallet');
    });
  });

  $('btnStartSelectedMode').addEventListener('click', () => goToScreen('race'));

  $('btnAutoGas').addEventListener('click', () => {
    state.autoGas = !state.autoGas;
    Data.writeSave(state);
    $('btnAutoGas').textContent = 'AUTO GAS: ' + (state.autoGas ? 'ON' : 'OFF');
    $('btnAutoGas').classList.toggle('on', state.autoGas);
  });

  $('btnPauseRace').addEventListener('click', () => {
    if (!raceState || raceState.finished) return;
    raceState.paused = true;
    Audio.stopLoop();
    $('modalTitle').textContent = 'RACE PAUSED';
    $('modalBody').textContent = 'Take a breather or restart the race.';
    $('btnModalResume').style.display = 'inline-block';
    $('raceModal').classList.add('show');
  });

  $('btnModalResume').addEventListener('click', () => {
    if (!raceState) return;
    raceState.paused = false;
    $('raceModal').classList.remove('show');
  });
  $('btnModalRestart').addEventListener('click', () => startRaceScene());
  $('btnModalQuit').addEventListener('click', () => {
    $('raceModal').classList.remove('show');
    goToScreen('home');
  });

  // Boot Game
  goToScreen('home');
  requestAnimationFrame(animate);
})();
