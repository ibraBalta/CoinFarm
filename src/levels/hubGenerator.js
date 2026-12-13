export const HUB_WIDTH = 1280;

export const DEFAULT_ELEVATOR_ZONE = {
    x: 72,
    y: 580,
    width: 92,
    height: 148
};

export function createLevelWithHub(stageConfig) {
    const hubWidth = stageConfig.hubWidth ?? HUB_WIDTH;
    const worldHeight = stageConfig.worldHeight ?? 720;
    const totalWorldWidth = hubWidth + stageConfig.worldWidth;

    const entryX = hubWidth;
    const respawn = { x: hubWidth - 80, y: 580 };
    const hubSpawn = { x: 1120, y: 580 };
    const elevatorZone = { ...DEFAULT_ELEVATOR_ZONE };

    const levelUpgrades = stageConfig.upgrades || [];
    const globalUpgrades = stageConfig.globalUpgrades || [];

    const allUpgradeSpecs = [
        ...levelUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: false })),
        ...globalUpgrades.map((u) => ({ ...u, levelId: stageConfig.id, isGlobal: true }))
    ];

    const count = allUpgradeSpecs.length;
    const spacing = count <= 3 ? 160 : Math.min(160, Math.floor(680 / count));
    const centerX = count <= 3 ? 600 : 590;
    const startX = count > 0 ? centerX - ((count - 1) * spacing) / 2 : centerX;

    const upgradePlatforms = allUpgradeSpecs.map((spec, index) => ({
        id: spec.id,
        levelId: stageConfig.id,
        isGlobal: spec.isGlobal,
        x: Math.round(startX + index * spacing),
        y: 420,
        width: 72,
        height: 60,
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
            entryX,
            respawn,
            spawn: hubSpawn,
            elevatorZone,
            recordScreen: { x: 1075, y: 580 },
            hasGlobalUpgrades: globalUpgrades.length > 0
        },
        platforms: [
            // Sol du Hub aligné avec le bord droit du mur séparateur (hubWidth + 14)
            { x: 0, y: 580, width: hubWidth + 14, height: worldHeight - 580, type: 'block', angle: 0, z: 1 },

            // Mur gauche du Hub
            { x: 0, y: 28, width: 28, height: 552, type: 'block', angle: 0, z: 1 },

            // Plafond complet (Hub + Stage)
            { x: 0, y: 0, width: totalWorldWidth, height: 28, type: 'block', angle: 0, z: 1 },

            // Mur séparateur Hub / Stage tout à droite du hub avec ouverture porte (y: 438 -> 580)
            { x: hubWidth - 14, y: 28, width: 28, height: 410, type: 'block', angle: 0, z: 1 },

            // Mur droit fermant complètement la droite du Stage
            { x: totalWorldWidth - 28, y: 28, width: 28, height: worldHeight - 28, type: 'block', angle: 0, z: 1 },

            // Upgrades générés automatiquement dans le Hub
            ...upgradePlatforms,

            // Plateformes et pièges du Stage
            ...stagePlatforms
        ]
    };
}