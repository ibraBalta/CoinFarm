import { getFloorTitle } from '../config/i18n.js';

export const HUB_WIDTH = 1280;
export const HUB_HEIGHT = 720;

export const DEFAULT_ELEVATOR_ZONE = {
    x: 120,
    y: 580,
    width: 92,
    height: 148
};

const LEGACY_DEFAULT_SKY_TOP = 3868434;

// 3 Biomes visuels calés sur les 3 pages d'ascenseur (Floors 1-5, 6-10, 11-15)
const BIOME_PALETTES = [
    // Biome 1 (Floors 1–5) : Velvet Lobby (Bordeaux profond & Laiton doré)
    {
        skyTop: 0x16050c,
        skyMid: 0x380c1a,
        skyBottom: 0x5c1729,
        accent: 0xfbbf24
    },
    // Biome 2 (Floors 6–10) : Sapphire Vault (Bleu nuit saphir & Cyan glacé)
    {
        skyTop: 0x05101f,
        skyMid: 0x0c2545,
        skyBottom: 0x153e6b,
        accent: 0x38bdf8
    },
    // Biome 3 (Floors 11–15) : Royal Penthouse (Obsidienne améthyste & Magenta impérial)
    {
        skyTop: 0x130621,
        skyMid: 0x2b0e47,
        skyBottom: 0x4a166e,
        accent: 0xe879f9
    }
];

function resolveStageTheme(stageConfig) {
    const rawTheme = stageConfig.theme || {};
    if (stageConfig.isBonus || typeof stageConfig.id !== 'number') {
        return rawTheme;
    }
    if (rawTheme.skyTop !== undefined && rawTheme.skyTop !== LEGACY_DEFAULT_SKY_TOP) {
        return rawTheme;
    }
    const biomeIdx = Math.max(0, Math.min(BIOME_PALETTES.length - 1, Math.floor((stageConfig.id - 1) / 5)));
    const palette = BIOME_PALETTES[biomeIdx];
    return {
        ...rawTheme,
        skyTop: palette.skyTop,
        skyMid: palette.skyMid,
        skyBottom: palette.skyBottom,
        accent: palette.accent
    };
}

function resolveStageName(stageConfig) {
    if (!stageConfig.isBonus && typeof stageConfig.id === 'number') {
        if (!stageConfig.name || stageConfig.name === 'Custom Stage') {
            return getFloorTitle(stageConfig.id) || `Floor ${stageConfig.id}`;
        }
    }
    return stageConfig.name;
}

