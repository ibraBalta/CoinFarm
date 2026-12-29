// Keep false during CrazyGames Basic Launch (ads are prohibited in Basic Launch).
// Flip to true when promoting the game to Full Launch.
export const FULL_LAUNCH_ADS_ENABLED = false;

const HAPPYTIME_RECORD_COOLDOWN_MS = 60000;
const HAPPYTIME_MAJOR_COOLDOWN_MS = 15000;

class CrazyGamesManager {
    constructor() {
        this.isEnabled = false;
        this.isPlaying = false;
        this.userMuted = false;
        this.adblockDetected = false;
        this.isAdPlaying = false;
        this._lastHappytimeAt = 0;
        this.settingsListeners = new Set();
        this._boundSettingsHandler = (newSettings) => {
            this.notifySettingsChange(newSettings);
        };
    }

    _withTimeout(promise, timeoutMs) {
        let timerId = null;
        const timeoutPromise = new Promise((_, reject) => {
            timerId = setTimeout(() => reject(new Error('SDK timeout')), timeoutMs);
        });
        return Promise.race([promise, timeoutPromise]).finally(() => {
            if (timerId !== null) clearTimeout(timerId);
        });
    }

    async init() {
        if (!window.CrazyGames || !window.CrazyGames.SDK) {
            this.isEnabled = false;
            return false;
        }
        try {
            await this._withTimeout(window.CrazyGames.SDK.init(), 3500);
            const env = window.CrazyGames.SDK.environment;
            this.isEnabled = env !== 'disabled';

            if (this.isEnabled) {
                window.CrazyGames.SDK.game?.addSettingsChangeListener?.(this._boundSettingsHandler);
                this.checkAdblock();
            }
        } catch {
            this.isEnabled = false;
        }
        return this.isEnabled;
    }

    onSettingsChange(listener) {
        if (typeof listener !== 'function') return () => {};
        this.settingsListeners.add(listener);
        return () => this.settingsListeners.delete(listener);
    }

    notifySettingsChange(settings) {
        this.settingsListeners.forEach((cb) => {
            try {
                cb(settings || {});
            } catch {
                // Ignore listener errors
            }
        });
    }

    gameplayStart() {
        if (!this.isEnabled || this.isPlaying || this.isAdPlaying) return;
        this.isPlaying = true;
        try {
            window.CrazyGames.SDK.game.gameplayStart();
        } catch {
            // Ignore SDK call errors
        }
    }

    gameplayStop() {
        if (!this.isEnabled || !this.isPlaying) return;
        this.isPlaying = false;
        try {
            window.CrazyGames.SDK.game.gameplayStop();
        } catch {
            // Ignore SDK call errors
        }
    }

    happytime(isMajor = false) {
        if (!this.isEnabled) return false;
        const now = Date.now();
        const minGap = isMajor ? HAPPYTIME_MAJOR_COOLDOWN_MS : HAPPYTIME_RECORD_COOLDOWN_MS;
        if (this._lastHappytimeAt > 0 && now - this._lastHappytimeAt < minGap) {
            return false;
        }
        this._lastHappytimeAt = now;
        try {
            window.CrazyGames.SDK.game.happytime();
            return true;
        } catch {
            return false;
        }
    }

    reportGameCompletedPercentage(percentage) {
        if (!this.isEnabled) return;
        try {
            const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
            window.CrazyGames.SDK.game.reportGameCompletedPercentage?.(clamped);
        } catch {
            // Ignore SDK call errors
        }
    }

    setGameContext(context) {
        if (!this.isEnabled) return;
        try {
            window.CrazyGames.SDK.game.setGameContext(context);
        } catch {
            // Ignore SDK call errors
        }
    }

    clearGameContext() {
        if (!this.isEnabled) return;
        try {
            window.CrazyGames.SDK.game.clearGameContext();
        } catch {
            // Ignore SDK call errors
        }
    }

    isPlatformMuted() {
        if (!this.isEnabled) return false;
        return Boolean(window.CrazyGames.SDK.game?.settings?.muteAudio);
    }

    isMuted() {
        return this.isPlatformMuted() || this.userMuted || this.isAdPlaying;
    }

    setUserMuted(muted) {
        this.userMuted = Boolean(muted);
        this.notifySettingsChange({ muteAudio: this.isMuted() });
    }

