import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 3,
    name: 'Custom Stage',
    worldWidth: 1280,
    worldHeight: 720,
    theme: {
        skyTop: 3868434,
        skyMid: 8132120,
        skyBottom: 12730636,
        spotlight: 16498468,
        floorTop: 12617042,
        floorTrim: 15120522,
        floorBody: 10248756
    },
    spawn: {
        x: 130,
        y: 550
    },
    goal: {
        x: 1060,
        y: 480
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'walljump_unlock' }
    ],
    platforms: [
        {
            x: 230,
            y: 570,
            width: 1210,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: -130,
            y: 570,
            width: 320,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: -400,
            y: 170,
            width: 680,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_3 = createLevelWithHub(LEVEL_CUSTOM);