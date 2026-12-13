import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { CloneRunner } from '../entities/CloneRunner.js';
import {
    LEVEL_1,
    LEVEL1_ENTRY_X,
    LEVEL1_RESPAWN,
    LEVEL2_HUB_SPAWN,
    ELEVATOR_ZONE
} from '../levels/level1.js';
import { formatRunTime, formatGold } from '../ui/RecordScreen.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { ProgressManager } from '../managers/ProgressManager.js';
import { LevelBuilder } from '../world/LevelBuilder.js';
import { GameHUD } from '../ui/GameHUD.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL
import { DevToolsPanel } from '../devtools/DevToolsPanel.js'; // DEVTOOL

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.currentLevelData = LEVEL_1;
        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.clones = [];
        this.progress = new ProgressManager();
    }

    get gold() { return this.progress.gold; }
    set gold(v) { this.progress.gold = v; }
    get goldUpgradeLevel() { return this.progress.goldUpgradeLevel; }
    get cloneUpgradeLevel() { return this.progress.cloneUpgradeLevel; }
    get cloneGoldUpgradeLevel() { return this.progress.cloneGoldUpgradeLevel; }
    get goldPerRun() { return this.progress.goldPerRun; }
    get cloneCount() { return this.progress.cloneCount; }
    get cloneGoldPerRun() { return this.progress.cloneGoldPerRun; }
    get bestTimeMs() { return this.progress.bestTimeMs; }
    get bestRunRecording() { return this.progress.bestRunRecording; }

    init(data) {
        if (data?.levelData) {
            this.currentLevelData = data.levelData;
        }
        this.levelCompleted = false;
        this.isDead = false;
        this.jumpWasDown = false;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];
        this.dashCooldownMs = 0;
        this.unsubscribeSettings = null;
        this.onVisibilityChange = null;
    }

    preload() {
        if (!this.textures.exists('particle_soft')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
            g.generateTexture('particle_soft', 16, 16);
            g.destroy();
        }
    }

    create() {
        const level = this.currentLevelData;
        this.progress.load();
        this.builder = new LevelBuilder(this);

        this.physics.world.setBounds(0, -500, level.worldWidth, level.worldHeight + 700);
        this.builder.createCasinoBackground(level);

        this.levelVisuals = this.add.container(0, 0).setDepth(5);
        this.campaignDecorContainer = this.add.container(0, 0).setDepth(2);
        this.campaignForegroundContainer = this.add.container(0, 0).setDepth(8);

        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.clones = [];
        this.goalContainer = null;
        this.recordScreen = null;

        this.builder.createCampaignDecor(this.progress);

        this.player = new CoinPlayer(this, level.spawn.x, level.spawn.y);
        this.syncClones(true);

        this.builder.buildLevelEntities(level, this.progress);
        this.setupCamera(level);

        this.hud = new GameHUD(this, this.progress);
        this.refreshAllUI();
        this.setupInputs();

        cgSDK.setGameContext({ level: level.id });
        cgSDK.gameplayStart();
        this.unsubscribeSettings = cgSDK.onSettingsChange(() => this.hud.refreshMuteButton());

        this.onVisibilityChange = () => {
            if (document.hidden) {
                cgSDK.gameplayStop();
            } else if (!this.levelCompleted && !this.physics.world.isPaused) {
                cgSDK.gameplayStart();
            }
        };
        document.addEventListener('visibilitychange', this.onVisibilityChange);

        this.levelEditor = new LevelEditor(this, {
            showLauncher: false,
            onQuit: () => this.devToolsPanel?.setVisible(true)
        }); // DEVTOOL
        this.devToolsPanel = new DevToolsPanel(this, this.levelEditor); // DEVTOOL

        this.events.once('shutdown', () => {
            this.hud?.destroy();
            if (this.unsubscribeSettings) {
                this.unsubscribeSettings();
                this.unsubscribeSettings = null;
            }
            if (this.onVisibilityChange) {
                document.removeEventListener('visibilitychange', this.onVisibilityChange);
                this.onVisibilityChange = null;
            }
            cgSDK.gameplayStop();
            cgSDK.clearGameContext();
            this.devToolsPanel?.destroy(); // DEVTOOL
            this.levelEditor?.destroy(); // DEVTOOL
        });
    }

    isCampaignMap(level = this.currentLevelData) {
        return Boolean(level && level.name === 'Velvet Stage' && (!this.levelEditor || !this.levelEditor.isEditorActive));
    }

    travelToLevelFloor(floorNum) {
        if (!this.progress.isLevelUnlocked(floorNum)) return;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];

        if (floorNum === 2) {
            this.player.resetState(LEVEL2_HUB_SPAWN.x, LEVEL2_HUB_SPAWN.y);
        } else {
            this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
        }
        this.hud.syncVisibility();
    }

    updateElevatorProximity() {
        if (!this.isCampaignMap() || this.inLevel) {
            this.hud.setElevatorVisible(false);
            return;
        }
        const insideX = Math.abs(this.player.x - ELEVATOR_ZONE.x) <= ELEVATOR_ZONE.width * 0.5 + 16;
        const insideY = this.player.y >= ELEVATOR_ZONE.y - ELEVATOR_ZONE.height - 20 && this.player.y <= ELEVATOR_ZONE.y + 12;
        this.hud.setElevatorVisible(insideX && insideY);
    }

    syncClones(resetSchedule = true) {
        const shouldRun = this.isCampaignMap() && this.progress.bestTimeMs !== null && this.progress.bestRunRecording.length > 0;
        if (!shouldRun) {
            this.clones.forEach((c) => c.clearRun());
            return;
        }

        const count = this.progress.cloneCount;
        while (this.clones.length < count) {
            this.clones.push(new CloneRunner(this));
        }
        for (let i = count; i < this.clones.length; i++) {
            this.clones[i].clearRun();
        }

        if (resetSchedule) {
            const intervalMs = this.progress.bestTimeMs / count;
            for (let i = 0; i < count; i++) {
                this.clones[i].setRun(this.progress.bestRunRecording, this.progress.bestTimeMs, i * intervalMs);
            }
        } else {
            for (let i = 0; i < count; i++) {
                const c = this.clones[i];
                if (c.activeRun && !c.waitingToStart) {
                    c.setVisible(true);
                    c.groundShadow.setVisible(true);
                }
            }
        }
    }

    refreshAllUI() {
        this.hud?.refreshAll();
    }

    addGold(amount, popHud = true) {
        if (!this.progress.addGold(amount)) return;
        this.refreshAllUI();
        if (popHud) this.hud?.popGoldHud();
    }

    resetGameProgress() {
        this.progress.clearStorage();
        this.levelCompleted = false;
        this.isDead = false;
        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
    }

    setupCamera(level) {
        this.cameras.main.setBounds(0, 0, level.worldWidth, level.worldHeight);
        if (level.worldWidth > this.scale.width || level.worldHeight > this.scale.height) {
            this.cameras.main.startFollow(this.player, false, 0.14, 0.14);
            this.cameras.main.setFollowOffset(-50, 30);
        } else {
            this.cameras.main.stopFollow();
            this.cameras.main.setScroll(0, 0);
        }
    }

    rebuildLevelFromEditor(newLevelData, resetPlayer = false) {
        this.currentLevelData = newLevelData;
        this.physics.world.setBounds(0, -500, newLevelData.worldWidth, newLevelData.worldHeight + 700);

        this.levelVisuals.removeAll(true);
        this.activeColliders = [];
        this.upgradeBlocks.forEach((ub) => ub.destroy());
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform.clear();

        if (this.goalContainer) {
            this.goalContainer.destroy();
            this.goalContainer = null;
        }

        const showCampaign = this.isCampaignMap(newLevelData);
        this.campaignDecorContainer?.setVisible(showCampaign);
        this.campaignForegroundContainer?.setVisible(showCampaign);
        this.recordScreen?.setVisible(showCampaign);

        if (!showCampaign) {
            this.clones.forEach((c) => {
                c.setVisible(false);
                c.groundShadow.setVisible(false);
            });
        } else {
            this.syncClones(false);
        }

        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];

        this.builder.buildLevelEntities(newLevelData, this.progress);
        this.cameras.main.setBounds(0, 0, newLevelData.worldWidth, newLevelData.worldHeight);
        this.refreshAllUI();

        if (resetPlayer && newLevelData.spawn) {
            this.player.resetState(newLevelData.spawn.x, newLevelData.spawn.y);
        }
    }

    handleBlockHitFromBelow(platformData) {
        const ub = this.upgradeBlockByPlatform.get(platformData);
        if (!ub) return;

        ub.tryHitFromBelow(this.progress.gold, (cost, nextLevel) => {
            this.progress.applyUpgrade(ub.upgradeId, cost, nextLevel);
            if (ub.upgradeId === 'clone_count' || ub.upgradeId === 'clone_gold_global_50') {
                this.syncClones(true);
            }
            this.refreshAllUI();
        });
    }

    checkGoalOverlap() {
        const goal = this.currentLevelData.goal;
        if (!goal || this.levelCompleted || this.isDead) return;

        const playerCenterY = this.player.y - this.player.capsuleHeight * 0.5;
        if (Math.abs(this.player.x - goal.x) <= 34 && Math.abs(playerCenterY - goal.y) <= 48) {
            this.handleLevelComplete();
        }
    }

    handleSpikeHit() {
        if (this.isDead || this.levelCompleted) return;
        this.isDead = true;

        const wasInCampaignLevel = this.isCampaignMap() && (this.inLevel || this.player.x >= LEVEL1_ENTRY_X - 40);
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];
        this.hud.syncVisibility();

        soundFX.playHurt();
        this.cameras.main.shake(180, 0.012);

        const burst = this.add.particles(this.player.x, this.player.y - 28, 'particle_soft', {
            speed: { min: 80, max: 240 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [0xfbbf24, 0xef4444, 0xffffff],
            lifespan: 380,
            quantity: 16,
            emitting: false
        }).setDepth(20);
        burst.explode(16);

        this.player.setVisible(false);
        this.player.vx = 0;
        this.player.vy = 0;

        this.time.delayedCall(420, () => {
            burst.destroy();
            this.player.setVisible(true);
            this.respawnPlayer(wasInCampaignLevel);
            this.isDead = false;
        });
    }

    setupInputs() {
        this.keys = this.input.keyboard.addKeys({
            leftArrow: Phaser.Input.Keyboard.KeyCodes.LEFT,
            rightArrow: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            upArrow: Phaser.Input.Keyboard.KeyCodes.UP,
            a: Phaser.Input.Keyboard.KeyCodes.A,
            q: Phaser.Input.Keyboard.KeyCodes.Q,
            d: Phaser.Input.Keyboard.KeyCodes.D,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            z: Phaser.Input.Keyboard.KeyCodes.Z,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
            r: Phaser.Input.Keyboard.KeyCodes.R
        });
    }

    triggerDashIfUnlocked() {
        if (!this.progress.hasDash || this.dashCooldownMs > 0) return;
        const dir = this.player.facing || 1;
        this.player.vx = dir * 680;
        this.dashCooldownMs = 450;
        soundFX.playJump?.();
    }

    spawnCelebrationText(x, y, text, color = '#fef08a') {
        const label = this.add.text(x, y, text, {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '18px',
            fontWeight: '900',
            color,
            stroke: '#0f172a',
            strokeThickness: 4,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5).setDepth(35);

        this.tweens.add({
            targets: label,
            y: y - 48,
            alpha: 0,
            duration: 1050,
            ease: 'Cubic.easeOut',
            onComplete: () => label.destroy()
        });
    }

    handleLevelComplete() {
        if (this.levelCompleted || this.isDead) return;
        this.levelCompleted = true;

        const campaign = this.isCampaignMap();
        const finalTimeMs = Math.max(100, this.levelRunTimeMs);

        if (campaign && this.currentRunRecording.length > 0) {
            this.currentRunRecording.push(this._capturePlayerFrame(finalTimeMs));
        }

        this.inLevel = false;
        this.levelRunTimeMs = 0;

        cgSDK.gameplayStop();
        cgSDK.happytime();
        soundFX.playWin();

        const goal = this.currentLevelData.goal;
        if (goal) {
            const winBurst = this.add.particles(goal.x, goal.y, 'particle_soft', {
                speed: { min: 90, max: 240 },
                scale: { start: 0.9, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [0xfbbf24, 0xfef08a, 0x34d399],
                lifespan: 460,
                quantity: 20,
                emitting: false
            }).setDepth(25);
            winBurst.explode(20);
            this.time.delayedCall(500, () => winBurst.destroy());
        }

        if (campaign) {
            const completedLevelId = this.currentLevelData.id || 1;
            this.progress.markLevelCompleted(completedLevelId);
            cgSDK.reportGameCompletedPercentage(100);

            const isNewRecord = this.progress.tryUpdateRecord(finalTimeMs, this.currentRunRecording);
            if (isNewRecord) {
                this.syncClones(true);
                this.recordScreen?.flashNewRecord();
            }

            this.addGold(this.progress.goldPerRun, false);

            if (goal) {
                this.spawnCelebrationText(goal.x, goal.y - 42, `+${this.progress.goldPerRun} GOLD! (${formatRunTime(finalTimeMs)})`, '#fef08a');
                if (isNewRecord) {
                    this.spawnCelebrationText(goal.x, goal.y - 70, '★ NEW RECORD! ★', '#34d399');
                }
            }
        }

        this.currentRunRecording = [];
        this.hud.syncVisibility();

        this.time.delayedCall(950, () => {
            this.respawnPlayer(campaign);
            this.levelCompleted = false;
            cgSDK.gameplayStart();
        });
    }

    respawnPlayer(atLevelEntrance = false) {
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];
        this.hud.syncVisibility();

        if (atLevelEntrance && this.isCampaignMap()) {
            this.player.resetState(LEVEL1_RESPAWN.x, LEVEL1_RESPAWN.y);
            this.player.facing = 1;
            this.player.turnAngle = 1;
        } else {
            this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
        }
    }

    _capturePlayerFrame(t) {
        return {
            t,
            x: this.player.x,
            y: this.player.y,
            vx: this.player.vx,
            vy: this.player.vy,
            facing: this.player.facing,
            isGrounded: this.player.isGrounded
        };
    }

    updateLevelRunTracking(dtMs) {
        if (!this.isCampaignMap()) return;

        if (!this.inLevel) {
            if (this.player.x >= LEVEL1_ENTRY_X && this.player.x < LEVEL1_ENTRY_X + 1280) {
                this.inLevel = true;
                this.levelRunTimeMs = 0;
                this.currentRunRecording = [this._capturePlayerFrame(0)];
                this.hud.setTimerMs(0);
                this.hud.syncVisibility();
            }
            return;
        }

        if (this.player.x < LEVEL1_ENTRY_X - 28) {
            this.inLevel = false;
            this.levelRunTimeMs = 0;
            this.currentRunRecording = [];
            this.hud.syncVisibility();
            return;
        }

        this.levelRunTimeMs += dtMs;
        this.hud.setTimerMs(this.levelRunTimeMs);
        this.currentRunRecording.push(this._capturePlayerFrame(this.levelRunTimeMs));
    }

    updateClones(dtMs) {
        if (!this.isCampaignMap() || this.clones.length === 0) return;

        for (let i = 0; i < this.clones.length; i++) {
            const clone = this.clones[i];
            if (!clone.activeRun) continue;

            clone.update(dtMs, this.activeColliders, (gx, gy) => {
                this.addGold(this.progress.cloneGoldPerRun, true);

                const miniBurst = this.add.particles(gx, gy - 26, 'particle_soft', {
                    speed: { min: 40, max: 110 },
                    scale: { start: 0.55, end: 0 },
                    alpha: { start: 0.9, end: 0 },
                    tint: [0x38bdf8, 0xfbbf24],
                    lifespan: 320,
                    quantity: 8,
                    emitting: false
                }).setDepth(20);
                miniBurst.explode(8);
                this.time.delayedCall(350, () => miniBurst.destroy());

                this.spawnCelebrationText(gx, gy - 44, `+${formatGold(this.progress.cloneGoldPerRun)} Gold`, '#67e8f9');
            });
        }
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);
        if (this.dashCooldownMs > 0) {
            this.dashCooldownMs = Math.max(0, this.dashCooldownMs - clampedDelta);
        }

        this.levelEditor?.update(clampedDelta); // DEVTOOL
        this.hud.syncVisibility();

        if (this.physics.world.isPaused) return;

        this.updateClones(clampedDelta);
        if (this.isDead || this.levelCompleted) return;

        this.hud.updateTouchInputState();
        const touch = this.hud.touchInput;

        const inLevelZone = this.isCampaignMap() && (this.inLevel || this.player.x >= LEVEL1_ENTRY_X - 40);
        const respawnPressed = Phaser.Input.Keyboard.JustDown(this.keys.r) || touch.respawnJustPressed;
        touch.respawnJustPressed = false;
        if (this.player.y > this.currentLevelData.worldHeight + 90 || respawnPressed) {
            this.respawnPlayer(inLevelZone);
        }

        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown || touch.left;
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown || touch.right;
        const jumpDown = this.keys.upArrow.isDown || this.keys.w.isDown || this.keys.z.isDown || touch.jump;
        const dashPressed = Phaser.Input.Keyboard.JustDown(this.keys.space) || touch.dashJustPressed;
        touch.dashJustPressed = false;

        if (dashPressed) {
            this.triggerDashIfUnlocked();
        }

        const inputState = {
            left,
            right,
            jumpDown,
            jumpJustPressed: jumpDown && !this.jumpWasDown,
            jumpJustReleased: !jumpDown && this.jumpWasDown
        };
        this.jumpWasDown = jumpDown;

        this.player.update(
            clampedDelta,
            inputState,
            this.activeColliders,
            this.currentLevelData.worldWidth,
            () => this.handleSpikeHit(),
            (p) => this.handleBlockHitFromBelow(p)
        );

        this.updateElevatorProximity();
        this.updateLevelRunTracking(clampedDelta);
        this.checkGoalOverlap();
    }
}