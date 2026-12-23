import { getTextResolution, getSafeAreaInsets } from './uiTheme.js';
import { GoldHUD } from './hud/GoldHUD.js';
import { GoldRewardFX } from './hud/GoldRewardFX.js';
import { TimerHUD } from './hud/TimerHUD.js';
import { MuteButton } from './hud/MuteButton.js';
import { TouchControls } from './hud/TouchControls.js';
import { ElevatorPanel } from './hud/ElevatorPanel.js';
import { RunSummaryBanner } from './hud/RunSummaryBanner.js';

export class GameHUD {
    constructor(scene, progress) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = getTextResolution(scene);
        const safeInsets = getSafeAreaInsets(scene);

        this.goldHUD = new GoldHUD(scene, progress, this._textResolution, safeInsets);
        this.goldRewardFX = new GoldRewardFX(scene, progress, this.goldHUD);
        this.timerHUD = new TimerHUD(scene, this._textResolution, safeInsets);
        this.muteButton = new MuteButton(scene, progress, safeInsets);
        this.touchControlsWidget = new TouchControls(scene, progress, this._textResolution, safeInsets);
        this.runSummaryBanner = new RunSummaryBanner(scene, this._textResolution, safeInsets);
        this.elevatorPanel = new ElevatorPanel(scene, progress, this._textResolution, {
            hasTouchControls: this.touchControlsWidget.isEnabled,
            safeInsets,
            onRequestVisibilitySync: () => this.syncVisibility()
        });

