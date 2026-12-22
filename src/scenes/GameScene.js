import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { CloneRunner } from '../entities/CloneRunner.js';
import { LEVEL_1 } from '../levels/level1.js';
import { LEVEL_2 } from '../levels/level2.js';
import { LEVEL_3 } from '../levels/level3.js';
import { LEVEL_4 } from '../levels/level4.js';
import { LEVEL_5 } from '../levels/level5.js';
import { LEVEL_6 } from '../levels/level6.js';
import { LEVEL_7 } from '../levels/level7.js';
import { LEVEL_8 } from '../levels/level8.js';
import { LEVEL_9 } from '../levels/level9.js';
import { LEVEL_10 } from '../levels/level10.js';
import { LEVEL_11 } from '../levels/level11.js';
import { LEVEL_12 } from '../levels/level12.js';
import { LEVEL_13 } from '../levels/level13.js';
import { LEVEL_14 } from '../levels/level14.js';
import { LEVEL_15 } from '../levels/level15.js';
import { LEVEL_BONUS_1 } from '../levels/levelBonus1.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import {
    ProgressManager,
    MAX_AVAILABLE_LEVEL,
    computeNextClonePhase,
    getFirstClearBonus,
    normalizeLevelId,
    isBonusLevel,
    getFloorOrder,
    getAdjacentLevelId,
    formatFloorLabel,
    formatFloorShortLabel
} from '../managers/ProgressManager.js';
import { LevelBuilder } from '../world/LevelBuilder.js';
import { GameHUD } from '../ui/GameHUD.js';
import { formatGold, UI_FONT, getTextResolution } from '../ui/RecordScreen.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL
import { DevToolsPanel } from '../devtools/DevToolsPanel.js'; // DEVTOOL

const REPLAY_SAMPLE_INTERVAL_MS = 40;

