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
    const recordScreenPos = { x: 1075, y: 580 };

    const levelUpgrades = stageConfig.upgrades || [];
    const globalUpgrades = stageConfig.globalUpgrades || [];

    const allUpgradeSpecs = [
        ...levelUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: false })),
        ...globalUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: true }))
    ];

    // Centrage symétrique des carrés d'upgrade entre l'ascenseur et l'écran des records
    const count = allUpgradeSpecs.length;
    const blockW = 112;
    const blockH = 102;
    const blockY = 376; // Bas du carré à y = 478 (102px au-dessus du sol y = 580)

    const zoneLeft = elevatorZone.x + elevatorZone.width * 0.5 + 36;
    const zoneRight = recordScreenPos.x - 108 - 36;
    const zoneCenterX = Math.round((zoneLeft + zoneRight) * 0.5);
    const maxSpan = zoneRight - zoneLeft - blockW;
    const preferredSpacing = count <= 3 ? 188 : 172;
    const spacing = count > 1
        ? Math.min(preferredSpacing, Math.max(blockW + 24, Math.floor(maxSpan / (count - 1))))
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
            // Mur fermant le dessous du hub si le stage descend plus bas que 720px
            { x: hubWidth - 14, y: hubHeight, width: 28, height: worldHeight - hubHeight, type: 'block', angle: 0, z: 1 }
        ]
        : [];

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
            // Sol du Hub fixe (toujours 140px de haut : y 580 -> 720)
            { x: 0, y: 580, width: hubWidth + 14, height: hubHeight - 580, type: 'block', angle: 0, z: 1 },

            // Mur gauche du Hub
            { x: 0, y: 28, width: 28, height: 552, type: 'block', angle: 0, z: 1 },

            // Plafond fermant le Hub et le Stage sur toute la largeur de la map
            { x: 0, y: 0, width: totalWorldWidth, height: 28, type: 'block', angle: 0, z: 1 },

            // Mur séparateur Hub / Stage avec ouverture porte (y: 438 -> 580)
            { x: hubWidth - 14, y: 28, width: 28, height: 410, type: 'block', angle: 0, z: 1 },

            ...extraHubWalls,

            // Mur droit fermant complètement la droite du Stage
            { x: totalWorldWidth - 28, y: 0, width: 28, height: worldHeight, type: 'block', angle: 0, z: 1 },

            // Upgrades générés automatiquement dans le Hub
            ...upgradePlatforms,

            // Plateformes et pièges du Stage
            ...stagePlatforms
        ]
    };
}