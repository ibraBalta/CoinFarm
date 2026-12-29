import { t } from '../../config/i18n.js';
import { drawVectorStar } from '../RecordScreen.js';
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
        starsInfo = null,
        isNewStar = false,
        slotMultiplier = 1,
        plinkoMultiplier = 1
    }) {
        this.clear();
        const s = this.scene;
        const cx = Math.round(s.scale.width * 0.5);
        const cy = 68 + (this._safeInsets?.top || 0);

        const container = s.add.container(cx, cy).setScrollFactor(0).setDepth(65);
        this._container = container;

        let borderColor = 0xf59e0b;
        let headerLabel = t('runComplete');
        let headerColor = '#fde68a';
        if (isFirstClear) {
            borderColor = 0xfbbf24;
            headerLabel = t('firstClear');
            headerColor = '#fef08a';
        } else if (isNewStar && starsInfo?.stars > 0) {
            borderColor = 0xfbbf24;
            headerLabel = starsInfo.stars === 1
                ? t('starsNewOne')
                : t('starsNewMany', { n: starsInfo.stars });
            headerColor = '#fef08a';
        } else if (isNewRecord) {
            borderColor = 0x34d399;
            headerLabel = t('newRecord');
            headerColor = '#34d399';
        } else if (plinkoMultiplier >= 250) {
            borderColor = 0x38bdf8;
            headerLabel = t('rushJackpot', { mult: plinkoMultiplier });
            headerColor = '#7dd3fc';
        } else if (plinkoMultiplier >= 100) {
            borderColor = 0x38bdf8;
            headerLabel = t('rushBig', { mult: plinkoMultiplier });
            headerColor = '#7dd3fc';
        } else if (plinkoMultiplier > 1) {
            borderColor = 0x38bdf8;
            headerLabel = t('rushActive', { mult: plinkoMultiplier });
            headerColor = '#7dd3fc';
        }

        const headerText = s.add.text(0, -24, headerLabel, {
            fontFamily: UI_FONT,
            fontSize: (isFirstClear || isNewRecord || isNewStar) ? '15px' : '12px',
            fontStyle: 'bold',
            color: headerColor,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        // Time line (+ delta if new record and had previous best, + 3 vector stars)
        let timeStr = formatRunTime(finalTimeMs);
        if (isNewRecord && prevBestMs !== null && Number.isFinite(prevBestMs) && prevBestMs > finalTimeMs) {
            const diffSec = ((prevBestMs - finalTimeMs) / 1000).toFixed(2);
            timeStr += `  (-${diffSec} s)`;
        }
        const timeText = s.add.text(0, 0, timeStr, {
            fontFamily: MONO_FONT,
            fontSize: '17px',
            fontStyle: 'bold',
            color: isNewRecord ? '#6ee7b7' : '#f8fafc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const starsGraphics = s.add.graphics();
        let timeRowWidth = timeText.width;
        if (starsInfo) {
            const starsBlockW = 46;
            const gap = 10;
            timeRowWidth = timeText.width + gap + starsBlockW;
            timeText.setX(Math.round(-(gap + starsBlockW) * 0.5));
            const firstStarX = Math.round(timeText.x + timeText.width * 0.5 + gap + 7);
            for (let i = 0; i < 3; i++) {
                drawVectorStar(starsGraphics, firstStarX + i * 16, 0, 5.8, i < starsInfo.stars);
            }
        }

        // Gold line
        const totalGold = earnedGold + firstClearBonus;
        let goldStr = t('goldEarned', { gold: formatGold(totalGold) });
        if (isFirstClear && firstClearBonus > 0) {
            goldStr = `+${formatGold(earnedGold)}  ${t('bonusEarned', { bonus: formatGold(firstClearBonus) })}`;
        }
        if (slotMultiplier > 1) {
            const pct = Math.round((slotMultiplier - 1) * 100);
            goldStr += `  •  +${pct}%`;
        }
        if (plinkoMultiplier > 1) {
            goldStr += `  •  ×${plinkoMultiplier}`;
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

        const contentW = Math.max(headerText.width, timeRowWidth, goldText.width);
        const cardW = Math.max(220, Math.ceil(contentW + 44));
        const cardH = 82;

        const bg = s.add.graphics();
        bg.fillStyle(0x040711, 0.72).fillRoundedRect(-cardW * 0.5 + 2, -cardH * 0.5 + 4, cardW, cardH, 14);
        bg.fillStyle(0x0a101d, 0.94).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);
        bg.lineStyle(2, borderColor, 0.95).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 14);

        container.add([bg, headerText, timeText, starsGraphics, goldText]);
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
