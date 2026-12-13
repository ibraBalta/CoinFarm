import { createLevelWithHub, HUB_WIDTH, DEFAULT_ELEVATOR_ZONE } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 1,
    name: 'Velvet Stage',
    worldWidth: 1280,
    worldHeight: 720,
    theme: {
        skyTop: 0x3b0712,
        skyMid: 0x7c1618,
        skyBottom: 0xc2410c,
        spotlight: 0xfbbf24,
        floorTop: 0xc08552,
        floorTrim: 0xe6b88a,
        floorBody: 0x9c6234
    },
    spawn: {
        x: 140,
        y: 530
    },
    goal: {
        x: 160,
        y: 200
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [],
    platforms: [
        {
            x: 680,
            y: 360,
            width: 70,
            height: 28,
            type: 'spikes',
            angle: 0,
            z: -4
        },
        {
            x: 70,
            y: 530,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 380,
            y: 460,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 630,
            y: 380,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 330,
            y: 272,
            width: 180,
            height: 12,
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