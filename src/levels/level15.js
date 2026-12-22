import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 15,
    name: 'Custom Stage',
    worldWidth: 1280,
    worldHeight: 20000,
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
        x: 250,
        y: 550
    },
    goal: {
        x: 260,
        y: 8780
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: -112,
            y: 1248,
            width: 1340,
            height: 30,
            type: 'spikes',
            angle: 75,
            z: 0
        },
        {
            x: 95,
            y: 1238,
            width: 1320,
            height: 30,
            type: 'spikes',
            angle: 255,
            z: 0
        },
        {
            x: 570,
            y: 580,
            width: 710,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: -130,
            y: 2562,
            width: 1370,
            height: 30,
            type: 'spikes',
            angle: 105,
            z: 0
        },
        {
            x: 52,
            y: 2542,
            width: 1390,
            height: 30,
            type: 'spikes',
            angle: 285,
            z: 0
        },
        {
            x: -115,
            y: 3863,
            width: 1330,
            height: 30,
            type: 'spikes',
            angle: 75,
            z: 0
        },
        {
            x: 82,
            y: 3853,
            width: 1310,
            height: 30,
            type: 'spikes',
            angle: 255,
            z: 0
        },
        {
            x: -165,
            y: 5191,
            width: 1410,
            height: 30,
            type: 'spikes',
            angle: 105,
            z: 0
        },
        {
            x: 32,
            y: 5152,
            width: 1390,
            height: 30,
            type: 'spikes',
            angle: 285,
            z: 0
        },
        {
            x: -275,
            y: 6790,
            width: 1690,
            height: 30,
            type: 'spikes',
            angle: 90,
            z: 0
        },
        {
            x: 210,
            y: 6785,
            width: 1720,
            height: 30,
            type: 'spikes',
            angle: 270,
            z: 0
        },
        {
            x: 553,
            y: 5874,
            width: 540,
            height: 40,
            type: 'spikes',
            angle: 195,
            z: 0
        },
        {
            x: 560,
            y: 6185,
            width: 250,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 820,
            y: 6785,
            width: 260,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 560,
            y: 7625,
            width: 310,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 715,
            y: 7750,
            width: 400,
            height: 30,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 364,
            y: 8132,
            width: 590,
            height: 30,
            type: 'spikes',
            angle: 285,
            z: 0
        },
        {
            x: 116,
            y: 8132,
            width: 590,
            height: 30,
            type: 'spikes',
            angle: 75,
            z: 0
        },
        {
            x: 521,
            y: 7788,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 315,
            z: 0
        },
        {
            x: 471,
            y: 7788,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 225,
            z: 0
        },
        {
            x: 235,
            y: 7680,
            width: 400,
            height: 30,
            type: 'spikes',
            angle: 120,
            z: 0
        },
        {
            x: 931,
            y: 6858,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 225,
            z: 0
        },
        {
            x: 931,
            y: 6908,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 135,
            z: 0
        },
        {
            x: 630,
            y: 6310,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 45,
            z: 0
        },
        {
            x: 631,
            y: 6258,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 315,
            z: 0
        },
        {
            x: 281,
            y: 708,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 225,
            z: 0
        },
        {
            x: 281,
            y: 758,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 135,
            z: 0
        },
        {
            x: 940,
            y: 2020,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 45,
            z: 0
        },
        {
            x: 941,
            y: 1968,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 315,
            z: 0
        },
        {
            x: 301,
            y: 3338,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 225,
            z: 0
        },
        {
            x: 301,
            y: 3388,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 135,
            z: 0
        },
        {
            x: 900,
            y: 4620,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 45,
            z: 0
        },
        {
            x: 901,
            y: 4568,
            width: 80,
            height: 10,
            type: 'ice',
            angle: 315,
            z: 0
        },
        {
            x: 190,
            y: 8835,
            width: 680,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 680,
            y: 8785,
            width: 80,
            height: 20,
            type: 'chocolate',
            angle: 270,
            z: 0
        },
        {
            x: 750,
            y: 8785,
            width: 80,
            height: 20,
            type: 'chocolate',
            angle: 270,
            z: 0
        },
        {
            x: 795,
            y: 8645,
            width: 90,
            height: 10,
            type: 'chocolate',
            angle: 315,
            z: 0
        },
        {
            x: 625,
            y: 8645,
            width: 90,
            height: 10,
            type: 'chocolate',
            angle: 45,
            z: 0
        },
        {
            x: 695,
            y: 8542,
            width: 120,
            height: 230,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 0,
            y: 580,
            width: 400,
            height: 40,
            type: 'block',
            angle: 0,
            z: 3
        },
        {
            x: 780,
            y: 8705,
            width: 30,
            height: 10,
            type: 'block',
            angle: 315,
            z: 4
        },
        {
            x: 770,
            y: 8575,
            width: 20,
            height: 20,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 4
        },
        {
            x: 475,
            y: 7749,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 270,
            z: 4
        },
        {
            x: 337,
            y: 5908,
            width: 230,
            height: 30,
            type: 'block',
            angle: 15,
            z: 4
        },
        {
            x: 875,
            y: 6879,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 180,
            z: 4
        },
        {
            x: 645,
            y: 6279,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 4
        },
        {
            x: 225,
            y: 729,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 180,
            z: 4
        },
        {
            x: 955,
            y: 1989,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 4
        },
        {
            x: 245,
            y: 3359,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 180,
            z: 4
        },
        {
            x: 915,
            y: 4589,
            width: 120,
            height: 20,
            type: 'ice',
            angle: 0,
            z: 4
        },
        {
            x: 700,
            y: 8705,
            width: 30,
            height: 10,
            type: 'block',
            angle: 45,
            z: 6
        },
        {
            x: 720,
            y: 8575,
            width: 20,
            height: 20,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 8
        },
        {
            x: 740,
            y: 8635,
            width: 30,
            height: 40,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 8
        },
        {
            x: 720,
            y: 8715,
            width: 70,
            height: 10,
            type: 'block',
            angle: 0,
            z: 9
        }
    ]
};

export const LEVEL_15 = createLevelWithHub(LEVEL_CUSTOM);