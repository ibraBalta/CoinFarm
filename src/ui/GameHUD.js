import Phaser from 'phaser';
import { cgSDK } from '../sdk/crazygames.js';
import { formatRunTime, formatGold } from './RecordScreen.js';
import {
    MAX_AVAILABLE_LEVEL,
    LEVELS_PER_PAGE,
    isBonusLevel,
    getBonusIndex,
    getBonusUnlockLevel,
    getFloorOrder,
    getPageForLevel,
    getPageFloors,
    formatFloorLabel
} from '../managers/ProgressManager.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
const SLOTS_PER_PAGE = LEVELS_PER_PAGE + 1;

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
        this.elevatorPage = 0;
        this._lastGoldPillW = 0;
        this._elevatorPanelW = 204;
        this._elevatorPanelH = 330;

        this._activeFxObjects = new Set();
        this._activeFxTweens = new Set();
        this._rollingGold = null;
        this._rollTween = null;
        this._lastHudPulseAt = 0;
        this._hudSparkEmitter = null;

        this._ensureFxTextures();
        this.createGoldHUD();
        this.createTimerHUD();
        this.createMuteButton();
        this.createTouchControls();
        this.createElevatorSelector();

        this.scene.scale.on('resize', this.onResize, this);
    }

    _ensureFxTextures() {
        const s = this.scene;
        if (!s.textures.exists('coin_fx')) {
            const g = s.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xb45309, 1).fillCircle(17, 17, 12);
            g.fillStyle(0xfbbf24, 1).fillCircle(15, 15, 12);
            g.lineStyle(2.2, 0xfef08a, 0.98).strokeCircle(15, 15, 9.2);
            g.fillStyle(0xb45309, 0.9).fillRoundedRect(13.5, 9, 3, 12, 1.5);
            g.fillStyle(0xffffff, 0.55).fillCircle(11.5, 11, 2.2);
            g.generateTexture('coin_fx', 32, 32);
            g.destroy();
        }
        if (!s.textures.exists('fx_ring')) {
            const size = 256;
            const half = size * 0.5;
            const g = s.make.graphics({ x: 0, y: 0, add: false });
            g.lineStyle(10, 0xffffff, 1).strokeCircle(half, half, half - 10);
            g.generateTexture('fx_ring', size, size);
            g.destroy();
        }
    }

    _ensureHudSparkEmitter() {
        const s = this.scene;
        if (!this._hudSparkEmitter && s.textures.exists('particle_soft')) {
            this._hudSparkEmitter = s.add.particles(0, 0, 'particle_soft', {
                speed: { min: 45, max: 145 },
                scale: { start: 0.45, end: 0 },
                alpha: { start: 0.95, end: 0 },
                tint: [0xfef08a, 0xfbbf24, 0xffffff],
                lifespan: 260,
                emitting: false
            }).setScrollFactor(0).setDepth(71);
        }
        return this._hudSparkEmitter;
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

    getGoldIconScreenPos() {
        if (!this.goldHudContainer) return { x: 41, y: 38 };
        return {
            x: this.goldHudContainer.x + 23,
            y: this.goldHudContainer.y + 22
        };
    }

    _updateGoldText(value) {
        if (!this.goldValueText?.active || !this.goldBg?.active) return;
        this.goldValueText.setText(formatGold(value));
        const pillW = Math.max(92, Math.ceil(56 + this.goldValueText.width));
        if (pillW !== this._lastGoldPillW) {
            this._lastGoldPillW = pillW;
            this.goldBg.clear();
            this.goldBg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, pillW, 44, 12);
            this.goldBg.lineStyle(2, 0xfbbf24, 0.9).strokeRoundedRect(0, 0, pillW, 44, 12);
        }
    }

    pulseGoldHud(intensity = 1, withRing = true) {
        if (!this.goldHudContainer?.active || !this.goldHudContainer.visible) return;
        const now = this.scene.time.now;
        if (now - this._lastHudPulseAt < 55) return;
        this._lastHudPulseAt = now;

        const peak = 1 + 0.065 * intensity;
        this.scene.tweens.killTweensOf(this.goldHudContainer);
        this.goldHudContainer.setScale(1);
        const pulseTween = this.scene.tweens.add({
            targets: this.goldHudContainer,
            scaleX: peak,
            scaleY: peak,
            duration: 68,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
                this._activeFxTweens.delete(pulseTween);
                if (this.goldHudContainer?.active) this.goldHudContainer.setScale(1);
            }
        });
        this._activeFxTweens.add(pulseTween);

        if (withRing && this.scene.textures.exists('fx_ring')) {
            const ring = this.scene.add.image(23, 22, 'fx_ring')
                .setTint(intensity > 1.2 ? 0xfef08a : 0xfbbf24)
                .setScale(0.09)
                .setAlpha(intensity > 1.2 ? 0.9 : 0.65);
            this.goldHudContainer.add(ring);
            this._activeFxObjects.add(ring);

            const ringTween = this.scene.tweens.add({
                targets: ring,
                scaleX: 0.23 + 0.06 * intensity,
                scaleY: 0.23 + 0.06 * intensity,
                alpha: 0,
                duration: 240,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this._activeFxTweens.delete(ringTween);
                    this._activeFxObjects.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
            this._activeFxTweens.add(ringTween);
        }
    }

    playLevelFinishCoins(worldX, worldY, { isFirstClear = false, startGold = this.progress.gold } = {}) {
        const s = this.scene;
        const cam = s.cameras.main;
        const w = s.scale.width;
        const h = s.scale.height;

        this._ensureFxTextures();
        const sparkEmitter = this._ensureHudSparkEmitter();

        const originX = Phaser.Math.Clamp(worldX - cam.scrollX, 24, w - 24);
        const originY = Phaser.Math.Clamp(worldY - cam.scrollY, 24, h - 24);
        const target = this.getGoldIconScreenPos();

        const coinCount = isFirstClear ? 22 : 7;
        const burstMin = isFirstClear ? 72 : 36;
        const burstMax = isFirstClear ? 158 : 76;
        const burstDurMin = isFirstClear ? 210 : 150;
        const burstDurMax = isFirstClear ? 310 : 210;
        const flyDurMin = isFirstClear ? 460 : 420;
        const flyDurMax = isFirstClear ? 640 : 560;
        const staggerStep = isFirstClear ? 22 : 26;
        const scaleMin = isFirstClear ? 0.78 : 0.65;
        const scaleMax = isFirstClear ? 1.14 : 0.82;
        const arcSpread = isFirstClear ? 140 : 85;

        for (let i = 0; i < coinCount; i++) {
            const angle = (i / coinCount) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.22, 0.22);
            const dist = Phaser.Math.FloatBetween(burstMin, burstMax);
            const burstX = Phaser.Math.Clamp(originX + Math.cos(angle) * dist, 20, w - 20);
            const burstY = Phaser.Math.Clamp(originY + Math.sin(angle) * dist * 0.85, 20, h - 20);
            const baseScale = Phaser.Math.FloatBetween(scaleMin, scaleMax);
            const burstDur = Phaser.Math.Between(burstDurMin, burstDurMax);
            const flyDur = Phaser.Math.Between(flyDurMin, flyDurMax);
            const flyDelay = i * staggerStep;
            const spinPhase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const spinTurns = Phaser.Math.FloatBetween(Math.PI * 3, Math.PI * 5.5);

            const midX = (burstX + target.x) * 0.5;
            const ctrlX = midX + Phaser.Math.FloatBetween(-arcSpread * 0.65, arcSpread * 0.85);
            const ctrlY = Math.max(
                -40,
                Math.min(h - 20, Math.min(burstY, target.y) + Phaser.Math.FloatBetween(-arcSpread * 0.9, arcSpread * 0.35))
            );

            const coin = s.add.image(originX, originY, 'coin_fx')
                .setScrollFactor(0)
                .setDepth(70)
                .setScale(0.25);
            this._activeFxObjects.add(coin);

            const burstTween = s.tweens.add({
                targets: coin,
                x: burstX,
                y: burstY,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: burstDur,
                ease: 'Back.easeOut',
                onComplete: () => {
                    this._activeFxTweens.delete(burstTween);
                    if (!coin.active) return;

                    const flyTween = s.tweens.addCounter({
                        from: 0,
                        to: 1,
                        delay: flyDelay,
                        duration: flyDur,
                        ease: 'Quad.easeIn',
                        onUpdate: (tw) => {
                            if (!coin.active) return;
                            const t = tw.getValue();
                            const inv = 1 - t;
                            coin.x = inv * inv * burstX + 2 * inv * t * ctrlX + t * t * target.x;
                            coin.y = inv * inv * burstY + 2 * inv * t * ctrlY + t * t * target.y;
                            const shrink = baseScale * (1 - 0.34 * t);
                            const flip = Math.cos(spinPhase + t * spinTurns);
                            coin.setScale(shrink * (Math.abs(flip) * 0.75 + 0.25), shrink);
                        },
                        onComplete: () => {
                            this._activeFxTweens.delete(flyTween);
                            this._activeFxObjects.delete(coin);
                            if (coin.active) coin.destroy();

                            this.pulseGoldHud(isFirstClear ? 1.85 : 0.85, isFirstClear || i % 2 === 0);
                            if (sparkEmitter && (isFirstClear ? i % 2 === 0 : i === coinCount - 1)) {
                                sparkEmitter.explode(isFirstClear ? 3 : 2, target.x, target.y);
                            }
                        }
                    });
                    this._activeFxTweens.add(flyTween);
                }
            });
            this._activeFxTweens.add(burstTween);
        }

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }

        if (this.progress.gold > startGold) {
            this._rollingGold = startGold;
            this._updateGoldText(startGold);
            if (isFirstClear && this.goldValueText?.active) {
                this.goldValueText.setColor('#ffffff');
            }

            this._rollTween = s.tweens.addCounter({
                from: 0,
                to: 1,
                delay: isFirstClear ? 580 : 520,
                duration: isFirstClear ? 680 : 360,
                ease: 'Cubic.easeOut',
                onUpdate: (tw) => {
                    const t = tw.getValue();
                    const targetGold = this.progress.gold;
                    this._rollingGold = t >= 1 ? targetGold : Math.round(startGold + (targetGold - startGold) * t);
                    this._updateGoldText(this._rollingGold);
                },
                onComplete: () => {
                    this._rollingGold = null;
                    this._rollTween = null;
                    if (this.goldValueText?.active) {
                        this.goldValueText.setColor('#fef08a');
                    }
                    this._updateGoldText(this.progress.gold);
                }
            });
        }
    }

    clearRewardFx() {
        this._activeFxTweens.forEach((tw) => tw?.stop?.());
        this._activeFxTweens.clear();

        this._activeFxObjects.forEach((obj) => {
            if (obj && obj.active) obj.destroy();
        });
        this._activeFxObjects.clear();

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }
        this._rollingGold = null;

        if (this.goldHudContainer?.active) {
            this.scene.tweens.killTweensOf(this.goldHudContainer);
            this.goldHudContainer.setScale(1);
        }
        if (this.goldValueText?.active) {
            this.goldValueText.setColor('#fef08a');
        }
        this._updateGoldText(this.progress.gold);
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

    _layoutElevatorPanel(w, h) {
        if (!this.elevatorContainer || !this._elevatorPanelH) return;
        const topSafe = 78;
        const bottomSafe = 14;
        const maxAvailH = Math.max(200, h - topSafe - bottomSafe);
        const scale = Math.min(1, maxAvailH / this._elevatorPanelH);
        const scaledH = this._elevatorPanelH * scale;
        const idealY = Math.max(topSafe, Math.min(190, Math.round((h - scaledH) * 0.52)));
        const avoidsTouchPad = Boolean(this.touchControls) && idealY + scaledH > h - 130;
        const baseX = avoidsTouchPad ? 244 : 176;
        const idealX = Math.min(baseX, Math.max(12, w - this._elevatorPanelW * scale - 12));

        this.elevatorContainer.setScale(scale);
        this.elevatorContainer.setPosition(idealX, idealY);
    }

    createElevatorSelector() {
        const s = this.scene;
        const visibleSlots = SLOTS_PER_PAGE;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        const hasPagination = totalPages > 1;

        const panelW = 204;
        const headerOffset = hasPagination ? 54 : 36;
        const rowStep = 42;
        const btnH = 36;
        const panelH = headerOffset + visibleSlots * rowStep + 24;

        this._elevatorPanelW = panelW;
        this._elevatorPanelH = panelH;

        this.elevatorContainer = s.add.container(176, 190).setScrollFactor(0).setDepth(60).setVisible(false);

        const panelBg = s.add.graphics()
            .fillStyle(0x0f172a, 0.96).fillRoundedRect(0, 0, panelW, panelH, 14)
            .lineStyle(2, 0xfbbf24, 0.95).strokeRoundedRect(0, 0, panelW, panelH, 14);

        const title = s.add.text(panelW * 0.5, 18, 'ELEVATOR', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.elevatorHintText = s.add.text(panelW * 0.5, panelH - 12, '', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '9.5px',
            fontWeight: '800',
            color: '#94a3b8',
            align: 'center',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.elevatorContainer.add([panelBg, title, this.elevatorHintText]);

        if (hasPagination) {
            this.elevatorPageText = s.add.text(panelW * 0.5, 38, '', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '10px',
                fontWeight: '900',
                color: '#cbd5e1',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            const prevBtn = s.add.text(24, 38, '◀', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '12px',
                fontWeight: '900',
                color: '#fbbf24',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            const nextBtn = s.add.text(panelW - 24, 38, '▶', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '12px',
                fontWeight: '900',
                color: '#fbbf24',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            prevBtn.on('pointerdown', () => {
                const pages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
                this.elevatorPage = (this.elevatorPage - 1 + pages) % pages;
                this.refreshElevatorSelector();
            });

            nextBtn.on('pointerdown', () => {
                const pages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
                this.elevatorPage = (this.elevatorPage + 1) % pages;
                this.refreshElevatorSelector();
            });

            this.elevatorContainer.add([this.elevatorPageText, prevBtn, nextBtn]);
        }

        this.floorButtons = [];
        for (let idx = 0; idx < visibleSlots; idx++) {
            const y = headerOffset + idx * rowStep;
            const btnW = panelW - 24;
            const btnBg = s.add.graphics();
            const label = s.add.text(panelW * 0.5, y + 11.5, '', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '11.5px',
                fontWeight: '900',
                color: '#ffffff',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            const subLabel = s.add.text(panelW * 0.5, y + 25, '', {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '8.5px',
                fontWeight: '800',
                color: '#94a3b8',
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);

            const hit = s.add.zone(panelW * 0.5, y + btnH * 0.5, btnW, btnH).setInteractive({ useHandCursor: true });
            const slotObj = { floorId: null, btnBg, label, subLabel, hit, y, btnW, btnH };

            hit.on('pointerdown', () => {
                const targetFloor = slotObj.floorId;
                if (targetFloor === null || targetFloor === undefined) return;

                const exists = Boolean(this.scene.levelsById?.[targetFloor]);
                if (!exists) {
                    const bIdx = getBonusIndex(targetFloor);
                    if (this.elevatorHintText) {
                        this.elevatorHintText.setColor('#cbd5e1');
                        this.elevatorHintText.setText(bIdx ? `Bonus ${bIdx} coming soon!` : 'Coming soon!');
                    }
                    return;
                }

                if (!this.progress.isLevelUnlocked(targetFloor)) {
                    const reqLevel = isBonusLevel(targetFloor)
                        ? getBonusUnlockLevel(targetFloor)
                        : targetFloor - 1;
                    if (reqLevel >= 1 && this.elevatorHintText) {
                        this.elevatorHintText.setColor('#fca5a5');
                        this.elevatorHintText.setText(`Beat Level ${reqLevel} to unlock!`);
                    }
                    return;
                }

                this.setElevatorVisible(false);
                this.scene.travelToLevelFloor(targetFloor);
            });

            this.elevatorContainer.add([btnBg, label, subLabel, hit]);
            this.floorButtons.push(slotObj);
        }

        this._layoutElevatorPanel(s.scale.width, s.scale.height);
        this.refreshElevatorSelector();
    }

    refreshElevatorSelector() {
        if (!this.floorButtons) return;
        const currentFloor = this.scene.currentLevelData?.id || 1;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        this.elevatorPage = Math.max(0, Math.min(this.elevatorPage, totalPages - 1));

        const startFloor = this.elevatorPage * LEVELS_PER_PAGE + 1;
        const endFloor = Math.min(MAX_AVAILABLE_LEVEL, startFloor + LEVELS_PER_PAGE - 1);
        const pageFloors = getPageFloors(this.elevatorPage);

        if (this.elevatorPageText) {
            this.elevatorPageText.setText(`FL. ${startFloor}-${endFloor} + B${this.elevatorPage + 1} (${this.elevatorPage + 1}/${totalPages})`);
        }

        let firstLockedFloor = null;
        let firstLockedOrder = Infinity;

        this.floorButtons.forEach((b, idx) => {
            const floorId = pageFloors[idx];
            const isValid = floorId !== undefined && floorId !== null;
            b.floorId = isValid ? floorId : null;

            b.btnBg.setVisible(isValid);
            b.label.setVisible(isValid);
            b.subLabel.setVisible(isValid);
            if (b.hit.input) b.hit.input.enabled = isValid;
            if (!isValid) return;

            const isBonus = isBonusLevel(floorId);
            const exists = Boolean(this.scene.levelsById?.[floorId]);
            const unlocked = exists && this.progress.isLevelUnlocked(floorId);
            const isCurrent = floorId === currentFloor;
            const floorTitle = formatFloorLabel(floorId);
            const reqLevel = isBonus ? getBonusUnlockLevel(floorId) : floorId - 1;

            if (exists && !unlocked) {
                const order = getFloorOrder(floorId);
                if (order < firstLockedOrder) {
                    firstLockedOrder = order;
                    firstLockedFloor = floorId;
                }
            }

            b.btnBg.clear();

            if (!exists) {
                b.btnBg.fillStyle(0x0b1120, 0.92).fillRoundedRect(12, b.y, b.btnW, b.btnH, 8);
                b.btnBg.lineStyle(1.4, 0x334155, 0.8).strokeRoundedRect(12, b.y, b.btnW, b.btnH, 8);
                b.label.setText(isBonus ? `★ ${floorTitle}` : floorTitle);
                b.label.setColor('#64748b');
                b.subLabel.setText('COMING SOON');
                b.subLabel.setColor('#475569');
                return;
            }

            const fillColor = isCurrent
                ? (isBonus ? 0x4c1d95 : 0x1e3a8a)
                : (unlocked ? (isBonus ? 0x2e1065 : 0x1e293b) : 0x111827);
            const strokeColor = isCurrent
                ? 0xfbbf24
                : (unlocked ? (isBonus ? 0xc084fc : 0x34d399) : (isBonus ? 0x6d28d9 : 0x475569));

            b.btnBg.fillStyle(fillColor, 0.95).fillRoundedRect(12, b.y, b.btnW, b.btnH, 8);
            b.btnBg.lineStyle(1.6, strokeColor, 0.9).strokeRoundedRect(12, b.y, b.btnW, b.btnH, 8);

            if (!unlocked) {
                b.label.setText(`🔒 ${floorTitle}`);
                b.label.setColor('#94a3b8');
                b.subLabel.setText(`Beat Level ${reqLevel} first`);
                b.subLabel.setColor('#f87171');
            } else if (isCurrent) {
                b.label.setText(isBonus ? `★ ${floorTitle}` : floorTitle);
                b.label.setColor('#fef08a');
                b.subLabel.setText('CURRENT FLOOR');
                b.subLabel.setColor('#fde68a');
            } else if (isBonus) {
                b.label.setText(`★ ${floorTitle}`);
                b.label.setColor('#e9d5ff');
                b.subLabel.setText('BONUS HUB');
                b.subLabel.setColor('#d8b4fe');
            } else {
                b.label.setText(floorTitle);
                b.label.setColor('#6ee7b7');
                b.subLabel.setText('UNLOCKED');
                b.subLabel.setColor('#34d399');
            }
        });

        if (this.elevatorHintText) {
            this.elevatorHintText.setColor('#94a3b8');
            if (firstLockedFloor !== null) {
                const reqLevel = isBonusLevel(firstLockedFloor)
                    ? getBonusUnlockLevel(firstLockedFloor)
                    : firstLockedFloor - 1;
                this.elevatorHintText.setText(
                    `Complete Level ${reqLevel} to unlock ${formatFloorLabel(firstLockedFloor)}`
                );
            } else {
                this.elevatorHintText.setText('Select a floor');
            }
        }
    }

    setElevatorVisible(visible) {
        const nextVisible = Boolean(visible);
        if (nextVisible && !this.elevatorVisible) {
            const currentFloor = this.scene.currentLevelData?.id || 1;
            this.elevatorPage = getPageForLevel(currentFloor);
            this._layoutElevatorPanel(this.scene.scale.width, this.scene.scale.height);
        }
        this.elevatorVisible = nextVisible;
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
        this._layoutElevatorPanel(w, h);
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

        const displayedGold = this._rollingGold !== null ? this._rollingGold : p.gold;
        this._updateGoldText(displayedGold);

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
        if (this.elevatorVisible) {
            this.refreshElevatorSelector();
        }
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
        this.clearRewardFx();
        if (this._hudSparkEmitter) {
            this._hudSparkEmitter.destroy();
            this._hudSparkEmitter = null;
        }
        this.scene.scale.off('resize', this.onResize, this);
    }
}