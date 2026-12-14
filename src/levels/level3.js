import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 3,
    name: 'Custom Stage',
    worldWidth: 1880,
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
        x: 1550,
        y: 70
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
            x: 100,
            y: 450,
            width: 250,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 500,
            y: 450,
            width: 250,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 600,
            y: 705,
            width: 500,
            height: 30,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 1400,
            y: 800,
            width: 150,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 330,
            z: 0
        },
        {
            x: 1210,
            y: 430,
            width: 250,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 1490,
            y: 145,
            width: 250,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 0,
            y: 580,
            width: 650,
            height: 30,
            type: 'block',
            angle: 0,
            z: 7
        }
    ]
};

export const LEVEL_3 = createLevelWithHub(LEVEL_CUSTOM);