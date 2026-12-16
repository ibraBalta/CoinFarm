import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 4,
    name: 'Custom Stage',
    worldWidth: 20000,
    worldHeight: 1000120,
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
        x: 19940,
        y: 3490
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
            x: 170,
            y: 1690,
            width: 350,
            height: 240,
            type: 'trampoline',
            bounceForce: -650,
            angle: 45,
            z: -10
        },
        {
            x: 11430,
            y: 2510,
            width: 180,
            height: 12,
            type: 'ice',
            angle: 90,
            z: -5
        },
        {
            x: 11370,
            y: 2590,
            width: 136,
            height: 12,
            type: 'block',
            angle: 45,
            z: -2
        },
        {
            x: 11520,
            y: 2580,
            width: 136,
            height: 12,
            type: 'block',
            angle: 120,
            z: -2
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
            y: 1925,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 2760,
            y: 2010,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 3720,
            y: 2092,
            width: 120,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 5000,
            y: 2215,
            width: 260,
            height: 36,
            type: 'chocolate',
            angle: 185,
            z: 0
        },
        {
            x: 6371,
            y: 2260,
            width: 100,
            height: 110,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 7661,
            y: 2370,
            width: 100,
            height: 110,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 8920,
            y: 2560,
            width: 180,
            height: 30,
            type: 'chocolate',
            angle: 315,
            z: 0
        },
        {
            x: 9190,
            y: 2560,
            width: 180,
            height: 30,
            type: 'chocolate',
            angle: 60,
            z: 0
        },
        {
            x: 10173,
            y: 2469,
            width: 270,
            height: 30,
            type: 'chocolate',
            angle: 120,
            z: 0
        },
        {
            x: 10390,
            y: 2490,
            width: 270,
            height: 30,
            type: 'chocolate',
            angle: 75,
            z: 0
        },
        {
            x: 11430,
            y: 2570,
            width: 180,
            height: 100,
            type: 'ice',
            angle: 270,
            z: 0
        },
        {
            x: 11490,
            y: 2560,
            width: 16,
            height: 12,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 11540,
            y: 2560,
            width: 16,
            height: 12,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 11500,
            y: 2650,
            width: 50,
            height: 12,
            type: 'block',
            angle: 180,
            z: 0
        },
        {
            x: 11480,
            y: 2640,
            width: 30,
            height: 12,
            type: 'block',
            angle: 225,
            z: 0
        },
        {
            x: 11540,
            y: 2640,
            width: 30,
            height: 12,
            type: 'block',
            angle: 120,
            z: 0
        },
        {
            x: 11510,
            y: 2600,
            width: 30,
            height: 20,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 13390,
            y: 2980,
            width: 1280,
            height: 150,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 0,
            z: 0
        },
        {
            x: 13397,
            y: 2526,
            width: 1600,
            height: 310,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 175,
            z: 0
        },
        {
            x: 16160,
            y: 3218,
            width: 810,
            height: 40,
            type: 'spikes',
            angle: 5,
            z: 0
        },
        {
            x: 15660,
            y: 2846,
            width: 30,
            height: 140,
            type: 'spikes',
            angle: 185,
            z: 0
        },
        {
            x: 15730,
            y: 2850,
            width: 30,
            height: 140,
            type: 'spikes',
            angle: 185,
            z: 0
        },
        {
            x: 15410,
            y: 2820,
            width: 30,
            height: 140,
            type: 'spikes',
            angle: 185,
            z: 0
        },
        {
            x: 11460,
            y: 2700,
            width: 120,
            height: 30,
            type: 'chocolate',
            angle: 0,
            z: 2
        },
        {
            x: -400,
            y: 400,
            width: 2000,
            height: 250,
            type: 'ice',
            angle: 90,
            z: 13
        },
        {
            x: 640,
            y: -2160,
            width: 30000,
            height: 5000,
            type: 'ice',
            angle: 5,
            z: 17
        },
        {
            x: -11,
            y: 3114,
            width: 30110,
            height: 750,
            type: 'ice',
            angle: 5,
            z: 19
        },
        {
            x: -735,
            y: 1315,
            width: 1790,
            height: 320,
            type: 'ice',
            angle: 90,
            z: 24
        }
    ]
};

export const LEVEL_4 = createLevelWithHub(LEVEL_CUSTOM);