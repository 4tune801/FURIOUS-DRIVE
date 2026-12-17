window.FDData = (function () {
  const SAVE_KEY = 'furious_drive_save_v1';

  const CARS = [
    {
      id: 'apex_gtr',
      name: 'APEX GT-R',
      category: 'SPORTS',
      tier: 1,
      stars: 2,
      priceGC: 0,
      defaultColor: '#e11d48',
      maxUpgrade: 4,
      base: { drift: 105, power: 195, armor: 160, nitro: 105 }
    },
    {
      id: 'viper_v8',
      name: 'DOMINATOR V8',
      category: 'MUSCLE',
      tier: 2,
      stars: 3,
      priceGC: 60,
      defaultColor: '#0284c7',
      maxUpgrade: 4,
      base: { drift: 120, power: 225, armor: 210, nitro: 115 }
    },
    {
      id: 'solaris_gt',
      name: 'SOLARIS LA-GT',
      category: 'SUPERCAR',
      tier: 3,
      stars: 4,
      priceGC: 130,
      defaultColor: '#f97316',
      maxUpgrade: 4,
      base: { drift: 145, power: 260, armor: 175, nitro: 145 }
    },
    {
      id: 'kronos_x',
      name: 'KRONOS HYPER X',
      category: 'SUPERCAR',
      tier: 4,
      stars: 5,
      priceGC: 240,
      defaultColor: '#f8fafc',
      maxUpgrade: 4,
      base: { drift: 165, power: 295, armor: 195, nitro: 170 }
    }
  ];

  const RIMS = [
    { id: 'spoke5', name: '5-SPOKE ALLOY', priceGC: 0, color: '#cbd5e1' },
    { id: 'black_turb', name: 'STEALTH TURBO', priceGC: 15, color: '#1e293b' },
    { id: 'gold_split', name: 'GOLD FORGED', priceGC: 25, color: '#facc15' },
    { id: 'cyber_cyan', name: 'CYBER AERO', priceGC: 30, color: '#38bdf8' },
    { id: 'chrome_dish', name: 'CHROME PRO', priceGC: 35, color: '#f8fafc' }
  ];

  const PAINTS = [
    { id: 'crimson', name: 'CRIMSON RED', hex: '#dc2626', priceGC: 0 },
    { id: 'pearl', name: 'PEARL WHITE', hex: '#f1f5f9', priceGC: 10 },
    { id: 'cobalt', name: 'RACING BLUE', hex: '#0284c7', priceGC: 10 },
    { id: 'sunset', name: 'SUNSET ORANGE', hex: '#f97316', priceGC: 15 },
    { id: 'cyan', name: 'TURBO CYAN', hex: '#06b6d4', priceGC: 20 },
    { id: 'lime', name: 'TOXIC LIME', hex: '#84cc16', priceGC: 20 },
    { id: 'stealth', name: 'CARBON BLACK', hex: '#18181b', priceGC: 25 },
    { id: 'gold', name: 'CHAMPION GOLD', hex: '#eab308', priceGC: 35 }
  ];

  const MODES = [
    {
      id: 'quick',
      name: 'COASTAL CIRCUIT',
      type: 'QUICK RACE',
      desc: '2-lap coastal highway race vs 3 rivals & live traffic.',
      laps: 2,
      trackLen: 2600,
      aiSkill: 0.92,
      trafficDensity: 12,
      rewardGC: 20,
      rewardXP: 55,
      missionText: 'Finish 1st for max GC payout'
    },
    {
      id: 'mission_speed',
      name: 'SPEEDTRAP 290',
      type: 'MISSION',
      desc: 'Hit 290+ KPH in the speedtrap zone and finish Top 2.',
      laps: 2,
      trackLen: 2800,
      aiSkill: 0.96,
      trafficDensity: 14,
      rewardGC: 32,
      rewardXP: 85,
      targetSpeed: 290,
      missionText: 'OBJECTIVE: Hit 290 KPH + Top 2'
    },
    {
      id: 'mission_drift',
      name: 'DRIFT OVERDRIVE',
      type: 'CHALLENGE',
      desc: 'Chain high-speed corners to score 1,000+ Drift Points.',
      laps: 2,
      trackLen: 2700,
      aiSkill: 0.95,
      trafficDensity: 10,
      rewardGC: 35,
      rewardXP: 90,
      targetDrift: 1000,
      missionText: 'OBJECTIVE: 1,000 Drift Points'
    },
    {
      id: 'tournament_cup',
      name: 'SUNSET PRO CUP',
      type: 'TOURNAMENT',
      desc: '3-lap elite showdown. Online CC entry connects in Stage 4.',
      laps: 3,
      trackLen: 3000,
      aiSkill: 1.05,
      trafficDensity: 16,
      rewardGC: 50,
      rewardXP: 140,
      missionText: 'TOURNAMENT: Beat Elite Rivals'
    }
  ];

  const DEFAULT_LB = [
    { name: 'SKYLIGHT', car: 'KRONOS HYPER X', timeMs: 64210 },
    { name: 'JUSTIN COREY', car: 'SOLARIS LA-GT', timeMs: 67840 },
    { name: 'EUGENE MEND.', car: 'DOMINATOR V8', timeMs: 71390 },
    { name: 'LUKE FUNES', car: 'APEX GT-R', timeMs: 75120 },
    { name: 'LILY TAN', car: 'SOLARIS LA-GT', timeMs: 78650 }
  ];

  function createDefaultSave() {
    return {
      playerName: 'RACER_01',
      level: 1,
      xp: 0,
      trophies: 1250,
      gc: 40,
      cc: 0,
      lastDailyClaim: 0,
      selectedCarId: 'apex_gtr',
      selectedModeId: 'quick',
      autoGas: false,
      muted: false,
      ownedCars: ['apex_gtr'],
      ownedRims: ['spoke5'],
      ownedPaints: ['crimson'],
      carCustom: {
        apex_gtr: { color: '#dc2626', rim: 'spoke5', upgrades: { drift: 0, power: 0, armor: 0, nitro: 0 } },
        viper_v8: { color: '#0284c7', rim: 'spoke5', upgrades: { drift: 0, power: 0, armor: 0, nitro: 0 } },
        solaris_gt: { color: '#f97316', rim: 'spoke5', upgrades: { drift: 0, power: 0, armor: 0, nitro: 0 } },
        kronos_x: { color: '#f1f5f9', rim: 'spoke5', upgrades: { drift: 0, power: 0, armor: 0, nitro: 0 } }
      },
      bestPos: null,
      leaderboard: DEFAULT_LB.slice()
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      return Object.assign(createDefaultSave(), parsed);
    } catch (e) {
      return createDefaultSave();
    }
  }

  function writeSave(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getCarById(id) {
    return CARS.find(c => c.id === id) || CARS[0];
  }

  function getCarStats(state, carId) {
    const car = getCarById(carId);
    const custom = state.carCustom[carId] || { upgrades: { drift: 0, power: 0, armor: 0, nitro: 0 } };
    const u = custom.upgrades;
    const bonus = {
      drift: u.drift * 14,
      power: u.power * 16,
      armor: u.armor * 20,
      nitro: u.nitro * 15
    };
    return {
      base: car.base,
      bonus,
      upgrades: u,
      total: {
        drift: car.base.drift + bonus.drift,
        power: car.base.power + bonus.power,
        armor: car.base.armor + bonus.armor,
        nitro: car.base.nitro + bonus.nitro
      }
    };
  }

  function getUpgradeCost(level) {
    return 10 + level * 8;
  }

  function formatTime(ms) {
    const totalSec = Math.max(0, ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    const hund = Math.floor((ms % 1000) / 10);
    return String(mins).padStart(2, '0') + ':' +
           String(secs).padStart(2, '0') + '.' +
           String(hund).padStart(2, '0');
  }

  return {
    CARS,
    RIMS,
    PAINTS,
    MODES,
    loadSave,
    writeSave,
    getCarById,
    getCarStats,
    getUpgradeCost,
    formatTime
  };
})();
