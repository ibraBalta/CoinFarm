import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 14,
    name: 'Custom Stage',
    worldWidth: 4980,
    worldHeight: 1720,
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
        x: 4900,
        y: 300
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 160,
            y: 605,
            width: 180,
            height: 30,
            type: 'ice',
            angle: 15,
            z: -3
        },
        {
            x: 1350,
            y: 215,
            width: 480,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 1475,
            y: 300,
            width: 730,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 1735,
            y: 480,
            width: 730,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 1950,
            y: 1425,
            width: 700,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 2040,
            y: 1425,
            width: 1240,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 2350,
            y: 1185,
            width: 1240,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 2670,
            y: 1055,
            width: 1380,
            height: 30,
            type: 'ice',
            angle: 270,
            z: -2
        },
        {
            x: 0,
            y: 580,
            width: 180,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 350,
            y: 605,
            width: 140,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 330,
            y: 625,
            width: 180,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 610,
            y: 625,
            width: 180,
            height: 40,
            type: 'ice',
            angle: 0,
            z: 0
        },
        {
            x: 1110,
            y: 625,
            width: 180,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1490,
            y: 370,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 1740,
            y: 590,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 2000,
            y: 770,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 2200,
            y: 990,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 2560,
            y: 740,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 2870,
            y: 500,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 3260,
            y: 280,
            width: 200,
            height: 200,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 3900,
            y: 45,
            width: 180,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 4320,
            y: 45,
            width: 180,
            height: 30,
            type: 'chocolate',
            angle: 90,
            z: 0
        },
        {
            x: 3810,
            y: 405,
            width: 250,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 4035,
            y: 380,
            width: 110,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 4140,
            y: 155,
            width: 310,
            height: 70,
            type: 'spikes',
            angle: 180,
            z: 0
        },
        {
            x: 4270,
            y: 355,
            width: 130,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 4120,
            y: 405,
            width: 570,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 4610,
            y: 295,
            width: 130,
            height: 30,
            type: 'block',
            angle: 270,
            z: 0
        },
        {
            x: 4830,
            y: 355,
            width: 140,
            height: 40,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 3700,
            y: 430,
            width: 1000,
            height: 40,
            type: 'block',
            angle: 0,
            z: 3
        },
        {
            x: 3700,
            y: 130,
            width: 1000,
            height: 40,
            type: 'block',
            angle: 0,
            z: 4
        }
    ]
};

export const LEVEL_14 = createLevelWithHub(LEVEL_CUSTOM);