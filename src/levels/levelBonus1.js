import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_BONUS_1 = createLevelWithHub({
    id: 'bonus_1',
    name: 'Rush Plinko',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 235, y: 580 },
    theme: {
        skyTop: 0x06121e,
        skyMid: 0x0f2740,
        skyBottom: 0x163856
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [
        {
            id: 'plinko_bet_block',
            x: 274,
            y: 396,
            width: 148,
            height: 104,
            type: 'plinko_bet',
            angle: 0,
            z: 1
        },
        {
            id: 'plinko_play_block',
            x: 994,
            y: 396,
            width: 148,
            height: 104,
            type: 'plinko_play',
            angle: 0,
            z: 1
        }
    ],
    goal: null
});
