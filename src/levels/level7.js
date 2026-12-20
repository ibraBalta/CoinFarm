import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 7,
    name: 'Custom Stage',
    worldWidth: 1280,
    worldHeight: 10000,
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
        x: 70,
        y: 580
    },
    goal: {
        x: 520,
        y: 9660
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'clone_gold_global_7' }
    ],
    platforms: [
        {
            x: 430,
            y: 655,
            width: 220,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 570,
            y: 845,
            width: 220,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 345,
            y: 957,
            width: 170,
            height: 130,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 90,
            z: 0
        },
        {
            x: 410,
            y: 1265,
            width: 180,
            height: 30,
            type: 'block',
            angle: 30,
            z: 0
        },
        {
            x: 670,
            y: 1305,
            width: 120,
            height: 90,
            type: 'spikes',
            angle: 270,
            z: 0
        },
        {
            x: 568,
            y: 1558,
            width: 500,
            height: 390,
            type: 'ice',
            angle: 300,
            z: 0
        },
        {
            x: 409,
            y: 2084,
            width: 250,
            height: 30,
            type: 'block',
            angle: 15,
            z: 0
        },
        {
            x: -269,
            y: 3090,
            width: 1470,
            height: 130,
            type: 'trampoline',
            bounceForce: -1100,
            angle: 95,
            z: 0
        },
        {
            x: 79,
            y: 2885,
            width: 1620,
            height: 370,
            type: 'trampoline',
            bounceForce: -1100,
            angle: 265,
            z: 0
        },
        {
            x: 470,
            y: 3905,
            width: 300,
            height: 30,
            type: 'block',
            angle: 90,
            z: 0
        },
        {
            x: 530,
            y: 4135,
            width: 180,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 651,
            y: 4280,
            width: 200,
            height: 30,
            type: 'block',
            angle: 30,
            z: 0
        },
        {
            x: 389,
            y: 4280,
            width: 200,
            height: 30,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 605,
            y: 4445,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 505,
            y: 4585,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 655,
            y: 4595,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 565,
            y: 4795,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 475,
            y: 4705,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 715,
            y: 4715,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 675,
            y: 4905,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 515,
            y: 4965,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 605,
            y: 5095,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 705,
            y: 5175,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 515,
            y: 5315,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 665,
            y: 5345,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 625,
            y: 5545,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 715,
            y: 5425,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 515,
            y: 5535,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 675,
            y: 5795,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 341,
            y: 5931,
            width: 300,
            height: 220,
            type: 'chocolate',
            angle: 95,
            z: 0
        },
        {
            x: 565,
            y: 6335,
            width: 300,
            height: 250,
            type: 'chocolate',
            angle: 260,
            z: 0
        },
        {
            x: 376,
            y: 6767,
            width: 300,
            height: 250,
            type: 'chocolate',
            angle: 95,
            z: 0
        },
        {
            x: 615,
            y: 5805,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 725,
            y: 5795,
            width: 30,
            height: 30,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 566,
            y: 7167,
            width: 300,
            height: 250,
            type: 'chocolate',
            angle: 260,
            z: 0
        },
        {
            x: 495,
            y: 7585,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 645,
            y: 7695,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 705,
            y: 7845,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 525,
            y: 7875,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 615,
            y: 8015,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 485,
            y: 8115,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 695,
            y: 8295,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 585,
            y: 8305,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 495,
            y: 8565,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 625,
            y: 8455,
            width: 50,
            height: 50,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 0,
            z: 0
        },
        {
            x: 608,
            y: 8895,
            width: 180,
            height: 30,
            type: 'ice',
            angle: 345,
            z: 0
        },
        {
            x: 421,
            y: 9026,
            width: 190,
            height: 30,
            type: 'ice',
            angle: 15,
            z: 0
        },
        {
            x: 470,
            y: 9705,
            width: 300,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 209,
            y: 8990,
            width: 530,
            height: 70,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 95,
            z: 1
        },
        {
            x: 618,
            y: 2218,
            width: 200,
            height: 70,
            type: 'block',
            angle: 345,
            z: 1
        },
        {
            x: 409,
            y: 9301,
            width: 230,
            height: 30,
            type: 'ice',
            angle: 30,
            z: 3
        },
        {
            x: 584,
            y: 8940,
            width: 400,
            height: 80,
            type: 'trampoline',
            bounceForce: -1050,
            angle: 265,
            z: 4
        },
        {
            x: 410,
            y: 2405,
            width: 170,
            height: 30,
            type: 'block',
            angle: 5,
            z: 5
        },
        {
            x: 638,
            y: 9177,
            width: 200,
            height: 30,
            type: 'ice',
            angle: 345,
            z: 6
        },
        {
            x: 452,
            y: 8751,
            width: 150,
            height: 30,
            type: 'ice',
            angle: 15,
            z: 6
        },
        {
            x: -4765,
            y: 5375,
            width: 10000,
            height: 470,
            type: 'ice',
            angle: 90,
            z: 6
        },
        {
            x: -3915,
            y: 5295,
            width: 10000,
            height: 630,
            type: 'ice',
            angle: 270,
            z: 9
        },
        {
            x: 0,
            y: 580,
            width: 200,
            height: 30,
            type: 'block',
            angle: 0,
            z: 12
        }
    ]
};

export const LEVEL_7 = createLevelWithHub(LEVEL_CUSTOM);