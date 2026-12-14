import Phaser from 'phaser';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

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

        bg.fillStyle(0x1e293b, 1);
        bg.fillRect(-58, -68, 12, 68);
        bg.fillRect(46, -68, 12, 68);
        bg.fillStyle(0x475569, 1);
        bg.fillRect(-56, -68, 4, 68);
        bg.fillRect(48, -68, 4, 68);

        bg.fillStyle(0x0f172a, 1);
        bg.fillRoundedRect(-68, -10, 32, 10, 3);
        bg.fillRoundedRect(36, -10, 32, 10, 3);

        const screenW = 216;
        const screenH = 148;
        const screenY = -134;

        bg.fillStyle(0xfbbf24, 0.09);
        bg.fillRoundedRect(-screenW * 0.5 - 10, screenY - screenH * 0.5 - 10, screenW + 20, screenH + 20, 18);

        bg.fillStyle(0x020617, 0.45);
        bg.fillRoundedRect(-screenW * 0.5 + 4, screenY - screenH * 0.5 + 6, screenW, screenH, 12);

        bg.fillStyle(0x0f172a, 1);
        bg.fillRoundedRect(-screenW * 0.5, screenY - screenH * 0.5, screenW, screenH, 12);
        bg.lineStyle(3, 0xfbbf24, 0.9);
        bg.strokeRoundedRect(-screenW * 0.5, screenY - screenH * 0.5, screenW, screenH, 12);

        bg.fillStyle(0x060b16, 1);
        bg.fillRoundedRect(-screenW * 0.5 + 8, screenY - screenH * 0.5 + 24, screenW - 16, screenH - 32, 8);
        bg.lineStyle(1.2, 0x334155, 0.9);
        bg.strokeRoundedRect(-screenW * 0.5 + 8, screenY - screenH * 0.5 + 24, screenW - 16, screenH - 32, 8);

        bg.lineStyle(1, 0x38bdf8, 0.06);
        for (let ly = screenY - screenH * 0.5 + 30; ly < screenY + screenH * 0.5 - 12; ly += 6) {
            bg.beginPath();
            bg.moveTo(-screenW * 0.5 + 12, ly);
            bg.lineTo(screenW * 0.5 - 12, ly);
            bg.strokePath();
        }

        bg.lineStyle(1, 0x1e293b, 1);
        bg.beginPath();
        bg.moveTo(-screenW * 0.5 + 16, screenY + 14);
        bg.lineTo(screenW * 0.5 - 16, screenY + 14);
        bg.strokePath();

        this.headerText = scene.add.text(0, screenY - screenH * 0.5 + 13, `★ LEVEL ${levelId} • RECORD ★`, {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '900',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.recordLabel = scene.add.text(0, screenY - 32, 'BEST TIME', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '10px',
            fontWeight: '700',
            color: '#94a3b8',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.recordValue = scene.add.text(0, screenY - 6, '--.-- s', {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: '25px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.gainText = scene.add.text(0, screenY + 30, 'CLONE GAIN: +0.1 Gold / run', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '800',
            color: '#67e8f9',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.playerGainText = scene.add.text(0, screenY + 49, 'YOUR GAIN: +1 Gold / run', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '800',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.flashBanner = scene.add.text(0, screenY - screenH * 0.5 - 16, '★ NEW RECORD! ★', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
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

    updateData(bestTimeMs, cloneGoldPerRun, playerGoldPerRun = 1) {
        this.recordValue.setText(formatRunTime(bestTimeMs));
        this.recordValue.setColor(bestTimeMs !== null ? '#fef08a' : '#64748b');
        this.gainText.setText(`CLONE GAIN: +${formatGold(cloneGoldPerRun)} Gold / run`);
        this.playerGainText.setText(`YOUR GAIN: +${formatGold(playerGoldPerRun)} Gold / run`);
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