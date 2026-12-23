import { createLevelWithHub } from './hubGenerator.js'; // Adapte le chemin si hubGenerator.js est dans un autre dossier

export const LEVEL_BONUS_1 = createLevelWithHub({
    id: 'bonus_1',
    name: 'Lucky Slots',
    isBonus: true,
    hasStage: false,
    worldWidth: 0,
    hubSpawn: { x: 290, y: 580 },
    theme: {
        skyTop: 0x0b0517,
        skyMid: 0x1e1038,
        skyBottom: 0x311447
    },
    upgrades: [],
    globalUpgrades: [],
    platforms: [
        {
            id: 'slot_bet_block',
            x: 484,
            y: 386,
            width: 164,
            height: 112,
            type: 'slot_bet',
            angle: 0,
            z: 1
        },
        {
            id: 'slot_play_block',
            x: 784,
            y: 386,
            width: 164,
            height: 112,
            type: 'slot_play',
            angle: 0,
            z: 1
        }
    ],
    goal: null
});