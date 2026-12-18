import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 9,
    name: 'Custom Stage',
    worldWidth: 7080,
    worldHeight: 1820,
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
        x: 6970,
        y: 570
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 0,
            y: 580,
            width: 210,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 150,
            y: 1150,
            width: 200,
            height: 100,
            type: 'trampoline',
            bounceForce: -800,
            angle: 15,
            z: 0
        },
        {
            x: 0,
            y: 360,
            width: 310,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 75,
            y: 565,
            width: 440,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 85,
            y: 675,
            width: 220,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 860,
            y: 1200,
            width: 520,
            height: 100,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 1617,
            y: 1178,
            width: 160,
            height: 100,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 2070,
            y: 1205,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 345,
            z: 0
        },
        {
            x: 2470,
            y: 1135,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 2840,
            y: 1115,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 3210,
            y: 1145,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 3590,
            y: 1155,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 4000,
            y: 1175,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 4410,
            y: 1185,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 345,
            z: 0
        },
        {
            x: 4590,
            y: 1135,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 345,
            z: 0
        },
        {
            x: 4770,
            y: 1085,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 345,
            z: 0
        },
        {
            x: 5110,
            y: 1095,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 5330,
            y: 1155,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 5540,
            y: 1215,
            width: 180,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 15,
            z: 0
        },
        {
            x: 6000,
            y: 1210,
            width: 200,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 6210,
            y: 1060,
            width: 200,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 6420,
            y: 910,
            width: 200,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        },
        {
            x: 6630,
            y: 760,
            width: 200,
            height: 80,
            type: 'trampoline',
            bounceForce: -650,
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_9 = createLevelWithHub(LEVEL_CUSTOM);