export function createLevelWithHub(stageConfig) {
    const hubWidth = stageConfig.hubWidth ?? HUB_WIDTH;
    const hubHeight = stageConfig.hubHeight ?? HUB_HEIGHT;
    const hasStage = stageConfig.hasStage !== false && (stageConfig.worldWidth ?? 0) > 0;
    const stageWorldWidth = hasStage ? stageConfig.worldWidth : 0;
    const worldHeight = Math.max(hubHeight, stageConfig.worldHeight ?? HUB_HEIGHT);
    const totalWorldWidth = hubWidth + stageWorldWidth;

    const entryX = hasStage ? hubWidth : null;
    const hubSpawn = stageConfig.hubSpawn ?? (hasStage ? { x: 1120, y: 580 } : { x: 640, y: 580 });
    const respawn = hasStage ? { x: hubWidth - 80, y: 580 } : { ...hubSpawn };
    const elevatorZone = { ...DEFAULT_ELEVATOR_ZONE };
    const recordScreenPos = hasStage ? { x: 1066, y: 580 } : null;

    const levelUpgrades = stageConfig.upgrades || [];
    const globalUpgrades = stageConfig.globalUpgrades || [];
    const needsNextFloorUnlockBlock =
        !stageConfig.isBonus &&
        typeof stageConfig.id === 'number' &&
        stageConfig.id >= 10 &&
        stageConfig.id < 15 &&
        !levelUpgrades.some((u) => u?.id === 'unlock_next_floor') &&
        !globalUpgrades.some((u) => u?.id === 'unlock_next_floor');

    const allUpgradeSpecs = [
        ...levelUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: false })),
        ...globalUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: true })),
        ...(needsNextFloorUnlockBlock ? [{ id: 'unlock_next_floor', levelId: stageConfig.id, isGlobal: false }] : [])
    ];

    const count = allUpgradeSpecs.length;
    const blockW = count >= 5 ? 132 : 146;
    const blockH = 144;
    const blockY = 334;

    const zoneLeft = elevatorZone.x + elevatorZone.width * 0.5 + 36;
    const zoneRight = (recordScreenPos ? recordScreenPos.x - 124 : hubWidth - 60) - 30;
    const zoneCenterX = Math.round((zoneLeft + zoneRight) * 0.5);
    const maxSpan = zoneRight - zoneLeft - blockW;
    const preferredSpacing = count <= 3 ? 212 : 186;
    const spacing = count > 1
        ? Math.min(preferredSpacing, Math.max(blockW + 14, Math.floor(maxSpan / (count - 1))))
        : 0;
    const firstCenterX = zoneCenterX - ((count - 1) * spacing) * 0.5;

    const upgradePlatforms = allUpgradeSpecs.map((spec, index) => ({
        id: spec.id,
        levelId: stageConfig.id,
        isGlobal: spec.isGlobal,
        x: Math.round(firstCenterX + index * spacing - blockW * 0.5),
        y: blockY,
        width: blockW,
        height: blockH,
        type: 'upgrade_block',
        angle: 0,
        z: 1
    }));

    const stagePlatforms = hasStage
        ? (stageConfig.platforms || []).map((p) => ({
            ...p,
            x: hubWidth + p.x,
            width: p.type === 'spikes' && p.x === 0 ? Math.min(p.width, stageWorldWidth - 28) : p.width,
            z: p.z ?? 1
        }))
        : (stageConfig.platforms || []).map((p) => ({
            ...p,
            z: p.z ?? 1
        }));

    const borderThickness = 56;
    const topOffsetY = -2;
    const rightOffsetX = 2;

    const rightBoundaries = hasStage
        ? [
            // Mur séparateur Hub / Stage jusqu'au toit extérieur
            {
                x: hubWidth - 14,
                y: -borderThickness + topOffsetY,
                width: 28,
                height: 438 + borderThickness - topOffsetY,
                type: 'block',
                angle: 0,
                z: 1
            },
            // Mur droit extérieur en glace décalé de 2px à droite
            {
                x: totalWorldWidth + rightOffsetX,
                y: -borderThickness + topOffsetY,
                width: borderThickness,
                height: worldHeight + borderThickness - topOffsetY,
                type: 'ice',
                angle: 0,
                z: 1
            }
        ]
        : [
            // Mur droit plein pour hub vide sans map level (symétrique au mur gauche)
            {
                x: hubWidth - 28,
                y: -borderThickness + topOffsetY,
                width: 28 + borderThickness + rightOffsetX,
                height: 580 + borderThickness - topOffsetY,
                type: 'block',
                angle: 0,
                z: 1
            }
        ];

    const resolvedTheme = resolveStageTheme(stageConfig);
    const resolvedName = resolveStageName(stageConfig);

    return {
        id: stageConfig.id,
        name: resolvedName,
        isBonus: Boolean(stageConfig.isBonus),
        worldWidth: totalWorldWidth,
        worldHeight,
        theme: resolvedTheme,
        spawn: hubSpawn,
        goal: hasStage && stageConfig.goal
            ? {
                x: hubWidth + stageConfig.goal.x,
                y: stageConfig.goal.y
            }
            : null,
        hub: {
            width: hubWidth,
            height: hubHeight,
            entryX,
            respawn,
            spawn: hubSpawn,
            elevatorZone,
            recordScreen: recordScreenPos,
            hasStage,
            isBonus: Boolean(stageConfig.isBonus),
            hasGlobalUpgrades: globalUpgrades.length > 0
        },
        platforms: [
            // Sol du Hub prolongé jusqu'en bas du niveau (y 580 -> worldHeight)
            { x: 0, y: 580, width: hubWidth + 14, height: Math.max(hubHeight, worldHeight) - 580, type: 'block', angle: 0, z: 1 },

            // Mur gauche complet jusqu'au haut du toit extérieur (y -58 -> 580)
            {
                x: -borderThickness,
                y: -borderThickness + topOffsetY,
                width: borderThickness + 28,
                height: 580 + borderThickness - topOffsetY,
                type: 'block',
                angle: 0,
                z: 1
            },

            // Toit extérieur en glace monté de 2px (y -58 -> -2)
            {
                x: -borderThickness,
                y: -borderThickness + topOffsetY,
                width: totalWorldWidth + borderThickness * 2 + rightOffsetX,
                height: borderThickness,
                type: 'ice',
                angle: 0,
                z: 1
            },

            ...rightBoundaries,

            // Upgrades générés automatiquement dans le Hub
            ...upgradePlatforms,

            // Plateformes et pièges du Stage
            ...stagePlatforms
        ]
    };
}