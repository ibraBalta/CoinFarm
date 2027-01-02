import { UI_FONT, TEXT_PAD, CRISP_SHADOW, applyTextResolution, getTextResolution, getSafeAreaInsets } from './uiTheme.js';
import { t } from '../config/i18n.js';
import { formatFloorLabel } from '../managers/ProgressManager.js';
import { soundFX } from '../audio/SoundFX.js';
import { GoldHUD } from './hud/GoldHUD.js';
import { GoldRewardFX } from './hud/GoldRewardFX.js';
import { TimerHUD } from './hud/TimerHUD.js';
import { MuteButton } from './hud/MuteButton.js';
import { SettingsPanel } from './hud/SettingsPanel.js';
import { TouchControls } from './hud/TouchControls.js';
import { ElevatorPanel } from './hud/ElevatorPanel.js';
import { RunSummaryBanner } from './hud/RunSummaryBanner.js';
import { OfflineEarningsBanner } from './hud/OfflineEarningsBanner.js';

export class GameHUD {
    constructor(scene, progress) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = getTextResolution(scene);
        const safeInsets = getSafeAreaInsets(scene);

        this._safeInsets = safeInsets;
        this._guideContainer = null;
        this._guideBg = null;
        this._guideText = null;
        this._lastGuideKey = '';
        this._unlockTimer = null;
        this._unlockBanner = null;
        this._unlockTexts = [];

        this.goldHUD = new GoldHUD(scene, progress, this._textResolution, safeInsets);
        this.goldRewardFX = new GoldRewardFX(scene, progress, this.goldHUD);
        this.timerHUD = new TimerHUD(scene, this._textResolution, safeInsets);
        this.muteButton = new MuteButton(scene, progress, safeInsets);
        this.settingsPanel = new SettingsPanel(scene, progress, this._textResolution, safeInsets, {
            onVisibilityChange: () => this.syncVisibility()
        });
        this.touchControlsWidget = new TouchControls(scene, progress, this._textResolution, safeInsets);
        this.runSummaryBanner = new RunSummaryBanner(scene, this._textResolution, safeInsets);
        this.offlineEarningsBanner = new OfflineEarningsBanner(scene, this._textResolution, safeInsets);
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

    playOfflineClaimCoins(screenX, screenY, opts) {
        this.goldRewardFX.playOfflineClaimCoins(screenX, screenY, opts);
    }

    showRunSummary(summaryData) {
        this.runSummaryBanner?.show(summaryData);
    }

    showOfflineEarnings(offlineData, callbacks) {
        this.offlineEarningsBanner?.show(offlineData, callbacks);
    }

    scheduleFloorUnlockedAnnouncement(nextFloorId, bonusId = null, delayMs = 1150) {
        this._clearUnlockAnnouncement();
        this._unlockTimer = this.scene.time.delayedCall(delayMs, () => {
            this._unlockTimer = null;
            this._showFloorUnlockedAnnouncement(nextFloorId, bonusId);
        });
    }

    _showFloorUnlockedAnnouncement(nextFloorId, bonusId = null) {
        const s = this.scene;
        if (!s || s.inLevel || s.isRidingElevator || this.elevatorPanel?.visible) return;

        const cx = Math.round(s.scale.width * 0.5);
        const cy = Math.round(s.scale.height * 0.44);
        const container = s.add.container(cx, cy).setScrollFactor(0).setDepth(67);
        this._unlockBanner = container;

        const bonusOnly = nextFloorId === null && Boolean(bonusId);
        const titleStr = bonusOnly
            ? t('bonusUnlockedTitle', { bonus: formatFloorLabel(bonusId) })
            : t('floorUnlockedTitle', { floor: formatFloorLabel(nextFloorId) });
        const subStr = (!bonusOnly && bonusId)
            ? t('floorAndBonusUnlockedSub', { bonus: formatFloorLabel(bonusId) })
            : t('floorUnlockedSub');

        const titleTxt = s.add.text(0, -13, titleStr, {
            fontFamily: UI_FONT,
            fontSize: '23px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#090d1a',
            strokeThickness: 5,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const subTxt = s.add.text(0, 16, subStr, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: bonusId ? '#f0abfc' : '#6ee7b7',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this._unlockTexts = [titleTxt, subTxt];

        const cardW = Math.max(296, Math.ceil(Math.max(titleTxt.width, subTxt.width) + 56));
        const cardH = 76;
        const bg = s.add.graphics();
        bg.fillStyle(0x020617, 0.78).fillRoundedRect(-cardW * 0.5 + 3, -cardH * 0.5 + 5, cardW, cardH, 16);
        bg.fillStyle(0x0f172a, 0.96).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 15);
        bg.lineStyle(2.5, bonusId ? 0xe879f9 : 0x34d399, 0.96).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 15);
        bg.lineStyle(1, 0xfbbf24, 0.45).strokeRoundedRect(-cardW * 0.5 + 4, -cardH * 0.5 + 4, cardW - 8, cardH - 8, 12);

        container.add([bg, titleTxt, subTxt]);
        container.setScale(0.65).setAlpha(0);

        soundFX.playElevatorArrive();

        s.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 260,
            ease: 'Back.easeOut'
        });

