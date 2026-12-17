import { createLevelWithHub } from './hubGenerator.js'; // Adapte le chemin si hubGenerator.js est dans un autre dossier

export const LEVEL_BONUS_1 = createLevelWithHub({
    id: 'bonus_1',
    name: 'Bonus 1',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 640, y: 580 },
    theme: {
        skyTop: 0x0b0517,
        skyMid: 0x1e1038,
        skyBottom: 0x311447
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [],
    goal: null
});