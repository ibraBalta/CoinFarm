import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_BONUS_3 = createLevelWithHub({
    id: 'bonus_3',
    name: 'VIP Lounge',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 235, y: 580 },
    theme: {
        skyTop: 0x160814,
        skyMid: 0x2d102b,
        skyBottom: 0x45153e
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [
        {
            id: 'vip_buy_block',
            x: 604,
            y: 406,
            width: 208,
            height: 96,
            type: 'vip_buy',
            angle: 0,
            z: 1
        }
    ],
    goal: null
});
