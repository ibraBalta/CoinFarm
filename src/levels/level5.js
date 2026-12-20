import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 5,
    name: 'Custom Stage',
    worldWidth: 5280,
    worldHeight: 1020,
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
        x: 3110,
        y: 300
    },
    goal: {
        x: 5180,
        y: 520
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'clone_gold_global_5' }
    ],
    platforms: [
        {
            x: 1110,
            y: 460,
            width: 180,
            height: 80,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 1320,
            y: 280,
            width: 200,
            height: 80,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 1610,
            y: 500,
            width: 200,
            height: 80,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 1900,
            y: 330,
            width: 200,
            height: 80,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 2180,
            y: 540,
            width: 200,
            height: 80,
            type: 'chocolate',
            angle: 90,
            z: -4
        },
        {
            x: 270,
            y: 530,
            width: 120,
            height: 60,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 270,
            y: 370,
            width: 120,
            height: 60,
            type: 'spikes',
            angle: 180,
            z: -3
        },
        {
            x: 620,
            y: 560,
            width: 220,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 940,
            y: 560,
            width: 220,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 0,
            y: 580,
            width: 1250,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 0,
            y: 350,
            width: 620,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2780,
            y: 720,
            width: 210,
            height: 200,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 2500,
            y: 700,
            width: 300,
            height: 240,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3101,
            y: 350,
            width: 180,
            height: 60,
            type: 'ice',
            angle: 330,
            z: 0
        },
        {
            x: 3260,
            y: 335,
            width: 180,
            height: 30,
            type: 'ice',
            angle: 300,
            z: 0
        },
        {
            x: 3549,
            y: 350,
            width: 180,
            height: 30,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 4110,
            y: 480,
            width: 610,
            height: 430,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 4270,
            y: 640,
            width: 1260,
            height: 400,
            type: 'chocolate',
            angle: 0,
            z: 0
        },
        {
            x: 3115,
            y: 215,
            width: 590,
            height: 870,
            type: 'ice',
            angle: 270,
            z: 5
        },
        {
            x: 4040,
            y: 350,
            width: 230,
            height: 590,
            type: 'ice',
            angle: 0,
            z: 6
        }
    ]
};

export const LEVEL_5 = createLevelWithHub(LEVEL_CUSTOM);