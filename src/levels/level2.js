import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_2_CUSTOM = {
    id: 2,
    name: 'Skyline Penthouse',
    worldWidth: 1680,
    worldHeight: 720,
    theme: {
        skyTop: 0x061326,
        skyMid: 0x0f294a,
        skyBottom: 0x134e4a,
        spotlight: 0x34d399,
        floorTop: 0x38bdf8,
        floorTrim: 0xbae6fd,
        floorBody: 0x0284c7
    },
    spawn: {
        x: 140,
        y: 530
    },
    goal: {
        x: 1520,
        y: 185
    },
    upgrades: [
        { id: 'gold_per_run' },
        { id: 'clone_count' },
        { id: 'clone_gold' }
    ],
    globalUpgrades: [
        { id: 'dash_unlock' }
    ],
    platforms: [
        // Fosse de piques au sol

        // Plateforme de départ
        {
            x: 40,
            y: 580,
            width: 240,
            height: 36,
            type: 'block',
            angle: 0,
            z: 1
        },
        // Trampoline pour monter vers la terrasse haute
        {
            x: 340,
            y: 556,
            width: 110,
            height: 28,
            type: 'trampoline',
            bounceForce: -1080,
            angle: 0,
            z: 1
        },
        // Piste de glace (idéale pour enchaîner un Dash)
        {
            x: 520,
            y: 360,
            width: 320,
            height: 32,
            type: 'ice',
            angle: 0,
            z: 1
        },
        // Îlot central après le saut / dash
        {
            x: 1030,
            y: 390,
            width: 170,
            height: 34,
            type: 'block',
            angle: 0,
            z: 1
        },
        // Mur en chocolat pour wall-jump vertical
        {
            x: 1270,
            y: 200,
            width: 34,
            height: 220,
            type: 'chocolate',
            angle: 0,
            z: 1
        },
        // Plateforme VIP du portail de fin
        {
            x: 1410,
            y: 250,
            width: 210,
            height: 34,
            type: 'block',
            angle: 0,
            z: 1
        }
    ]
};

export const LEVEL_2 = createLevelWithHub(LEVEL_2_CUSTOM);