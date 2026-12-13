import { cgSDK } from '../sdk/crazygames.js';

const PROGRESS_STORAGE_KEY = 'jumpfarm_progress_v2';
const REPLAY_STORAGE_KEY = 'jumpfarm_replay_v2';
const MUTE_STORAGE_KEY = 'jumpfarm_muted_v1';

export class ProgressManager {
    constructor() {
        this.resetState();
    }

    resetState() {
        this.gold = 0;
        this.unlockedLevel = 1;
        this.completedLevels = [1];

        this.goldUpgradeLevel = 0;
        this.cloneUpgradeLevel = 0;
        this.cloneGoldUpgradeLevel = 0;
        this.cloneGlobal50Level = 0; // Global upgrade (max 1): +50% clone gold across all levels
        this.dashUpgradeLevel = 0;    // Dash unlock (Space)

        this.goldPerRun = 1;
        this.cloneCount = 1;
        this.cloneGoldPerRun = 0.1;
        this.hasDash = false;

        this.bestTimeMs = null;
        this.bestRunRecording = [];
    }

    _recomputeDerivedStats() {
        this.goldPerRun = 1 + this.goldUpgradeLevel;
        this.cloneCount = 1 + this.cloneUpgradeLevel;
        const baseCloneGold = Math.round((1 + this.cloneGoldUpgradeLevel) * 10) / 100;
        const globalMult = this.cloneGlobal50Level >= 1 ? 1.5 : 1;
        this.cloneGoldPerRun = Math.round(baseCloneGold * globalMult * 1000) / 1000;
        this.hasDash = this.dashUpgradeLevel >= 1;
    }

    load() {
        this.resetState();
        try {
            const rawMute = cgSDK.getDataItem(MUTE_STORAGE_KEY);
            if (rawMute !== null) {
                cgSDK.setUserMuted(rawMute === 'true');
            }

            const rawProgress = cgSDK.getDataItem(PROGRESS_STORAGE_KEY);
            if (rawProgress) {
                const parsed = JSON.parse(rawProgress);
                if (Number.isFinite(parsed.gold) && parsed.gold >= 0) {
                    this.gold = Math.round(parsed.gold * 1000) / 1000;
                }
                if (Array.isArray(parsed.completedLevels)) {
                    this.completedLevels = [...new Set(parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1))];
                    if (!this.completedLevels.includes(1)) this.completedLevels.unshift(1);
                }
                const maxUnlockedFromCompleted = this.completedLevels.reduce((acc, lvl) => Math.max(acc, lvl + 1), 1);
                if (Number.isFinite(parsed.unlockedLevel) && parsed.unlockedLevel >= 1) {
                    this.unlockedLevel = Math.min(2, Math.max(Math.floor(parsed.unlockedLevel), maxUnlockedFromCompleted));
                } else {
                    this.unlockedLevel = Math.min(2, maxUnlockedFromCompleted);
                }

                if (Number.isFinite(parsed.goldUpgradeLevel) && parsed.goldUpgradeLevel >= 0) {
                    this.goldUpgradeLevel = Math.floor(parsed.goldUpgradeLevel);
                }
                if (Number.isFinite(parsed.cloneUpgradeLevel) && parsed.cloneUpgradeLevel >= 0) {
                    this.cloneUpgradeLevel = Math.floor(parsed.cloneUpgradeLevel);
                }
                if (Number.isFinite(parsed.cloneGoldUpgradeLevel) && parsed.cloneGoldUpgradeLevel >= 0) {
                    this.cloneGoldUpgradeLevel = Math.floor(parsed.cloneGoldUpgradeLevel);
                }
                if (Number.isFinite(parsed.cloneGlobal50Level) && parsed.cloneGlobal50Level >= 0) {
                    this.cloneGlobal50Level = Math.min(1, Math.floor(parsed.cloneGlobal50Level));
                }
                if (Number.isFinite(parsed.dashUpgradeLevel) && parsed.dashUpgradeLevel >= 0) {
                    this.dashUpgradeLevel = Math.min(1, Math.floor(parsed.dashUpgradeLevel));
                }
                if (Number.isFinite(parsed.bestTimeMs) && parsed.bestTimeMs > 0) {
                    this.bestTimeMs = parsed.bestTimeMs;
                }
            }

            const rawReplay = cgSDK.getDataItem(REPLAY_STORAGE_KEY);
            if (rawReplay) {
                const parsedReplay = JSON.parse(rawReplay);
                if (Array.isArray(parsedReplay) && parsedReplay.length > 0) {
                    this.bestRunRecording = parsedReplay;
                }
            }
        } catch {
            // Storage unavailable
        }