const CAMERA_FOLLOW_OFFSET_X = -50;
const CAMERA_FOLLOW_OFFSET_Y = 28;
const CAMERA_FOLLOW_SPEED_X = 12;
const CAMERA_FOLLOW_FAST_SPEED_X = 36;
const CAMERA_FAST_VELOCITY_X_THRESHOLD = 300;
const CAMERA_FOLLOW_SPEED_Y = 18;
const CAMERA_FOLLOW_FALL_SPEED_Y = 32;
const CAMERA_FALL_VELOCITY_THRESHOLD = 180;

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.levelsById = {
            1: LEVEL_1,
            2: LEVEL_2,
            3: LEVEL_3,
            4: LEVEL_4,
            5: LEVEL_5,
            6: LEVEL_6,
            7: LEVEL_7,
            8: LEVEL_8,
            9: LEVEL_9,
            10: LEVEL_10,
            11: LEVEL_11,
            12: LEVEL_12,
            13: LEVEL_13,
            14: LEVEL_14,
            15: LEVEL_15,
            bonus_1: LEVEL_BONUS_1
        };
        this.currentLevelData = LEVEL_1;
        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.clones = [];
        this.progress = new ProgressManager();
    }

    get currentLevelId() {
        return this.currentLevelData?.id || 1;
    }

    get gold() { return this.progress.gold; }
    set gold(v) { this.progress.gold = v; }
    get goldUpgradeLevel() { return this.progress.getUpgradeLevel('gold_per_run', this.currentLevelId); }
    get cloneUpgradeLevel() { return this.progress.getUpgradeLevel('clone_count', this.currentLevelId); }
    get cloneGoldUpgradeLevel() { return this.progress.getUpgradeLevel('clone_gold', this.currentLevelId); }
    get goldPerRun() { return this.progress.getGoldPerRun(this.currentLevelId); }
    get cloneCount() { return this.progress.getCloneCount(this.currentLevelId); }
    get cloneGoldPerRun() { return this.progress.getCloneGoldPerRun(this.currentLevelId); }
    get bestTimeMs() { return this.progress.getBestTimeMs(this.currentLevelId); }
    get bestRunRecording() { return this.progress.getBestRunRecording(this.currentLevelId); }

    init(data) {
        if (data?.levelData) {
            this.currentLevelData = data.levelData;
        }
        this.arrivingFromFloor = data?.arrivingFromFloor || null;
        this.levelCompleted = false;
        this.isDead = false;
        this.isRidingElevator = false;
        this.jumpWasDown = false;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;
        this.currentRunRecording = [];
        this.activeWorldFx = new Set();
        this._pendingActionTimer = null;
        this._elevatorArrivalTimer = null;
        this._pendingDeathBurst = null;
        this.unsubscribeSettings = null;
        this.onVisibilityChange = null;
        this.onPageHide = null;
        this._activeCameraWidth = null;
        this._activeCameraHeight = null;
        this._isCameraFollowing = false;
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

        const arrivingViaElevator = Boolean(this.arrivingFromFloor && level.hub?.elevatorZone);
        this.builder.createCampaignDecor(this.progress, arrivingViaElevator);

        const spawnPos = arrivingViaElevator
            ? { x: level.hub.elevatorZone.x, y: level.hub.elevatorZone.y }
            : level.spawn;

        this.player = new CoinPlayer(this, spawnPos.x, spawnPos.y);
        this.player.unlockAbility('dash', this.progress.hasDash);
        this.player.unlockAbility('wallJump', this.progress.hasWallJump);
        this.syncClones(true);

        this.builder.buildLevelEntities(level, this.progress);
        this.setupCamera(level);

        this.hud = new GameHUD(this, this.progress);
        this.refreshAllUI();
        this.setupInputs();

        cgSDK.setGameContext({ level: level.id });

        if (arrivingViaElevator) {
            this.isRidingElevator = true;
            this.hud.syncVisibility();
            soundFX.playElevatorArrive();
            this._elevatorArrivalTimer = this.time.delayedCall(120, () => {
                this._elevatorArrivalTimer = null;
                this.builder.setElevatorDoorsClosed(false, 260, () => {
                    this.isRidingElevator = false;
                    this.jumpWasDown = Boolean(
                        this.keys && (
                            this.keys.upArrow.isDown ||
                            this.keys.w.isDown ||
                            this.keys.z.isDown ||
                            this.hud?.touchInput?.jump
                        )
                    );
                    if (this.player) this.player.jumpBufferTimer = 0;
                    this.hud.syncVisibility();
                    cgSDK.gameplayStart();
                });
            });
        } else {
            cgSDK.gameplayStart();
        }

        this.unsubscribeSettings = cgSDK.onSettingsChange(() => this.hud.refreshMuteButton());

        this.onVisibilityChange = () => {
            if (document.hidden) {
                this.progress.flushPendingSave(true);
                cgSDK.gameplayStop();
            } else if (!this.levelCompleted && !this.isRidingElevator && !this.physics.world.isPaused) {
                cgSDK.gameplayStart();
            }
        };
        document.addEventListener('visibilitychange', this.onVisibilityChange);

        this.onPageHide = () => {
            this.progress.flushPendingSave(true);
        };
        window.addEventListener('pagehide', this.onPageHide);

        this.levelEditor = new LevelEditor(this, {
            showLauncher: false,
            onQuit: () => this.devToolsPanel?.setVisible(true)
        }); // DEVTOOL
        this.devToolsPanel = new DevToolsPanel(this, this.levelEditor); // DEVTOOL

        this.events.once('shutdown', () => {
            if (this._pendingActionTimer) {
                this._pendingActionTimer.remove(false);
                this._pendingActionTimer = null;
            }
            if (this._elevatorArrivalTimer) {
                this._elevatorArrivalTimer.remove(false);
                this._elevatorArrivalTimer = null;
            }
            if (this._pendingDeathBurst) {
                this._pendingDeathBurst.destroy();
                this._pendingDeathBurst = null;
            }
            this.progress.flushPendingSave(true);
            this.clearWorldFx();
            this.hud?.destroy();
            if (this.unsubscribeSettings) {
                this.unsubscribeSettings();
                this.unsubscribeSettings = null;
            }
            if (this.onVisibilityChange) {
                document.removeEventListener('visibilitychange', this.onVisibilityChange);
                this.onVisibilityChange = null;
            }
            if (this.onPageHide) {
                window.removeEventListener('pagehide', this.onPageHide);
                this.onPageHide = null;
            }
            cgSDK.gameplayStop();
            cgSDK.clearGameContext();
            this.devToolsPanel?.destroy(); // DEVTOOL
            this.levelEditor?.destroy(); // DEVTOOL
        });
    }

    clearWorldFx() {
        if (!this.activeWorldFx) return;
        this.activeWorldFx.forEach((obj) => {
            if (obj && obj.active) obj.destroy();
        });
        this.activeWorldFx.clear();
    }

    cancelPendingActions() {
        if (this._pendingActionTimer) {
            this._pendingActionTimer.remove(false);
            this._pendingActionTimer = null;
        }
        if (this._elevatorArrivalTimer) {
            this._elevatorArrivalTimer.remove(false);
            this._elevatorArrivalTimer = null;
        }
        if (this._pendingDeathBurst) {
            this._pendingDeathBurst.destroy();
            this._pendingDeathBurst = null;
        }
        this.hud?.clearRewardFx?.();
        this.clearWorldFx();
        const cancelTargets = [
            this.player,
            this.cameras?.main,
            this.elevatorCabin,
            this.elevatorDoorContainer,
            this.elevatorShaftMask
        ].filter(Boolean);
        if (cancelTargets.length > 0) {
            this.tweens.killTweensOf(cancelTargets);
        }
        this.isDead = false;
        this.levelCompleted = false;
        this.isRidingElevator = false;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;
        this.currentRunRecording = [];
        this.hud?.setElevatorVisible(false);
    }

    getLevelUpgradeIds(level = this.currentLevelData) {
        const ids = new Set();
        (level?.platforms || []).forEach((p) => {
            if (p?.type !== 'upgrade_block') return;
            if (p.upgradeId) ids.add(p.upgradeId);
            if (p.id) ids.add(p.id);
        });
        if (level === this.currentLevelData && Array.isArray(this.upgradeBlocks)) {
            this.upgradeBlocks.forEach((ub) => {
                if (ub?.upgradeId) ids.add(ub.upgradeId);
            });
        }
        return [...ids];
    }

    refreshWorldDisplays() {
        this.upgradeBlocks?.forEach((ub) => {
            const lvl = this.progress.getUpgradeLevel(ub.upgradeId, ub.levelId);
            ub.refreshInfo?.(lvl, this.progress.gold);
        });
        if (this.recordScreen) {
            const lvlId = this.currentLevelId;
            this.recordScreen.updateData?.(
                this.progress.getBestTimeMs(lvlId),
                this.progress.getCloneGoldPerRun(lvlId),
                this.progress.getGoldPerRun(lvlId)
            );
        }
    }

    getAvailableLevels() {
        return Object.keys(this.levelsById)
            .map((key) => normalizeLevelId(key))
            .sort((a, b) => getFloorOrder(a) - getFloorOrder(b))
            .map((id) => {
                const lvl = this.levelsById[id];
                const prefix = isBonusLevel(id) ? formatFloorLabel(id) : `Lvl ${id}`;
                return {
                    id,
                    label: lvl?.name ? `${prefix} - ${lvl.name}` : prefix
                };
            });
    }

    getLevelEntrancePosition(level = this.currentLevelData) {
        const hub = level?.hub;
        if (hub?.hasStage === false) {
            return { x: level.spawn.x, y: level.spawn.y };
        }
        if (hub?.respawn) {
            return { x: hub.respawn.x, y: hub.respawn.y };
        }
        if (hub?.entryX != null) {
            return { x: Math.max(40, hub.entryX - 60), y: level.spawn.y };
        }
        return { x: level.spawn.x, y: level.spawn.y };
    }

    teleportToLevel(levelId) {
        if (this.levelEditor?.isEditorActive) return;

        const targetId = normalizeLevelId(levelId);
        const targetLevel = this.levelsById[targetId];
        if (!targetLevel) return;

        const wasRidingElevator = this.isRidingElevator;
        this.cancelPendingActions();
        this.tweens.killAll();

        if (wasRidingElevator) {
            this.progress.snapshotLevelCloneTimers(this.currentLevelId, this.clones);
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: null });
            return;
        }

        const entrancePos = this.getLevelEntrancePosition(targetLevel);

        if (targetId !== this.currentLevelId) {
            this.progress.snapshotLevelCloneTimers(this.currentLevelId, this.clones);
            this.currentLevelData = targetLevel;
            this.physics.world.setBounds(0, -500, targetLevel.worldWidth, targetLevel.worldHeight + 700);

            this.levelVisuals.removeAll(true);
            this.campaignDecorContainer.removeAll(true);
            this.campaignForegroundContainer.removeAll(true);
            this.activeColliders = [];
            this.upgradeBlocks.forEach((ub) => ub.destroy());
            this.upgradeBlocks = [];
            this.upgradeBlockByPlatform.clear();

            if (this.goalContainer) {
                this.goalContainer.destroy();
                this.goalContainer = null;
            }
            if (this.recordScreen) {
                this.recordScreen.destroy();
                this.recordScreen = null;
            }

            this.builder.createCampaignDecor(this.progress, false);
            this.builder.buildLevelEntities(targetLevel, this.progress);
            this.syncClones(true);
            cgSDK.setGameContext({ level: targetLevel.id });
        }

        this.player.setVisible(true);
        this.player.resetState(entrancePos.x, entrancePos.y);
        this.player.facing = 1;
        this.player.turnAngle = 1;

        this._activeCameraWidth = null;
        this._activeCameraHeight = null;
        this.setupCamera(targetLevel);
        this.cameras.main.centerOn(this.player.x - CAMERA_FOLLOW_OFFSET_X, this.player.y - CAMERA_FOLLOW_OFFSET_Y);
        this.refreshAllUI();
        this.refreshWorldDisplays();
        cgSDK.gameplayStart();
    }

    unlockAllLevels() {
        this.progress.unlockAllLevels();
        this.refreshAllUI();
        this.refreshWorldDisplays();
        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, '🔓 ALL LEVELS UNLOCKED!', '#67e8f9');
        }
    }

    maxCurrentLevel() {
        const levelId = this.currentLevelId;
        const levelUpgradeIds = this.getLevelUpgradeIds(this.currentLevelData);

        this.progress.maxLevelUpgrades(levelId, levelUpgradeIds);
        this.player?.unlockAbility('dash', this.progress.hasDash);
        this.player?.unlockAbility('wallJump', this.progress.hasWallJump);
        this.syncClones(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, `⬆️ ${formatFloorLabel(levelId)} MAXED!`, '#c4b5fd');
        }
    }

    maxAllLevels() {
        const extraUpgradeIdsByLevel = {};
        Object.keys(this.levelsById).forEach((key) => {
            const id = normalizeLevelId(key);
            extraUpgradeIdsByLevel[id] = this.getLevelUpgradeIds(this.levelsById[id]);
        });

        this.progress.maxAllLevelsUpgrades(extraUpgradeIdsByLevel);
        this.player?.unlockAbility('dash', this.progress.hasDash);
        this.player?.unlockAbility('wallJump', this.progress.hasWallJump);
        this.syncClones(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, '👑 ALL LEVELS MAXED!', '#c7d2fe');
        }
    }

    isCampaignMap(level = this.currentLevelData) {
        return Boolean(level && level.hub && (!this.levelEditor || !this.levelEditor.isEditorActive));
    }

    getActiveCameraHeight(level = this.currentLevelData) {
        const hub = level?.hub;
        if (!this.isCampaignMap(level) || !hub) {
            return level.worldHeight;
        }
        const hubH = hub.height || 720;
        if (!this.player || hub.hasStage === false || hub.entryX == null || this.player.x < hub.entryX) {
            return hubH;
        }
        const floorMargin = level.cameraFloorMargin ?? Math.round(hubH * 0.52);
        return Math.max(hubH, Math.min(level.worldHeight, Math.round(this.player.y + floorMargin)));
    }

    updateCameraZoneBounds() {
        const level = this.currentLevelData;
        if (!level) return;
        const targetW = level.worldWidth;
        const targetH = this.getActiveCameraHeight(level);
        if (this._activeCameraWidth !== targetW || this._activeCameraHeight !== targetH) {
            this._activeCameraWidth = targetW;
            this._activeCameraHeight = targetH;
            this.cameras.main.setBounds(0, 0, targetW, targetH);
        }
    }

    updateCameraFollow(dtMs) {
        if (!this.player || !this._isCameraFollowing || this.isRidingElevator || this.levelEditor?.isEditorActive) return;

        const absVx = Math.abs(this.player.vx);
        const fastXRatio = absVx > CAMERA_FAST_VELOCITY_X_THRESHOLD
            ? Phaser.Math.Clamp((absVx - CAMERA_FAST_VELOCITY_X_THRESHOLD) / 500, 0, 1)
            : 0;
        const speedX = Phaser.Math.Linear(CAMERA_FOLLOW_SPEED_X, CAMERA_FOLLOW_FAST_SPEED_X, fastXRatio);

        const isFalling = !this.player.isGrounded && this.player.vy > CAMERA_FALL_VELOCITY_THRESHOLD;
        const fallRatio = isFalling
            ? Phaser.Math.Clamp((this.player.vy - CAMERA_FALL_VELOCITY_THRESHOLD) / 500, 0, 1)
            : 0;
        const speedY = Phaser.Math.Linear(CAMERA_FOLLOW_SPEED_Y, CAMERA_FOLLOW_FALL_SPEED_Y, fallRatio);

        const dtSec = dtMs / 1000;
        const lerpX = 1 - Math.exp(-speedX * dtSec);
        const lerpY = 1 - Math.exp(-speedY * dtSec);

        this.cameras.main.setLerp(lerpX, lerpY);
    }

    travelToLevelFloor(floorId) {
        if (this.isRidingElevator || this.isDead || this.levelCompleted) return;
        const targetFloor = normalizeLevelId(floorId);
        const currentFloor = this.currentLevelId;
        if (targetFloor === currentFloor) {
            this.hud.setElevatorVisible(false);
            return;
        }
        if (!this.progress.isLevelUnlocked(targetFloor)) return;

        const targetLevel = this.levelsById[targetFloor];
        if (!targetLevel) return;

        const elev = this.currentLevelData.hub?.elevatorZone;
        if (!elev || !this.elevatorCabin) {
            this.progress.snapshotLevelCloneTimers(currentFloor, this.clones);
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: currentFloor });
            return;
        }

        this.isRidingElevator = true;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;
        this.currentRunRecording = [];
        this.hud.setElevatorVisible(false);
        this.hud.syncVisibility();
        cgSDK.gameplayStop();

        const floorDelta = getFloorOrder(targetFloor) - getFloorOrder(currentFloor);
        const goingUp = floorDelta > 0;
        const verticalOffsetY = -floorDelta * 720;

        this.player.vx = 0;
        this.player.vy = 0;
        this.player.dashTimerMs = 0;
        this.player.jumpBufferTimer = 0;
        this.player.coyoteTimer = 0;
        this.player.wallCoyoteTimer = 0;
        this.player.facing = 1;
        this.player.turnAngle = 1;
        this.player.scaleXVisual = 1;
        this.player.scaleYVisual = 1;
        this.player.coinTilt = 0;
        this.player.groundShadow?.clear();
        this.player.animate(0, true);
        this.tweens.add({
            targets: this.player,
            x: elev.x,
            y: elev.y,
            duration: 150,
            ease: 'Quad.easeOut'
        });

        soundFX.playElevatorDoor();

        this.builder.setElevatorDoorsClosed(true, 250, () => {
            if (this.elevatorCabinDisplay) {
                const shortLbl = formatFloorShortLabel(targetFloor);
                this.elevatorCabinDisplay.setText(goingUp ? `▲ ${shortLbl}` : `▼ ${shortLbl}`);
            }

            this._isCameraFollowing = false;
            this.cameras.main.stopFollow();
            const currentHubH = this.currentLevelData.hub?.height || 720;
            const targetHubH = targetLevel.hub?.height || 720;
            const minCamY = Math.min(0, verticalOffsetY);
            const maxCamY = Math.max(currentHubH, verticalOffsetY + targetHubH);
            this._activeCameraWidth = null;
            this._activeCameraHeight = null;
            this.cameras.main.setBounds(0, minCamY, Math.max(this.currentLevelData.worldWidth, targetLevel.worldWidth), maxCamY - minCamY);

            soundFX.playElevatorMove(goingUp);

            const travelTargets = [
                this.elevatorCabin,
                this.elevatorDoorContainer,
                this.elevatorShaftMask,
                this.player
            ].filter(Boolean);

            this.tweens.add({
                targets: travelTargets,
                y: `+=${verticalOffsetY}`,
                duration: 1100,
                ease: 'Cubic.easeInOut'
            });

            this.tweens.add({
                targets: this.cameras.main,
                scrollX: 0,
                scrollY: verticalOffsetY,
                duration: 1100,
                ease: 'Cubic.easeInOut',
                onComplete: () => {
                    this.progress.snapshotLevelCloneTimers(currentFloor, this.clones);
                    this.scene.restart({
                        levelData: targetLevel,
                        arrivingFromFloor: currentFloor
                    });
                }
            });
        });
    }

    isPlayerInsideElevator() {
        const elev = this.currentLevelData.hub?.elevatorZone;
        if (!this.isCampaignMap() || this.inLevel || this.isRidingElevator || !elev || !this.player) {
            return false;
        }
        const insideX = Math.abs(this.player.x - elev.x) <= elev.width * 0.5 + 16;
        const insideY = this.player.y >= elev.y - elev.height - 20 && this.player.y <= elev.y + 12;
        return insideX && insideY;
    }

    updateElevatorProximity() {
        const isInside = this.isPlayerInsideElevator();
        this.hud.setElevatorVisible(isInside);

        if (isInside) {
            const currentFloor = this.currentLevelId;
            if (
                Phaser.Input.Keyboard.JustDown(this.keys.upArrow) ||
                Phaser.Input.Keyboard.JustDown(this.keys.w) ||
                Phaser.Input.Keyboard.JustDown(this.keys.z)
            ) {
                const nextFloor = getAdjacentLevelId(currentFloor, 1, this.levelsById);
                if (nextFloor !== null && this.progress.isLevelUnlocked(nextFloor)) {
                    this.travelToLevelFloor(nextFloor);
                }
            } else if (
                Phaser.Input.Keyboard.JustDown(this.keys.downArrow) ||
                Phaser.Input.Keyboard.JustDown(this.keys.s)
            ) {
                const prevFloor = getAdjacentLevelId(currentFloor, -1, this.levelsById);
                if (prevFloor !== null && this.progress.isLevelUnlocked(prevFloor)) {
                    this.travelToLevelFloor(prevFloor);
                }
            }
        }

        return isInside;
    }

    syncClones(resetSchedule = true) {
        const levelId = this.currentLevelId;
        const levelBestTime = this.progress.getBestTimeMs(levelId);
        const levelRecording = this.progress.getBestRunRecording(levelId);
        const hasStage = this.currentLevelData?.hub?.hasStage !== false;

        const shouldRun = this.isCampaignMap() && hasStage && levelBestTime !== null && levelRecording.length > 0;
        if (!shouldRun) {
            this.clones.forEach((c) => c.clearRun());
            return;
        }

        const count = this.progress.getCloneCount(levelId);
        while (this.clones.length < count) {
            this.clones.push(new CloneRunner(this));
        }
        for (let i = count; i < this.clones.length; i++) {
            this.clones[i].clearRun();
        }

        if (resetSchedule) {
            const savedTimers = this.progress.getLevelCloneTimers(levelId);
            for (let i = 0; i < count; i++) {
                const phase = savedTimers[i] ?? 0;
                if (phase < 0) {
                    this.clones[i].setRun(levelRecording, levelBestTime, -phase);
                } else {
                    this.clones[i].setRun(levelRecording, levelBestTime, 0);
                    this.clones[i].elapsedMs = phase % levelBestTime;
                }
            }
        } else {
            const activePhases = [];
            for (let i = 0; i < count; i++) {
                const c = this.clones[i];
                if (c.activeRun && c.durationMs === levelBestTime) {
                    const phase = c.waitingToStart
                        ? (levelBestTime - (c.startDelayMs % levelBestTime)) % levelBestTime
                        : c.elapsedMs % levelBestTime;
                    activePhases.push(phase);

                    if (!c.waitingToStart) {
                        const onScreen = c.isInCameraView();
                        c.setVisible(onScreen);
                        c.groundShadow.setVisible(onScreen);
                    }
                }
            }

            for (let i = 0; i < count; i++) {
                const c = this.clones[i];
                if (!c.activeRun || c.durationMs !== levelBestTime) {
                    const nextPhase = computeNextClonePhase(activePhases, levelBestTime);
                    activePhases.push(nextPhase);
                    const startDelayMs = nextPhase > 0 ? levelBestTime - nextPhase : 0;
                    c.setRun(levelRecording, levelBestTime, startDelayMs);
                }
            }
        }

        this.progress.snapshotLevelCloneTimers(levelId, this.clones);
    }

    refreshAllUI() {
        if (this.hud) {
            this.hud.refreshAll();
            return;
        }
        this.refreshWorldDisplays();
    }

    addGold(amount, popHud = true, immediateSave = false) {
        if (!this.progress.addGold(amount, immediateSave)) return;
        if (!popHud && this.hud) {
            this.hud._lastObservedGold = this.progress.gold;
        }
        this.refreshAllUI();
    }

    setGold(amount, immediateSave = true) {
        const nextGold = Math.max(0, Math.round((Number(amount) || 0) * 1000) / 1000);
        this.progress.gold = nextGold;
        this.progress.save(false, 1, immediateSave);
        if (this.hud) {
            this.hud._lastObservedGold = nextGold;
        }
        this.refreshAllUI();
        this.refreshWorldDisplays();
    }

    resetGameProgress() {
        const wasRidingElevator = this.isRidingElevator;
        this.progress.clearStorage();
        this.cancelPendingActions();

        if (wasRidingElevator) {
            this.scene.restart({ levelData: this.levelsById[1], arrivingFromFloor: null });
            return;
        }

        this.player.setVisible(true);
        this.player.unlockAbility('dash', false);
        this.player.unlockAbility('wallJump', false);

        if (this.currentLevelId !== 1) {
            this.teleportToLevel(1);
            return;
        }

        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();
        cgSDK.gameplayStart();
    }

    resetAfterLevel5() {
        const wasRidingElevator = this.isRidingElevator;
        this.progress.resetProgressKeepLevelsAndSkills(5);
        this.cancelPendingActions();

        const safeLevelId = (getFloorOrder(this.currentLevelId) > getFloorOrder(5) && !this.progress.isLevelUnlocked(this.currentLevelId))
            ? this.progress.unlockedLevel
            : this.currentLevelId;

        if (wasRidingElevator) {
            const targetLevel = this.levelsById[safeLevelId] || this.levelsById[1];
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: null });
            return;
        }

        this.player.setVisible(true);
        this.player.unlockAbility('dash', this.progress.hasDash);
        this.player.unlockAbility('wallJump', this.progress.hasWallJump);

        if (safeLevelId !== this.currentLevelId) {
            this.teleportToLevel(safeLevelId);
            return;
        }

        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();
        cgSDK.gameplayStart();
    }

    resetCurrentLevel() {
        const wasRidingElevator = this.isRidingElevator;
        const levelId = this.currentLevelId;
        const extraUpgradeIds = this.getLevelUpgradeIds(this.currentLevelData);

        this.progress.resetLevelProgress(levelId, extraUpgradeIds);
        this.cancelPendingActions();

        if (wasRidingElevator) {
            const targetId = this.progress.isLevelUnlocked(levelId) ? levelId : 1;
            const targetLevel = this.levelsById[targetId] || this.levelsById[1];
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: null });
            return;
        }

        this.player.setVisible(true);
        this.player.unlockAbility('dash', this.progress.hasDash);
        this.player.unlockAbility('wallJump', this.progress.hasWallJump);
        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, `↺ ${formatFloorLabel(levelId)} RESET`, '#fecdd3');
        }
        cgSDK.gameplayStart();
    }

    resetFromCurrentLevel() {
        const wasRidingElevator = this.isRidingElevator;
        const levelId = this.currentLevelId;
        const targetOrder = getFloorOrder(levelId);
        const extraIdsSet = new Set();

        Object.keys(this.levelsById).forEach((key) => {
            const id = normalizeLevelId(key);
            if (getFloorOrder(id) >= targetOrder) {
                this.getLevelUpgradeIds(this.levelsById[id]).forEach((uId) => extraIdsSet.add(uId));
            }
        });

        this.progress.resetFromLevelProgress(levelId, [...extraIdsSet]);
        this.cancelPendingActions();

        const safeLevelId = this.progress.isLevelUnlocked(levelId)
            ? levelId
            : this.progress.unlockedLevel;

        if (wasRidingElevator) {
            const targetLevel = this.levelsById[safeLevelId] || this.levelsById[1];
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: null });
            return;
        }

        this.player.setVisible(true);
        this.player.unlockAbility('dash', this.progress.hasDash);
        this.player.unlockAbility('wallJump', this.progress.hasWallJump);

        if (safeLevelId !== levelId) {
            this.teleportToLevel(safeLevelId);
            return;
        }

        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, `⏭️ ${formatFloorLabel(levelId)}+ RESET`, '#ffedd5');
        }
        cgSDK.gameplayStart();
    }

    setupCamera(level) {
        const activeHeight = this.getActiveCameraHeight(level);
        this._activeCameraWidth = level.worldWidth;
        this._activeCameraHeight = activeHeight;
        this.cameras.main.setBounds(0, 0, level.worldWidth, activeHeight);
        this._isCameraFollowing = level.worldWidth > this.scale.width || level.worldHeight > this.scale.height;
        if (this._isCameraFollowing) {
            const initLerpX = 1 - Math.exp(-CAMERA_FOLLOW_SPEED_X / 60);
            const initLerpY = 1 - Math.exp(-CAMERA_FOLLOW_SPEED_Y / 60);
            this.cameras.main.startFollow(this.player, false, initLerpX, initLerpY);
            this.cameras.main.setFollowOffset(CAMERA_FOLLOW_OFFSET_X, CAMERA_FOLLOW_OFFSET_Y);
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
        this.elevatorShaft?.setVisible(showCampaign);
        this.elevatorCabin?.setVisible(showCampaign);
        this.elevatorDoorContainer?.setVisible(showCampaign);
        this.elevatorShaftMask?.setVisible(showCampaign && Boolean(this.elevatorDoors?.isClosed));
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
        this._lastRecordedTimeMs = 0;
        this.currentRunRecording = [];

        this.builder.buildLevelEntities(newLevelData, this.progress);
        this._activeCameraWidth = null;
        this._activeCameraHeight = null;
        this.updateCameraZoneBounds();
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (resetPlayer && newLevelData.spawn) {
            this.player.resetState(newLevelData.spawn.x, newLevelData.spawn.y);
            this.updateCameraZoneBounds();
        }
    }

    handleBlockHitFromBelow(platformData) {
        const ub = this.upgradeBlockByPlatform.get(platformData);
        if (!ub) return;

        ub.tryHitFromBelow(this.progress.gold, (cost, nextLevel) => {
            this.progress.applyUpgrade(ub.upgradeId, cost, nextLevel, ub.levelId);
            if (ub.upgradeId === 'clone_count') {
                this.syncClones(false);
            } else if (ub.upgradeId === 'dash_unlock') {
                this.player.unlockAbility('dash', this.progress.hasDash);
            } else if (ub.upgradeId === 'walljump_unlock') {
                this.player.unlockAbility('wallJump', this.progress.hasWallJump);
            }
            this.refreshAllUI();
        });
    }

    checkGoalOverlap() {
        const goal = this.currentLevelData.goal;
        if (!goal || this.levelCompleted || this.isDead || this.isRidingElevator) return;

        const playerCenterY = this.player.y - this.player.capsuleHeight * 0.5;
        if (Math.abs(this.player.x - goal.x) <= 34 && Math.abs(playerCenterY - goal.y) <= 48) {
            this.handleLevelComplete();
        }
    }

    handleSpikeHit() {
        if (this.isDead || this.levelCompleted || this.isRidingElevator) return;
        this.isDead = true;

        if (this._pendingActionTimer) {
            this._pendingActionTimer.remove(false);
            this._pendingActionTimer = null;
        }
        if (this._pendingDeathBurst) {
            this._pendingDeathBurst.destroy();
            this._pendingDeathBurst = null;
        }

        const hub = this.currentLevelData.hub;
        const hasStage = Boolean(hub?.hasStage !== false && hub?.entryX != null);
        const wasInCampaignLevel = this.isCampaignMap() && hasStage && (this.inLevel || this.player.x >= hub.entryX - 40);
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;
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
        this._pendingDeathBurst = burst;

        this.player.setVisible(false);
        this.player.vx = 0;
        this.player.vy = 0;

        this._pendingActionTimer = this.time.delayedCall(420, () => {
            this._pendingActionTimer = null;
            if (this._pendingDeathBurst) {
                this._pendingDeathBurst.destroy();
                this._pendingDeathBurst = null;
            }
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
            downArrow: Phaser.Input.Keyboard.KeyCodes.DOWN,
            a: Phaser.Input.Keyboard.KeyCodes.A,
            q: Phaser.Input.Keyboard.KeyCodes.Q,
            d: Phaser.Input.Keyboard.KeyCodes.D,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            z: Phaser.Input.Keyboard.KeyCodes.Z,
            s: Phaser.Input.Keyboard.KeyCodes.S,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
            shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            r: Phaser.Input.Keyboard.KeyCodes.R
        });
    }

    spawnFinishShockwave(x, y, isFirstClear = false) {
        const spawnRing = (color, startScale, endScale, alpha, duration, delay = 0) => {
            if (!this.textures.exists('fx_ring')) return;
            const ring = this.add.image(x, y, 'fx_ring')
                .setTint(color)
                .setScale(startScale)
                .setAlpha(alpha)
                .setDepth(24);
            this.activeWorldFx.add(ring);

            this.tweens.add({
                targets: ring,
                scaleX: endScale,
                scaleY: endScale,
                alpha: 0,
                delay,
                duration,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this.activeWorldFx.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
        };

        if (isFirstClear) {
            this.cameras.main.shake(210, 0.009);

            const flash = this.add.image(x, y, 'particle_soft')
                .setTint(0xfef08a)
                .setScale(1.2)
                .setAlpha(0.78)
                .setDepth(23);
            this.activeWorldFx.add(flash);
            this.tweens.add({
                targets: flash,
                scaleX: 9.5,
                scaleY: 9.5,
                alpha: 0,
                duration: 260,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    this.activeWorldFx.delete(flash);
                    if (flash.active) flash.destroy();
                }
            });

            spawnRing(0xfbbf24, 0.18, 1.9, 0.95, 520, 0);
            spawnRing(0x34d399, 0.12, 1.45, 0.85, 460, 90);
        } else {
            spawnRing(0xfbbf24, 0.14, 0.58, 0.6, 300, 0);
        }
    }

    spawnCelebrationText(x, y, text, color = '#fef08a', duration = 1050, floatDistance = 48, options = {}) {
        const {
            fontSize = '18px',
            strokeThickness = 4,
            delay = 0,
            pop = false,
            clampToCamera = false
        } = options;

        let targetX = Math.round(x);
        let targetY = Math.round(y);
        if (clampToCamera) {
            const view = this.cameras.main.worldView;
            if (view.width > 240) {
                targetX = Math.round(Phaser.Math.Clamp(x, view.x + 120, view.right - 120));
            }
            if (view.height > 160) {
                targetY = Math.round(Phaser.Math.Clamp(y, view.y + 84, view.bottom - 60));
            }
        }

        const label = this.add.text(targetX, targetY, text, {
            fontFamily: UI_FONT,
            fontSize,
            fontStyle: 'bold',
            color,
            stroke: '#0f172a',
            strokeThickness,
            padding: { x: 4, y: 2 },
            resolution: getTextResolution(this)
        }).setOrigin(0.5).setDepth(35);

        if (pop) {
            label.setScale(0.45);
            this.tweens.add({
                targets: label,
                scaleX: 1,
                scaleY: 1,
                delay,
                duration: 220,
                ease: 'Back.easeOut'
            });
        }

        this.activeWorldFx.add(label);
        this.tweens.add({
            targets: label,
            y: targetY - floatDistance,
            alpha: 0,
            delay,
            duration,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.activeWorldFx.delete(label);
                if (label.active) label.destroy();
            }
        });
    }

    handleLevelComplete() {
        if (this.levelCompleted || this.isDead || this.isRidingElevator) return;
        this.levelCompleted = true;

        if (this._pendingActionTimer) {
            this._pendingActionTimer.remove(false);
            this._pendingActionTimer = null;
        }

        const campaign = this.isCampaignMap();
        const finalTimeMs = Math.max(100, Math.round(this.levelRunTimeMs));

        if (campaign && this.currentRunRecording.length > 0) {
            const last = this.currentRunRecording[this.currentRunRecording.length - 1];
            if (!last || last.t < finalTimeMs) {
                this.currentRunRecording.push(this._capturePlayerFrame(finalTimeMs));
            }
        }

        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;

        cgSDK.gameplayStop();

        const goal = this.currentLevelData.goal;
        const fxX = goal ? goal.x : this.player.x;
        const fxY = goal ? goal.y : this.player.y - 28;

        let isNewRecord = false;
        let isFirstClear = false;
        let earnedGold = 0;
        let firstClearBonus = 0;
        const startGold = this.progress.gold;

        if (campaign) {
            const completedLevelId = this.currentLevelId;
            isFirstClear = this.progress.markLevelCompleted(completedLevelId);

            const completedStandardCount = this.progress.completedLevels.filter((id) => typeof id === 'number').length;
            const pct = Math.min(100, Math.round((completedStandardCount / MAX_AVAILABLE_LEVEL) * 100));
            cgSDK.reportGameCompletedPercentage(pct);

            isNewRecord = this.progress.tryUpdateRecord(completedLevelId, finalTimeMs, this.currentRunRecording);
            if (isNewRecord) {
                this.syncClones(true);
                this.recordScreen?.flashNewRecord();
            }

            earnedGold = this.progress.getGoldPerRun(completedLevelId);
            firstClearBonus = isFirstClear ? getFirstClearBonus(completedLevelId) : 0;
            this.addGold(earnedGold + firstClearBonus, false, true);
        }

        if (goal) {
            const burstCount = isFirstClear ? 32 : 20;
            const winBurst = this.add.particles(goal.x, goal.y, 'particle_soft', {
                speed: isFirstClear ? { min: 110, max: 380 } : { min: 90, max: 240 },
                scale: isFirstClear ? { start: 1.05, end: 0 } : { start: 0.9, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [0xfbbf24, 0xfef08a, 0x34d399, 0xffffff],
                lifespan: isFirstClear ? 620 : 460,
                quantity: burstCount,
                emitting: false
            }).setDepth(25);
            winBurst.explode(burstCount);
            this.time.delayedCall(isFirstClear ? 680 : 500, () => winBurst.destroy());
        }

        this.spawnFinishShockwave(fxX, fxY, isFirstClear);

        if (campaign) {
            this.hud?.playLevelFinishCoins(fxX, fxY, { isFirstClear, startGold });

            if (isFirstClear) {
                this.spawnCelebrationText(fxX, fxY - 84, '★ FIRST CLEAR! ★', '#fef08a', 2400, 74, {
                    fontSize: '24px',
                    strokeThickness: 5,
                    pop: true,
                    clampToCamera: true
                });
                this.spawnCelebrationText(fxX, fxY - 54, `+${formatGold(firstClearBonus)} BONUS`, '#34d399', 2500, 68, {
                    fontSize: '22px',
                    strokeThickness: 5,
                    delay: 60,
                    pop: true,
                    clampToCamera: true
                });
                const subText = isNewRecord
                    ? `+${formatGold(earnedGold)} RUN • NEW RECORD!`
                    : `+${formatGold(earnedGold)} RUN`;
                this.spawnCelebrationText(fxX, fxY - 28, subText, '#e2e8f0', 2200, 56, {
                    fontSize: '13px',
                    strokeThickness: 3,
                    delay: 120,
                    clampToCamera: true
                });
            } else {
                if (isNewRecord) {
                    this.spawnCelebrationText(fxX, fxY - 54, '★ NEW RECORD! ★', '#34d399', 2200, 72, {
                        fontSize: '19px',
                        pop: true,
                        clampToCamera: true
                    });
                }
                if (earnedGold > 0) {
                    this.spawnCelebrationText(fxX, fxY - 28, `+${formatGold(earnedGold)}`, '#fef08a', 1250, 48, {
                        fontSize: '17px',
                        clampToCamera: true
                    });
                }
            }
        }

        if (isNewRecord || isFirstClear) {
            cgSDK.happytime();
            soundFX.playNewRecord();
        } else {
            soundFX.playWin();
        }

        this.currentRunRecording = [];
        this.refreshAllUI();

        this._pendingActionTimer = this.time.delayedCall(isFirstClear ? 1450 : 950, () => {
            this._pendingActionTimer = null;
            this.respawnPlayer(campaign);
            this.levelCompleted = false;
            cgSDK.gameplayStart();
        });
    }

    respawnPlayer(atLevelEntrance = false) {
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this._lastRecordedTimeMs = 0;
        this.currentRunRecording = [];
        this.hud.syncVisibility();

        const hub = this.currentLevelData.hub;
        if (atLevelEntrance && this.isCampaignMap() && hub?.hasStage !== false && hub?.respawn) {
            this.player.resetState(hub.respawn.x, hub.respawn.y);
            this.player.facing = 1;
            this.player.turnAngle = 1;
        } else {
            this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
        }
        this.updateCameraZoneBounds();
    }

    _capturePlayerFrame(t) {
        return {
            t: Math.round(t),
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            vx: Math.round(this.player.vx),
            vy: Math.round(this.player.vy),
            facing: this.player.facing < 0 ? -1 : 1,
            isGrounded: Boolean(this.player.isGrounded)
        };
    }

    updateLevelRunTracking(dtMs) {
        const hub = this.currentLevelData.hub;
        if (!this.isCampaignMap() || !hub || hub.hasStage === false || hub.entryX == null) return;

        if (!this.inLevel) {
            if (this.player.x >= hub.entryX && this.player.x < this.currentLevelData.worldWidth) {
                this.inLevel = true;
                this.levelRunTimeMs = 0;
                this._lastRecordedTimeMs = 0;
                this.currentRunRecording = [this._capturePlayerFrame(0)];
                this.hud.setTimerMs(0);
                this.hud.syncVisibility();
            }
            return;
        }

        if (this.player.x < hub.entryX - 28) {
            this.inLevel = false;
            this.levelRunTimeMs = 0;
            this._lastRecordedTimeMs = 0;
            this.currentRunRecording = [];
            this.hud.syncVisibility();
            return;
        }

        this.levelRunTimeMs += dtMs;
        this.hud.setTimerMs(this.levelRunTimeMs);
        if (this.levelRunTimeMs - this._lastRecordedTimeMs >= REPLAY_SAMPLE_INTERVAL_MS) {
            this._lastRecordedTimeMs = this.levelRunTimeMs;
            this.currentRunRecording.push(this._capturePlayerFrame(this.levelRunTimeMs));
        }
    }

    updateClones(dtMs) {
        if (!this.isCampaignMap()) return;
        const levelId = this.currentLevelId;
        const cloneReward = this.progress.getCloneGoldPerRun(levelId);
        let totalFrameGain = 0;

        for (let i = 0; i < this.clones.length; i++) {
            const clone = this.clones[i];
            if (!clone.activeRun) continue;

            clone.update(dtMs, this.activeColliders, () => {
                totalFrameGain += cloneReward;
            });
        }

        this.progress.tickBackgroundClones(dtMs, levelId, (totalBgGain, gainsByLevel) => {
            totalFrameGain += totalBgGain;
            if (this.hud?.showBackgroundCloneGain) {
                const maxPopups = Math.min(3, gainsByLevel.length);
                for (let i = 0; i < maxPopups; i++) {
                    this.hud.showBackgroundCloneGain(gainsByLevel[i].levelId, gainsByLevel[i].reward);
                }
            }
        });

        if (totalFrameGain > 0) {
            this.addGold(Math.round(totalFrameGain * 1000) / 1000, true, false);
        }
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);

        this.levelEditor?.update(clampedDelta); // DEVTOOL
        this.hud.syncVisibility();

        if (this.physics.world.isPaused) return;

        this.updateClones(clampedDelta);
        if (this.isDead || this.levelCompleted || this.isRidingElevator) return;

        this.hud.updateTouchInputState();
        const touch = this.hud.touchInput;

        const hub = this.currentLevelData.hub;
        const hasStage = Boolean(hub?.hasStage !== false && hub?.entryX != null);
        const inLevelZone = this.isCampaignMap() && hasStage && (this.inLevel || this.player.x >= hub.entryX - 40);
        const respawnPressed = Phaser.Input.Keyboard.JustDown(this.keys.r) || touch.respawnJustPressed;
        touch.respawnJustPressed = false;
        if (this.player.y > this.currentLevelData.worldHeight + 90 || respawnPressed) {
            this.respawnPlayer(inLevelZone);
        }

        const inElevator = this.updateElevatorProximity();
        if (this.isRidingElevator) return;

        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown || touch.left;
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown || touch.right;
        const rawJumpDown = this.keys.upArrow.isDown || this.keys.w.isDown || this.keys.z.isDown || touch.jump;
        const rawDashJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.space)
            || Phaser.Input.Keyboard.JustDown(this.keys.shift)
            || touch.dashJustPressed;
        touch.dashJustPressed = false;

        if (inElevator) {
            this.player.jumpBufferTimer = 0;
        }

        const inputState = {
            left,
            right,
            jumpDown: !inElevator && rawJumpDown,
            jumpJustPressed: !inElevator && rawJumpDown && !this.jumpWasDown,
            jumpJustReleased: !inElevator && !rawJumpDown && this.jumpWasDown,
            dashJustPressed: !inElevator && rawDashJustPressed
        };
        this.jumpWasDown = rawJumpDown;

        this.player.update(
            clampedDelta,
            inputState,
            this.activeColliders,
            this.currentLevelData.worldWidth,
            () => this.handleSpikeHit(),
            (p) => this.handleBlockHitFromBelow(p)
        );

        this.updateCameraZoneBounds();
        this.updateCameraFollow(clampedDelta);
        this.updateLevelRunTracking(clampedDelta);
        this.checkGoalOverlap();
    }
}