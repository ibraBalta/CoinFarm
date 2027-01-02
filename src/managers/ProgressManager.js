import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { t, setLangPreference } from '../config/i18n.js';
import {
    UPGRADE_DEFINITIONS,
    getUpgradeMaxLevel,
    getGoldPerRunValue,
    getCloneCountValue,
    getCloneMultiplierValue
} from '../entities/UpgradeBlock.js';

const PROGRESS_STORAGE_KEY = 'jumpfarm_progress_v3';
const LEGACY_PROGRESS_KEY = 'jumpfarm_progress_v2';
const REPLAY_STORAGE_PREFIX = 'jumpfarm_replay_v3_lvl_';
const LEGACY_REPLAY_KEY = 'jumpfarm_replay_v2';
const MUTE_STORAGE_KEY = 'jumpfarm_muted_v1';
export const SETTINGS_STORAGE_KEY = 'jumpfarm_settings_v1';
const PASSIVE_SAVE_INTERVAL_MS = 2000;
const REPLAY_MAX_BYTES = 60000;

export const LEVELS_PER_PAGE = 5;
export const MAX_AVAILABLE_LEVEL = 15;
export const FLOOR_UNLOCK_BLOCK_START_LEVEL = 10;
export const BONUS_COUNT = Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE);

export const CLONE_GOLD_GLOBAL_IDS = [
    'clone_gold_global_4',
    'clone_gold_global_5',
    'clone_gold_global_6',
    'clone_gold_global_7'
];

export const FLOOR_EXTRA_UPGRADES = {
    2: ['dash_unlock'],
    3: ['walljump_unlock'],
    4: ['clone_gold_global_4'],
    5: ['clone_gold_global_5'],
    6: ['clone_gold_global_6'],
    7: ['clone_gold_global_7']
};

// Temps 3 étoiles (★★★) = Math.ceil(temps_créateur) + 1 seconde
export const THREE_STAR_SEC_BY_LEVEL = {
    1: 13,  // ceil(11.68) + 1
    2: 15,  // ceil(13.49) + 1
    3: 11,  // ceil(9.31)  + 1
    4: 20,  // ceil(18.80) + 1
    5: 17,  // ceil(15.64) + 1
    6: 17,  // ceil(15.36) + 1
    7: 25,  // ceil(23.15) + 1
    8: 21,  // ceil(19.45) + 1
    9: 23,  // ceil(21.32) + 1
    10: 19, // ceil(17.47) + 1
    11: 22, // ceil(20.26) + 1
    12: 16, // ceil(14.93) + 1
    13: 15, // ceil(13.78) + 1
    14: 19, // ceil(17.45) + 1
    15: 14  // ceil(12.09) + 1
};

// Pourcentages identiques sur tous les niveaux pour 2★ (+30%) et 1★ (+75%)
export const TWO_STAR_TIME_RATIO = 1.30;
export const ONE_STAR_TIME_RATIO = 1.75;

export function getLevelStarTargetsMs(levelId) {
    const id = normalizeLevelId(levelId);
    const threeStarSec = THREE_STAR_SEC_BY_LEVEL[id];
    if (!threeStarSec) return null;
    const stars3 = threeStarSec * 1000;
    return {
        stars3,
        stars2: Math.round(stars3 * TWO_STAR_TIME_RATIO),
        stars1: Math.round(stars3 * ONE_STAR_TIME_RATIO)
    };
}

export function evaluateStarsForTime(levelId, timeMs) {
    const targets = getLevelStarTargetsMs(levelId);
    if (!targets) return null;

    if (timeMs === null || timeMs === undefined || !Number.isFinite(timeMs) || timeMs <= 0) {
        return {
            stars: 0,
            maxStars: 3,
            targets,
            nextStars: 1,
            nextTargetMs: targets.stars1
        };
    }

    if (timeMs <= targets.stars3) {
        return {
            stars: 3,
            maxStars: 3,
            targets,
            nextStars: null,
            nextTargetMs: null
        };
    }
    if (timeMs <= targets.stars2) {
        return {
            stars: 2,
            maxStars: 3,
            targets,
            nextStars: 3,
            nextTargetMs: targets.stars3
        };
    }
    if (timeMs <= targets.stars1) {
        return {
            stars: 1,
            maxStars: 3,
            targets,
            nextStars: 2,
            nextTargetMs: targets.stars2
        };
    }
    return {
        stars: 0,
        maxStars: 3,
        targets,
        nextStars: 1,
        nextTargetMs: targets.stars1
    };
}

// Alias rétrocompatible
export const evaluateMedalForTime = evaluateStarsForTime;

export function getBonusLevelId(bonusIndex) {
    return `bonus_${bonusIndex}`;
}

export function getBonusIndex(levelId) {
    if (typeof levelId !== 'string') return null;
    const match = /^bonus_(\d+)$/.exec(levelId);
    if (!match) return null;
    const idx = Number(match[1]);
    return Number.isInteger(idx) && idx >= 1 ? idx : null;
}

export function isBonusLevel(levelId) {
    return getBonusIndex(levelId) !== null;
}

export const VIP_TIERS = [
    { level: 0, cost: 0, goldMult: 1, plinkoCdMs: 600_000, slotCdMs: 300_000 },
    { level: 1, cost: 100_000_000, goldMult: 2, plinkoCdMs: 560_000, slotCdMs: 285_000 },
    { level: 2, cost: 400_000_000, goldMult: 4, plinkoCdMs: 525_000, slotCdMs: 270_000 },
    { level: 3, cost: 1_800_000_000, goldMult: 7, plinkoCdMs: 490_000, slotCdMs: 255_000 },
    { level: 4, cost: 8_000_000_000, goldMult: 12, plinkoCdMs: 455_000, slotCdMs: 240_000 },
    { level: 5, cost: 35_000_000_000, goldMult: 20, plinkoCdMs: 420_000, slotCdMs: 225_000 },
    { level: 6, cost: 160_000_000_000, goldMult: 35, plinkoCdMs: 390_000, slotCdMs: 215_000 },
    { level: 7, cost: 800_000_000_000, goldMult: 65, plinkoCdMs: 360_000, slotCdMs: 205_000 },
    { level: 8, cost: 4_000_000_000_000, goldMult: 115, plinkoCdMs: 340_000, slotCdMs: 195_000 },
    { level: 9, cost: 20_000_000_000_000, goldMult: 190, plinkoCdMs: 320_000, slotCdMs: 187_000 },
    { level: 10, cost: 100_000_000_000_000, goldMult: 300, plinkoCdMs: 300_000, slotCdMs: 180_000 }
];
export const VIP_MAX_LEVEL = VIP_TIERS.length - 1;

export function getBonusUnlockLevel(levelId) {
    const idx = getBonusIndex(levelId);
    if (idx === null) return null;
    // Bonus 1 unlocked from start (0), Bonus 2 at lvl 6 (req 5), Bonus 3 at lvl 11 (req 10)
    return (idx - 1) * LEVELS_PER_PAGE;
}

export function normalizeLevelId(levelId) {
    if (typeof levelId === 'number' && Number.isFinite(levelId)) return levelId;
    if (typeof levelId === 'string') {
        const trimmed = levelId.trim();
        if (/^\d+$/.test(trimmed)) return Number(trimmed);
        if (getBonusIndex(trimmed) !== null) return trimmed;
    }
    return 1;
}

export function getFloorOrder(levelId) {
    const id = normalizeLevelId(levelId);
    const bonusIndex = getBonusIndex(id);
    if (bonusIndex !== null) {
        return (bonusIndex - 1) * (LEVELS_PER_PAGE + 1) + 1;
    }
    if (typeof id === 'number' && id >= 1) {
        return id + Math.floor((id - 1) / LEVELS_PER_PAGE) + 1;
    }
    return 1;
}

export function getMaxFloorOrder() {
    return MAX_AVAILABLE_LEVEL + BONUS_COUNT;
}

