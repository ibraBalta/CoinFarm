export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

export function getTextResolution(scene = null) {
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    let displayScale = 1;

    if (scene?.scale?.displaySize && scene?.scale?.gameSize?.width) {
        displayScale = scene.scale.displaySize.width / scene.scale.gameSize.width;
    } else if (typeof window !== 'undefined') {
        displayScale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    }

    const effectiveRatio = Math.max(dpr, dpr * displayScale);
    return effectiveRatio >= 1.25 ? 3 : 2;
}

export function applyTextResolution(textObj, resolution) {
    if (!textObj?.active || !textObj.style) return;
    if (textObj.style.resolution !== resolution) {
        textObj.setResolution(resolution);
    }
}

export function fitTextToWidth(textObj, maxWidth, baseFontSize, minFontSize = 10) {
    if (!textObj?.active) return 1;
    const base = Math.round(baseFontSize);
    const minSize = Math.max(8, Math.round(minFontSize));

    textObj.setScale(1);
    const currentSize = parseInt(textObj.style?.fontSize, 10);
    if (currentSize !== base) {
        textObj.setFontSize(`${base}px`);
    }

    if (textObj.width <= maxWidth) return 1;

    let size = Math.max(minSize, Math.floor(base * (maxWidth / Math.max(1, textObj.width))));
    textObj.setFontSize(`${size}px`);

    while (textObj.width > maxWidth && size > minSize) {
        size -= 1;
        textObj.setFontSize(`${size}px`);
    }

    if (textObj.width > maxWidth && textObj.width > 0) {
        const scale = maxWidth / textObj.width;
        textObj.setScale(scale);
        return scale;
    }
    return 1;
}

export function formatRunTime(ms) {
    if (ms === null || ms === undefined || !Number.isFinite(ms)) {
        return '--.-- s';
    }
    return `${(ms / 1000).toFixed(2)} s`;
}

export function formatGold(value) {
    if (!Number.isFinite(value)) return '0';
    const rounded = Math.round(value * 10) / 10;
    const raw = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
    const [intPart, decPart] = raw.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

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
        const screenH = 166;
        const screenY = -144;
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
        const gainsBoxTop = screenY + 12;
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

        const crispShadow = { offsetX: 0, offsetY: 1, color: '#000000', blur: 0, fill: true };
        const textPad = { x: 3, y: 2 };

        this.headerText = scene.add.text(0, screenY - screenH * 0.5 + 13, `★ LEVEL ${levelId} • RECORD ★`, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: textPad,
            shadow: crispShadow,
            resolution: this.textResolution
        }).setOrigin(0.5);
        if (typeof this.headerText.setLetterSpacing === 'function') {
            this.headerText.setLetterSpacing(0.6);
        }
        fitTextToWidth(this.headerText, screenW - 22, 12, 10);

        this.recordLabel = scene.add.text(0, screenY - 41, 'BEST TIME', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: textPad,
            resolution: this.textResolution
        }).setOrigin(0.5);
        if (typeof this.recordLabel.setLetterSpacing === 'function') {
            this.recordLabel.setLetterSpacing(1.2);
        }

        this.recordValue = scene.add.text(0, screenY - 14, '--.-- s', {
            fontFamily: MONO_FONT,
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: textPad,
            shadow: crispShadow,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.gainText = scene.add.text(0, gainsBoxTop + 14, 'CLONE GAIN: 0.1 Gold / run', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#67e8f9',
            padding: textPad,
            shadow: crispShadow,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.playerGainText = scene.add.text(0, gainsBoxTop + 42, 'YOUR GAIN: 1 Gold / run', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: textPad,
            shadow: crispShadow,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.root.add([
            this.headerText,
            this.recordLabel,
            this.recordValue,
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
            this.gainText,
            this.playerGainText
        ].forEach((t) => applyTextResolution(t, nextRes));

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
            this._recordBaseScale = fitTextToWidth(this.recordValue, maxInnerW, 28, 16);
        }

        if (cloneGoldPerRun !== this._lastCloneGain) {
            this._lastCloneGain = cloneGoldPerRun;
            this.gainText.setText(`CLONE GAIN: ${formatGold(cloneGoldPerRun)} Gold / run`);
            fitTextToWidth(this.gainText, maxInnerW, 12, 10);
        }

        if (playerGoldPerRun !== this._lastPlayerGain) {
            this._lastPlayerGain = playerGoldPerRun;
            this.playerGainText.setText(`YOUR GAIN: ${formatGold(playerGoldPerRun)} Gold / run`);
            fitTextToWidth(this.playerGainText, maxInnerW, 12, 10);
        }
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