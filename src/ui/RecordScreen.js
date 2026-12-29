import { t } from '../config/i18n.js';
import { evaluateStarsForTime } from '../managers/ProgressManager.js';
import {
    UI_FONT,
    MONO_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    getTextResolution,
    applyTextResolution,
    fitTextToWidth,
    formatRunTime,
    formatGold
} from './uiTheme.js';

export function drawVectorStar(g, cx, cy, outerR, filled = true) {
    const innerR = outerR * 0.44;
    const writeStarPath = (ox, oy) => {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
            const px = ox + Math.cos(a) * r;
            const py = oy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
    };

    if (filled) {
        g.fillStyle(0x78350f, 0.72);
        writeStarPath(cx, cy + 1);
        g.fillPath();

        g.fillStyle(0xfbbf24, 1);
        writeStarPath(cx, cy);
        g.fillPath();

        g.lineStyle(Math.max(1, outerR * 0.17), 0xfef08a, 0.96);
        writeStarPath(cx, cy);
        g.strokePath();

        g.fillStyle(0xffffff, 0.78).fillCircle(cx - outerR * 0.2, cy - outerR * 0.22, Math.max(0.7, outerR * 0.16));
    } else {
        g.fillStyle(0x0f172a, 0.88);
        writeStarPath(cx, cy);
        g.fillPath();

        g.lineStyle(Math.max(1, outerR * 0.16), 0x475569, 0.88);
        writeStarPath(cx, cy);
        g.strokePath();
    }
}

// Ré-exports rétrocompatibles pour ne pas casser les imports existants
export {
    UI_FONT,
    MONO_FONT,
    getTextResolution,
    applyTextResolution,
    fitTextToWidth,
    formatRunTime,
    formatGold
};