export function getPageForLevel(levelId) {
    const id = normalizeLevelId(levelId);
    const bonusIndex = getBonusIndex(id);
    if (bonusIndex !== null) {
        return Math.max(0, Math.min(BONUS_COUNT - 1, bonusIndex - 1));
    }
    if (typeof id === 'number' && id >= 1) {
        return Math.max(0, Math.min(BONUS_COUNT - 1, Math.floor((id - 1) / LEVELS_PER_PAGE)));
    }
    return 0;
}

export function getPageFloors(pageIndex) {
    const totalPages = Math.max(1, BONUS_COUNT);
    const safePage = Math.max(0, Math.min(pageIndex, totalPages - 1));
    const start = safePage * LEVELS_PER_PAGE + 1;
    const end = Math.min(MAX_AVAILABLE_LEVEL, start + LEVELS_PER_PAGE - 1);
    const floors = [];
    for (let id = end; id >= start; id--) {
        floors.push(id);
    }
    floors.push(getBonusLevelId(safePage + 1));
    return floors;
}

export function formatFloorLabel(levelId) {
    const bonusIndex = getBonusIndex(levelId);
    if (bonusIndex !== null) {
        return t('bonus', { n: bonusIndex });
    }
    return t('floor', { n: levelId });
}

export function formatFloorShortLabel(levelId) {
    const bonusIndex = getBonusIndex(levelId);
    if (bonusIndex !== null) {
        return t('bonus', { n: bonusIndex });
    }
    return t('floorShort', { n: levelId });
}

export const ALL_LEVEL_IDS = [];
for (let page = 0; page < BONUS_COUNT; page++) {
    const start = page * LEVELS_PER_PAGE + 1;
    const end = Math.min(MAX_AVAILABLE_LEVEL, start + LEVELS_PER_PAGE - 1);
    ALL_LEVEL_IDS.push(getBonusLevelId(page + 1));
    for (let id = start; id <= end; id++) {
        ALL_LEVEL_IDS.push(id);
    }
}

export function getAdjacentLevelId(currentLevelId, direction, levelsById = null) {
    const idx = ALL_LEVEL_IDS.indexOf(normalizeLevelId(currentLevelId));
    if (idx === -1) return null;
    const step = direction >= 0 ? 1 : -1;
    for (let i = idx + step; i >= 0 && i < ALL_LEVEL_IDS.length; i += step) {
        const candidate = ALL_LEVEL_IDS[i];
        if (!levelsById || levelsById[candidate]) {
            return candidate;
        }
    }
    return null;
}

function isValidCompletedLevelId(v) {
    if (Number.isInteger(v) && v >= 1 && v <= MAX_AVAILABLE_LEVEL) return true;
    const bIdx = getBonusIndex(v);
    return bIdx !== null && bIdx >= 1 && bIdx <= BONUS_COUNT;
}

export const FIRST_CLEAR_BONUSES = {
    1: 20 * 3,
    2: 640 * 2,
    3: 10240 * 2,
    4: 41000 * 4,
    5: 118250 * 4,
    6: 354750,
    7: 1103273,
    8: 3552539,
    9: 11829955,
    10: 40695045,
    11: 144874360,
    12: 531688901,
    13: 2009784046,
    14: 7818059939,
    15: 31272239756,
    bonus_1: 0,
    bonus_2: 0,
    bonus_3: 0
};

export function getFirstClearBonus(levelId) {
    const id = normalizeLevelId(levelId);
    return FIRST_CLEAR_BONUSES[id] || 0;
}

export function computeNextClonePhase(existingPhases, durationMs) {
    if (!durationMs || durationMs <= 0 || existingPhases.length === 0) {
        return 0;
    }

    const sorted = existingPhases
        .map((p) => ((p % durationMs) + durationMs) % durationMs)
        .sort((a, b) => a - b);

    let bestGap = -1;
    let bestStart = 0;

    for (let i = 0; i < sorted.length; i++) {
        const current = sorted[i];
        const next = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + durationMs;
        const gap = next - current;
        if (gap > bestGap) {
            bestGap = gap;
            bestStart = current;
        }
    }

    return (bestStart + bestGap * 0.5) % durationMs;
}

function serializeReplay(recording) {
    const compact = new Array(recording.length);
    for (let i = 0; i < recording.length; i++) {
        const f = recording[i];
        compact[i] = [
            Math.round(f.t || 0),
            Math.round(f.x || 0),
            Math.round(f.y || 0),
            Math.round(f.vx || 0),
            Math.round(f.vy || 0),
            (f.facing ?? 1) < 0 ? -1 : 1,
            f.isGrounded ? 1 : 0
        ];
    }
    return JSON.stringify(compact);
}

function encodeReplayWithinLimit(recording, maxBytes = REPLAY_MAX_BYTES) {
    if (!Array.isArray(recording) || recording.length === 0) return null;
    let json = serializeReplay(recording);
    if (json.length <= maxBytes) return json;

    let step = 2;
    const lastIdx = recording.length - 1;
    while (step <= 16) {
        const sampled = [];
        for (let i = 0; i < lastIdx; i += step) {
            sampled.push(recording[i]);
        }
        sampled.push(recording[lastIdx]);
        json = serializeReplay(sampled);
        if (json.length <= maxBytes) return json;
        step *= 2;
    }

    console.warn(`[ProgressManager] Replay too large (${json.length} chars), skipped.`);
    return null;
}

function deserializeReplay(parsed) {
    if (!Array.isArray(parsed) || parsed.length === 0) {
        return { frames: [], isLegacyFormat: false };
    }
    const first = parsed[0];
    if (Array.isArray(first)) {
        const frames = [];
        for (let i = 0; i < parsed.length; i++) {
            const row = parsed[i];
            if (!Array.isArray(row) || row.length < 7) continue;
            frames.push({
                t: Number(row[0]) || 0,
                x: Number(row[1]) || 0,
                y: Number(row[2]) || 0,
                vx: Number(row[3]) || 0,
                vy: Number(row[4]) || 0,
                facing: Number(row[5]) < 0 ? -1 : 1,
                isGrounded: Boolean(row[6])
            });
        }
        return { frames, isLegacyFormat: false };
    }
    return { frames: parsed, isLegacyFormat: true };
}

function clampUpgradeLevel(upgradeId, level, levelId) {
    const maxLv = getUpgradeMaxLevel(upgradeId, levelId);
    const num = Math.max(0, Math.floor(Number(level) || 0));
    return Number.isFinite(maxLv) ? Math.min(num, maxLv) : num;
}

function createEmptyLevelState() {
    return {
        upgrades: {
            gold_per_run: 0,
            clone_count: 0,
            clone_gold: 0,
            unlock_next_floor: 0
        },
        bestTimeMs: null,
        bestRunRecording: []
    };
}

export class ProgressManager {
    constructor() {
        this.cloneTimersByLevel = {};
        this._lastSaveAt = 0;
        this._hasPendingSave = false;
        this._isLoaded = false;
        this.resetState();
    }

    resetState() {
        this.gold = 0;
        this.unlockedLevel = 1;
        this.completedLevels = [];
        this.cloneTimersByLevel = {};
        this._hasPendingSave = false;
        this.slotBetIndex = 0;
        this.slotBonusAdd = 0;
        this.slotBonusExpiresAt = 0;
        this.slotCooldownExpiresAt = 0;
        this.plinkoBetIndex = 0;
        this.plinkoMultiplier = 0;
        this.plinkoExpiresAt = 0;
        this.plinkoCooldownExpiresAt = 0;
        this.vipLevel = 0;
        this.lastSavedEpochMs = 0;
        this._pendingOfflineEarnings = null;
        this.celebratedMaxFloors = new Set();
        this.tutoFloor1ElevatorDone = false;
        this.tutoBonus1GuidedDone = false;

        this.levelStates = {};
        for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
            this.levelStates[ALL_LEVEL_IDS[i]] = createEmptyLevelState();
        }

