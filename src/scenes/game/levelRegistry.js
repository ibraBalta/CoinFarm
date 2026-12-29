import { LEVEL_1 } from '../../levels/level1.js';
import { LEVEL_2 } from '../../levels/level2.js';
import { LEVEL_3 } from '../../levels/level3.js';
import { LEVEL_4 } from '../../levels/level4.js';
import { LEVEL_5 } from '../../levels/level5.js';
import { LEVEL_6 } from '../../levels/level6.js';
import { LEVEL_7 } from '../../levels/level7.js';
import { LEVEL_8 } from '../../levels/level8.js';
import { LEVEL_9 } from '../../levels/level9.js';
import { LEVEL_10 } from '../../levels/level10.js';
import { LEVEL_11 } from '../../levels/level11.js';
import { LEVEL_12 } from '../../levels/level12.js';
import { LEVEL_13 } from '../../levels/level13.js';
import { LEVEL_14 } from '../../levels/level14.js';
import { LEVEL_15 } from '../../levels/level15.js';
import { LEVEL_BONUS_1 } from '../../levels/levelBonus1.js';
import { LEVEL_BONUS_2 } from '../../levels/levelBonus2.js';
import { LEVEL_BONUS_3 } from '../../levels/levelBonus3.js';
import { getFloorTitle } from '../../config/i18n.js';
import {
    normalizeLevelId,
    getFloorOrder,
    isBonusLevel,
    formatFloorLabel
} from '../../managers/ProgressManager.js';

export const DEFAULT_LEVEL = LEVEL_1;

const BASE_LEVELS_BY_ID = {
    1: LEVEL_1,
    2: LEVEL_2,
    3: LEVEL_3,
    4: LEVEL_4,
    5: LEVEL_5,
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
    bonus_1: LEVEL_BONUS_1,
    bonus_2: LEVEL_BONUS_2,
    bonus_3: LEVEL_BONUS_3
};

export function createLevelsById() {
    return { ...BASE_LEVELS_BY_ID };
}

export function getAvailableLevelsList(levelsById) {
    return Object.keys(levelsById)
        .map((key) => normalizeLevelId(key))
        .sort((a, b) => getFloorOrder(a) - getFloorOrder(b))
        .map((id) => {
            const lvl = levelsById[id];
            const prefix = isBonusLevel(id) ? formatFloorLabel(id) : `Lvl ${id}`;
            const title = !isBonusLevel(id) ? (getFloorTitle(id) || lvl?.name) : lvl?.name;
            return {
                id,
                label: title ? `${prefix} - ${title}` : prefix
            };
        });
}

export function getLevelEntrancePosition(level) {
    const hub = level?.hub;
    if (hub?.hasStage === false) {
        return { x: level.spawn.x, y: level.spawn.y };
    }
    if (hub?.respawn) {
        return { x: hub.respawn.x, y: hub.respawn.y };
    }
    if (hub?.entryX != null) {
        return { x: Math.max(40, hub.entryX - 60), y: level.spawn.y };
    }
    return { x: level.spawn.x, y: level.spawn.y };
}