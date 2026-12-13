class CrazyGamesManager {
    constructor() {
        this.isEnabled = false;
        this.isPlaying = false;
    }

    async init() {
        if (!window.CrazyGames || !window.CrazyGames.SDK) {
            this.isEnabled = false;
            return false;
        }
        try {
            await window.CrazyGames.SDK.init();
            const env = window.CrazyGames.SDK.environment;
            this.isEnabled = env !== 'disabled';
        } catch {
            this.isEnabled = false;
        }
        return this.isEnabled;
    }

    gameplayStart() {
        if (!this.isEnabled || this.isPlaying) return;
        this.isPlaying = true;
        window.CrazyGames.SDK.game.gameplayStart();
    }

    gameplayStop() {
        if (!this.isEnabled || !this.isPlaying) return;
        this.isPlaying = false;
        window.CrazyGames.SDK.game.gameplayStop();
    }

    happytime() {
        if (!this.isEnabled) return;
        window.CrazyGames.SDK.game.happytime();
    }

    setGameContext(context) {
        if (!this.isEnabled) return;
        window.CrazyGames.SDK.game.setGameContext(context);
    }

    clearGameContext() {
        if (!this.isEnabled) return;
        window.CrazyGames.SDK.game.clearGameContext();
    }

    isMuted() {
        if (!this.isEnabled) return false;
        return Boolean(window.CrazyGames.SDK.game.settings?.muteAudio);
    }

    getDeviceType() {
        if (!this.isEnabled) return 'desktop';
        return window.CrazyGames.SDK.user?.systemInfo?.device?.type || 'desktop';
    }
}

export const cgSDK = new CrazyGamesManager();