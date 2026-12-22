import { cgSDK } from '../../sdk/crazygames.js';
import { UI_FONT, TEXT_PAD, applyTextResolution, isTouchDeviceType } from '../uiTheme.js';

export class TouchControls {
    constructor(scene, progress, textResolution, safeInsets = { top: 0, right: 0, bottom: 0, left: 0 }) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = textResolution;
        this._scaleFactor = 1;
        this._texts = [];

        this.input = {
            left: false,
            right: false,
            jump: false,
            dashJustPressed: false,
            respawnJustPressed: false
        };

        this.controls = null;
        this._build(safeInsets);
    }

    get isEnabled() {
        return Boolean(this.controls);
    }

    _computeScaleFactor(w, h) {
        return Math.max(0.78, Math.min(1, Math.min(w / 800, h / 450)));
    }

    _build(safeInsets) {
        if (!isTouchDeviceType(cgSDK.getDeviceType())) {
            this.controls = null;
            return;
        }

        const s = this.scene;
        s.input.addPointer(2);
        const { width: w, height: h } = s.scale;
        this._scaleFactor = this._computeScaleFactor(w, h);

        const root = s.add.container(0, 0).setScrollFactor(0).setDepth(55);

        const makePadButton = (radius, symbol, accentColor) => {
            const container = s.add.container(0, 0);
            const bg = s.add.graphics()
                .fillStyle(0x0f172a, 0.58).fillCircle(0, 0, radius)
                .lineStyle(2.5, accentColor, 0.85).strokeCircle(0, 0, radius);

            const txt = s.add.text(0, 0, symbol, {
                fontFamily: UI_FONT,
                fontSize: `${Math.round(radius * 0.72)}px`,
                fontStyle: 'bold',
                color: '#fef08a',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);

            this._texts.push(txt);
            container.add([bg, txt]);
            root.add(container);
            return { container, cx: 0, cy: 0, radius };
        };

        const leftBtn = makePadButton(44, '◀', 0xfbbf24);
        const rightBtn = makePadButton(44, '▶', 0xfbbf24);
        const jumpBtn = makePadButton(50, '▲', 0x34d399);
        const dashBtn = makePadButton(32, '⚡', 0x34d399);
        const resetBtn = makePadButton(28, '↻', 0x38bdf8);

        const bindTapButton = (btn, size, onPress) => {
            const hit = s.add.zone(0, 0, size, size).setScrollFactor(0).setInteractive();
            btn.container.add(hit);
            const resetScale = () => btn.container.setScale(this._scaleFactor);
            hit.on('pointerdown', () => {
                onPress();
                btn.container.setScale(this._scaleFactor * 0.92);
            });
            hit.on('pointerup', resetScale);
            hit.on('pointerupoutside', resetScale);
            hit.on('pointerout', resetScale);
            hit.on('pointercancel', resetScale);
        };

        bindTapButton(dashBtn, 64, () => {
            this.input.dashJustPressed = true;
        });
        bindTapButton(resetBtn, 56, () => {
            this.input.respawnJustPressed = true;
        });

        this.controls = { root, leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn };
        this.onResize(w, h, safeInsets);
    }

    onResize(w, h, safeInsets) {
        if (!this.controls) return;
        const sf = this._computeScaleFactor(w, h);
        this._scaleFactor = sf;

        const { leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn } = this.controls;
        const applyBtn = (btn, x, y) => {
            btn.cx = x;
            btn.cy = y;
            btn.container.setPosition(x, y).setScale(sf);
        };

        applyBtn(leftBtn, safeInsets.left + Math.round(78 * sf), h - safeInsets.bottom - Math.round(76 * sf));
        applyBtn(rightBtn, safeInsets.left + Math.round(184 * sf), h - safeInsets.bottom - Math.round(76 * sf));
        applyBtn(jumpBtn, w - safeInsets.right - Math.round(86 * sf), h - safeInsets.bottom - Math.round(82 * sf));
        applyBtn(dashBtn, w - safeInsets.right - Math.round(178 * sf), h - safeInsets.bottom - Math.round(118 * sf));
        applyBtn(resetBtn, w - safeInsets.right - Math.round(188 * sf), h - safeInsets.bottom - Math.round(60 * sf));
    }

    updateInputState() {
        if (!this.controls || !this.controls.root.visible) {
            this.input.left = false;
            this.input.right = false;
            this.input.jump = false;
            return;
        }

        const { leftBtn, rightBtn, jumpBtn } = this.controls;
        const pointers = this.scene.input.manager?.pointers || [this.scene.input.activePointer];
        const sf = this._scaleFactor;

        const isInside = (px, py, btn) => {
            const dx = px - btn.cx;
            const dy = py - btn.cy;
            const hitR = (btn.radius + 14) * sf;
            return dx * dx + dy * dy <= hitR * hitR;
        };

        let leftDown = false;
        let rightDown = false;
        let jumpDown = false;

        for (let i = 0; i < pointers.length; i++) {
            const p = pointers[i];
            if (!p || !p.isDown) continue;
            if (isInside(p.x, p.y, leftBtn)) leftDown = true;
            if (isInside(p.x, p.y, rightBtn)) rightDown = true;
            if (isInside(p.x, p.y, jumpBtn)) jumpDown = true;
        }

        this.input.left = leftDown;
        this.input.right = rightDown;
        this.input.jump = jumpDown;

        leftBtn.container.setScale(leftDown ? sf * 0.92 : sf).setAlpha(leftDown ? 1 : 0.78);
        rightBtn.container.setScale(rightDown ? sf * 0.92 : sf).setAlpha(rightDown ? 1 : 0.78);
        jumpBtn.container.setScale(jumpDown ? sf * 0.92 : sf).setAlpha(jumpDown ? 1 : 0.78);
    }

    syncVisibility(visible) {
        if (!this.controls) return;
        this.controls.root.setVisible(visible);
        this.controls.dashBtn?.container.setVisible(this.progress.hasDash);
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        this._texts.forEach((txt) => applyTextResolution(txt, nextRes));
    }

    destroy() {
        if (this.controls?.root) {
            this.controls.root.destroy();
            this.controls = null;
        }
        this._texts = [];
    }
}