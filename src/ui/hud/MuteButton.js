import { cgSDK } from '../../sdk/crazygames.js';
import { soundFX } from '../../audio/SoundFX.js';
import { isTouchDeviceType } from '../uiTheme.js';

export class MuteButton {
    constructor(scene, progress, safeInsets = { top: 0, right: 0 }) {
        this.scene = scene;
        this.progress = progress;
        this._btnScale = isTouchDeviceType(cgSDK.getDeviceType()) ? 1.28 : 1;
        this._build(safeInsets);
    }

    _getX(width, safeInsets) {
        const rightMargin = this._btnScale > 1 ? 74 : 62;
        return Math.round(width - rightMargin - safeInsets.right);
    }

    _build(safeInsets) {
        const s = this.scene;
        this.container = s.add.container(
            this._getX(s.scale.width, safeInsets),
            16 + safeInsets.top
        ).setScrollFactor(0).setDepth(50).setScale(this._btnScale);

        this.bg = s.add.graphics();
        this.icon = s.add.graphics();

        const hitZone = s.add.zone(22, 22, 44, 44)
            .setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        this.container.add([this.bg, this.icon, hitZone]);

        hitZone.on('pointerdown', () => {
            if (cgSDK.isPlatformMuted()) return;
            const nowMuted = cgSDK.toggleUserMute();
            this.progress.saveMutePreference(cgSDK.userMuted);
            this.refresh();
            if (!nowMuted) {
                soundFX.playUiClick(true);
            }
        });

        this.refresh();
    }

    refresh() {
        if (!this.bg || !this.icon) return;

        const muted = cgSDK.isMuted();
        const platformMuted = cgSDK.isPlatformMuted();

        this.bg.clear();
        this.bg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, 44, 44, 12);
        this.bg.lineStyle(2, muted ? 0xf87171 : 0xfbbf24, platformMuted ? 0.45 : 0.9)
            .strokeRoundedRect(0, 0, 44, 44, 12);

        const g = this.icon;
        g.clear();
        g.fillStyle(muted ? 0xfca5a5 : 0xfef08a, 1);
        g.fillRoundedRect(10, 17, 6, 10, 1.5);
        g.beginPath().moveTo(15, 17).lineTo(23, 11).lineTo(23, 33).lineTo(15, 27).closePath().fillPath();

        if (muted) {
            g.lineStyle(2.6, 0xef4444, 1).beginPath()
                .moveTo(27, 16).lineTo(35, 28)
                .moveTo(35, 16).lineTo(27, 28)
                .strokePath();
        } else {
            g.lineStyle(2.2, 0xfef08a, 0.95);
            g.beginPath().arc(24, 22, 5.5, -0.7, 0.7, false).strokePath();
            g.beginPath().arc(24, 22, 10, -0.65, 0.65, false).strokePath();
        }

        this.container.setAlpha(platformMuted ? 0.65 : 1);
    }

    syncVisibility(visible) {
        if (this.container) this.container.setVisible(visible);
    }

    onResize(width, safeInsets) {
        if (this.container) {
            this.container.setPosition(
                this._getX(width, safeInsets),
                16 + safeInsets.top
            ).setScale(this._btnScale);
        }
    }

    destroy() {
        if (this.container) {
            this.container.destroy();
            this.container = null;
        }
    }
}