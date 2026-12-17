import { createLevelWithHub } from './hubGenerator.js';

const DEFAULT_THEME = {
    skyTop: 3868434,
    skyMid: 8132120,
    skyBottom: 12730636,
    spotlight: 16498468,
    floorTop: 12617042,
    floorTrim: 15120522,
    floorBody: 10248756
};

const STANDARD_UPGRADES = [
    { id: 'gold_per_run' },
    { id: 'clone_count' },
    { id: 'clone_gold' }
];

function createEmptyStage(id, worldWidth = 1600, worldHeight = 720, theme = DEFAULT_THEME) {
    return createLevelWithHub({
        id,
        name: `Stage ${id}`,
        worldWidth,
        worldHeight,
        theme,
        spawn: {
            x: 160,
            y: 580
        },
        goal: {
            x: 280,
            y: 540
        },
        upgrades: STANDARD_UPGRADES.map((u) => ({ ...u })),
        globalUpgrades: [],
        platforms: [
            {
                x: 0,
                y: 580,
                width: 310,
                height: 30,
                type: 'block',
                angle: 0,
                z: 0
            }
        ]
    });
}

export const LEVEL_6 = createEmptyStage(6);
export const LEVEL_7 = createEmptyStage(7);
export const LEVEL_8 = createEmptyStage(8);
export const LEVEL_9 = createEmptyStage(9);
export const LEVEL_10 = createEmptyStage(10);
export const LEVEL_11 = createEmptyStage(11);
export const LEVEL_12 = createEmptyStage(12);
export const LEVEL_13 = createEmptyStage(13);
export const LEVEL_14 = createEmptyStage(14);
export const LEVEL_15 = createEmptyStage(15);

export const LEVELS_6_TO_20 = {
    6: LEVEL_6,
    7: LEVEL_7,
    8: LEVEL_8,
    9: LEVEL_9,
    10: LEVEL_10,
    11: LEVEL_11,
    12: LEVEL_12,
    13: LEVEL_13,
    14: LEVEL_14,
    15: LEVEL_15,
};