import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 11,
    name: 'Custom Stage',
    worldWidth: 3980,
    worldHeight: 2120,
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
        x: 3900,
        y: 1720
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 434,
            y: 1237,
            width: 230,
            height: 60,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 355,
            z: -7
        },
        {
            x: 2426,
            y: 1303,
            width: 360,
            height: 30,
            type: 'chocolate',
            angle: 120,
            z: -4
        },
        {
            x: 340,
            y: 665,
            width: 210,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 440,
            y: 865,
            width: 140,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 475,
            y: 1035,
            width: 80,
            height: 60,
            type: 'spikes',
            angle: 0,
            z: -3
        },
        {
            x: 500,
            y: 1460,
            width: 300,
            height: 30,
            type: 'spikes',
            angle: 270,
            z: -3
        },
        {
            x: 1060,
            y: 1625,
            width: 1350,
            height: 30,
            type: 'spikes',
            angle: 180,
            z: -3
        },
        {
            x: 2552,
            y: 1798,
            width: 220,
            height: 30,
            type: 'spikes',
            angle: 345,
            z: -3
        },
        {
            x: 415,
            y: 1040,
            width: 90,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: -2
        },
        {
            x: 1280,
            y: 1895,
            width: 1110,
            height: 30,
            type: 'trampoline',
            bounceForce: -1650,
            angle: 0,
            z: -2
        },
        {
            x: 2602,
            y: 1627,
            width: 320,
            height: 30,
            type: 'chocolate',
            angle: 255,
            z: -2
        },
        {
            x: 2226,
            y: 1291,
            width: 720,
            height: 30,
            type: 'ice',
            angle: 120,
            z: -2
        },
        {
            x: 310,
            y: 685,
            width: 250,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 430,
            y: 885,
            width: 250,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 310,
            y: 1085,
            width: 250,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 430,
            y: 1285,
            width: 250,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 310,
            y: 1485,
            width: 250,
            height: 30,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 380,
            y: 275,
            width: 580,
            height: 30,
            type: 'ice',
            angle: 270,
            z: 0
        },
        {
            x: 660,
            y: 1602,
            width: 1760,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1310,
            y: 1680,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1480,
            y: 1680,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1650,
            y: 1720,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1820,
            y: 1720,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1990,
            y: 1720,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2140,
            y: 1850,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2270,
            y: 1670,
            width: 120,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 2377,
            y: 1835,
            width: 460,
            height: 40,
            type: 'block',
            angle: 345,
            z: 0
        },
        {
            x: 2950,
            y: 1550,
            width: 200,
            height: 200,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 3250,
            y: 1650,
            width: 200,
            height: 200,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: 3550,
            y: 1750,
            width: 200,
            height: 200,
            type: 'ice',
            angle: 30,
            z: 0
        },
        {
            x: -200,
            y: 1090,
            width: 1050,
            height: 30,
            type: 'block',
            angle: 90,
            z: 3
        },
        {
            x: 0,
            y: 580,
            width: 340,
            height: 30,
            type: 'block',
            angle: 0,
            z: 3
        },
        {
            x: 145,
            y: 1090,
            width: 1050,
            height: 30,
            type: 'block',
            angle: 90,
            z: 3
        },
        {
            x: 286,
            y: 1733,
            width: 1030,
            height: 90,
            type: 'block',
            angle: 15,
            z: 7
        }
    ]
};

export const LEVEL_11 = createLevelWithHub(LEVEL_CUSTOM);