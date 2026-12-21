import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 13,
    name: 'Custom Stage',
    worldWidth: 4480,
    worldHeight: 1520,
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
        x: 4340,
        y: 100
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 2582,
            y: 268,
            width: 390,
            height: 40,
            type: 'spikes',
            angle: 15,
            z: -14
        },
        {
            x: 1858,
            y: 258,
            width: 370,
            height: 50,
            type: 'ice',
            angle: 300,
            z: -11
        },
        {
            x: 2068,
            y: 236,
            width: 900,
            height: 410,
            type: 'ice',
            angle: 15,
            z: -11
        },
        {
            x: 580,
            y: -5,
            width: 1870,
            height: 30,
            type: 'ice',
            angle: 180,
            z: -7
        },
        {
            x: 1448,
            y: 553,
            width: 380,
            height: 50,
            type: 'ice',
            angle: 345,
            z: -4
        },
        {
            x: 1730,
            y: 492,
            width: 200,
            height: 50,
            type: 'ice',
            angle: 330,
            z: -4
        },
        {
            x: 1830,
            y: 422,
            width: 200,
            height: 50,
            type: 'ice',
            angle: 315,
            z: -4
        },
        {
            x: 384,
            y: 167,
            width: 490,
            height: 30,
            type: 'ice',
            angle: 75,
            z: -4
        },
        {
            x: 584,
            y: 397,
            width: 410,
            height: 30,
            type: 'ice',
            angle: 180,
            z: -4
        },
        {
            x: 2070,
            y: 192,
            width: 300,
            height: 410,
            type: 'ice',
            angle: 0,
            z: -4
        },
        {
            x: 390,
            y: 325,
            width: 50,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 250,
            y: 195,
            width: 50,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 422,
            y: 540,
            width: 160,
            height: 20,
            type: 'trampoline',
            bounceForce: -1300,
            angle: 45,
            z: 0
        },
        {
            x: 3475,
            y: 525,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3615,
            y: 455,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3755,
            y: 495,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3905,
            y: 355,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3955,
            y: 495,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3905,
            y: 215,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4235,
            y: 395,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4125,
            y: 475,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3715,
            y: 175,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3555,
            y: 95,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3525,
            y: 235,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3325,
            y: 610,
            width: 120,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 4305,
            y: 195,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3905,
            y: 55,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4115,
            y: 115,
            width: 50,
            height: 50,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 390,
            y: 135,
            width: 50,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 1661,
            y: 557,
            width: 460,
            height: 90,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 1721,
            y: 537,
            width: 430,
            height: 90,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 1901,
            y: 447,
            width: 270,
            height: 130,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 1821,
            y: 507,
            width: 180,
            height: 90,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 1961,
            y: 397,
            width: 220,
            height: 270,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 2011,
            y: 327,
            width: 170,
            height: 300,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 2041,
            y: 277,
            width: 160,
            height: 330,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 175,
            y: 390,
            width: 550,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 4
        },
        {
            x: 40,
            y: 185,
            width: 420,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 4
        },
        {
            x: 457,
            y: 590,
            width: 2960,
            height: 220,
            type: 'ice',
            angle: 0,
            z: 5
        },
        {
            x: -10,
            y: 580,
            width: 480,
            height: 220,
            type: 'block',
            angle: 0,
            z: 14
        }
    ]
};

export const LEVEL_13 = createLevelWithHub(LEVEL_CUSTOM);