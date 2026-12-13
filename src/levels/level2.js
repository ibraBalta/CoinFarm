import { createLevelWithHub } from './hubGenerator.js';

export const LEVEL_CUSTOM = {
    id: 2,
        "name": "Custom Stage",
        "worldWidth": 1280,
        "worldHeight": 720,
        "theme": {
            "skyTop": 3868434,
            "skyMid": 8132120,
            "skyBottom": 12730636,
            "spotlight": 16498468,
            "floorTop": 12617042,
            "floorTrim": 15120522,
            "floorBody": 10248756
        },
        "spawn": {
            "x": 220,
            "y": 580
        },
        "goal": {
            "x": 1060,
            "y": 480
        },
        "platforms": [
            {
                "x": 0,
                "y": 580,
                "width": 180,
                "height": 36,
                "type": "block",
                "angle": 0,
                "z": 0
            },
            {
                "x": 180,
                "y": 580,
                "width": 180,
                "height": 36,
                "type": "block",
                "angle": 0,
                "z": 0
            }
        ]
    };

export const LEVEL_2 = createLevelWithHub(LEVEL_CUSTOM);