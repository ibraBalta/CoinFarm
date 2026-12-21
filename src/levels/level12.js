import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 12,
    name: 'Custom Stage',
    worldWidth: 14580,
    worldHeight: 3000,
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
        x: 14500,
        y: 160
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 13810,
            y: 1615,
            width: 630,
            height: 30,
            type: 'ice',
            angle: 0,
            z: -10
        },
        {
            x: 12748,
            y: 1328,
            width: 1190,
            height: 50,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 30,
            z: -7
        },
        {
            x: 4430,
            y: 1750,
            width: 350,
            height: 30,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 0,
            z: -5
        },
        {
            x: 1538,
            y: 1115,
            width: 1430,
            height: 40,
            type: 'spikes',
            angle: 15,
            z: -3
        },
        {
            x: 6080,
            y: 1015,
            width: 1500,
            height: 30,
            type: 'ice',
            angle: 0,
            z: -3
        },
        {
            x: 8120,
            y: 1015,
            width: 780,
            height: 30,
            type: 'ice',
            angle: 0,
            z: -3
        },
        {
            x: 9440,
            y: 1015,
            width: 780,
            height: 30,
            type: 'ice',
            angle: 0,
            z: -3
        },
        {
            x: 10760,
            y: 1015,
            width: 780,
            height: 30,
            type: 'ice',
            angle: 0,
            z: -3
        },
        {
            x: 83,
            y: 1162,
            width: 4440,
            height: 50,
            type: 'ice',
            angle: 15,
            z: 0
        },
        {
            x: 4688,
            y: 1376,
            width: 1510,
            height: 50,
            type: 'ice',
            angle: 330,
            z: 0
        },
        {
            x: 14410,
            y: 218,
            width: 470,
            height: 1435,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 12080,
            y: 1015,
            width: 780,
            height: 70,
            type: 'ice',
            angle: 0,
            z: 2
        },
        {
            x: 114,
            y: 298,
            width: 240,
            height: 40,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 135,
            z: 3
        },
        {
            x: 4745,
            y: 1745,
            width: 90,
            height: 40,
            type: 'chocolate',
            angle: 90,
            z: 4
        },
        {
            x: 0,
            y: 580,
            width: 180,
            height: 80,
            type: 'block',
            angle: 0,
            z: 4
        },
        {
            x: 15,
            y: 330,
            width: 280,
            height: 40,
            type: 'chocolate',
            angle: 90,
            z: 5
        },
        {
            x: 0,
            y: 210,
            width: 340,
            height: 40,
            type: 'chocolate',
            angle: 180,
            z: 5
        }
    ]
};

export const LEVEL_12 = createLevelWithHub(LEVEL_CUSTOM);