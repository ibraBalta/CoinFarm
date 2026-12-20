import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 6,
    name: 'Custom Stage',
    worldWidth: 3480,
    worldHeight: 1320,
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
        x: 2580,
        y: 1020
    },
    goal: {
        x: 3420,
        y: 510
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'clone_gold_global_6' }
    ],
    platforms: [
        {
            x: 700,
            y: 490,
            width: 280,
            height: 60,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: -6
        },
        {
            x: 805,
            y: 375,
            width: 350,
            height: 30,
            type: 'ice',
            angle: 90,
            z: -6
        },
        {
            x: 410,
            y: 330,
            width: 140,
            height: 20,
            type: 'ice',
            angle: 90,
            z: -3
        },
        {
            x: 470,
            y: 476,
            width: 530,
            height: 100,
            type: 'block',
            angle: 15,
            z: -3
        },
        {
            x: 200,
            y: 520,
            width: 140,
            height: 70,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 2600,
            y: 1095,
            width: 300,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -2
        },
        {
            x: 0,
            y: 580,
            width: 500,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 390,
            y: 470,
            width: 180,
            height: 40,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 55,
            y: 280,
            width: 210,
            height: 40,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 0,
            y: 375,
            width: 140,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 905,
            y: 40,
            width: 150,
            height: 30,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 1000,
            y: 220,
            width: 100,
            height: 100,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1300,
            y: 420,
            width: 100,
            height: 100,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1600,
            y: 220,
            width: 100,
            height: 100,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1900,
            y: 420,
            width: 100,
            height: 100,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2000,
            y: 520,
            width: 100,
            height: 100,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 2100,
            y: 620,
            width: 100,
            height: 100,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 2200,
            y: 720,
            width: 100,
            height: 100,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 2300,
            y: 820,
            width: 100,
            height: 100,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 2400,
            y: 920,
            width: 100,
            height: 100,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 2500,
            y: 1020,
            width: 100,
            height: 100,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 2600,
            y: 1120,
            width: 300,
            height: 100,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 2900,
            y: 1040,
            width: 80,
            height: 80,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 2980,
            y: 960,
            width: 80,
            height: 80,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 3060,
            y: 880,
            width: 80,
            height: 80,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 3140,
            y: 800,
            width: 80,
            height: 80,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 3220,
            y: 720,
            width: 80,
            height: 80,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 3300,
            y: 640,
            width: 80,
            height: 80,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 3380,
            y: 560,
            width: 80,
            height: 80,
            type: 'block',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_6 = createLevelWithHub(LEVEL_CUSTOM);