        this._unlockTimer = s.time.delayedCall(2550, () => {
            this._unlockTimer = null;
            if (!container.active) return;
            s.tweens.add({
                targets: container,
                y: cy - 22,
                alpha: 0,
                duration: 320,
                ease: 'Cubic.easeIn',
                onComplete: () => {
                    if (this._unlockBanner === container) {
                        this._unlockBanner = null;
                        this._unlockTexts = [];
                    }
                    if (container.active) container.destroy();
                }
            });
        });
    }

    _clearUnlockAnnouncement() {
        if (this._unlockTimer) {
            this._unlockTimer.remove(false);
            this._unlockTimer = null;
        }
        if (this._unlockBanner) {
            this.scene.tweens?.killTweensOf(this._unlockBanner);
            if (this._unlockBanner.active) this._unlockBanner.destroy();
            this._unlockBanner = null;
        }
        this._unlockTexts = [];
    }

    _ensureGuideArrow() {
        if (this._guideContainer) return;
        const s = this.scene;
        this._guideContainer = s.add.container(0, 0).setScrollFactor(0).setDepth(58).setVisible(false);
        this._guideBg = s.add.graphics();
        this._guideText = s.add.text(0, 0, '', {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);
        this._guideContainer.add([this._guideBg, this._guideText]);
    }

    _updateTutorialGuideArrow(canShow) {
        const s = this.scene;
        const levelId = s.currentLevelData?.id || 1;
        const guideBonus1 = canShow && Boolean(this.progress.shouldGuideToBonus1?.(levelId));
        const guideElev1 = canShow && !guideBonus1 && Boolean(this.progress.shouldGuideToElevatorFromFloor1?.(levelId));

        const hasAnyFloor1Upgrade = (
            this.progress.getUpgradeLevel('gold_per_run', 1) > 0 ||
            this.progress.getUpgradeLevel('clone_count', 1) > 0 ||
            this.progress.getUpgradeLevel('clone_gold', 1) > 0
        );
        const playerX = s.player?.x ?? 1200;
        const guideFirstUpgrades = canShow
            && !guideBonus1
            && !guideElev1
            && levelId === 1
            && this.progress.hasCompletedAnyRun()
            && !hasAnyFloor1Upgrade
            && playerX > 875;

        if (!guideBonus1 && !guideElev1 && !guideFirstUpgrades) {
            if (this._guideContainer?.visible) {
                this._guideContainer.setVisible(false);
            }
            return;
        }

        this._ensureGuideArrow();
        const cam = s.cameras?.main;
        const elev = s.currentLevelData?.hub?.elevatorZone;
        const elevScreenX = (elev && cam) ? (elev.x - cam.scrollX) : 120;
        const elevTopScreenY = (elev && cam) ? ((elev.y - elev.height - 34) - cam.scrollY) : 250;
        const offLeft = guideFirstUpgrades || elevScreenX < 135 + (this._safeInsets?.left || 0);

        const baseLabel = guideBonus1
            ? t('guideBonus1')
            : (guideElev1 ? t('guideElevator') : t('guideUpgrades'));
        const fullLabel = offLeft ? `◀  ${baseLabel}` : `${baseLabel}  ▼`;
        const borderColor = guideBonus1 ? 0x38bdf8 : (guideFirstUpgrades ? 0x34d399 : 0xfbbf24);
        const bgColor = guideBonus1 ? 0x171033 : (guideFirstUpgrades ? 0x06281c : 0x0f172a);
        const textColor = guideFirstUpgrades ? '#ecfdf5' : '#fef08a';
        const styleKey = `${fullLabel}|${borderColor}|${bgColor}|${this._textResolution}`;

        if (styleKey !== this._lastGuideKey) {
            this._lastGuideKey = styleKey;
            this._guideText.setText(fullLabel);
            this._guideText.setColor(textColor);
            const pw = Math.ceil(this._guideText.width + 28);
            const ph = 36;
            this._guidePillHalfW = Math.round(pw * 0.5);
            this._guideBg.clear();
            this._guideBg.fillStyle(0x020617, 0.8).fillRoundedRect(-pw * 0.5 + 2, -ph * 0.5 + 3, pw, ph, 11);
            this._guideBg.fillStyle(bgColor, 0.96).fillRoundedRect(-pw * 0.5, -ph * 0.5, pw, ph, 11);
            this._guideBg.lineStyle(2.2, borderColor, 1).strokeRoundedRect(-pw * 0.5, -ph * 0.5, pw, ph, 11);
        }

        const bob = Math.sin(s.time.now * 0.0068) * 7;
        const halfW = this._guidePillHalfW || 74;
        if (guideFirstUpgrades) {
            const x = Math.round((this._safeInsets?.left || 0) + halfW + 28 + bob * 1.15);
            const y = Math.round(s.scale.height * 0.54);
            this._guideContainer.setPosition(x, y);
        } else if (offLeft) {
            const x = Math.round((this._safeInsets?.left || 0) + halfW + 18 + Math.max(-5, bob * 0.65));
            const y = Math.round(s.scale.height * 0.5);
            this._guideContainer.setPosition(x, y);
        } else {
            const minX = (this._safeInsets?.left || 0) + halfW + 12;
            const maxX = s.scale.width - (this._safeInsets?.right || 0) - halfW - 12;
            const x = Math.round(Math.max(minX, Math.min(maxX, elevScreenX)));
            const y = Math.round(Math.max(76 + (this._safeInsets?.top || 0), elevTopScreenY + bob));
            this._guideContainer.setPosition(x, y);
        }
        this._guideContainer.setVisible(true);
    }

    clearRewardFx() {
        this.goldRewardFX.clear();
        this.runSummaryBanner?.clear();
        this.offlineEarningsBanner?.clear();
        this._clearUnlockAnnouncement();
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
        this.settingsPanel?.refresh();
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
            this.settingsPanel?.refreshTextResolution(nextRes);
            this.touchControlsWidget.refreshTextResolution(nextRes);
            this.runSummaryBanner?.refreshTextResolution(nextRes);
            this.offlineEarningsBanner?.refreshTextResolution(nextRes);
            if (this._guideText) {
                applyTextResolution(this._guideText, nextRes);
                this._lastGuideKey = '';
            }
            this._unlockTexts.forEach((txt) => applyTextResolution(txt, nextRes));
        }

        this.scene.recordScreen?.refreshTextResolution?.();
        this.scene.upgradeBlocks?.forEach((ub) => ub.refreshTextResolution?.());
        this.scene.slotMachine?.refreshTextResolution?.();
        this.scene.plinkoGame?.refreshTextResolution?.();
        this.scene.vipRoom?.refreshTextResolution?.();
    }

    onResize(gameSize) {
        const { width: w, height: h } = gameSize;
        const safeInsets = getSafeAreaInsets(this.scene);
        this._safeInsets = safeInsets;

        this.goldHUD.onResize(safeInsets);
        this.timerHUD.onResize(w, safeInsets);
        this.muteButton.onResize(w, safeInsets);
        this.settingsPanel?.onResize(w, h, safeInsets);
        this.touchControlsWidget.onResize(w, h, safeInsets);
        this.runSummaryBanner?.onResize(w, safeInsets);
        this.offlineEarningsBanner?.onResize(w, h, safeInsets);
        if (this._unlockBanner?.active) {
            this._unlockBanner.setPosition(Math.round(w * 0.5), Math.round(h * 0.44));
        }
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
        this.goldHUD.updateVipBadge(true);
        this.goldHUD.updateSlotBonusBadge(true);
        this.goldHUD.updatePlinkoBadge(true);

        this.timerHUD.setBestTimeMs(p.getBestTimeMs(levelId));

        if (this.scene.recordScreen) {
            this.scene.recordScreen.updateData(
                p.getBestTimeMs(levelId),
                p.getCloneGoldPerRun(levelId),
                p.getPlayerRunGold(levelId)
            );
        }
        this.scene.upgradeBlocks?.forEach((ub) => {
            ub.refreshInfo(p.getUpgradeLevel(ub.upgradeId, ub.levelId), p.gold);
        });
        this.scene.slotMachine?.refreshAffordability?.(p.gold);
        this.scene.plinkoGame?.refreshAffordability?.(p.gold);
        this.scene.vipRoom?.refreshAffordability?.(p.gold);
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
        this.settingsPanel?.syncVisibility(!editorOpen);
        const settingsOpen = Boolean(this.settingsPanel?.visible);
        this.elevatorPanel.syncVisibility(!editorOpen && !inLevel && !ridingElevator && !settingsOpen);
        this.touchControlsWidget.syncVisibility(!editorOpen && !ridingElevator && !settingsOpen);
        this._updateTutorialGuideArrow(!editorOpen && !inLevel && !ridingElevator && !this.elevatorPanel.visible);
        if ((editorOpen || inLevel || ridingElevator || this.elevatorPanel.visible) && this._unlockBanner) {
            this._clearUnlockAnnouncement();
        }
    }

    destroy() {
        if (this._onWindowResize && typeof window !== 'undefined') {
            window.removeEventListener('resize', this._onWindowResize);
            this._onWindowResize = null;
        }
        this.scene.scale.off('resize', this.onResize, this);

        this._clearUnlockAnnouncement();
        if (this._guideContainer) {
            this._guideContainer.destroy();
            this._guideContainer = null;
            this._guideBg = null;
            this._guideText = null;
        }
        this.goldRewardFX.destroy();
        this.goldHUD.destroy();
        this.timerHUD.destroy();
        this.muteButton.destroy();
        this.settingsPanel?.destroy();
        this.touchControlsWidget.destroy();
        this.runSummaryBanner?.destroy();
        this.offlineEarningsBanner?.destroy();
        this.elevatorPanel.destroy();
    }
}