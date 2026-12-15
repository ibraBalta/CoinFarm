export const HUB_WIDTH = 1280;
export const HUB_HEIGHT = 720;

export const DEFAULT_ELEVATOR_ZONE = {
    x: 120,
    y: 580,
    width: 92,
    height: 148
};

export function createLevelWithHub(stageConfig) {
    const hubWidth = stageConfig.hubWidth ?? HUB_WIDTH;
    const hubHeight = stageConfig.hubHeight ?? HUB_HEIGHT;
    const worldHeight = Math.max(hubHeight, stageConfig.worldHeight ?? HUB_HEIGHT);
    const totalWorldWidth = hubWidth + stageConfig.worldWidth;

    const entryX = hubWidth;
    const respawn = { x: hubWidth - 80, y: 580 };
    const hubSpawn = { x: 1120, y: 580 };
    const elevatorZone = { ...DEFAULT_ELEVATOR_ZONE };
    const recordScreenPos = { x: 1066, y: 580 };

    const levelUpgrades = stageConfig.upgrades || [];
    const globalUpgrades = stageConfig.globalUpgrades || [];

    const allUpgradeSpecs = [
        ...levelUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: false })),
        ...globalUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: true }))
    ];

    const count = allUpgradeSpecs.length;
    const blockW = count >= 5 ? 132 : 146;
    const blockH = 144;
    const blockY = 334;

    const zoneLeft = elevatorZone.x + elevatorZone.width * 0.5 + 36;
    const zoneRight = recordScreenPos.x - 124 - 30;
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

    const stagePlatforms = (stageConfig.platforms || []).map((p) => ({
        ...p,
        x: hubWidth + p.x,
        width: p.type === 'spikes' && p.x === 0 ? Math.min(p.width, stageConfig.worldWidth - 28) : p.width,
        z: p.z ?? 1
    }));

    const extraHubWalls = worldHeight > hubHeight
        ? [
            { x: hubWidth - 14, y: hubHeight, width: 28, height: worldHeight - hubHeight, type: 'block', angle: 0, z: 1 }
        ]
        : [];

    const borderThickness = 56;
    const topOffsetY = -2;
    const rightOffsetX = 2;

    return {
        id: stageConfig.id,
        name: stageConfig.name,
        worldWidth: totalWorldWidth,
        worldHeight,
        theme: stageConfig.theme,
        spawn: hubSpawn,
        goal: stageConfig.goal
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
            hasGlobalUpgrades: globalUpgrades.length > 0
        },
        platforms: [
            // Sol du Hub fixe (y 580 -> 720)
            { x: 0, y: 580, width: hubWidth + 14, height: hubHeight - 580, type: 'block', angle: 0, z: 1 },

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

            ...extraHubWalls,

            // Mur droit extérieur en glace décalé de 2px à droite
            {
                x: totalWorldWidth + rightOffsetX,
                y: -borderThickness + topOffsetY,
                width: borderThickness,
                height: worldHeight + borderThickness - topOffsetY,
                type: 'ice',
                angle: 0,
                z: 1
            },

            // Upgrades générés automatiquement dans le Hub
            ...upgradePlatforms,

            // Plateformes et pièges du Stage
            ...stagePlatforms
        ]
    };
}