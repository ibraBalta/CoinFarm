import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 2,
    name: 'Custom Stage',
    worldWidth: 2380,
    worldHeight: 2220,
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
        x: 220,
        y: 580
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
        { id: 'dash_unlock' }
    ],
    platforms: [
        {
            x: 40,
            y: 580,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 220,
            y: 580,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_2 = createLevelWithHub(LEVEL_CUSTOM);