export class RecordScreen {
    constructor(scene, x, floorY, levelId = 1) {
        this.scene = scene;
        this.x = Math.round(x);
        this.floorY = Math.round(floorY);
        this.levelId = levelId;
        this.textResolution = getTextResolution(scene);
        this._lastBestTimeMs = undefined;
        this._lastCloneGain = undefined;
        this._lastPlayerGain = undefined;
        this._recordBaseScale = 1;

        this.root = scene.add.container(this.x, this.floorY);
        this.root.setDepth(3);

        const bg = scene.add.graphics();
        this.root.add(bg);

        // Poteaux de support
        bg.fillStyle(0x1e293b, 1);
        bg.fillRect(-68, -68, 12, 68);
        bg.fillRect(56, -68, 12, 68);
        bg.fillStyle(0x475569, 1);
        bg.fillRect(-66, -68, 4, 68);
        bg.fillRect(58, -68, 4, 68);

        bg.fillStyle(0x0f172a, 1);
        bg.fillRoundedRect(-78, -10, 32, 10, 3);
        bg.fillRoundedRect(46, -10, 32, 10, 3);

        const screenW = 248;
        const screenH = 188;
        const screenY = -154;
        this.screenW = screenW;

        // Halo doré
        bg.fillStyle(0xfbbf24, 0.09);
        bg.fillRoundedRect(-screenW * 0.5 - 10, screenY - screenH * 0.5 - 10, screenW + 20, screenH + 20, 18);

        // Ombre portée
        bg.fillStyle(0x020617, 0.48);
        bg.fillRoundedRect(-screenW * 0.5 + 4, screenY - screenH * 0.5 + 6, screenW, screenH, 13);

        // Châssis principal
        bg.fillStyle(0x0f172a, 1);
        bg.fillRoundedRect(-screenW * 0.5, screenY - screenH * 0.5, screenW, screenH, 13);
        bg.lineStyle(3, 0xfbbf24, 0.92);
        bg.strokeRoundedRect(-screenW * 0.5, screenY - screenH * 0.5, screenW, screenH, 13);

        // Écran intérieur sombre
        bg.fillStyle(0x060b16, 1);
        bg.fillRoundedRect(-screenW * 0.5 + 8, screenY - screenH * 0.5 + 25, screenW - 16, screenH - 33, 8);
        bg.lineStyle(1.2, 0x334155, 0.9);
        bg.strokeRoundedRect(-screenW * 0.5 + 8, screenY - screenH * 0.5 + 25, screenW - 16, screenH - 33, 8);

        // Scanlines très discrètes pour préserver la lisibilité du texte
        bg.lineStyle(1, 0x38bdf8, 0.035);
        for (let ly = screenY - screenH * 0.5 + 31; ly < screenY + screenH * 0.5 - 12; ly += 6) {
            bg.beginPath();
            bg.moveTo(-screenW * 0.5 + 12, ly);
            bg.lineTo(screenW * 0.5 - 12, ly);
            bg.strokePath();
        }

        // Encart dédié aux gains
        const gainsBoxTop = screenY + 26;
        const gainsBoxH = 56;
        bg.fillStyle(0x0b1222, 0.96);
        bg.fillRoundedRect(-screenW * 0.5 + 13, gainsBoxTop, screenW - 26, gainsBoxH, 7);
        bg.lineStyle(1, 0x1e293b, 1);
        bg.strokeRoundedRect(-screenW * 0.5 + 13, gainsBoxTop, screenW - 26, gainsBoxH, 7);

        bg.lineStyle(1, 0x1e293b, 0.85);
        bg.beginPath();
        bg.moveTo(-screenW * 0.5 + 20, gainsBoxTop + gainsBoxH * 0.5);
        bg.lineTo(screenW * 0.5 - 20, gainsBoxTop + gainsBoxH * 0.5);
        bg.strokePath();

        this.headerText = scene.add.text(0, screenY - screenH * 0.5 + 13, t('levelRecord', { id: levelId }), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);
        if (typeof this.headerText.setLetterSpacing === 'function') {
            this.headerText.setLetterSpacing(0.6);
        }
        fitTextToWidth(this.headerText, screenW - 22, 12, 10);

        this.recordLabel = scene.add.text(0, screenY - 59, t('bestTime'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);
        if (typeof this.recordLabel.setLetterSpacing === 'function') {
            this.recordLabel.setLetterSpacing(1.2);
        }

        this.medalIcon = scene.add.graphics();

        this.recordValue = scene.add.text(0, screenY - 36, '--.-- s', {
            fontFamily: MONO_FONT,
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.medalTargetText = scene.add.text(0, screenY + 10, '', {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.gainText = scene.add.text(0, gainsBoxTop + 14, '', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#67e8f9',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.playerGainText = scene.add.text(0, gainsBoxTop + 42, '', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.root.add([
            this.headerText,
            this.recordLabel,
            this.medalIcon,
            this.recordValue,
            this.medalTargetText,
            this.gainText,
            this.playerGainText
        ]);

        this.screenY = screenY;
        this.updateData(null, 0.1, 1);
    }

    refreshTextResolution() {
        const nextRes = getTextResolution(this.scene);
        if (nextRes === this.textResolution) return;
        this.textResolution = nextRes;

        [
            this.headerText,
            this.recordLabel,
            this.recordValue,
            this.medalTargetText,
            this.gainText,
            this.playerGainText
        ].forEach((txt) => applyTextResolution(txt, nextRes));

        fitTextToWidth(this.headerText, this.screenW - 22, 12, 10);

        const prevBest = this._lastBestTimeMs;
        const prevClone = this._lastCloneGain;
        const prevPlayer = this._lastPlayerGain;
        this._lastBestTimeMs = undefined;
        this._lastCloneGain = undefined;
        this._lastPlayerGain = undefined;
        this.updateData(prevBest ?? null, prevClone ?? 0.1, prevPlayer ?? 1);
    }

    updateData(bestTimeMs, cloneGoldPerRun, playerGoldPerRun = 1) {
        const maxInnerW = this.screenW - 34;

        if (bestTimeMs !== this._lastBestTimeMs) {
            this._lastBestTimeMs = bestTimeMs;
            this.recordValue.setText(formatRunTime(bestTimeMs));
            this.recordValue.setColor(bestTimeMs !== null ? '#fef08a' : '#64748b');
            this._recordBaseScale = fitTextToWidth(this.recordValue, maxInnerW, 26, 16);
            this._updateStarsDisplay(bestTimeMs, maxInnerW);
        }

        if (cloneGoldPerRun !== this._lastCloneGain) {
            this._lastCloneGain = cloneGoldPerRun;
            this.gainText.setText(t('cloneGain', { val: formatGold(cloneGoldPerRun) }));
            fitTextToWidth(this.gainText, maxInnerW, 12, 10);
        }

        if (playerGoldPerRun !== this._lastPlayerGain) {
            this._lastPlayerGain = playerGoldPerRun;
            this.playerGainText.setText(t('yourGain', { val: formatGold(playerGoldPerRun) }));
            fitTextToWidth(this.playerGainText, maxInnerW, 12, 10);
        }
    }

    _updateStarsDisplay(bestTimeMs, maxInnerW) {
        const g = this.medalIcon;
        g.clear();
        this.recordValue.setX(0);

        const info = evaluateStarsForTime(this.levelId, bestTimeMs);
        if (!info) {
            this.medalTargetText.setText('');
            return;
        }

        const starY = this.screenY - 10;
        const spacing = 20;
        for (let i = 0; i < 3; i++) {
            const sx = (i - 1) * spacing;
            drawVectorStar(g, sx, starY, 6.8, i < info.stars);
        }

        if (info.stars >= 3) {
            this.medalTargetText.setText(t('allStarsBeaten'));
            this.medalTargetText.setColor('#fef08a');
        } else if (info.nextStars && info.nextTargetMs) {
            this.medalTargetText.setText(
                t('nextStarTarget', { n: info.nextStars, time: formatRunTime(info.nextTargetMs) })
            );
            this.medalTargetText.setColor(info.stars > 0 ? '#fde68a' : '#94a3b8');
        } else {
            this.medalTargetText.setText('');
        }
        fitTextToWidth(this.medalTargetText, maxInnerW, 10, 8);
    }

    flashNewRecord() {
        const baseScale = this._recordBaseScale || 1;
        this.scene.tweens.killTweensOf(this.recordValue);
        this.recordValue.setScale(baseScale * 1.16);
        this.scene.tweens.add({
            targets: this.recordValue,
            scaleX: baseScale,
            scaleY: baseScale,
            duration: 420,
            ease: 'Back.easeOut'
        });
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.recordValue) this.scene.tweens.killTweensOf(this.recordValue);
        if (this.root) this.root.destroy();
    }
}