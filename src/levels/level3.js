import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 3,
    name: 'Custom Stage',
    worldWidth: 2080,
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
        x: 60,
        y: 580
    },
    goal: {
        x: 2020,
        y: 310
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'walljump_unlock' }
    ],
    platforms: [
        {
            x: 755,
            y: 530,
            width: 100,
            height: 100,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 45,
            z: -10
        },
        {
            x: 935,
            y: 495,
            width: 170,
            height: 170,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 315,
            z: -10
        },
        {
            x: 130,
            y: 350,
            width: 450,
            height: 30,
            type: 'block',
            angle: 90,
            z: -6
        },
        {
            x: 730,
            y: 138,
            width: 60,
            height: 450,
            type: 'chocolate',
            angle: 0,
            z: -5
        },
        {
            x: -150,
            y: 150,
            width: 510,
            height: 210,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 315,
            y: 175,
            width: 510,
            height: 160,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 560,
            y: 370,
            width: 480,
            height: 20,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 640,
            y: 190,
            width: 480,
            height: 20,
            type: 'ice',
            angle: 90,
            z: 0
        },
        {
            x: 1054,
            y: 325,
            width: 960,
            height: 400,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 885,
            y: 235,
            width: 480,
            height: 220,
            type: 'ice',
            angle: 270,
            z: 5
        },
        {
            x: 0,
            y: 580,
            width: 2080,
            height: 360,
            type: 'block',
            angle: 0,
            z: 6
        }
    ]
};

export const LEVEL_3 = createLevelWithHub(LEVEL_CUSTOM);