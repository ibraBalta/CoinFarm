import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 8,
    name: 'Custom Stage',
    worldWidth: 5000,
    worldHeight: 1120,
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
        x: 4890,
        y: 410
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 4124,
            y: 522,
            width: 800,
            height: 260,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 15,
            z: -3
        },
        {
            x: 1115,
            y: 363,
            width: 500,
            height: 500,
            type: 'ice',
            angle: 50,
            z: 0
        },
        {
            x: 1890,
            y: 525,
            width: 120,
            height: 60,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 2240,
            y: 515,
            width: 120,
            height: 70,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 2540,
            y: 505,
            width: 120,
            height: 80,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 2840,
            y: 495,
            width: 120,
            height: 90,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 3140,
            y: 485,
            width: 120,
            height: 100,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 3434,
            y: 482,
            width: 800,
            height: 260,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 345,
            z: 0
        },
        {
            x: 3480,
            y: -20,
            width: 240,
            height: 20,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 3680,
            y: -20,
            width: 240,
            height: 20,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 3540,
            y: 95,
            width: 510,
            height: 40,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 0,
            y: 390,
            width: 200,
            height: 20,
            type: 'block',
            angle: 180,
            z: 0
        },
        {
            x: 280,
            y: 340,
            width: 50,
            height: 20,
            type: 'block',
            angle: 180,
            z: 0
        },
        {
            x: 200,
            y: 220,
            width: 50,
            height: 20,
            type: 'block',
            angle: 180,
            z: 0
        },
        {
            x: 565,
            y: 410,
            width: 30,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 565,
            y: 280,
            width: 30,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 565,
            y: 150,
            width: 30,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 175,
            y: 200,
            width: 530,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 535,
            y: 200,
            width: 530,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 100,
            y: 355,
            width: 450,
            height: 20,
            type: 'block',
            angle: 90,
            z: 2
        },
        {
            x: 70,
            y: 265,
            width: 270,
            height: 20,
            type: 'block',
            angle: 90,
            z: 3
        },
        {
            x: 375,
            y: 350,
            width: 450,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 4
        },
        {
            x: 0,
            y: 580,
            width: 5000,
            height: 480,
            type: 'block',
            angle: 0,
            z: 4
        }
    ]
};

export const LEVEL_8 = createLevelWithHub(LEVEL_CUSTOM);