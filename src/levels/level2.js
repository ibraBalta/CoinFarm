import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 2,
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
        x: 48,
        y: 579
    },
    goal: {
        x: 251,
        y: 86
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
            x: 1175,
            y: 90,
            width: 200,
            height: 30,
            type: 'trampoline',
            bounceForce: -1500,
            angle: 270,
            z: -7
        },
        {
            x: 0,
            y: 580,
            width: 246,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 467,
            y: 468,
            width: 180,
            height: 36,
            type: 'block',
            angle: 345,
            z: 0
        },
        {
            x: 910,
            y: 550,
            width: 100,
            height: 30,
            type: 'trampoline',
            bounceForce: -900,
            angle: 0,
            z: 0
        },
        {
            x: 1100,
            y: 202,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 497,
            y: 148,
            width: 312,
            height: 12,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 35,
            y: 125,
            width: 260,
            height: 12,
            type: 'block',
            angle: 90,
            z: 0
        }
    ]
};

export const LEVEL_2 = createLevelWithHub(LEVEL_CUSTOM);