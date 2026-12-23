import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_BONUS_2 = createLevelWithHub({
    id: 'bonus_2',
    name: 'Bonus 2',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 640, y: 580 },
    theme: {
        skyTop: 0x06121e,
        skyMid: 0x0f2740,
        skyBottom: 0x163856
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [],
    goal: null
});