        this._recomputeDerivedStats();
    }

    save(includeReplay = false) {
        try {
            cgSDK.setDataItem(
                PROGRESS_STORAGE_KEY,
                JSON.stringify({
                    gold: this.gold,
                    unlockedLevel: this.unlockedLevel,
                    completedLevels: this.completedLevels,
                    goldUpgradeLevel: this.goldUpgradeLevel,
                    cloneUpgradeLevel: this.cloneUpgradeLevel,
                    cloneGoldUpgradeLevel: this.cloneGoldUpgradeLevel,
                    cloneGlobal50Level: this.cloneGlobal50Level,
                    dashUpgradeLevel: this.dashUpgradeLevel,
                    bestTimeMs: this.bestTimeMs
                })
            );
            if (includeReplay && this.bestRunRecording.length > 0) {
                cgSDK.setDataItem(REPLAY_STORAGE_KEY, JSON.stringify(this.bestRunRecording));
            }
        } catch {
            // Ignore storage quota / access errors
        }
    }

    clearStorage() {
        cgSDK.removeDataItem(PROGRESS_STORAGE_KEY);
        cgSDK.removeDataItem(REPLAY_STORAGE_KEY);
        this.resetState();
    }

    saveMutePreference(isMuted) {
        cgSDK.setDataItem(MUTE_STORAGE_KEY, isMuted ? 'true' : 'false');
    }

    getUpgradeLevel(upgradeId) {
        switch (upgradeId) {
            case 'clone_count':
                return this.cloneUpgradeLevel;
            case 'clone_gold':
                return this.cloneGoldUpgradeLevel;
            case 'clone_gold_global_50':
                return this.cloneGlobal50Level;
            case 'dash_unlock':
                return this.dashUpgradeLevel;
            case 'gold_per_run':
            default:
                return this.goldUpgradeLevel;
        }
    }

    addGold(amount) {
        if (amount <= 0) return false;
        this.gold = Math.round((this.gold + amount) * 1000) / 1000;
        this.save(false);
        return true;
    }

    applyUpgrade(upgradeId, cost, nextLevel) {
        this.gold = Math.max(0, Math.round((this.gold - cost) * 1000) / 1000);

        if (upgradeId === 'clone_count') {
            this.cloneUpgradeLevel = nextLevel;
        } else if (upgradeId === 'clone_gold') {
            this.cloneGoldUpgradeLevel = nextLevel;
        } else if (upgradeId === 'clone_gold_global_50') {
            this.cloneGlobal50Level = Math.min(1, nextLevel);
        } else if (upgradeId === 'dash_unlock') {
            this.dashUpgradeLevel = Math.min(1, nextLevel);
        } else {
            this.goldUpgradeLevel = nextLevel;
        }

        this._recomputeDerivedStats();
        this.save(false);
    }

    markLevelCompleted(levelId) {
        const id = Number(levelId) || 1;
        if (!this.completedLevels.includes(id)) {
            this.completedLevels.push(id);
        }
        const nextLevel = id + 1;
        if (nextLevel <= 2 && this.unlockedLevel < nextLevel) {
            this.unlockedLevel = nextLevel;
        }
        this.save(false);
    }

    isLevelUnlocked(levelId) {
        if (levelId <= 1) return true;
        return this.unlockedLevel >= levelId && this.completedLevels.includes(levelId - 1);
    }

    tryUpdateRecord(finalTimeMs, recording) {
        const isNewRecord = this.bestTimeMs === null || finalTimeMs < this.bestTimeMs;
        if (isNewRecord) {
            this.bestTimeMs = finalTimeMs;
            this.bestRunRecording = recording.slice();
            this.save(true);
        }
        return isNewRecord;
    }
}