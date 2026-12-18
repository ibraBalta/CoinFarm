import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 10,
    name: 'Custom Stage',
    worldWidth: 7360,
    worldHeight: 1420,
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
        x: 50,
        y: 580
    },
    goal: {
        x: 6770,
        y: 510
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 6229,
            y: 1030,
            width: 181,
            height: 32,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 297,
            y: 651,
            width: 440,
            height: 40,
            type: 'ice',
            angle: 15,
            z: 1
        },
        {
            x: 699,
            y: 815,
            width: 390,
            height: 48,
            type: 'spikes',
            angle: 15,
            z: 1
        },
        {
            x: 2260,
            y: 1014,
            width: 280,
            height: 94,
            type: 'trampoline',
            bounceForce: -1020,
            angle: 0,
            z: 1
        },
        {
            x: 3160,
            y: 220,
            width: 340,
            height: 44,
            type: 'trampoline',
            bounceForce: -900,
            angle: 180,
            z: 1
        },
        {
            x: 3500,
            y: 220,
            width: 140,
            height: 44,
            type: 'block',
            angle: 0,
            z: 1
        },
        {
            x: 3640,
            y: 220,
            width: 320,
            height: 44,
            type: 'trampoline',
            bounceForce: -900,
            angle: 180,
            z: 1
        },
        {
            x: 3960,
            y: 220,
            width: 140,
            height: 44,
            type: 'block',
            angle: 0,
            z: 1
        },
        {
            x: 4100,
            y: 220,
            width: 300,
            height: 44,
            type: 'trampoline',
            bounceForce: -900,
            angle: 180,
            z: 1
        },
        {
            x: 4379,
            y: 186,
            width: 270,
            height: 44,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 165,
            z: 1
        },
        {
            x: 3060,
            y: 700,
            width: 340,
            height: 54,
            type: 'trampoline',
            bounceForce: -900,
            angle: 0,
            z: 1
        },
        {
            x: 3406,
            y: 716,
            width: 138,
            height: 36,
            type: 'spikes',
            angle: 0,
            z: 1
        },
        {
            x: 3550,
            y: 710,
            width: 300,
            height: 54,
            type: 'trampoline',
            bounceForce: -900,
            angle: 0,
            z: 1
        },
        {
            x: 3856,
            y: 716,
            width: 148,
            height: 36,
            type: 'spikes',
            angle: 0,
            z: 1
        },
        {
            x: 4010,
            y: 710,
            width: 290,
            height: 54,
            type: 'trampoline',
            bounceForce: -900,
            angle: 0,
            z: 1
        },
        {
            x: 4306,
            y: 716,
            width: 138,
            height: 36,
            type: 'spikes',
            angle: 0,
            z: 1
        },
        {
            x: 4630,
            y: 852,
            width: 680,
            height: 40,
            type: 'ice',
            angle: 25,
            z: 1
        },
        {
            x: 5522,
            y: 957,
            width: 240,
            height: 32,
            type: 'ice',
            angle: 335,
            z: 1
        },
        {
            x: 5769,
            y: 970,
            width: 460,
            height: 72,
            type: 'trampoline',
            bounceForce: -1100,
            angle: 0,
            z: 1
        },
        {
            x: 6235,
            y: 994,
            width: 169,
            height: 38,
            type: 'spikes',
            angle: 0,
            z: 1
        },
        {
            x: 6183,
            y: 787,
            width: 502,
            height: 48,
            type: 'chocolate',
            angle: 270,
            z: 1
        },
        {
            x: 1088,
            y: 910,
            width: 760,
            height: 40,
            type: 'ice',
            angle: 15,
            z: 1
        },
        {
            x: 0,
            y: 580,
            width: 320,
            height: 70,
            type: 'block',
            angle: 0,
            z: 2
        },
        {
            x: 1930,
            y: 938,
            width: 150,
            height: 66,
            type: 'spikes',
            angle: 0,
            z: 2
        },
        {
            x: 2476,
            y: 586,
            width: 180,
            height: 48,
            type: 'chocolate',
            angle: 90,
            z: 2
        },
        {
            x: 2506,
            y: 436,
            width: 120,
            height: 48,
            type: 'block',
            angle: 90,
            z: 2
        },
        {
            x: 2501,
            y: 311,
            width: 130,
            height: 48,
            type: 'chocolate',
            angle: 90,
            z: 2
        },
        {
            x: 2702,
            y: 888,
            width: 264,
            height: 48,
            type: 'chocolate',
            angle: 270,
            z: 2
        },
        {
            x: 2764,
            y: 686,
            width: 140,
            height: 48,
            type: 'block',
            angle: 270,
            z: 2
        },
        {
            x: 2714,
            y: 496,
            width: 240,
            height: 48,
            type: 'chocolate',
            angle: 270,
            z: 2
        },
        {
            x: 3036,
            y: 430,
            width: 24,
            height: 330,
            type: 'chocolate',
            angle: 0,
            z: 2
        },
        {
            x: 3444,
            y: 451,
            width: 62,
            height: 62,
            type: 'trampoline',
            bounceForce: -700,
            angle: 45,
            z: 2
        },
        {
            x: 3652,
            y: 470,
            width: 96,
            height: 40,
            type: 'chocolate',
            angle: 0,
            z: 2
        },
        {
            x: 3901,
            y: 451,
            width: 60,
            height: 60,
            type: 'trampoline',
            bounceForce: -700,
            angle: 45,
            z: 2
        },
        {
            x: 4344,
            y: 449,
            width: 62,
            height: 62,
            type: 'trampoline',
            bounceForce: -700,
            angle: 45,
            z: 2
        },
        {
            x: 4450,
            y: 700,
            width: 230,
            height: 48,
            type: 'block',
            angle: 0,
            z: 2
        },
        {
            x: 6410,
            y: 560,
            width: 410,
            height: 46,
            type: 'block',
            angle: 0,
            z: 2
        },
        {
            x: 2760,
            y: 390,
            width: 305,
            height: 52,
            type: 'block',
            angle: 0,
            z: 4
        },
        {
            x: 2516,
            y: 1000,
            width: 348,
            height: 124,
            type: 'block',
            angle: 0,
            z: 4
        },
        {
            x: 1650,
            y: 992,
            width: 660,
            height: 124,
            type: 'ice',
            angle: 0,
            z: 4
        },
        {
            x: 658,
            y: 848,
            width: 450,
            height: 40,
            type: 'block',
            angle: 15,
            z: 5
        },
        {
            x: 5262,
            y: 998,
            width: 300,
            height: 42,
            type: 'ice',
            angle: 0,
            z: 6
        },
        {
            x: 3030,
            y: 750,
            width: 1440,
            height: 80,
            type: 'block',
            angle: 0,
            z: 8
        }
    ]
};

export const LEVEL_10 = createLevelWithHub(LEVEL_CUSTOM);