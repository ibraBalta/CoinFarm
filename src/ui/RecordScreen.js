const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
const UI_FONT = 'system-ui, -apple-system, sans-serif';
const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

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
        this.x = x;
        this.floorY = floorY;
        this.levelId = levelId;

        this.root = scene.add.container(x, floorY);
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

        // Scanlines subtiles
        bg.lineStyle(1, 0x38bdf8, 0.05);
        for (let ly = screenY - screenH * 0.5 + 31; ly < screenY + screenH * 0.5 - 12; ly += 6) {
            bg.beginPath();
            bg.moveTo(-screenW * 0.5 + 12, ly);
            bg.lineTo(screenW * 0.5 - 12, ly);
            bg.strokePath();
        }

        // Encart dédié aux gains (évite tout débordement sur les grands nombres espacés)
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

        this.headerText = scene.add.text(0, screenY - screenH * 0.5 + 13, `★ LEVEL ${levelId} • RECORD ★`, {
            fontFamily: UI_FONT,
            fontSize: '11.5px',
            fontWeight: '900',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.recordLabel = scene.add.text(0, screenY - 41, 'BEST TIME', {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontWeight: '800',
            color: '#94a3b8',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.recordValue = scene.add.text(0, screenY - 14, '--.-- s', {
            fontFamily: MONO_FONT,
            fontSize: '26px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.gainText = scene.add.text(0, gainsBoxTop + 14, 'CLONE GAIN: +0.1 Gold / run', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontWeight: '900',
            color: '#67e8f9',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.playerGainText = scene.add.text(0, gainsBoxTop + 42, 'YOUR GAIN: +1 Gold / run', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontWeight: '900',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.flashBanner = scene.add.text(0, screenY - screenH * 0.5 - 16, '★ NEW RECORD! ★', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontWeight: '900',
            color: '#34d399',
            stroke: '#020617',
            strokeThickness: 4,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5).setAlpha(0);

        this.root.add([
            this.headerText,
            this.recordLabel,
            this.recordValue,
            this.gainText,
            this.playerGainText,
            this.flashBanner
        ]);

        this.screenY = screenY;
        this.updateData(null, 0.1, 1);
    }

    _fitTextWidth(textObj, maxWidth) {
        textObj.setScale(1);
        if (textObj.width > maxWidth) {
            textObj.setScale(maxWidth / textObj.width);
        }
    }

    updateData(bestTimeMs, cloneGoldPerRun, playerGoldPerRun = 1) {
        const maxInnerW = this.screenW - 36;

        this.recordValue.setText(formatRunTime(bestTimeMs));
        this.recordValue.setColor(bestTimeMs !== null ? '#fef08a' : '#64748b');
        this._fitTextWidth(this.recordValue, maxInnerW);

        this.gainText.setText(`CLONE GAIN: +${formatGold(cloneGoldPerRun)} Gold / run`);
        this._fitTextWidth(this.gainText, maxInnerW);

        this.playerGainText.setText(`YOUR GAIN: +${formatGold(playerGoldPerRun)} Gold / run`);
        this._fitTextWidth(this.playerGainText, maxInnerW);
    }

    flashNewRecord() {
        this.scene.tweens.killTweensOf(this.flashBanner);
        this.flashBanner.setAlpha(1);
        this.flashBanner.setScale(1.1);
        this.scene.tweens.add({
            targets: this.flashBanner,
            alpha: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 2200,
            ease: 'Cubic.easeOut'
        });

        this.scene.tweens.killTweensOf(this.recordValue);
        this.recordValue.setScale(1.18);
        this.scene.tweens.add({
            targets: this.recordValue,
            scaleX: 1,
            scaleY: 1,
            duration: 420,
            ease: 'Back.easeOut'
        });
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.root) this.root.destroy();
    }
}