import { cgSDK } from '../sdk/crazygames.js';
import { formatRunTime, formatGold } from './RecordScreen.js';
import { MAX_AVAILABLE_LEVEL } from '../managers/ProgressManager.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export class GameHUD {
    constructor(scene, progress) {
        this.scene = scene;
        this.progress = progress;
        this.touchInput = {
            left: false,
            right: false,
            jump: false,
            dashJustPressed: false,
            respawnJustPressed: false
        };
        this.touchControls = null;
        this.elevatorVisible = false;

        this.createGoldHUD();
        this.createTimerHUD();
        this.createMuteButton();
        this.createElevatorSelector();
        this.createTouchControls();

        this.scene.scale.on('resize', this.onResize, this);
    }

    createGoldHUD() {
        const s = this.scene;
        this.goldHudContainer = s.add.container(18, 16).setScrollFactor(0).setDepth(50);
        this.goldBg = s.add.graphics();

        const coinIcon = s.add.graphics();
        coinIcon.fillStyle(0xb45309, 1).fillCircle(25, 24, 12);
        coinIcon.fillStyle(0xfbbf24, 1).fillCircle(23, 22, 12);
        coinIcon.lineStyle(2, 0xfef08a, 0.95).strokeCircle(23, 22, 9.5);
        coinIcon.fillStyle(0xb45309, 0.9).fillRoundedRect(21.5, 16, 3, 12, 1.5);

        this.goldValueText = s.add.text(44, 22, '0', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '20px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0, 0.5);

        this.goldHudContainer.add([this.goldBg, coinIcon, this.goldValueText]);
    }

    createTimerHUD() {
        const s = this.scene;
        this.timerHudContainer = s.add.container(s.scale.width * 0.5, 16).setScrollFactor(0).setDepth(50);

        const timerBg = s.add.graphics();
        timerBg.fillStyle(0x0f172a, 0.9).fillRoundedRect(-110, 0, 220, 56, 12);
        timerBg.lineStyle(2, 0x38bdf8, 0.9).strokeRoundedRect(-110, 0, 220, 56, 12);

        this.timerValueText = s.add.text(0, 21, '⏱ 0.00 s', {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: '21px',
            fontWeight: '900',
            color: '#ffffff',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.timerRecordText = s.add.text(0, 44, 'BEST: --.-- s', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '800',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.timerHudContainer.add([timerBg, this.timerValueText, this.timerRecordText]);
    }

    createMuteButton() {
        const s = this.scene;
        this.muteButtonContainer = s.add.container(s.scale.width - 62, 16).setScrollFactor(0).setDepth(50);
        this.muteBtnBg = s.add.graphics();
        this.muteBtnIcon = s.add.graphics();

        const muteHitZone = s.add.zone(22, 22, 44, 44).setScrollFactor(0).setInteractive({ useHandCursor: true });
        this.muteButtonContainer.add([this.muteBtnBg, this.muteBtnIcon, muteHitZone]);

        muteHitZone.on('pointerdown', () => {
            if (cgSDK.isPlatformMuted()) return;
            cgSDK.toggleUserMute();
            this.progress.saveMutePreference(cgSDK.userMuted);
            this.refreshMuteButton();
        });

        this.refreshMuteButton();
    }

    createElevatorSelector() {
        const s = this.scene;
        const floorsTopToBottom = [];
        for (let f = MAX_AVAILABLE_LEVEL; f >= 1; f--) {
            floorsTopToBottom.push(f);
        }

        const panelW = 196;
        const panelH = 62 + floorsTopToBottom.length * 46;
        this.elevatorContainer = s.add.container(176, 250).setScrollFactor(0).setDepth(60).setVisible(false);

        const panelBg = s.add.graphics()
            .fillStyle(0x0f172a, 0.96).fillRoundedRect(0, 0, panelW, panelH, 14)
            .lineStyle(2, 0xfbbf24, 0.95).strokeRoundedRect(0, 0, panelW, panelH, 14);

        const title = s.add.text(panelW * 0.5, 20, 'ELEVATOR', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.elevatorHintText = s.add.text(panelW * 0.5, panelH - 13, '', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '10px',
            fontWeight: '800',
            color: '#94a3b8',
            align: 'center',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.elevatorContainer.add([panelBg, title, this.elevatorHintText]);

        this.floorButtons = floorsTopToBottom.map((floorNum, idx) => {
            const y = 36 + idx * 46;
            const btnW = panelW - 24;
            const btnH = 38;
            const btnBg = s.add.graphics();
            const label = s.add.text(panelW * 0.5, y + 12, `FLOOR ${floorNum}`, {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '12px',
                fontWeight: '900',
                color: '#ffffff',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            const subLabel = s.add.text(panelW * 0.5, y + 26, '', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '9px',
                fontWeight: '800',
                color: '#94a3b8',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            const hit = s.add.zone(panelW * 0.5, y + btnH * 0.5, btnW, btnH).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => {
                if (!this.progress.isLevelUnlocked(floorNum)) {
                    if (floorNum > 1 && this.elevatorHintText) {
                        this.elevatorHintText.setColor('#fca5a5');
                        this.elevatorHintText.setText(`Beat Level ${floorNum - 1} to unlock!`);
                    }
                    return;
                }
                this.setElevatorVisible(false);
                this.scene.travelToLevelFloor(floorNum);
            });

            this.elevatorContainer.add([btnBg, label, subLabel, hit]);
            return { floorNum, btnBg, label, subLabel, y, btnW, btnH };
        });

        this.refreshElevatorSelector();
    }

    refreshElevatorSelector() {
        if (!this.floorButtons) return;
        const currentFloor = this.scene.currentLevelData?.id || 1;
        let hasLockedFloor = false;

        this.floorButtons.forEach((b) => {
            const unlocked = this.progress.isLevelUnlocked(b.floorNum);
            const isCurrent = b.floorNum === currentFloor;
            if (!unlocked) hasLockedFloor = true;

            b.btnBg.clear();
            b.btnBg.fillStyle(isCurrent ? 0x1e3a8a : (unlocked ? 0x1e293b : 0x111827), 0.95)
                .fillRoundedRect(12, b.y, b.btnW, b.btnH, 8);
            b.btnBg.lineStyle(1.6, isCurrent ? 0xfbbf24 : (unlocked ? 0x34d399 : 0x475569), 0.9)
                .strokeRoundedRect(12, b.y, b.btnW, b.btnH, 8);

            if (!unlocked) {
                b.label.setText(`🔒 FLOOR ${b.floorNum}`);
                b.label.setColor('#94a3b8');
                b.subLabel.setText(`Beat Level ${b.floorNum - 1} first`);
                b.subLabel.setColor('#f87171');
            } else if (isCurrent) {
                b.label.setText(`FLOOR ${b.floorNum}`);
                b.label.setColor('#fef08a');
                b.subLabel.setText('CURRENT FLOOR');
                b.subLabel.setColor('#fde68a');
            } else {
                b.label.setText(`FLOOR ${b.floorNum}`);
                b.label.setColor('#6ee7b7');
                b.subLabel.setText('UNLOCKED');
                b.subLabel.setColor('#34d399');
            }
        });

        if (this.elevatorHintText) {
            this.elevatorHintText.setColor('#94a3b8');
            this.elevatorHintText.setText(hasLockedFloor ? 'Complete Level 1 to unlock Floor 2' : 'Select a floor');
        }
    }

    setElevatorVisible(visible) {
        this.elevatorVisible = Boolean(visible);
        if (this.elevatorVisible) this.refreshElevatorSelector();
        this.syncVisibility();
    }

    showBackgroundCloneGain() {}

    refreshMuteButton() {
        if (!this.muteBtnBg || !this.muteBtnIcon) return;

        const muted = cgSDK.isMuted();
        const platformMuted = cgSDK.isPlatformMuted();

        this.muteBtnBg.clear();
        this.muteBtnBg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, 44, 44, 12);
        this.muteBtnBg.lineStyle(2, muted ? 0xf87171 : 0xfbbf24, platformMuted ? 0.45 : 0.9)
            .strokeRoundedRect(0, 0, 44, 44, 12);

        const g = this.muteBtnIcon;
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

        this.muteButtonContainer.setAlpha(platformMuted ? 0.65 : 1);
    }

    createTouchControls() {
        const deviceType = cgSDK.getDeviceType();
        if (deviceType !== 'mobile' && deviceType !== 'tablet') {
            this.touchControls = null;
            return;
        }

        const s = this.scene;
        s.input.addPointer(2);
        const { width: w, height: h } = s.scale;

        const root = s.add.container(0, 0).setScrollFactor(0).setDepth(55);

        const makePadButton = (cx, cy, radius, symbol, accentColor) => {
            const c = s.add.container(cx, cy);
            const bg = s.add.graphics()
                .fillStyle(0x0f172a, 0.58).fillCircle(0, 0, radius)
                .lineStyle(2.5, accentColor, 0.85).strokeCircle(0, 0, radius);

            const txt = s.add.text(0, 0, symbol, {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: `${Math.round(radius * 0.72)}px`,
                fontWeight: '900',
                color: '#fef08a',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            c.add([bg, txt]);
            root.add(c);
            return { container: c, cx, cy, radius };
        };

        const leftBtn = makePadButton(78, h - 76, 44, '◀', 0xfbbf24);
        const rightBtn = makePadButton(184, h - 76, 44, '▶', 0xfbbf24);
        const jumpBtn = makePadButton(w - 86, h - 82, 50, '▲', 0x34d399);
        const dashBtn = makePadButton(w - 178, h - 118, 32, '⚡', 0x34d399);
        const resetBtn = makePadButton(w - 188, h - 60, 28, '↻', 0x38bdf8);

        const dashHit = s.add.zone(0, 0, 64, 64).setScrollFactor(0).setInteractive();
        dashBtn.container.add(dashHit);
        dashHit.on('pointerdown', () => {
            this.touchInput.dashJustPressed = true;
            dashBtn.container.setScale(0.92);
        });
        dashHit.on('pointerup', () => dashBtn.container.setScale(1));
        dashHit.on('pointerout', () => dashBtn.container.setScale(1));

        const resetHitZone = s.add.zone(0, 0, 56, 56).setScrollFactor(0).setInteractive();
        resetBtn.container.add(resetHitZone);
        resetHitZone.on('pointerdown', () => {
            this.touchInput.respawnJustPressed = true;
            resetBtn.container.setScale(0.92);
        });
        resetHitZone.on('pointerup', () => resetBtn.container.setScale(1));
        resetHitZone.on('pointerout', () => resetBtn.container.setScale(1));

        this.touchControls = { root, leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn };
    }

    onResize(gameSize) {
        const { width: w, height: h } = gameSize;
        if (this.timerHudContainer) this.timerHudContainer.setX(w * 0.5);
        if (this.muteButtonContainer) this.muteButtonContainer.setX(w - 62);
        if (this.touchControls) {
            const { leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn } = this.touchControls;
            leftBtn.cy = h - 76;
            leftBtn.container.setPosition(leftBtn.cx, leftBtn.cy);
            rightBtn.cy = h - 76;
            rightBtn.container.setPosition(rightBtn.cx, rightBtn.cy);
            jumpBtn.cx = w - 86;
            jumpBtn.cy = h - 82;
            jumpBtn.container.setPosition(jumpBtn.cx, jumpBtn.cy);
            dashBtn.cx = w - 178;
            dashBtn.cy = h - 118;
            dashBtn.container.setPosition(dashBtn.cx, dashBtn.cy);
            resetBtn.cx = w - 188;
            resetBtn.cy = h - 60;
            resetBtn.container.setPosition(resetBtn.cx, resetBtn.cy);
        }
    }

    updateTouchInputState() {
        if (!this.touchControls || !this.touchControls.root.visible) {
            this.touchInput.left = false;
            this.touchInput.right = false;
            this.touchInput.jump = false;
            return;
        }

        const { leftBtn, rightBtn, jumpBtn } = this.touchControls;
        const pointers = this.scene.input.manager?.pointers || [this.scene.input.activePointer];

        const isInside = (px, py, btn) => {
            const dx = px - btn.cx;
            const dy = py - btn.cy;
            const hitR = btn.radius + 14;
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

        this.touchInput.left = leftDown;
        this.touchInput.right = rightDown;
        this.touchInput.jump = jumpDown;

        leftBtn.container.setScale(leftDown ? 0.92 : 1).setAlpha(leftDown ? 1 : 0.78);
        rightBtn.container.setScale(rightDown ? 0.92 : 1).setAlpha(rightDown ? 1 : 0.78);
        jumpBtn.container.setScale(jumpDown ? 0.92 : 1).setAlpha(jumpDown ? 1 : 0.78);
    }

    refreshAll() {
        const p = this.progress;
        const levelId = this.scene.currentLevelData?.id || 1;

        if (this.goldValueText && this.goldBg) {
            this.goldValueText.setText(formatGold(p.gold));
            const pillW = Math.max(92, 56 + this.goldValueText.width);
            this.goldBg.clear();
            this.goldBg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, pillW, 44, 12);
            this.goldBg.lineStyle(2, 0xfbbf24, 0.9).strokeRoundedRect(0, 0, pillW, 44, 12);
        }
        if (this.timerRecordText) {
            this.timerRecordText.setText(`BEST: ${formatRunTime(p.getBestTimeMs(levelId))}`);
        }
        if (this.scene.recordScreen) {
            this.scene.recordScreen.updateData(
                p.getBestTimeMs(levelId),
                p.getCloneGoldPerRun(levelId),
                p.getGoldPerRun(levelId)
            );
        }
        this.scene.upgradeBlocks.forEach((ub) => {
            ub.refreshInfo(p.getUpgradeLevel(ub.upgradeId, ub.levelId), p.gold);
        });
        this.refreshElevatorSelector();
        this.syncVisibility();
    }

    syncVisibility() {
        const editorOpen = Boolean(this.scene.levelEditor && this.scene.levelEditor.isEditorActive);
        const ridingElevator = Boolean(this.scene.isRidingElevator);
        const inLevel = this.scene.inLevel;

        if (this.goldHudContainer) this.goldHudContainer.setVisible(!editorOpen && !inLevel);
        if (this.timerHudContainer) this.timerHudContainer.setVisible(!editorOpen && inLevel);
        if (this.muteButtonContainer) this.muteButtonContainer.setVisible(!editorOpen);
        if (this.elevatorContainer) {
            this.elevatorContainer.setVisible(!editorOpen && !inLevel && !ridingElevator && this.elevatorVisible);
        }
        if (this.touchControls) {
            this.touchControls.root.setVisible(!editorOpen && !ridingElevator);
            this.touchControls.dashBtn?.container.setVisible(this.progress.hasDash);
        }
    }

    popGoldHud() {}

    setTimerMs(ms) {
        if (this.timerValueText) {
            this.timerValueText.setText(`⏱ ${formatRunTime(ms)}`);
        }
    }

    destroy() {
        this.scene.scale.off('resize', this.onResize, this);
    }
}