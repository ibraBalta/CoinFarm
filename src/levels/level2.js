import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 2,
    name: 'Custom Stage',
    worldWidth: 5080,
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
        x: 2770,
        y: 590
    },
    goal: {
        x: 4780,
        y: 200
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
            x: 540,
            y: 710,
            width: 210,
            height: 30,
            type: 'trampoline',
            bounceForce: -1200,
            angle: 0,
            z: -6
        },
        {
            x: 974,
            y: 454,
            width: 360,
            height: 180,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 45,
            z: -5
        },
        {
            x: 1360,
            y: 530,
            width: 390,
            height: 70,
            type: 'spikes',
            angle: 0,
            z: -4
        },
        {
            x: 2370,
            y: 550,
            width: 210,
            height: 70,
            type: 'spikes',
            angle: 0,
            z: -4
        },
        {
            x: 190,
            y: 555,
            width: 190,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 900,
            y: 260,
            width: 200,
            height: 350,
            type: 'block',
            angle: 0,
            z: -2
        },
        {
            x: 750,
            y: 580,
            width: 2136,
            height: 160,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2900,
            y: 500,
            width: 80,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 0,
            y: 580,
            width: 540,
            height: 160,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3050,
            y: 420,
            width: 80,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3200,
            y: 300,
            width: 80,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3530,
            y: 300,
            width: 180,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3970,
            y: 300,
            width: 180,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4410,
            y: 300,
            width: 180,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4730,
            y: 240,
            width: 90,
            height: 90,
            type: 'block',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_2 = createLevelWithHub(LEVEL_CUSTOM);