    toggleUserMute() {
        this.setUserMuted(!this.userMuted);
        return this.isMuted();
    }

    getDeviceType() {
        if (!this.isEnabled) return 'desktop';
        return window.CrazyGames.SDK.user?.systemInfo?.device?.type || 'desktop';
    }

    getLocale() {
        if (!this.isEnabled) return 'en';
        return window.CrazyGames.SDK.user?.systemInfo?.locale || 'en';
    }

    getDataItem(key) {
        if (this.isEnabled && window.CrazyGames?.SDK?.data) {
            try {
                const sdkValue = window.CrazyGames.SDK.data.getItem(key);
                if (sdkValue !== null && sdkValue !== undefined) {
                    return sdkValue;
                }
                const localValue = window.localStorage.getItem(key);
                if (localValue !== null) {
                    try {
                        window.CrazyGames.SDK.data.setItem(key, localValue);
                    } catch (err) {
                        console.warn(`[cgSDK] Migration localStorage -> SDK.data failed (${key}):`, err);
                    }
                    return localValue;
                }
                return null;
            } catch (err) {
                console.warn(`[cgSDK] SDK.data.getItem(${key}) failed:`, err);
            }
        }

        try {
            return window.localStorage.getItem(key);
        } catch (err) {
            console.warn(`[cgSDK] localStorage.getItem(${key}) failed:`, err);
            return null;
        }
    }

    setDataItem(key, value) {
        if (this.isEnabled && window.CrazyGames?.SDK?.data) {
            try {
                window.CrazyGames.SDK.data.setItem(key, value);
                return true;
            } catch (err) {
                console.warn(
                    `[cgSDK] SDK.data.setItem(${key}) failed (${String(value).length} chars):`,
                    err
                );
                return false;
            }
        }

        try {
            window.localStorage.setItem(key, value);
            return true;
        } catch (err) {
            console.warn(
                `[cgSDK] localStorage.setItem(${key}) failed (${String(value).length} chars):`,
                err
            );
            return false;
        }
    }

    removeDataItem(key) {
        if (this.isEnabled && window.CrazyGames?.SDK?.data) {
            try {
                window.CrazyGames.SDK.data.removeItem(key);
            } catch (err) {
                console.warn(`[cgSDK] SDK.data.removeItem(${key}) failed:`, err);
            }
        }

        try {
            window.localStorage.removeItem(key);
        } catch (err) {
            console.warn(`[cgSDK] localStorage.removeItem(${key}) failed:`, err);
        }
    }

    async checkAdblock() {
        if (!this.isEnabled || !window.CrazyGames?.SDK?.ad?.hasAdblock) {
            this.adblockDetected = false;
            return false;
        }
        try {
            this.adblockDetected = Boolean(
                await this._withTimeout(window.CrazyGames.SDK.ad.hasAdblock(), 1500)
            );
        } catch {
            this.adblockDetected = false;
        }
        return this.adblockDetected;
    }

    canOfferRewardedAd() {
        return Boolean(
            FULL_LAUNCH_ADS_ENABLED &&
            this.isEnabled &&
            !this.adblockDetected &&
            window.CrazyGames?.SDK?.ad?.requestAd
        );
    }

    requestAd(type = 'midgame', { onStart, onFinish, onError } = {}) {
        if (!FULL_LAUNCH_ADS_ENABLED || !this.isEnabled || !window.CrazyGames?.SDK?.ad?.requestAd) {
            onError?.(new Error('CrazyGames ad module unavailable'));
            return;
        }

        const wasPlaying = this.isPlaying;
        const finishAd = (cb, ...args) => {
            this.isAdPlaying = false;
            this.notifySettingsChange({ muteAudio: this.isMuted() });
            if (wasPlaying) {
                this.gameplayStart();
            }
            cb?.(...args);
        };

        try {
            window.CrazyGames.SDK.ad.requestAd(type, {
                adStarted: () => {
                    this.isAdPlaying = true;
                    if (wasPlaying) {
                        this.gameplayStop();
                    }
                    this.notifySettingsChange({ muteAudio: this.isMuted() });
                    onStart?.();
                },
                adFinished: () => finishAd(onFinish),
                adError: (error, errorData) => finishAd(onError, error, errorData)
            });
        } catch (error) {
            finishAd(onError, error);
        }
    }
}

export const cgSDK = new CrazyGamesManager();