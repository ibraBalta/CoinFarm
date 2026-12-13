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
        x: 140,
        y: 530
    },
    goal: {
        x: 160,
        y: 200
    },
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

export const LEVEL1_OFFSET_X = 1280;
export const LEVEL1_ENTRY_X = LEVEL1_OFFSET_X - 28;
export const LEVEL1_RESPAWN = { x: LEVEL1_OFFSET_X - 90, y: 580 };

// Hub Level 2 à droite du Level 1 (map du Level 2 à venir)
export const LEVEL2_HUB_OFFSET_X = LEVEL1_OFFSET_X + LEVEL_CUSTOM.worldWidth; // 2560
export const LEVEL2_HUB_WIDTH = 1280;
export const LEVEL2_HUB_SPAWN = { x: LEVEL2_HUB_OFFSET_X + 260, y: 580 };

// Ascenseur à gauche (pour monter/descendre entre niveaux débloqués)
export const ELEVATOR_ZONE = {
    x: 72,
    y: 580,
    width: 92,
    height: 148
};

// Upgrades Level 1
export const UPGRADE_GOLD_DATA = {
    id: 'gold_per_run',
    levelId: 1,
    x: 440,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const UPGRADE_CLONES_DATA = {
    id: 'clone_count',
    levelId: 1,
    x: 600,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const UPGRADE_CLONE_GOLD_DATA = {
    id: 'clone_gold',
    levelId: 1,
    x: 760,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const UPGRADE_DASH_DATA = {
    id: 'dash_unlock',
    levelId: 1,
    x: 920,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

// 4e upgrade dans Level 2 (global, max 1) : +50% gold par run clone dans tous les niveaux
export const UPGRADE_GLOBAL_CLONE_GOLD_50_DATA = {
    id: 'clone_gold_global_50',
    levelId: 2,
    x: LEVEL2_HUB_OFFSET_X + 540,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

const TOTAL_WORLD_WIDTH = LEVEL2_HUB_OFFSET_X + LEVEL2_HUB_WIDTH;

export const LEVEL_1 = {
    id: 1,
    name: 'Velvet Stage',
    worldWidth: TOTAL_WORLD_WIDTH,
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
    spawn: { x: 1120, y: 580 },
    goal: {
        x: LEVEL1_OFFSET_X + LEVEL_CUSTOM.goal.x,
        y: LEVEL_CUSTOM.goal.y
    },
    platforms: [
        // Hub Level 1 floor
        { x: 0, y: 580, width: LEVEL1_OFFSET_X, height: 140, type: 'block', angle: 0, z: 1 },

        // Hub Level 2 floor (à droite)
        { x: LEVEL2_HUB_OFFSET_X, y: 580, width: LEVEL2_HUB_WIDTH, height: 140, type: 'block', angle: 0, z: 1 },

        // Enclosing outer walls & ceiling (pas de sol dans la zone Level 1 pour mourir en tombant)
        { x: 0, y: 28, width: 28, height: 552, type: 'block', angle: 0, z: 1 },
        { x: 0, y: 0, width: TOTAL_WORLD_WIDTH, height: 28, type: 'block', angle: 0, z: 1 },
        { x: LEVEL1_OFFSET_X - 14, y: 28, width: 28, height: 410, type: 'block', angle: 0, z: 1 },
        { x: TOTAL_WORLD_WIDTH - 28, y: 28, width: 28, height: 552, type: 'block', angle: 0, z: 1 },

        // Level 1 upgrades
        UPGRADE_GOLD_DATA,
        UPGRADE_CLONES_DATA,
        UPGRADE_CLONE_GOLD_DATA,
        UPGRADE_DASH_DATA,

        // Level 2 hub global upgrade (+50% clone gold across all levels)
        UPGRADE_GLOBAL_CLONE_GOLD_50_DATA,

        // Level 1 platforms and hazards
        ...LEVEL_CUSTOM.platforms.map((p) => ({
            ...p,
            x: LEVEL1_OFFSET_X + p.x,
            width: p.type === 'spikes' && p.x === 0 ? Math.min(p.width, LEVEL_CUSTOM.worldWidth - 28) : p.width,
            z: p.z ?? 1
        }))
    ]
};