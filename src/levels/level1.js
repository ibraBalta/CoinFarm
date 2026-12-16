import { createLevelWithHub, HUB_WIDTH, DEFAULT_ELEVATOR_ZONE } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 1,
    name: 'Custom Stage',
    worldWidth: 1580,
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
        x: 830,
        y: 480
    },
    goal: {
        x: 165,
        y: 135
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 990,
            y: 160,
            width: 50,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -2
        },
        {
            x: 500,
            y: 160,
            width: 70,
            height: 30,
            type: 'spikes',
            angle: 0,
            z: -2
        },
        {
            x: 200,
            y: 520,
            width: 200,
            height: 90,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 400,
            y: 400,
            width: 200,
            height: 210,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 740,
            y: 500,
            width: 220,
            height: 90,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 600,
            y: 530,
            width: 140,
            height: 60,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 960,
            y: 530,
            width: 130,
            height: 60,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 1223,
            y: 303,
            width: 600,
            height: 490,
            type: 'block',
            angle: 330,
            z: 0
        },
        {
            x: 1280,
            y: 180,
            width: 180,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 850,
            y: 180,
            width: 350,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 310,
            y: 180,
            width: 450,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 120,
            y: 180,
            width: 90,
            height: 30,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 1090,
            y: 420,
            width: 200,
            height: 190,
            type: 'block',
            angle: 0,
            z: 2
        },
        {
            x: 0,
            y: 580,
            width: 1440,
            height: 420,
            type: 'block',
            angle: 0,
            z: 12
        }
    ]
};

export const LEVEL_1 = createLevelWithHub(LEVEL_CUSTOM);

export const LEVEL1_OFFSET_X = HUB_WIDTH;
export const LEVEL1_ENTRY_X = LEVEL_1.hub.entryX;
export const LEVEL1_RESPAWN = LEVEL_1.hub.respawn;
export const ELEVATOR_ZONE = DEFAULT_ELEVATOR_ZONE;