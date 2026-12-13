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
        x: 40,
        y: 560
    },
    goal: {
        x: 710,
        y: 370
    },
    platforms: [
        {
            x: 0,
            y: 560,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 0,
            y: 666,
            width: 1280,
            height: 28,
            type: 'spikes',
            angle: 0,
            z: 0
        },
        {
            x: 270,
            y: 490,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 560,
            y: 400,
            width: 180,
            height: 36,
            type: 'block',
            angle: 0,
            z: 0
        },
        {
            x: 340,
            y: 430,
            width: 30,
            height: 62,
            type: 'spikes',
            angle: 0,
            z: 0
        }
    ]
};

export const LEVEL1_OFFSET_X = 1280;
export const LEVEL1_ENTRY_X = LEVEL1_OFFSET_X + 12;
export const LEVEL1_RESPAWN = { x: LEVEL1_OFFSET_X - 95, y: 580 };

export const UPGRADE_GOLD_DATA = {
    id: 'gold_per_run',
    x: 78,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const UPGRADE_CLONES_DATA = {
    id: 'clone_count',
    x: 232,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const UPGRADE_CLONE_GOLD_DATA = {
    id: 'clone_gold',
    x: 386,
    y: 420,
    width: 72,
    height: 60,
    type: 'upgrade_block',
    angle: 0
};

export const LEVEL_1 = {
    id: 1,
    name: 'Velvet Stage',
    worldWidth: LEVEL1_OFFSET_X + LEVEL_CUSTOM.worldWidth,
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
    spawn: { x: 530, y: 580 },
    goal: {
        x: LEVEL1_OFFSET_X + LEVEL_CUSTOM.goal.x,
        y: LEVEL_CUSTOM.goal.y
    },
    platforms: [
        // Hub floor
        { x: 0, y: 580, width: 1280, height: 140, type: 'block', angle: 0, z: 1 },
        // Smooth transition ramp into Level 1 (explicitly Z = 0, behind adjacent blocks)
        { x: 1214, y: 567, width: 78, height: 28, type: 'block', angle: -14, z: 0 },

        // Enclosing outer walls & ceiling around the entire map and Level 1 (no corner overlap at 0,0)
        { x: 0, y: 28, width: 28, height: 552, type: 'block', angle: 0, z: 1 },
        { x: 0, y: 0, width: LEVEL1_OFFSET_X + LEVEL_CUSTOM.worldWidth, height: 28, type: 'block', angle: 0, z: 1 },
        { x: 1266, y: 28, width: 28, height: 374, type: 'block', angle: 0, z: 1 },
        { x: LEVEL1_OFFSET_X + LEVEL_CUSTOM.worldWidth - 28, y: 28, width: 28, height: 692, type: 'block', angle: 0, z: 1 },
        { x: LEVEL1_OFFSET_X, y: 692, width: LEVEL_CUSTOM.worldWidth - 28, height: 28, type: 'block', angle: 0, z: 1 },

        // Upgrade pods on the left
        UPGRADE_GOLD_DATA,
        UPGRADE_CLONES_DATA,
        UPGRADE_CLONE_GOLD_DATA,

        // Level 1 platforms and hazards integrated on the right
        ...LEVEL_CUSTOM.platforms.map((p) => ({
            ...p,
            x: LEVEL1_OFFSET_X + p.x,
            width: p.type === 'spikes' && p.x === 0 ? Math.min(p.width, LEVEL_CUSTOM.worldWidth - 28) : p.width,
            z: Math.max(1, p.z || 1)
        }))
    ]
};
