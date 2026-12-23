import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_BONUS_3 = createLevelWithHub({
    id: 'bonus_3',
    name: 'Bonus 3',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 640, y: 580 },
    theme: {
        skyTop: 0x160814,
        skyMid: 0x2d102b,
        skyBottom: 0x45153e
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [],
    goal: null
});
