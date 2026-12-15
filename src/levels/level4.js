import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 4,
    name: 'Custom Stage',
    worldWidth: 6500,
    worldHeight: 2500,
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
        x: 6210,
        y: 960
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'clone_gold_global_50' }
    ],
    platforms: [
        {
            x: 185,
            y: 1707,
            width: 300,
            height: 200,
            type: 'trampoline',
            bounceForce: -650,
            angle: 45,
            z: -10
        },
        {
            x: 5520,
            y: 1240,
            width: 400,
            height: 36,
            type: 'block',
            angle: 0,
            z: -5
        },
        {
            x: 5850,
            y: 1100,
            width: 40,
            height: 36,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 0,
            y: 580,
            width: 140,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: -300,
            y: 730,
            width: 1500,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 140,
            y: 580,
            width: 180,
            height: 30,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 1780,
            y: 1920,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 2760,
            y: 2000,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 3720,
            y: 2090,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 5000,
            y: 2220,
            width: 260,
            height: 36,
            type: 'chocolate',
            angle: 185,
            z: 0
        },
        {
            x: 5720,
            y: 2154,
            width: 300,
            height: 300,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 50,
            z: 0
        },
        {
            x: 5070,
            y: 1820,
            width: 2000,
            height: 380,
            type: 'ice',
            angle: 270,
            z: 0
        },
        {
            x: 4810,
            y: 1490,
            width: 700,
            height: 180,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 290,
            y: 2240,
            width: 9740,
            height: 260,
            type: 'ice',
            angle: 5,
            z: 19
        },
        {
            x: -520,
            y: 1240,
            width: 1500,
            height: 180,
            type: 'ice',
            angle: 90,
            z: 24
        }
    ]
};

export const LEVEL_4 = createLevelWithHub(LEVEL_CUSTOM);