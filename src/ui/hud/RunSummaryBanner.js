import {
    UI_FONT,
    MONO_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    formatGold,
    formatRunTime
} from '../uiTheme.js';

export class RunSummaryBanner {
    constructor(scene, textResolution, safeInsets = { top: 0 }) {
        this.scene = scene;
        this._textResolution = textResolution;
        this._safeInsets = safeInsets;
        this._container = null;
        this._hideTimer = null;
        this._texts = [];
    }

    show({
        finalTimeMs = null,
        prevBestMs = null,
        earnedGold = 0,
        firstClearBonus = 0,
        isFirstClear = false,
        isNewRecord = false,
        slotMultiplier = 1
    }) {
        this.clear();
        const s = this.scene;
        const cx = Math.round(s.scale.width * 0.5);
        const cy = 66 + (this._safeInsets?.top || 0);

        const container = s.add.container(cx, cy).setScrollFactor(0).setDepth(65);
        this._container = container;

        let borderColor = 0xf59e0b;
        let headerLabel = 'RUN COMPLETE';
        let headerColor = '#fde68a';
        if (isFirstClear) {
            borderColor = 0xfbbf24;
            headerLabel = '★ FIRST CLEAR! ★';
            headerColor = '#fef08a';
        } else if (isNewRecord) {
            borderColor = 0x34d399;
            headerLabel = '★ NEW RECORD! ★';
            headerColor = '#34d399';
        }

        const headerText = s.add.text(0, -24, headerLabel, {
            fontFamily: UI_FONT,
            fontSize: isFirstClear || isNewRecord ? '15px' : '12px',
            fontStyle: 'bold',
            color: headerColor,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        // Time line (+ delta if new record and had previous best)
        let timeStr = formatRunTime(finalTimeMs);
        if (isNewRecord && prevBestMs !== null && Number.isFinite(prevBestMs) && prevBestMs > finalTimeMs) {
            const diffSec = ((prevBestMs - finalTimeMs) / 1000).toFixed(2);
            timeStr += `  (-${diffSec} s)`;
        }
        const timeText = s.add.text(0, 0, timeStr, {
            fontFamily: MONO_FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: isNewRecord ? '#6ee7b7' : '#f8fafc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        // Gold line
        const totalGold = earnedGold + firstClearBonus;
        let goldStr = `+${formatGold(totalGold)} GOLD`;
        if (isFirstClear && firstClearBonus > 0) {
            goldStr = `+${formatGold(earnedGold)}  (+${formatGold(firstClearBonus)} BONUS)`;
        }
        if (slotMultiplier > 1) {
            const pct = Math.round((slotMultiplier - 1) * 100);
            goldStr += `  •  +${pct}%`;
        }
        const goldText = s.add.text(0, 24, goldStr, {
            fontFamily: UI_FONT,
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this._texts = [headerText, timeText, goldText];

        const contentW = Math.max(headerText.width, timeText.width, goldText.width);
        const cardW = Math.max(220, Math.ceil(contentW + 44));
        const cardH = 82;

        const bg = s.add.graphics();
        bg.fillStyle(0x040711, 0.72).fillRoundedRect(-cardW * 0.5 + 2, -cardH * 0.5 + 4, cardW, cardH, 14);
        bg.fillStyle(0x0a101d, 0.94).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);
        bg.lineStyle(2, borderColor, 0.95).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);

        container.add([bg, headerText, timeText, goldText]);
        container.setScale(0.7);
        container.setAlpha(0);

        s.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 210,
            ease: 'Back.easeOut'
        });

        const holdMs = (isFirstClear || isNewRecord) ? 4000 : 3000;
        this._hideTimer = s.time.delayedCall(holdMs, () => {
            this._hideTimer = null;
            if (!container.active) return;
            s.tweens.add({
                targets: container,
                y: cy - 16,
                alpha: 0,
                duration: 320,
                ease: 'Cubic.easeIn',
                onComplete: () => {
                    if (this._container === container) {
                        this._container = null;
                        this._texts = [];
                    }
                    if (container.active) container.destroy();
                }
            });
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
        this._texts.forEach((t) => applyTextResolution(t, nextRes));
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
