import { cgSDK } from '../../sdk/crazygames.js';
import { soundFX } from '../../audio/SoundFX.js';
import { t } from '../../config/i18n.js';
import {
    UI_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    formatGold
} from '../uiTheme.js';

function formatAwayDuration(seconds) {
    const mins = Math.max(1, Math.round(seconds / 60));
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export class OfflineEarningsBanner {
    constructor(scene, textResolution, safeInsets = { top: 0 }) {
        this.scene = scene;
        this._textResolution = textResolution;
        this._safeInsets = safeInsets;
        this._container = null;
        this._hideTimer = null;
        this._texts = [];
    }

    show({ gold = 0, awaySeconds = 0 } = {}) {
        if (!Number.isFinite(gold) || gold < 1) return;
        this.clear();

        const s = this.scene;
        const canDoubleWithAd = cgSDK.canOfferRewardedAd();
        const cx = Math.round(s.scale.width * 0.5);
        const cy = 74 + (this._safeInsets?.top || 0);

        const container = s.add.container(cx, cy).setScrollFactor(0).setDepth(66);
        this._container = container;

        const headerText = s.add.text(0, canDoubleWithAd ? -36 : -24, t('welcomeBack'), {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const subText = s.add.text(0, canDoubleWithAd ? -14 : -2, t('offlineSub', { time: formatAwayDuration(awaySeconds) }), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const goldText = s.add.text(0, canDoubleWithAd ? 10 : 22, t('goldEarned', { gold: formatGold(gold) }), {
            fontFamily: UI_FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this._texts = [headerText, subText, goldText];

        const contentW = Math.max(headerText.width, subText.width, goldText.width);
        const cardW = Math.max(256, Math.ceil(contentW + 48));
        const cardH = canDoubleWithAd ? 114 : 84;

        const bg = s.add.graphics();
        bg.fillStyle(0x040711, 0.76).fillRoundedRect(-cardW * 0.5 + 2, -cardH * 0.5 + 4, cardW, cardH, 14);
        bg.fillStyle(0x0a101d, 0.95).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);
        bg.lineStyle(2, 0xfbbf24, 0.95).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);

        const children = [bg, headerText, subText, goldText];

        if (canDoubleWithAd) {
            const btnW = 136;
            const btnH = 26;
            const btnY = 38;
            const btnBg = s.add.graphics();
            btnBg.fillStyle(0x065f46, 0.95).fillRoundedRect(-btnW * 0.5, btnY - btnH * 0.5, btnW, btnH, 8);
            btnBg.lineStyle(1.5, 0x34d399, 0.95).strokeRoundedRect(-btnW * 0.5, btnY - btnH * 0.5, btnW, btnH, 8);

            const btnTxt = s.add.text(0, btnY, t('claimDouble'), {
                fontFamily: UI_FONT,
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ecfdf5',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);
            this._texts.push(btnTxt);

            const hit = s.add.zone(0, btnY, btnW, btnH)
                .setScrollFactor(0)
                .setInteractive({ useHandCursor: true });

            let claimed = false;
            hit.on('pointerdown', () => {
                if (claimed) return;
                claimed = true;
                soundFX.playUiClick(true);
                cgSDK.requestAd('rewarded', {
                    onFinish: () => {
                        s.addGold?.(gold, true, true);
                        soundFX.playNewRecord();
                        this.dismiss();
                    },
                    onError: () => {
                        this.dismiss();
                    }
                });
            });

            children.push(btnBg, btnTxt, hit);
        }

        container.add(children);
        container.setScale(0.75);
        container.setAlpha(0);

        s.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 230,
            ease: 'Back.easeOut'
        });

        const holdMs = canDoubleWithAd ? 7200 : 4800;
        this._hideTimer = s.time.delayedCall(holdMs, () => {
            this._hideTimer = null;
            this.dismiss();
        });
    }

    dismiss() {
        const container = this._container;
        if (!container || !container.active) {
            this.clear();
            return;
        }
        if (this._hideTimer) {
            this._hideTimer.remove(false);
            this._hideTimer = null;
        }
        this.scene.tweens.add({
            targets: container,
            y: container.y - 18,
            alpha: 0,
            duration: 300,
            ease: 'Cubic.easeIn',
            onComplete: () => {
                if (this._container === container) {
                    this._container = null;
                    this._texts = [];
                }
                if (container.active) container.destroy();
            }
        });
    }

    onResize(width, safeInsets) {
        this._safeInsets = safeInsets;
        if (this._container?.active) {
            this._container.setX(Math.round(width * 0.5));
        }
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        this._texts.forEach((txt) => applyTextResolution(txt, nextRes));
    }

    clear() {
        if (this._hideTimer) {
            this._hideTimer.remove(false);
            this._hideTimer = null;
        }
        if (this._container) {
            this.scene.tweens?.killTweensOf(this._container);
            if (this._container.active) this._container.destroy();
            this._container = null;
        }
        this._texts = [];
    }

    destroy() {
        this.clear();
    }
}
