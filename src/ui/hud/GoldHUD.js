import { cgSDK } from '../../sdk/crazygames.js';
import { t } from '../../config/i18n.js';
import {
    UI_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    formatGold,
    formatRate,
    isTouchDeviceType
} from '../uiTheme.js';

const TOOLTIP_H = 74;
const MINI_FX_COOLDOWN_MS = 220;

export class GoldHUD {
    constructor(scene, progress, textResolution, safeInsets = { top: 0, left: 0 }) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = textResolution;
        this.baseScale = isTouchDeviceType(cgSDK.getDeviceType()) ? 1.28 : 1;

        this._lastPillW = 0;
        this._tooltipVisible = false;
        this._tooltipW = 168;
        this._tooltipH = TOOLTIP_H;

        this._lastObservedGold = progress.gold;
        this._pendingMiniGain = 0;
        this._lastMiniFxAt = 0;
        this._miniFxTimer = null;
        this._activeMiniGainTexts = new Set();

        this._build(safeInsets);
    }

    _build(safeInsets) {
        const s = this.scene;
        this.container = s.add.container(18 + safeInsets.left, 16 + safeInsets.top)
            .setScrollFactor(0)
            .setDepth(50)
            .setScale(this.baseScale);

        this.bg = s.add.graphics();
        this.borderFlash = s.add.graphics().setAlpha(0);

        this.coinContainer = s.add.container(23, 22);
        const coinIcon = s.add.graphics();
        coinIcon.fillStyle(0xb45309, 1).fillCircle(2, 2, 12);
        coinIcon.fillStyle(0xfbbf24, 1).fillCircle(0, 0, 12);
        coinIcon.lineStyle(2, 0xfef08a, 0.95).strokeCircle(0, 0, 9.5);
        coinIcon.fillStyle(0xb45309, 0.9).fillRoundedRect(-1.5, -6, 3, 12, 1.5);
        coinIcon.fillStyle(0xffffff, 0.45).fillCircle(-3.5, -4, 2);
        this.coinContainer.add(coinIcon);

        this.valueText = s.add.text(44, 22, '0', {
            fontFamily: UI_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);

        this.hitZone = s.add.zone(46, 22, 92, 44)
            .setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        this.tooltipContainer = s.add.container(0, 52).setVisible(false);
        this.tooltipBg = s.add.graphics();

        this.slotBonusContainer = s.add.container(0, 50).setVisible(false);
        this.slotBonusBg = s.add.graphics();
        this.slotBonusText = s.add.text(12, 14, '', {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);
        this.slotBonusContainer.add([this.slotBonusBg, this.slotBonusText]);
        this._wasSlotBonusActive = false;
        this._lastBonusBucket = -1;

        this.plinkoContainer = s.add.container(0, 50).setVisible(false);
        this.plinkoBg = s.add.graphics();
        this.plinkoText = s.add.text(12, 14, '', {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);
        this.plinkoContainer.add([this.plinkoBg, this.plinkoText]);
        this._wasPlinkoActive = false;
        this._lastPlinkoBucket = -1;

        this.vipContainer = s.add.container(0, 50).setVisible(false);
        this.vipBg = s.add.graphics();
        this.vipText = s.add.text(12, 14, '', {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);
        this.vipContainer.add([this.vipBg, this.vipText]);
        this._lastVipLevel = -1;

        const labelStyle = {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            resolution: this._textResolution
        };
        const valueStyle = {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        };

        this.rateLabels = [
            s.add.text(12, 16, t('perSec'), labelStyle).setOrigin(0, 0.5),
            s.add.text(12, 37, t('perMin'), labelStyle).setOrigin(0, 0.5),
            s.add.text(12, 58, t('perHour'), labelStyle).setOrigin(0, 0.5)
        ];

        this.rateSecText = s.add.text(this._tooltipW - 12, 16, '0', valueStyle).setOrigin(1, 0.5);
        this.rateMinText = s.add.text(this._tooltipW - 12, 37, '0', valueStyle).setOrigin(1, 0.5);
        this.rateHourText = s.add.text(this._tooltipW - 12, 58, '0', valueStyle).setOrigin(1, 0.5);

        this.tooltipContainer.add([
            this.tooltipBg,
            ...this.rateLabels,
            this.rateSecText,
            this.rateMinText,
            this.rateHourText
        ]);

        const isTouch = () => isTouchDeviceType(cgSDK.getDeviceType());

        this.hitZone.on('pointerover', () => {
            if (!isTouch()) this.setTooltipVisible(true);
        });
        this.hitZone.on('pointerout', () => {
            if (!isTouch()) this.setTooltipVisible(false);
        });
        this.hitZone.on('pointerdown', () => {
            this.setTooltipVisible(!this._tooltipVisible);
        });

        this._onGameOut = () => this.setTooltipVisible(false);
        s.input.on('gameout', this._onGameOut);

        this.container.add([
            this.bg,
            this.borderFlash,
            this.coinContainer,
            this.valueText,
            this.hitZone,
            this.tooltipContainer,
            this.vipContainer,
            this.plinkoContainer,
            this.slotBonusContainer
        ]);

        this.refreshRates();
        this.updateVipBadge(true);
        this.updatePlinkoBadge(true);
        this.updateSlotBonusBadge(true);
    }

    getIconScreenPos() {
        if (!this.container) return { x: 41, y: 38 };
        return {
            x: this.container.x + 23 * this.baseScale,
            y: this.container.y + 22 * this.baseScale
        };
    }

    setTooltipVisible(visible) {
        const next = Boolean(visible);
        this._tooltipVisible = next;
        if (!this.tooltipContainer) return;
        if (next) this.refreshRates();
        this.tooltipContainer.setVisible(next);
    }

    refreshRates() {
        if (!this.rateSecText?.active || !this.tooltipBg?.active) return;

        const perSec = this.progress.getTotalGoldPerSecond ? this.progress.getTotalGoldPerSecond() : 0;
        const perMin = perSec * 60;
        const perHour = perSec * 3600;

        this.rateSecText.setText(formatRate(perSec));
        this.rateMinText.setText(formatRate(perMin));
        this.rateHourText.setText(formatRate(perHour));

        const maxValW = Math.max(
            this.rateSecText.width,
            this.rateMinText.width,
            this.rateHourText.width
        );
        const w = Math.max(156, Math.ceil(84 + maxValW));
        const h = this._tooltipH;
        this._tooltipW = w;

        this.rateSecText.setX(w - 12);
        this.rateMinText.setX(w - 12);
        this.rateHourText.setX(w - 12);

        this.tooltipBg.clear();
        this.tooltipBg.fillStyle(0x0a101d, 0.94).fillRoundedRect(0, 0, w, h, 10);
        this.tooltipBg.lineStyle(1.5, 0xfbbf24, 0.78).strokeRoundedRect(0, 0, w, h, 10);
    }

    setDisplayedGold(value) {
        if (!this.valueText?.active || !this.bg?.active) return;
        const formatted = formatGold(value);
        if (this.valueText.text !== formatted) {
            this.valueText.setText(formatted);
        }

        const pillW = Math.max(92, Math.ceil(56 + this.valueText.width));
        if (pillW === this._lastPillW) return;

        this._lastPillW = pillW;
        this.bg.clear();
        this.bg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, pillW, 44, 12);
        this.bg.lineStyle(2, 0xfbbf24, 0.9).strokeRoundedRect(0, 0, pillW, 44, 12);

        if (this.borderFlash?.active) {
            this.borderFlash.clear();
            this.borderFlash.lineStyle(2, 0xfef08a, 1).strokeRoundedRect(0, 0, pillW, 44, 12);
        }

        if (this.hitZone?.active) {
            this.hitZone.setPosition(Math.round(pillW * 0.5), 22);
            this.hitZone.setSize(pillW, 44);
            if (this.hitZone.input?.hitArea) {
                this.hitZone.input.hitArea.setSize(pillW, 44);
            }
        }
    }

    setValueTextColor(color) {
        if (this.valueText?.active) {
            this.valueText.setColor(color);
        }
    }

    consumeGoldDelta(currentGold) {
        const prev = this._lastObservedGold;
        this._lastObservedGold = currentGold;
        return currentGold > prev ? currentGold - prev : 0;
    }

    resetPendingMiniGain(currentGold) {
        this._lastObservedGold = currentGold;
        this._pendingMiniGain = 0;
        if (this._miniFxTimer) {
            this._miniFxTimer.remove(false);
            this._miniFxTimer = null;
        }
    }

    syncLastObservedGold(gold) {
        this._lastObservedGold = gold;
    }

    playMiniPulse() {
        const s = this.scene;

        if (this.coinContainer?.active) {
            s.tweens.killTweensOf(this.coinContainer);
            this.coinContainer.setScale(1);
            s.tweens.add({
                targets: this.coinContainer,
                scaleX: 1.09,
                scaleY: 1.09,
                duration: 70,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    if (this.coinContainer?.active) this.coinContainer.setScale(1);
                }
            });
        }

        if (this.valueText?.active) {
            s.tweens.killTweensOf(this.valueText);
            this.valueText.setScale(1);
            this.valueText.setColor('#fffef0');
            s.tweens.add({
                targets: this.valueText,
                scaleX: 1.035,
                scaleY: 1.035,
                duration: 65,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    if (this.valueText?.active) {
                        this.valueText.setScale(1);
                        this.valueText.setColor('#fef08a');
                    }
                }
            });
        }

        if (this.borderFlash?.active) {
            s.tweens.killTweensOf(this.borderFlash);
            this.borderFlash.setAlpha(0.55);
            s.tweens.add({
                targets: this.borderFlash,
                alpha: 0,
                duration: 240,
                ease: 'Cubic.easeOut'
            });
        }
    }

    queueMiniGain(delta) {
        if (!Number.isFinite(delta) || delta <= 0) return;
        if (!this.container?.active || !this.container.visible) return;

        this._pendingMiniGain += delta;
        const now = this.scene.time.now;
        const elapsed = now - this._lastMiniFxAt;

        if (elapsed >= MINI_FX_COOLDOWN_MS) {
            this._playMiniGainFx();
        } else if (!this._miniFxTimer) {
            this._miniFxTimer = this.scene.time.delayedCall(MINI_FX_COOLDOWN_MS - elapsed, () => {
                this._miniFxTimer = null;
                if (this._pendingMiniGain > 0) this._playMiniGainFx();
            });
        }
    }

    _playMiniGainFx() {
        const amount = this._pendingMiniGain;
        this._pendingMiniGain = 0;
        if (amount <= 0 || !this.container?.active || !this.container.visible) return;

        this._lastMiniFxAt = this.scene.time.now;
        this.playMiniPulse();

        const s = this.scene;
        if (this._activeMiniGainTexts.size >= 2) {
            const oldest = this._activeMiniGainTexts.values().next().value;
            if (oldest) {
                s.tweens.killTweensOf(oldest);
                this._activeMiniGainTexts.delete(oldest);
                if (oldest.active) oldest.destroy();
            }
        }

        const startX = Math.round((this._lastPillW || 92) + 8);
        const startY = 22;
        const gainText = s.add.text(startX, startY, `+${formatGold(amount)}`, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde68a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5).setAlpha(0.88);

        this.container.add(gainText);
        this._activeMiniGainTexts.add(gainText);

        s.tweens.add({
            targets: gainText,
            y: startY - 12,
            alpha: 0,
            duration: 520,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this._activeMiniGainTexts.delete(gainText);
                if (gainText.active) gainText.destroy();
            }
        });
    }

    resetFxVisuals(currentGold) {
        this.resetPendingMiniGain(currentGold);

        this._activeMiniGainTexts.forEach((txt) => {
            this.scene.tweens.killTweensOf(txt);
            if (txt?.active) txt.destroy();
        });
        this._activeMiniGainTexts.clear();

        if (this.container?.active) {
            this.scene.tweens.killTweensOf(this.container);
            this.container.setScale(this.baseScale);
        }
        if (this.coinContainer?.active) {
            this.scene.tweens.killTweensOf(this.coinContainer);
            this.coinContainer.setScale(1);
        }
        if (this.borderFlash?.active) {
            this.scene.tweens.killTweensOf(this.borderFlash);
            this.borderFlash.setAlpha(0);
        }
        if (this.valueText?.active) {
            this.scene.tweens.killTweensOf(this.valueText);
            this.valueText.setScale(1);
            this.valueText.setColor('#fef08a');
        }
        this.setDisplayedGold(currentGold);
    }

    syncVisibility(visible) {
        if (!this.container) return;
        this.container.setVisible(visible);
        if (!visible && this._tooltipVisible) {
            this.setTooltipVisible(false);
        }
    }

    onResize(safeInsets) {
        if (this.container) {
            this.container.setPosition(18 + safeInsets.left, 16 + safeInsets.top).setScale(this.baseScale);
        }
    }

    refreshTextResolution(nextRes, displayedGold) {
        this._textResolution = nextRes;
        [
            this.valueText,
            ...this.rateLabels,
            this.rateSecText,
            this.rateMinText,
            this.rateHourText,
            this.slotBonusText,
            this.plinkoText,
            this.vipText
        ].forEach((t) => applyTextResolution(t, nextRes));

        this._lastPillW = 0;
        this.setDisplayedGold(displayedGold);
        this.refreshRates();
        this.updateVipBadge(true);
        this.updatePlinkoBadge(true);
        this.updateSlotBonusBadge(true);
    }

    _syncBonusBadgeLayout() {
        const vipVisible = Boolean(this.vipContainer?.visible);
        const plinkoVisible = Boolean(this.plinkoContainer?.visible);
        const slotVisible = Boolean(this.slotBonusContainer?.visible);
        let nextY = 50;
        if (vipVisible) {
            this.vipContainer.setPosition(0, nextY);
            nextY += 32;
        }
        if (plinkoVisible) {
            this.plinkoContainer.setPosition(0, nextY);
            nextY += 32;
        }
        if (slotVisible) {
            this.slotBonusContainer.setPosition(0, nextY);
            nextY += 32;
        }
        if (this.tooltipContainer) {
            this.tooltipContainer.setY(nextY + 2);
        }
    }

    updateVipBadge(force = false) {
        if (!this.vipContainer?.active) return;
        const vipLv = this.progress.vipLevel || 0;
        if (!force && vipLv === this._lastVipLevel) return;
        this._lastVipLevel = vipLv;

        if (vipLv <= 0) {
            this.vipContainer.setVisible(false);
            this._syncBonusBadgeLayout();
            return;
        }

        const mult = this.progress.getVipGoldMultiplier?.() || 1;
        this.vipText.setText(`★ VIP ${vipLv}  ×${mult}`);
        this.vipText.setColor('#fef08a');
        const badgeW = Math.ceil(this.vipText.width + 24);
        const badgeH = 28;

        this.vipBg.clear();
        this.vipBg.fillStyle(0x21091f, 0.94).fillRoundedRect(0, 0, badgeW, badgeH, 10);
        this.vipBg.lineStyle(1.5, 0xfbbf24, 0.95).strokeRoundedRect(0, 0, badgeW, badgeH, 10);

        this.vipContainer.setVisible(true);
        this._syncBonusBadgeLayout();
    }

    updateSlotBonusBadge(force = false) {
        if (!this.slotBonusContainer?.active) return;
        const now = Date.now();
        const bucket = Math.floor(now / 1000);
        if (!force && bucket === this._lastBonusBucket) return;
        this._lastBonusBucket = bucket;

        const remMs = this.progress.getSlotBonusRemainingMs?.(now) || 0;
        const isActive = this.progress.isSlotBonusActive?.(now) && remMs > 0;

        if (!isActive) {
            this.slotBonusContainer.setVisible(false);
            this._syncBonusBadgeLayout();
            if (this._wasSlotBonusActive) {
                this._wasSlotBonusActive = false;
                this.scene.refreshAllUI?.();
            }
            return;
        }

        this._wasSlotBonusActive = true;
        const totalSec = Math.max(0, Math.ceil(remMs / 1000));
        const m = Math.floor(totalSec / 60);
        const sec = totalSec % 60;
        const timerStr = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
        const bonusPct = Math.round(this.progress.slotBonusAdd * 100);

        this.slotBonusText.setText(t('slotHudBadge', { pct: bonusPct, time: timerStr }));
        const badgeW = Math.ceil(this.slotBonusText.width + 24);
        const badgeH = 28;

        this.slotBonusBg.clear();
        this.slotBonusBg.fillStyle(0x091612, 0.92).fillRoundedRect(0, 0, badgeW, badgeH, 10);
        this.slotBonusBg.lineStyle(1.5, 0x34d399, 0.95).strokeRoundedRect(0, 0, badgeW, badgeH, 10);

        this.slotBonusContainer.setVisible(true);
        this._syncBonusBadgeLayout();
    }

    updatePlinkoBadge(force = false) {
        if (!this.plinkoContainer?.active) return;
        const now = Date.now();
        const bucket = Math.floor(now / 1000);
        if (!force && bucket === this._lastPlinkoBucket) return;
        this._lastPlinkoBucket = bucket;

        const remMs = this.progress.getPlinkoRemainingMs?.(now) || 0;
        const isActive = this.progress.isPlinkoActive?.(now) && remMs > 0;

        if (!isActive) {
            this.plinkoContainer.setVisible(false);
            this._syncBonusBadgeLayout();
            if (this._wasPlinkoActive) {
                this._wasPlinkoActive = false;
                this.scene.refreshAllUI?.();
            }
            return;
        }

        this._wasPlinkoActive = true;
        const totalSec = Math.max(0, Math.ceil(remMs / 1000));
        const m = Math.floor(totalSec / 60);
        const sec = totalSec % 60;
        const timerStr = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
        const mult = this.progress.getPlinkoMultiplier(now);

        this.plinkoText.setText(t('plinkoHudBadge', { mult, time: timerStr }));
        this.plinkoText.setColor('#7dd3fc');
        const badgeW = Math.ceil(this.plinkoText.width + 24);
        const badgeH = 28;

        this.plinkoBg.clear();
        this.plinkoBg.fillStyle(0x071526, 0.92).fillRoundedRect(0, 0, badgeW, badgeH, 10);
        this.plinkoBg.lineStyle(1.5, 0x38bdf8, 0.95).strokeRoundedRect(0, 0, badgeW, badgeH, 10);

        this.plinkoContainer.setVisible(true);
        this._syncBonusBadgeLayout();
    }

    destroy() {
        this.resetPendingMiniGain(this.progress.gold);
        this._activeMiniGainTexts.forEach((txt) => {
            this.scene.tweens.killTweensOf(txt);
            if (txt?.active) txt.destroy();
        });
        this._activeMiniGainTexts.clear();

        if (this._onGameOut) {
            this.scene.input.off('gameout', this._onGameOut);
            this._onGameOut = null;
        }
        if (this.container) {
            this.scene.tweens.killTweensOf(this.container);
            if (this.coinContainer) this.scene.tweens.killTweensOf(this.coinContainer);
            if (this.borderFlash) this.scene.tweens.killTweensOf(this.borderFlash);
            if (this.valueText) this.scene.tweens.killTweensOf(this.valueText);
            this.container.destroy();
            this.container = null;
        }
    }
}