import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 5,
    name: 'Custom Stage',
    worldWidth: 3480,
    worldHeight: 1220,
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
        x: 40,
        y: 580
    },
    goal: {
        x: 3390,
        y: 540
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: -155,
            y: 761,
            width: 340,
            height: 30,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 90,
            z: -15
        },
        {
            x: 2600,
            y: 380,
            width: 120,
            height: 42,
            type: 'spikes',
            angle: 30,
            z: -13
        },
        {
            x: 2930,
            y: 390,
            width: 120,
            height: 42,
            type: 'spikes',
            angle: 210,
            z: -13
        },
        {
            x: 3240,
            y: 720,
            width: 70,
            height: 42,
            type: 'spikes',
            angle: 0,
            z: -13
        },
        {
            x: 2150,
            y: 473,
            width: 1220,
            height: 50,
            type: 'ice',
            angle: 30,
            z: -9
        },
        {
            x: 2150,
            y: 210,
            width: 1220,
            height: 50,
            type: 'ice',
            angle: 30,
            z: -9
        },
        {
            x: 1070,
            y: 470,
            width: 30,
            height: 50,
            type: 'spikes',
            angle: 0,
            z: -6
        },
        {
            x: 240,
            y: 520,
            width: 120,
            height: 70,
            type: 'spikes',
            angle: 0,
            z: -4
        },
        {
            x: 240,
            y: 365,
            width: 120,
            height: 70,
            type: 'spikes',
            angle: 180,
            z: -4
        },
        {
            x: 0,
            y: 580,
            width: 370,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 0,
            y: 340,
            width: 370,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 350,
            y: 290,
            width: 610,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 590,
            y: 870,
            width: 150,
            height: 150,
            type: 'ice',
            angle: 315,
            z: 0
        },
        {
            x: 0,
            y: 940,
            width: 770,
            height: 320,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 1000,
            y: 490,
            width: 180,
            height: 230,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 1300,
            y: 450,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1450,
            y: 420,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1640,
            y: 400,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1780,
            y: 460,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1940,
            y: 290,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2050,
            y: 150,
            width: 40,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2160,
            y: 160,
            width: 100,
            height: 1060,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 3220,
            y: 750,
            width: 260,
            height: 450,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 370,
            y: 580,
            width: 210,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 5
        },
        {
            x: 485,
            y: 505,
            width: 180,
            height: 30,
            type: 'chocolate',
            angle: 270,
            z: 9
        },
        {
            x: 410,
            y: 445,
            width: 300,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 12
        }
    ]
};

export const LEVEL_5 = createLevelWithHub(LEVEL_CUSTOM);