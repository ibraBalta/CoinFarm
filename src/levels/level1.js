import { createLevelWithHub, HUB_WIDTH, DEFAULT_ELEVATOR_ZONE } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 1,
    name: 'Custom Stage',
    worldWidth: 1280,
    worldHeight: 720,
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
        x: 130,
        y: 160
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 380,
            y: 357,
            width: 70,
            height: 28,
            type: 'spikes',
            angle: 0,
            z: -8
        },
        {
            x: 0,
            y: 580,
            width: 220,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 410,
            y: 580,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 590,
            y: 480,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 370,
            y: 380,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 160,
            y: 300,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL_1 = createLevelWithHub(LEVEL_CUSTOM);

export const LEVEL1_OFFSET_X = HUB_WIDTH;
export const LEVEL1_ENTRY_X = LEVEL_1.hub.entryX;
export const LEVEL1_RESPAWN = LEVEL_1.hub.respawn;
export const ELEVATOR_ZONE = DEFAULT_ELEVATOR_ZONE;