        this.scene.scale.on('resize', this.onResize, this);
        this._onWindowResize = null;
        if (typeof window !== 'undefined') {
            this._onWindowResize = () => this.refreshTextResolution();
            window.addEventListener('resize', this._onWindowResize);
        }
    }

    // Accesseurs rétrocompatibles
    get touchInput() { return this.touchControlsWidget.input; }
    get touchControls() { return this.touchControlsWidget.controls; }
    get goldHudContainer() { return this.goldHUD.container; }
    get timerHudContainer() { return this.timerHUD.container; }
    get muteButtonContainer() { return this.muteButton.container; }
    get elevatorContainer() { return this.elevatorPanel.container; }
    get elevatorVisible() { return this.elevatorPanel.visible; }
    set elevatorVisible(v) { this.elevatorPanel.visible = Boolean(v); }
    get elevatorPage() { return this.elevatorPanel.page; }
    set elevatorPage(p) { this.elevatorPanel.page = p; }

    getGoldIconScreenPos() { return this.goldHUD.getIconScreenPos(); }
    setGoldTooltipVisible(visible) { this.goldHUD.setTooltipVisible(visible); }
    refreshGoldRates() { this.goldHUD.refreshRates(); }
    syncLastObservedGold(gold) { this.goldHUD.syncLastObservedGold(gold); }

    pulseGoldHud(intensity = 1, withRing = true) {
        this.goldRewardFX.pulseGoldHud(intensity, withRing);
    }

    playLevelFinishCoins(worldX, worldY, opts) {
        this.goldRewardFX.playLevelFinishCoins(worldX, worldY, opts);
    }

    showRunSummary(summaryData) {
        this.runSummaryBanner?.show(summaryData);
    }

    clearRewardFx() {
        this.goldRewardFX.clear();
        this.runSummaryBanner?.clear();
    }

    refreshElevatorSelector() {
        this.elevatorPanel.refresh();
    }

    setElevatorVisible(visible) {
        this.elevatorPanel.setVisible(visible);
    }

    showBackgroundCloneGain() {}

    refreshMuteButton() {
        this.muteButton.refresh();
    }

    updateTouchInputState() {
        this.touchControlsWidget.updateInputState();
    }

    popGoldHud(amount = 0) {
        if (amount > 0) {
            this.goldHUD.queueMiniGain(amount);
        } else {
            this.goldHUD.playMiniPulse();
        }
    }

    setTimerMs(ms) {
        this.timerHUD.setTimerMs(ms);
    }

    refreshTextResolution() {
        const nextRes = getTextResolution(this.scene);
        if (nextRes !== this._textResolution) {
            this._textResolution = nextRes;
            const displayedGold = this.goldRewardFX.isRolling
                ? this.goldRewardFX.rollingGold
                : this.progress.gold;

            this.goldHUD.refreshTextResolution(nextRes, displayedGold);
            this.timerHUD.refreshTextResolution(nextRes);
            this.elevatorPanel.refreshTextResolution(nextRes);
            this.touchControlsWidget.refreshTextResolution(nextRes);
            this.runSummaryBanner?.refreshTextResolution(nextRes);
        }

        this.scene.recordScreen?.refreshTextResolution?.();
        this.scene.upgradeBlocks?.forEach((ub) => ub.refreshTextResolution?.());
        this.scene.slotMachine?.refreshTextResolution?.();
    }

    onResize(gameSize) {
        const { width: w, height: h } = gameSize;
        const safeInsets = getSafeAreaInsets(this.scene);

        this.goldHUD.onResize(safeInsets);
        this.timerHUD.onResize(w, safeInsets);
        this.muteButton.onResize(w, safeInsets);
        this.touchControlsWidget.onResize(w, h, safeInsets);
        this.runSummaryBanner?.onResize(w, safeInsets);
        this.elevatorPanel.layout(w, h, safeInsets);
        this.refreshTextResolution();
    }

    refreshAll() {
        const p = this.progress;
        const levelId = this.scene.currentLevelData?.id || 1;
        const goldGain = this.goldHUD.consumeGoldDelta(p.gold);

        const displayedGold = this.goldRewardFX.isRolling
            ? this.goldRewardFX.rollingGold
            : p.gold;
        this.goldHUD.setDisplayedGold(displayedGold);
        this.goldHUD.refreshRates();
        this.goldHUD.updateSlotBonusBadge(true);

        this.timerHUD.setBestTimeMs(p.getBestTimeMs(levelId));

        if (this.scene.recordScreen) {
            this.scene.recordScreen.updateData(
                p.getBestTimeMs(levelId),
                p.getCloneGoldPerRun(levelId),
                p.getGoldPerRun(levelId)
            );
        }
        this.scene.upgradeBlocks?.forEach((ub) => {
            ub.refreshInfo(p.getUpgradeLevel(ub.upgradeId, ub.levelId), p.gold);
        });
        if (this.elevatorPanel.visible) {
            this.elevatorPanel.refresh();
        }
        this.syncVisibility();

        if (!this.goldRewardFX.isRolling && goldGain > 0) {
            this.goldHUD.queueMiniGain(goldGain);
        }
    }

    syncVisibility() {
        const editorOpen = Boolean(this.scene.levelEditor?.isEditorActive);
        const ridingElevator = Boolean(this.scene.isRidingElevator);
        const inLevel = Boolean(this.scene.inLevel);

        this.goldHUD.syncVisibility(!editorOpen && !inLevel);
        this.timerHUD.syncVisibility(!editorOpen && inLevel);
        this.muteButton.syncVisibility(!editorOpen);
        this.elevatorPanel.syncVisibility(!editorOpen && !inLevel && !ridingElevator);
        this.touchControlsWidget.syncVisibility(!editorOpen && !ridingElevator);
    }

    destroy() {
        if (this._onWindowResize && typeof window !== 'undefined') {
            window.removeEventListener('resize', this._onWindowResize);
            this._onWindowResize = null;
        }
        this.scene.scale.off('resize', this.onResize, this);

        this.goldRewardFX.destroy();
        this.goldHUD.destroy();
        this.timerHUD.destroy();
        this.muteButton.destroy();
        this.touchControlsWidget.destroy();
        this.runSummaryBanner?.destroy();
        this.elevatorPanel.destroy();
    }
}