        this.globalUpgrades = {
            dash_unlock: 0,
            walljump_unlock: 0,
            clone_gold_global_4: 0,
            clone_gold_global_5: 0,
            clone_gold_global_6: 0,
            clone_gold_global_7: 0
        };
    }

    ensureLevelState(levelId) {
        const id = normalizeLevelId(levelId);
        if (!this.levelStates[id]) {
            this.levelStates[id] = createEmptyLevelState();
        }
        return this.levelStates[id];
    }

    get hasDash() {
        return (this.globalUpgrades.dash_unlock || 0) >= 1;
    }

    get hasWallJump() {
        return (this.globalUpgrades.walljump_unlock || 0) >= 1;
    }

    getCloneGoldGlobalCount() {
        let count = 0;
        for (let i = 0; i < CLONE_GOLD_GLOBAL_IDS.length; i++) {
            if ((this.globalUpgrades[CLONE_GOLD_GLOBAL_IDS[i]] || 0) >= 1) {
                count += 1;
            }
        }
        return count;
    }

    get hasCloneGoldGlobal() {
        return this.getCloneGoldGlobalCount() >= 1;
    }

    getGlobalCloneMultiplier() {
        const bonus = this.getCloneGoldGlobalCount() * 0.25;
        return Math.round((1 + bonus) * 100) / 100;
    }

    get goldUpgradeLevel() { return this.getUpgradeLevel('gold_per_run', 1); }
    get cloneUpgradeLevel() { return this.getUpgradeLevel('clone_count', 1); }
    get cloneGoldUpgradeLevel() { return this.getUpgradeLevel('clone_gold', 1); }
    get goldPerRun() { return this.getGoldPerRun(1); }
    get cloneCount() { return this.getCloneCount(1); }
    get cloneGoldPerRun() { return this.getCloneGoldPerRun(1); }
    get bestTimeMs() { return this.getBestTimeMs(1); }
    get bestRunRecording() { return this.getBestRunRecording(1); }

    getSlotBonusRemainingMs(now = Date.now()) {
        if (!this.slotBonusAdd || !this.slotBonusExpiresAt) return 0;
        return Math.max(0, this.slotBonusExpiresAt - now);
    }

    getSlotCooldownRemainingMs(now = Date.now()) {
        if (!this.slotCooldownExpiresAt) return 0;
        return Math.max(0, this.slotCooldownExpiresAt - now);
    }

    isSlotBonusActive(now = Date.now()) {
        return this.slotBonusAdd > 0 && this.getSlotBonusRemainingMs(now) > 0;
    }

    getSlotGoldMultiplier(now = Date.now()) {
        if (!this.isSlotBonusActive(now)) return 1;
        return Math.round((1 + this.slotBonusAdd) * 10) / 10;
    }

    setSlotBetIndex(idx) {
        const next = Math.max(0, Math.min(4, Math.floor(Number(idx) || 0)));
        this.slotBetIndex = next;
        this.save(false, 1, true);
    }

    activateSlotBonus(bonusAdd, durationMs = 180000, cooldownMs = 300000) {
        const now = Date.now();
        this.slotBonusAdd = Math.max(0.1, Math.round(bonusAdd * 10) / 10);
        this.slotBonusExpiresAt = now + durationMs;
        this.slotCooldownExpiresAt = now + cooldownMs;
        this.save(false, 1, true);
    }

    resetSlotMachineState() {
        this.slotBetIndex = 0;
        this.slotBonusAdd = 0;
        this.slotBonusExpiresAt = 0;
        this.slotCooldownExpiresAt = 0;
    }

    getPlinkoRemainingMs(now = Date.now()) {
        if (!this.plinkoMultiplier || !this.plinkoExpiresAt) return 0;
        return Math.max(0, this.plinkoExpiresAt - now);
    }

    getPlinkoCooldownRemainingMs(now = Date.now()) {
        if (!this.plinkoCooldownExpiresAt) return 0;
        return Math.max(0, this.plinkoCooldownExpiresAt - now);
    }

    isPlinkoActive(now = Date.now()) {
        return this.plinkoMultiplier > 1 && this.getPlinkoRemainingMs(now) > 0;
    }

    getPlinkoMultiplier(now = Date.now()) {
        if (!this.isPlinkoActive(now)) return 1;
        return Math.max(10, Math.min(500, Math.round(this.plinkoMultiplier)));
    }

    setPlinkoBetIndex(idx) {
        const next = Math.max(0, Math.min(4, Math.floor(Number(idx) || 0)));
        this.plinkoBetIndex = next;
        this.save(false, 1, true);
    }

    activatePlinkoBonus(multiplier, durationMs = 300000, cooldownMs = 600000) {
        const now = Date.now();
        this.plinkoMultiplier = Math.max(10, Math.min(500, Math.round(Number(multiplier) || 10)));
        this.plinkoExpiresAt = now + durationMs;
        this.plinkoCooldownExpiresAt = now + cooldownMs;
        this.save(false, 1, true);
    }

    resetPlinkoState() {
        this.plinkoBetIndex = 0;
        this.plinkoMultiplier = 0;
        this.plinkoExpiresAt = 0;
        this.plinkoCooldownExpiresAt = 0;
    }

    getVipGoldMultiplier() {
        const lv = Math.max(0, Math.min(VIP_MAX_LEVEL, Math.floor(this.vipLevel || 0)));
        return VIP_TIERS[lv]?.goldMult || 1;
    }

    getPlinkoCooldownMs() {
        const lv = Math.max(0, Math.min(VIP_MAX_LEVEL, Math.floor(this.vipLevel || 0)));
        return VIP_TIERS[lv]?.plinkoCdMs ?? 600_000;
    }

    getSlotCooldownMs() {
        const lv = Math.max(0, Math.min(VIP_MAX_LEVEL, Math.floor(this.vipLevel || 0)));
        return VIP_TIERS[lv]?.slotCdMs ?? 300_000;
    }

    upgradeVip(cost, nextLevel) {
        this.gold = Math.max(0, Math.round((this.gold - cost) * 1000) / 1000);
        this.vipLevel = Math.max(0, Math.min(VIP_MAX_LEVEL, Math.floor(Number(nextLevel) || 0)));
        this.save(false, 1, true);
    }

    resetVipState() {
        this.vipLevel = 0;
    }

    getGoldPerRun(levelId = 1, includeTempBonuses = true) {
        const id = normalizeLevelId(levelId);
        const lv = this.getUpgradeLevel('gold_per_run', id);
        const slotMult = includeTempBonuses ? this.getSlotGoldMultiplier() : 1;
        return Math.round(
            getGoldPerRunValue(lv, id)
            * slotMult
            * this.getVipGoldMultiplier()
            * 100
        ) / 100;
    }

    getPlayerRunGold(levelId = 1, now = Date.now()) {
        return Math.round(this.getGoldPerRun(levelId) * this.getPlinkoMultiplier(now) * 100) / 100;
    }

    getCloneCount(levelId = 1) {
        const id = normalizeLevelId(levelId);
        const lv = this.getUpgradeLevel('clone_count', id);
        return getCloneCountValue(lv, id);
    }

    getCloneGoldPerRun(levelId = 1, includeTempBonuses = true) {
        const id = normalizeLevelId(levelId);
        const lv = this.getUpgradeLevel('clone_gold', id);
        const runGold = this.getGoldPerRun(id, includeTempBonuses);
        const mult = getCloneMultiplierValue(lv, id) * this.getGlobalCloneMultiplier();
        return Math.round(runGold * mult * 100) / 100;
    }

    getTotalGoldPerSecond(includeTempBonuses = true) {
        let totalPerSec = 0;
        for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
            const id = ALL_LEVEL_IDS[i];
            const st = this.levelStates[id];
            if (!st) continue;
            const bestTimeMs = st.bestTimeMs;
            const rec = st.bestRunRecording;
            if (!bestTimeMs || bestTimeMs <= 0 || !Array.isArray(rec) || rec.length === 0) {
                continue;
            }
            const count = this.getCloneCount(id);
            if (count <= 0) continue;
            const rewardPerLoop = this.getCloneGoldPerRun(id, includeTempBonuses);
            const runTimeSec = bestTimeMs / 1000;
            totalPerSec += (count * rewardPerLoop) / runTimeSec;
        }
        return totalPerSec;
    }

    getBestTimeMs(levelId = 1) {
        return this.ensureLevelState(levelId).bestTimeMs;
    }

    getLevelStars(levelId = 1) {
        return evaluateStarsForTime(levelId, this.getBestTimeMs(levelId));
    }

    getLevelMedal(levelId = 1) {
        return this.getLevelStars(levelId);
    }

    hasCompletedAnyRun() {
        return Array.isArray(this.completedLevels) && this.completedLevels.length > 0;
    }

    shouldGuideToElevatorFromFloor1(currentLevelId) {
        return normalizeLevelId(currentLevelId) === 1
            && !this.tutoFloor1ElevatorDone
            && this.isFloorMaxed(1);
    }

    markFloor1ElevatorGuided() {
        if (this.tutoFloor1ElevatorDone) return;
        this.tutoFloor1ElevatorDone = true;
        this.save(false, 1, true);
    }

    shouldGuideToBonus1(currentLevelId = null) {
        if (this.tutoBonus1GuidedDone) return false;
        if (!this.isFloorMaxed(4)) return false;
        if (currentLevelId !== null && normalizeLevelId(currentLevelId) === 'bonus_1') {
            return false;
        }
        return true;
    }

    shouldGuideBonus1Blocks() {
        return !this.tutoBonus1GuidedDone && this.isFloorMaxed(4);
    }

    markBonus1GuidedDone() {
        if (this.tutoBonus1GuidedDone) return;
        this.tutoBonus1GuidedDone = true;
        this.save(false, 1, true);
    }

    _recomputeUnlockedLevel() {
        let maxUnlocked = 1;
        for (let i = 0; i < this.completedLevels.length; i++) {
            const lvl = this.completedLevels[i];
            if (typeof lvl === 'number' && lvl >= 1 && lvl < FLOOR_UNLOCK_BLOCK_START_LEVEL) {
                maxUnlocked = Math.max(maxUnlocked, lvl + 1);
            }
        }
        for (let n = FLOOR_UNLOCK_BLOCK_START_LEVEL; n < MAX_AVAILABLE_LEVEL; n++) {
            if (this.getUpgradeLevel('unlock_next_floor', n) >= 1) {
                maxUnlocked = Math.max(maxUnlocked, n + 1);
            }
        }
        this.unlockedLevel = Math.min(MAX_AVAILABLE_LEVEL, maxUnlocked);
        return this.unlockedLevel;
    }

    isFloorMaxed(levelId = 1, extraUpgradeIds = null) {
        const id = normalizeLevelId(levelId);
        if (isBonusLevel(id)) {
            if (id === 'bonus_3') {
                return (this.vipLevel || 0) >= VIP_MAX_LEVEL;
            }
            return false;
        }
        if (typeof id !== 'number' || id < 1 || id > MAX_AVAILABLE_LEVEL) {
            return false;
        }

        const requiredIds = new Set([
            'gold_per_run',
            'clone_count',
            'clone_gold',
            ...(id >= FLOOR_UNLOCK_BLOCK_START_LEVEL && id < MAX_AVAILABLE_LEVEL ? ['unlock_next_floor'] : []),
            ...(FLOOR_EXTRA_UPGRADES[id] || []),
            ...(Array.isArray(extraUpgradeIds) ? extraUpgradeIds : [])
        ]);

        for (const uId of requiredIds) {
            if (!UPGRADE_DEFINITIONS[uId]) continue;
            const maxLv = getUpgradeMaxLevel(uId, id);
            if (!Number.isFinite(maxLv) || maxLv <= 0) return false;
            if (this.getUpgradeLevel(uId, id) < maxLv) return false;
        }
        return true;
    }

    checkAndMarkFloorNewlyMaxed(levelId = 1, extraUpgradeIds = null) {
        const id = normalizeLevelId(levelId);
        if (this.celebratedMaxFloors.has(id)) return false;
        if (!this.isFloorMaxed(id, extraUpgradeIds)) return false;
        this.celebratedMaxFloors.add(id);
        return true;
    }

    getPendingOfflineEarnings() {
        return this._pendingOfflineEarnings ? { ...this._pendingOfflineEarnings } : null;
    }

    consumeOfflineEarnings() {
        const data = this._pendingOfflineEarnings;
        this._pendingOfflineEarnings = null;
        return data;
    }

    claimOfflineEarnings(multiplier = 1) {
        const pending = this._pendingOfflineEarnings;
        if (!pending || !Number.isFinite(pending.gold) || pending.gold < 1) return null;

        const safeMult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
        const startGold = this.gold;
        const earnedGold = Math.round(pending.gold * safeMult * 10) / 10;
        const newGold = Math.round((startGold + earnedGold) * 1000) / 1000;

        this.gold = newGold;
        this._pendingOfflineEarnings = null;
        this.save(false, 1, true);

        return {
            startGold,
            earnedGold,
            newGold,
            awaySeconds: pending.awaySeconds || 0
        };
    }

    getBestRunRecording(levelId = 1) {
        return this.ensureLevelState(levelId).bestRunRecording;
    }

    getUpgradeLevel(upgradeId, levelId = 1) {
        const id = normalizeLevelId(levelId);
        const def = UPGRADE_DEFINITIONS[upgradeId];
        if (def && (def.scope === 'global' || def.scope === 'skill')) {
            return clampUpgradeLevel(upgradeId, this.globalUpgrades[upgradeId] || 0, id);
        }
        const lvlState = this.ensureLevelState(id);
        return clampUpgradeLevel(upgradeId, lvlState.upgrades[upgradeId] || 0, id);
    }

    applyUpgrade(upgradeId, cost, nextLevel, levelId = 1) {
        const id = normalizeLevelId(levelId);
        this.gold = Math.max(0, Math.round((this.gold - cost) * 1000) / 1000);
        const def = UPGRADE_DEFINITIONS[upgradeId];
        const clampedNext = clampUpgradeLevel(upgradeId, nextLevel, id);

        if (def && (def.scope === 'global' || def.scope === 'skill')) {
            this.globalUpgrades[upgradeId] = clampedNext;
        } else {
            const lvlState = this.ensureLevelState(id);
            lvlState.upgrades[upgradeId] = clampedNext;
            if (upgradeId === 'unlock_next_floor' && clampedNext >= 1) {
                this._recomputeUnlockedLevel();
            }
        }

        this.save(false, 1, true);
    }

    maxLevelUpgrades(levelId = 1, extraUpgradeIds = []) {
        const id = normalizeLevelId(levelId);
        const lvlState = this.ensureLevelState(id);
        const hasUnlockBlock = typeof id === 'number' && id >= FLOOR_UNLOCK_BLOCK_START_LEVEL && id < MAX_AVAILABLE_LEVEL;
        const targetIds = new Set([
            'gold_per_run',
            'clone_count',
            'clone_gold',
            ...(hasUnlockBlock ? ['unlock_next_floor'] : []),
            ...extraUpgradeIds
        ]);

        targetIds.forEach((upgradeId) => {
            const def = UPGRADE_DEFINITIONS[upgradeId];
            if (!def) return;

            const maxLv = getUpgradeMaxLevel(upgradeId, id);
            const targetLv = Number.isFinite(maxLv) ? maxLv : 10;

            if (def.scope === 'global' || def.scope === 'skill') {
                this.globalUpgrades[upgradeId] = targetLv;
            } else {
                lvlState.upgrades[upgradeId] = targetLv;
            }
        });

        if (id === 'bonus_3') {
            this.vipLevel = VIP_MAX_LEVEL;
        }
        this._recomputeUnlockedLevel();

        this.save(false, 1, true);
    }

    maxAllLevelsUpgrades(extraUpgradeIdsByLevel = {}) {
        const allGlobalAndSkillIds = Object.keys(UPGRADE_DEFINITIONS).filter(
            (key) => UPGRADE_DEFINITIONS[key].scope === 'global' || UPGRADE_DEFINITIONS[key].scope === 'skill'
        );

        for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
            const id = ALL_LEVEL_IDS[i];
            const lvlState = this.ensureLevelState(id);
            const extraIds = extraUpgradeIdsByLevel[id] || [];
            const hasUnlockBlock = typeof id === 'number' && id >= FLOOR_UNLOCK_BLOCK_START_LEVEL && id < MAX_AVAILABLE_LEVEL;
            const targetIds = new Set([
                'gold_per_run',
                'clone_count',
                'clone_gold',
                ...(hasUnlockBlock ? ['unlock_next_floor'] : []),
                ...allGlobalAndSkillIds,
                ...extraIds
            ]);

            targetIds.forEach((upgradeId) => {
                const def = UPGRADE_DEFINITIONS[upgradeId];
                if (!def) return;

                const maxLv = getUpgradeMaxLevel(upgradeId, id);
                const targetLv = Number.isFinite(maxLv) ? maxLv : 10;

                if (def.scope === 'global' || def.scope === 'skill') {
                    this.globalUpgrades[upgradeId] = targetLv;
                } else {
                    lvlState.upgrades[upgradeId] = targetLv;
                }
            });
        }

        this.vipLevel = VIP_MAX_LEVEL;
        this.unlockedLevel = MAX_AVAILABLE_LEVEL;
        for (let id = 1; id <= MAX_AVAILABLE_LEVEL; id++) {
            if (!this.completedLevels.includes(id)) {
                this.completedLevels.push(id);
            }
        }

        this.save(false, 1, true);
    }

    snapshotLevelCloneTimers(levelId, activeClones) {
        const id = normalizeLevelId(levelId);
        const bestTimeMs = this.getBestTimeMs(id);
        const count = this.getCloneCount(id);
        if (!bestTimeMs || bestTimeMs <= 0 || count <= 0) {
            delete this.cloneTimersByLevel[id];
            return;
        }

        const phases = [];
        const timers = [];

        for (let i = 0; i < count; i++) {
            const c = activeClones?.[i];
            if (c && c.activeRun) {
                const signedTimer = c.waitingToStart ? -c.startDelayMs : c.elapsedMs;
                timers.push(signedTimer);
                const phase = signedTimer < 0
                    ? (bestTimeMs - ((-signedTimer) % bestTimeMs)) % bestTimeMs
                    : signedTimer % bestTimeMs;
                phases.push(phase);
            } else {
                const nextPhase = computeNextClonePhase(phases, bestTimeMs);
                phases.push(nextPhase);
                timers.push(nextPhase > 0 ? -(bestTimeMs - nextPhase) : 0);
            }
        }
        this.cloneTimersByLevel[id] = timers;
    }

    getLevelCloneTimers(levelId) {
        const id = normalizeLevelId(levelId);
        const bestTimeMs = this.getBestTimeMs(id);
        const count = this.getCloneCount(id);
        if (!bestTimeMs || bestTimeMs <= 0 || count <= 0) return [];

        const existing = this.cloneTimersByLevel[id];
        if (Array.isArray(existing) && existing.length > 0) {
            if (existing.length === count) {
                return existing;
            }
            if (existing.length > count) {
                const trimmed = existing.slice(0, count);
                this.cloneTimersByLevel[id] = trimmed;
                return trimmed;
            }
            const extended = existing.slice();
            const phases = extended.map((t) => (
                t < 0 ? (bestTimeMs - ((-t) % bestTimeMs)) % bestTimeMs : t % bestTimeMs
            ));
            while (extended.length < count) {
                const nextPhase = computeNextClonePhase(phases, bestTimeMs);
                phases.push(nextPhase);
                extended.push(nextPhase > 0 ? -(bestTimeMs - nextPhase) : 0);
            }
            this.cloneTimersByLevel[id] = extended;
            return extended;
        }

        const intervalMs = bestTimeMs / count;
        const fresh = [];
        for (let i = 0; i < count; i++) {
            fresh.push(-i * intervalMs);
        }
        this.cloneTimersByLevel[id] = fresh;
        return fresh;
    }

    tickBackgroundClones(dtMs, activeLevelId, onBatchComplete) {
        const activeId = normalizeLevelId(activeLevelId);
        let totalGain = 0;
        const gainsByLevel = [];

        for (let idx = 0; idx < ALL_LEVEL_IDS.length; idx++) {
            const id = ALL_LEVEL_IDS[idx];
            if (id === activeId) continue;

            const st = this.levelStates[id];
            if (!st) continue;

            const bestTimeMs = st.bestTimeMs;
            const rec = st.bestRunRecording;
            if (!bestTimeMs || bestTimeMs <= 0 || !Array.isArray(rec) || rec.length === 0) {
                continue;
            }

            const timers = this.getLevelCloneTimers(id);
            const len = timers.length;
            if (len === 0) continue;

            let levelLoops = 0;
            for (let i = 0; i < len; i++) {
                const nextT = timers[i] + dtMs;
                if (nextT >= bestTimeMs) {
                    const loops = Math.floor(nextT / bestTimeMs);
                    timers[i] = nextT - loops * bestTimeMs;
                    levelLoops += loops;
                } else {
                    timers[i] = nextT;
                }
            }

            if (levelLoops > 0) {
                const rewardPerLoop = this.getCloneGoldPerRun(id);
                const levelGain = Math.round(rewardPerLoop * levelLoops * 1000) / 1000;
                if (levelGain > 0) {
                    totalGain += levelGain;
                    gainsByLevel.push({ levelId: id, reward: levelGain, loops: levelLoops });
                }
            }
        }

        if (totalGain > 0 && onBatchComplete) {
            onBatchComplete(Math.round(totalGain * 1000) / 1000, gainsByLevel);
        }

        this.flushPendingSave(false);
    }

    load(force = false) {
        if (!force && this._isLoaded) return;

        const preservedTimers = { ...this.cloneTimersByLevel };
        this.resetState();
        this.cloneTimersByLevel = preservedTimers;
        this._isLoaded = true;

        try {
            const rawMute = cgSDK.getDataItem(MUTE_STORAGE_KEY);
            if (rawMute !== null) {
                cgSDK.setUserMuted(rawMute === 'true');
            }
        } catch (err) {
            console.warn('[ProgressManager] Failed to load mute preference:', err);
        }

        this.loadSettings();

        let rawProgress = null;
        try {
            rawProgress = cgSDK.getDataItem(PROGRESS_STORAGE_KEY);
        } catch (err) {
            console.warn('[ProgressManager] Failed to read progress:', err);
        }

        if (rawProgress) {
            try {
                const parsed = JSON.parse(rawProgress);
                if (Number.isFinite(parsed.gold) && parsed.gold >= 0) {
                    this.gold = Math.round(parsed.gold * 1000) / 1000;
                }
                if (Number.isFinite(parsed.slotBetIndex)) {
                    this.slotBetIndex = Math.max(0, Math.min(4, Math.floor(parsed.slotBetIndex)));
                }
                if (Number.isFinite(parsed.slotBonusAdd) && parsed.slotBonusAdd >= 0) {
                    this.slotBonusAdd = Math.round(parsed.slotBonusAdd * 10) / 10;
                }
                if (Number.isFinite(parsed.slotBonusExpiresAt) && parsed.slotBonusExpiresAt > 0) {
                    this.slotBonusExpiresAt = parsed.slotBonusExpiresAt;
                }
                if (Number.isFinite(parsed.slotCooldownExpiresAt) && parsed.slotCooldownExpiresAt > 0) {
                    this.slotCooldownExpiresAt = parsed.slotCooldownExpiresAt;
                }
                if (Number.isFinite(parsed.plinkoBetIndex)) {
                    this.plinkoBetIndex = Math.max(0, Math.min(4, Math.floor(parsed.plinkoBetIndex)));
                }
                if (Number.isFinite(parsed.plinkoMultiplier) && parsed.plinkoMultiplier >= 0) {
                    this.plinkoMultiplier = Math.round(parsed.plinkoMultiplier);
                }
                if (Number.isFinite(parsed.plinkoExpiresAt) && parsed.plinkoExpiresAt > 0) {
                    this.plinkoExpiresAt = parsed.plinkoExpiresAt;
                }
                if (Number.isFinite(parsed.plinkoCooldownExpiresAt) && parsed.plinkoCooldownExpiresAt > 0) {
                    this.plinkoCooldownExpiresAt = parsed.plinkoCooldownExpiresAt;
                }
                if (Number.isFinite(parsed.vipLevel) && parsed.vipLevel >= 0) {
                    this.vipLevel = Math.max(0, Math.min(VIP_MAX_LEVEL, Math.floor(parsed.vipLevel)));
                }
                if (Number.isFinite(parsed.lastSavedEpochMs) && parsed.lastSavedEpochMs > 0) {
                    this.lastSavedEpochMs = parsed.lastSavedEpochMs;
                }
                if (
                    parsed.pendingOfflineEarnings &&
                    Number.isFinite(parsed.pendingOfflineEarnings.gold) &&
                    parsed.pendingOfflineEarnings.gold >= 1
                ) {
                    this._pendingOfflineEarnings = {
                        gold: Math.round(parsed.pendingOfflineEarnings.gold * 10) / 10,
                        awaySeconds: Math.min(
                            7200,
                            Math.max(0, Math.floor(Number(parsed.pendingOfflineEarnings.awaySeconds) || 0))
                        )
                    };
                }
                if (typeof parsed.tutoFloor1ElevatorDone === 'boolean') {
                    this.tutoFloor1ElevatorDone = parsed.tutoFloor1ElevatorDone;
                }
                if (typeof parsed.tutoBonus1GuidedDone === 'boolean') {
                    this.tutoBonus1GuidedDone = parsed.tutoBonus1GuidedDone;
                }
                if (Array.isArray(parsed.completedLevels)) {
                    this.completedLevels = [
                        ...new Set(parsed.completedLevels.filter(isValidCompletedLevelId))
                    ];
                }
                const maxUnlockedFromCompleted = this.completedLevels.reduce(
                    (acc, lvl) => (typeof lvl === 'number' ? Math.max(acc, lvl + 1) : acc),
                    1
                );
                if (Number.isFinite(parsed.unlockedLevel) && parsed.unlockedLevel >= 1) {
                    this.unlockedLevel = Math.min(
                        MAX_AVAILABLE_LEVEL,
                        Math.max(Math.floor(parsed.unlockedLevel), maxUnlockedFromCompleted)
                    );
                } else {
                    this.unlockedLevel = Math.min(MAX_AVAILABLE_LEVEL, maxUnlockedFromCompleted);
                }

                if (parsed.globalUpgrades && typeof parsed.globalUpgrades === 'object') {
                    Object.keys(this.globalUpgrades).forEach((key) => {
                        const val = Number(parsed.globalUpgrades[key]);
                        if (Number.isFinite(val) && val >= 0) {
                            this.globalUpgrades[key] = clampUpgradeLevel(key, val, 1);
                        }
                    });
                    if (
                        Number(parsed.globalUpgrades.clone_gold_global) >= 1 &&
                        this.getCloneGoldGlobalCount() === 0
                    ) {
                        this.globalUpgrades.clone_gold_global_5 = clampUpgradeLevel(
                            'clone_gold_global_5',
                            1,
                            1
                        );
                    }
                }

                if (parsed.levelStates && typeof parsed.levelStates === 'object') {
                    for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
                        const id = ALL_LEVEL_IDS[i];
                        const savedLvl = parsed.levelStates[id];
                        if (!savedLvl) continue;
                        const target = this.ensureLevelState(id);
                        if (savedLvl.upgrades && typeof savedLvl.upgrades === 'object') {
                            Object.keys(savedLvl.upgrades).forEach((uKey) => {
                                const val = Number(savedLvl.upgrades[uKey]);
                                if (Number.isFinite(val) && val >= 0) {
                                    target.upgrades[uKey] = clampUpgradeLevel(uKey, val, id);
                                }
                            });
                        }
                        if (Number.isFinite(savedLvl.bestTimeMs) && savedLvl.bestTimeMs > 0) {
                            target.bestTimeMs = savedLvl.bestTimeMs;
                        }
                    }

                    // Migration douce des sauvegardes antérieures ayant déjà débloqué les étages 11+
                    const legacyUnlocked = Number(parsed.unlockedLevel) || 1;
                    for (let n = FLOOR_UNLOCK_BLOCK_START_LEVEL; n < Math.min(MAX_AVAILABLE_LEVEL, legacyUnlocked); n++) {
                        const rawUpgrades = parsed.levelStates?.[n]?.upgrades;
                        if (rawUpgrades && rawUpgrades.unlock_next_floor === undefined && this.completedLevels.includes(n)) {
                            this.ensureLevelState(n).upgrades.unlock_next_floor = 1;
                        }
                    }
                }
                this._recomputeUnlockedLevel();
            } catch (err) {
                console.warn('[ProgressManager] Progress JSON corrupted:', err);
            }

            for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
                const id = ALL_LEVEL_IDS[i];
                const replayKey = `${REPLAY_STORAGE_PREFIX}${id}`;
                try {
                    const rawReplay = cgSDK.getDataItem(replayKey);
                    if (!rawReplay) continue;
                    const parsedReplay = JSON.parse(rawReplay);
                    const { frames, isLegacyFormat } = deserializeReplay(parsedReplay);
                    if (frames.length > 0) {
                        this.ensureLevelState(id).bestRunRecording = frames;
                        if (isLegacyFormat) {
                            const compactJson = encodeReplayWithinLimit(frames);
                            if (compactJson) {
                                cgSDK.setDataItem(replayKey, compactJson);
                            }
                        }
                    }
                } catch (err) {
                    console.warn(`[ProgressManager] Replay lvl ${id} corrupted, skipped:`, err);
                }
            }

            // Pour les sauvegardes existantes déjà avancées, ne pas rejouer le tuto Floor 1
            if (typeof rawProgress === 'string' && !rawProgress.includes('"tutoFloor1ElevatorDone"')) {
                if (this.unlockedLevel > 2 || this.completedLevels.includes(2)) {
                    this.tutoFloor1ElevatorDone = true;
                }
            }

            // Marque les étages déjà maxés dans la sauvegarde pour ne célébrer que les nouveaux max
            for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
                const id = ALL_LEVEL_IDS[i];
                if (this.isFloorMaxed(id)) {
                    this.celebratedMaxFloors.add(id);
                }
            }

            // Calcul des gains hors-ligne des clones (entre 2 min et 2 h d'absence max, rendement passif 10%)
            if (this.lastSavedEpochMs > 0) {
                const awayMs = Date.now() - this.lastSavedEpochMs;
                if (awayMs >= 120000) {
                    const cappedSec = Math.min(7200, Math.floor(awayMs / 1000));
                    const ratePerSec = this.getTotalGoldPerSecond(false);
                    const offlineGold = Math.round(ratePerSec * cappedSec * 0.10 * 10) / 10;
                    if (offlineGold >= 1) {
                        const prev = this._pendingOfflineEarnings;
                        if (prev && Number.isFinite(prev.gold) && prev.gold >= 1) {
                            this._pendingOfflineEarnings = {
                                gold: Math.round((prev.gold + offlineGold) * 10) / 10,
                                awaySeconds: Math.min(7200, (prev.awaySeconds || 0) + cappedSec)
                            };
                        } else {
                            this._pendingOfflineEarnings = {
                                gold: offlineGold,
                                awaySeconds: cappedSec
                            };
                        }
                        this.save(false, 1, true);
                    }
                }
            }
            return;
        }

        try {
            const legacyRaw = cgSDK.getDataItem(LEGACY_PROGRESS_KEY);
            if (!legacyRaw) return;
            const legacy = JSON.parse(legacyRaw);
            if (Number.isFinite(legacy.gold) && legacy.gold >= 0) {
                this.gold = Math.round(legacy.gold * 1000) / 1000;
            }
            const lvl1 = this.ensureLevelState(1);
            if (Number.isFinite(legacy.goldUpgradeLevel)) {
                lvl1.upgrades.gold_per_run = clampUpgradeLevel(
                    'gold_per_run',
                    legacy.goldUpgradeLevel,
                    1
                );
            }
            if (Number.isFinite(legacy.cloneUpgradeLevel)) {
                lvl1.upgrades.clone_count = clampUpgradeLevel(
                    'clone_count',
                    legacy.cloneUpgradeLevel,
                    1
                );
            }
            if (Number.isFinite(legacy.cloneGoldUpgradeLevel)) {
                lvl1.upgrades.clone_gold = clampUpgradeLevel(
                    'clone_gold',
                    legacy.cloneGoldUpgradeLevel,
                    1
                );
            }
            if (Number.isFinite(legacy.bestTimeMs) && legacy.bestTimeMs > 0) {
                lvl1.bestTimeMs = legacy.bestTimeMs;
            }
            const legacyReplayRaw = cgSDK.getDataItem(LEGACY_REPLAY_KEY);
            if (legacyReplayRaw) {
                const { frames } = deserializeReplay(JSON.parse(legacyReplayRaw));
                if (frames.length > 0) {
                    lvl1.bestRunRecording = frames;
                }
            }
            this.save(true, 1, true);
        } catch (err) {
            console.warn('[ProgressManager] Legacy migration failed:', err);
        }
    }

    flushPendingSave(force = false) {
        if (!this._hasPendingSave) return;
        const now = performance.now();
        if (!force && now - this._lastSaveAt < PASSIVE_SAVE_INTERVAL_MS) return;
        this.save(false, 1, true);
    }

    save(includeReplay = false, replayLevelId = 1, immediate = true) {
        const now = performance.now();
        if (!immediate && !includeReplay && now - this._lastSaveAt < PASSIVE_SAVE_INTERVAL_MS) {
            this._hasPendingSave = true;
            return;
        }

        this._hasPendingSave = false;
        this._lastSaveAt = now;

        try {
            const serializedLevels = {};
            for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
                const id = ALL_LEVEL_IDS[i];
                const st = this.ensureLevelState(id);
                serializedLevels[id] = {
                    upgrades: { ...st.upgrades },
                    bestTimeMs: st.bestTimeMs
                };
            }

            const ok = cgSDK.setDataItem(
                PROGRESS_STORAGE_KEY,
                JSON.stringify({
                    gold: this.gold,
                    slotBetIndex: this.slotBetIndex,
                    slotBonusAdd: this.slotBonusAdd,
                    slotBonusExpiresAt: this.slotBonusExpiresAt,
                    slotCooldownExpiresAt: this.slotCooldownExpiresAt,
                    plinkoBetIndex: this.plinkoBetIndex,
                    plinkoMultiplier: this.plinkoMultiplier,
                    plinkoExpiresAt: this.plinkoExpiresAt,
                    plinkoCooldownExpiresAt: this.plinkoCooldownExpiresAt,
                    vipLevel: this.vipLevel,
                    lastSavedEpochMs: Date.now(),
                    pendingOfflineEarnings: this._pendingOfflineEarnings ? { ...this._pendingOfflineEarnings } : null,
                    tutoFloor1ElevatorDone: this.tutoFloor1ElevatorDone,
                    tutoBonus1GuidedDone: this.tutoBonus1GuidedDone,
                    unlockedLevel: this.unlockedLevel,
                    completedLevels: this.completedLevels,
                    globalUpgrades: { ...this.globalUpgrades },
                    levelStates: serializedLevels
                })
            );
            if (!ok) {
                console.warn('[ProgressManager] Failed to save progress.');
            }
        } catch (err) {
            console.warn('[ProgressManager] Progress serialization/save error:', err);
        }

        if (includeReplay) {
            const rId = normalizeLevelId(replayLevelId);
            try {
                const st = this.ensureLevelState(rId);
                if (st.bestRunRecording.length > 0) {
                    const compactJson = encodeReplayWithinLimit(st.bestRunRecording);
                    if (compactJson) {
                        const ok = cgSDK.setDataItem(
                            `${REPLAY_STORAGE_PREFIX}${rId}`,
                            compactJson
                        );
                        if (!ok) {
                            console.warn(`[ProgressManager] Failed to save replay lvl ${rId}.`);
                        }
                    }
                }
            } catch (err) {
                console.warn(`[ProgressManager] Replay lvl ${rId} save error:`, err);
            }
        }
    }

    clearStorage() {
        cgSDK.removeDataItem(PROGRESS_STORAGE_KEY);
        cgSDK.removeDataItem(LEGACY_PROGRESS_KEY);
        cgSDK.removeDataItem(LEGACY_REPLAY_KEY);
        for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
            cgSDK.removeDataItem(`${REPLAY_STORAGE_PREFIX}${ALL_LEVEL_IDS[i]}`);
        }
        this.resetState();
    }

    resetProgressKeepLevelsAndSkills(maxKeptLevel = 5) {
        const keptLevel = Math.max(0, Math.min(MAX_AVAILABLE_LEVEL, Math.floor(Number(maxKeptLevel) || 0)));

        this.gold = 0;
        this._hasPendingSave = false;
        this.resetSlotMachineState();
        this.resetPlinkoState();

        this.completedLevels = this.completedLevels.filter((lvl) => {
            if (isBonusLevel(lvl)) {
                const req = getBonusUnlockLevel(lvl);
                return req !== null && req <= keptLevel;
            }
            return Number.isInteger(lvl) && lvl >= 1 && lvl <= keptLevel;
        });

        for (let i = 0; i < ALL_LEVEL_IDS.length; i++) {
            const id = ALL_LEVEL_IDS[i];
            const shouldReset = isBonusLevel(id)
                ? (getBonusUnlockLevel(id) || Infinity) > keptLevel
                : id > keptLevel;
            if (shouldReset) {
                this.levelStates[id] = createEmptyLevelState();
                delete this.cloneTimersByLevel[id];
                this.celebratedMaxFloors.delete(id);
                if (id === 1) this.tutoFloor1ElevatorDone = false;
                if (id === 4 || id === 'bonus_1') this.tutoBonus1GuidedDone = false;
                cgSDK.removeDataItem(`${REPLAY_STORAGE_PREFIX}${id}`);
                if (id === 'bonus_1') {
                    this.resetPlinkoState();
                } else if (id === 'bonus_2') {
                    this.resetSlotMachineState();
                } else if (id === 'bonus_3') {
                    this.resetVipState();
                }
            }
        }
        if (keptLevel >= FLOOR_UNLOCK_BLOCK_START_LEVEL && keptLevel < MAX_AVAILABLE_LEVEL) {
            this.ensureLevelState(keptLevel).upgrades.unlock_next_floor = 0;
        }
        this._recomputeUnlockedLevel();

        Object.keys(this.globalUpgrades).forEach((key) => {
            const def = UPGRADE_DEFINITIONS[key];
            if (!def) return;
            if (def.scope === 'skill') return;
            const globalMatch = /^clone_gold_global_(\d+)$/.exec(key);
            if (globalMatch && Number(globalMatch[1]) <= keptLevel) {
                return;
            }
            this.globalUpgrades[key] = 0;
        });

        this.save(false, 1, true);
    }

    resetLevelProgress(levelId = 1, extraUpgradeIds = []) {
        const id = normalizeLevelId(levelId);
        this._hasPendingSave = false;

        this.levelStates[id] = createEmptyLevelState();
        delete this.cloneTimersByLevel[id];
        this.celebratedMaxFloors.delete(id);
        if (id === 1) this.tutoFloor1ElevatorDone = false;
        if (id === 4 || id === 'bonus_1') this.tutoBonus1GuidedDone = false;
        cgSDK.removeDataItem(`${REPLAY_STORAGE_PREFIX}${id}`);
        if (id === 'bonus_1') {
            this.resetPlinkoState();
        } else if (id === 'bonus_2') {
            this.resetSlotMachineState();
        } else if (id === 'bonus_3') {
            this.resetVipState();
        }

        this.completedLevels = this.completedLevels.filter((lvl) => lvl !== id);
        this._recomputeUnlockedLevel();

        extraUpgradeIds.forEach((upgradeId) => {
            const def = UPGRADE_DEFINITIONS[upgradeId];
            if (!def) return;
            if (def.scope === 'global' || def.scope === 'skill') {
                this.globalUpgrades[upgradeId] = 0;
            }
        });

        this.save(false, 1, true);
    }

    resetFromLevelProgress(levelId = 1, extraUpgradeIds = []) {
        const targetId = normalizeLevelId(levelId);
        const targetOrder = getFloorOrder(targetId);
        this._hasPendingSave = false;

        const idsToReset = new Set(
            ALL_LEVEL_IDS.filter((id) => getFloorOrder(id) >= targetOrder)
        );
        idsToReset.add(targetId);

        idsToReset.forEach((id) => {
            this.levelStates[id] = createEmptyLevelState();
            delete this.cloneTimersByLevel[id];
            this.celebratedMaxFloors.delete(id);
            if (id === 1) this.tutoFloor1ElevatorDone = false;
            if (id === 4 || id === 'bonus_1') this.tutoBonus1GuidedDone = false;
            cgSDK.removeDataItem(`${REPLAY_STORAGE_PREFIX}${id}`);
            if (id === 'bonus_1') {
                this.resetPlinkoState();
            } else if (id === 'bonus_2') {
                this.resetSlotMachineState();
            } else if (id === 'bonus_3') {
                this.resetVipState();
            }
        });

        this.completedLevels = this.completedLevels.filter(
            (lvl) => getFloorOrder(lvl) < targetOrder
        );
        if (typeof targetId === 'number' && targetId > FLOOR_UNLOCK_BLOCK_START_LEVEL) {
            this.ensureLevelState(targetId - 1).upgrades.unlock_next_floor = 0;
        }
        this._recomputeUnlockedLevel();

        Object.keys(this.globalUpgrades).forEach((key) => {
            const def = UPGRADE_DEFINITIONS[key];
            if (!def || def.scope === 'skill') return;
            const globalMatch = /^clone_gold_global_(\d+)$/.exec(key);
            if (globalMatch && getFloorOrder(Number(globalMatch[1])) >= targetOrder) {
                this.globalUpgrades[key] = 0;
            }
        });

        extraUpgradeIds.forEach((upgradeId) => {
            const def = UPGRADE_DEFINITIONS[upgradeId];
            if (!def) return;
            if (def.scope === 'global' || def.scope === 'skill') {
                this.globalUpgrades[upgradeId] = 0;
            }
        });

        this.save(false, 1, true);
    }

    saveMutePreference(isMuted) {
        cgSDK.setDataItem(MUTE_STORAGE_KEY, isMuted ? 'true' : 'false');
    }

    getDefaultSettings() {
        return {
            lang: 'auto',
            musicMuted: false,
            musicVolume: 1,
            sfxVolume: 1
        };
    }

    loadSettings() {
        const defaults = this.getDefaultSettings();
        let next = { ...defaults };
        try {
            const raw = cgSDK.getDataItem(SETTINGS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    if (parsed.lang === 'auto' || parsed.lang === 'en' || parsed.lang === 'fr') {
                        next.lang = parsed.lang;
                    }
                    if (typeof parsed.musicMuted === 'boolean') {
                        next.musicMuted = parsed.musicMuted;
                    }
                    if (Number.isFinite(parsed.musicVolume)) {
                        next.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
                    }
                    if (Number.isFinite(parsed.sfxVolume)) {
                        next.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
                    }
                }
            }
        } catch (err) {
            console.warn('[ProgressManager] Failed to load settings:', err);
        }
        this.settings = next;
        setLangPreference(next.lang);
        soundFX.setAudioSettings(next);
        return next;
    }

    getSettings() {
        if (!this.settings) {
            this.settings = this.getDefaultSettings();
        }
        return { ...this.settings };
    }

    updateSettings(patch = {}) {
        const cur = this.getSettings();
        const next = { ...cur };
        if (patch.lang === 'auto' || patch.lang === 'en' || patch.lang === 'fr') {
            next.lang = patch.lang;
        }
        if (typeof patch.musicMuted === 'boolean') {
            next.musicMuted = patch.musicMuted;
        }
        if (Number.isFinite(patch.musicVolume)) {
            next.musicVolume = Math.max(0, Math.min(1, Math.round(patch.musicVolume * 100) / 100));
        }
        if (Number.isFinite(patch.sfxVolume)) {
            next.sfxVolume = Math.max(0, Math.min(1, Math.round(patch.sfxVolume * 100) / 100));
        }
        this.settings = next;
        if (patch.lang !== undefined) {
            setLangPreference(next.lang);
        }
        soundFX.setAudioSettings(next);
        try {
            cgSDK.setDataItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
        } catch (err) {
            console.warn('[ProgressManager] Failed to save settings:', err);
        }
        return { ...next };
    }

    addGold(amount, immediateSave = false) {
        if (amount <= 0) return false;
        this.gold = Math.round((this.gold + amount) * 1000) / 1000;
        this.save(false, 1, immediateSave);
        return true;
    }

    isLevelCompleted(levelId) {
        const id = normalizeLevelId(levelId);
        return this.completedLevels.includes(id);
    }

    markLevelCompleted(levelId) {
        const id = normalizeLevelId(levelId);
        const isFirstClear = !this.completedLevels.includes(id);
        if (isFirstClear) {
            this.completedLevels.push(id);
        }
        this._recomputeUnlockedLevel();
        this.save(false, 1, true);
        return isFirstClear;
    }

    unlockAllLevels() {
        this.unlockedLevel = MAX_AVAILABLE_LEVEL;
        for (let id = 1; id <= MAX_AVAILABLE_LEVEL; id++) {
            if (!this.completedLevels.includes(id)) {
                this.completedLevels.push(id);
            }
            if (id >= FLOOR_UNLOCK_BLOCK_START_LEVEL && id < MAX_AVAILABLE_LEVEL) {
                this.ensureLevelState(id).upgrades.unlock_next_floor = 1;
            }
        }
        this._recomputeUnlockedLevel();
        this.save(false, 1, true);
    }

    isLevelUnlocked(levelId) {
        const id = normalizeLevelId(levelId);
        if (isBonusLevel(id)) {
            const requiredLevel = getBonusUnlockLevel(id);
            if (requiredLevel === null || requiredLevel > MAX_AVAILABLE_LEVEL) return false;
            if (requiredLevel <= 0) return true;
            return this.completedLevels.includes(requiredLevel);
        }
        if (typeof id !== 'number') return false;
        if (id <= 1) return true;
        if (id > MAX_AVAILABLE_LEVEL) return false;
        if (id > FLOOR_UNLOCK_BLOCK_START_LEVEL) {
            return this.getUpgradeLevel('unlock_next_floor', id - 1) >= 1;
        }
        return this.unlockedLevel >= id && this.completedLevels.includes(id - 1);
    }

    tryUpdateRecord(levelId, finalTimeMs, recording) {
        const id = normalizeLevelId(levelId);
        const st = this.ensureLevelState(id);
        const isNewRecord = st.bestTimeMs === null || finalTimeMs < st.bestTimeMs;
        if (isNewRecord) {
            st.bestTimeMs = finalTimeMs;
            st.bestRunRecording = recording.slice();
            delete this.cloneTimersByLevel[id];
            this.save(true, id, true);
        }
        return isNewRecord;
    }
}