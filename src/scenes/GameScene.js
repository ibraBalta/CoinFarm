import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { t } from '../config/i18n.js';
import {
    ProgressManager,
    MAX_AVAILABLE_LEVEL,
    FLOOR_UNLOCK_BLOCK_START_LEVEL,
    getFirstClearBonus,
    normalizeLevelId,
    getFloorOrder,
    formatFloorLabel,
    evaluateStarsForTime
} from '../managers/ProgressManager.js';
import { LevelBuilder } from '../world/LevelBuilder.js';
import { GameHUD } from '../ui/GameHUD.js';
import { formatGold } from '../ui/uiTheme.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL
import { DevToolsPanel } from '../devtools/DevToolsPanel.js'; // DEVTOOL
import {
    DEFAULT_LEVEL,
    createLevelsById,
    getAvailableLevelsList,
    getLevelEntrancePosition
} from './game/levelRegistry.js';
import { CameraController } from './game/CameraController.js';
import { ElevatorController } from './game/ElevatorController.js';
import { CloneController } from './game/CloneController.js';
import { RunTracker } from './game/RunTracker.js';
import { WorldEffects } from './game/WorldEffects.js';
import { InputController } from './game/InputController.js';

// Passer à false avant de publier sur CrazyGames (remettre à true pour les mises à jour)
export const DEVTOOLS_ENABLED = false;

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.levelsById = createLevelsById();
        this.currentLevelData = DEFAULT_LEVEL;
        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.slotMachine = null;
        this.plinkoGame = null;
        this.vipRoom = null;
        this.clones = [];
        this.progress = new ProgressManager();
        this.runTracker = new RunTracker();
        this.cameraController = new CameraController(this);
        this.elevatorController = new ElevatorController(this);
        this.cloneController = new CloneController(this);
        this.worldEffects = new WorldEffects(this);
        this.inputController = new InputController(this);
        this.activeWorldFx = this.worldEffects.activeObjects;
    }

    get currentLevelId() { return this.currentLevelData?.id || 1; }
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

    get inLevel() { return this.runTracker.inLevel; }
    set inLevel(v) { this.runTracker.inLevel = Boolean(v); }
    get levelRunTimeMs() { return this.runTracker.runTimeMs; }
    set levelRunTimeMs(v) { this.runTracker.runTimeMs = v; }
    get currentRunRecording() { return this.runTracker.recording; }
    set currentRunRecording(v) { this.runTracker.recording = v; }
    get jumpWasDown() { return this.inputController.jumpWasDown; }
    set jumpWasDown(v) { this.inputController.jumpWasDown = Boolean(v); }

    init(data) {
        if (data?.levelData) {
            this.currentLevelData = data.levelData;
        }
        this.arrivingFromFloor = data?.arrivingFromFloor || null;
        this.levelCompleted = false;
        this.isDead = false;
        this.isRidingElevator = false;
        this.inputController.jumpWasDown = false;
        this.runTracker.reset();
        this.cameraController.invalidateBounds();
        this._pendingActionTimer = null;
        this.unsubscribeSettings = null;
        this.onVisibilityChange = null;
        this.onPageHide = null;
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
        if (normalizeLevelId(level.id) !== 1 && this.progress.isFloorMaxed(1)) {
            this.progress.markFloor1ElevatorGuided();
        }
        this.builder = new LevelBuilder(this);

        this.physics.world.setBounds(0, -500, level.worldWidth, level.worldHeight + 700);
        this.builder.createCasinoBackground(level);

        this.levelVisuals = this.add.container(0, 0).setDepth(5);
        this.campaignDecorContainer = this.add.container(0, 0).setDepth(2);
        this.campaignForegroundContainer = this.add.container(0, 0).setDepth(8);

        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.slotMachine = null;
        this.plinkoGame = null;
        this.vipRoom = null;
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


        soundFX.startMusic(false, level.id);
        const offlineData = this.progress.getPendingOfflineEarnings?.() || this.progress.consumeOfflineEarnings();
        if (offlineData) {
            this._openOfflineEarningsModal(offlineData);
        }

        cgSDK.setGameContext({ level: level.id });

        if (arrivingViaElevator) {
            this.elevatorController.startArrival();
        } else {
            cgSDK.gameplayStart();
        }

        this.unsubscribeSettings = cgSDK.onSettingsChange(() => this.hud?.refreshMuteButton?.());

        this.onVisibilityChange = () => {
            if (document.hidden) {
                this.progress.flushPendingSave(true);
                cgSDK.gameplayStop();
            } else if (
                !this.levelCompleted &&
                !this.isDead &&
                !this.isRidingElevator &&
                !this.physics.world.isPaused &&
                !this.levelEditor?.isEditorActive
            ) {
                cgSDK.gameplayStart();
            }
        };
        document.addEventListener('visibilitychange', this.onVisibilityChange);

        this.onPageHide = () => this.progress.flushPendingSave(true);
        window.addEventListener('pagehide', this.onPageHide);

        this.levelEditor = null;
        this.devToolsPanel = null;
        if (DEVTOOLS_ENABLED) {
            this.levelEditor = new LevelEditor(this, {
                showLauncher: false,
                onQuit: () => this.devToolsPanel?.setVisible(true)
            }); // DEVTOOL
            this.devToolsPanel = new DevToolsPanel(this, this.levelEditor); // DEVTOOL
        }

        this.events.once('shutdown', () => this._onShutdown());
    }

    _onShutdown() {
        if (this._pendingActionTimer) {
            this._pendingActionTimer.remove(false);
            this._pendingActionTimer = null;
        }
        this.elevatorController.clearTimers();
        this.progress.flushPendingSave(true);
        this.clearWorldFx();
        this.slotMachine?.destroy();
        this.slotMachine = null;
        this.plinkoGame?.destroy();
        this.plinkoGame = null;
        this.vipRoom?.destroy();
        this.vipRoom = null;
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
    }

    setupInputs() {
        this.keys = this.inputController.setup();
    }

    clearWorldFx() {
        this.worldEffects.clear();
    }

    cancelPendingActions() {
        if (this._pendingActionTimer) {
            this._pendingActionTimer.remove(false);
            this._pendingActionTimer = null;
        }
        this.elevatorController.clearTimers();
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
        this.runTracker.reset();
        this.hud?.setElevatorVisible(false);
    }

    // Délégations (compatibilité API publique)
    isCampaignMap(level = this.currentLevelData) { return this.cameraController.isCampaignMap(level); }
    getActiveCameraHeight(level = this.currentLevelData) { return this.cameraController.getActiveHeight(level); }
    setupCamera(level) { this.cameraController.setup(level); }
    updateCameraZoneBounds() { this.cameraController.updateZoneBounds(); }
    updateCameraFollow(dtMs) { this.cameraController.updateFollow(dtMs); }
    isPlayerInsideElevator() { return this.elevatorController.isPlayerInside(); }
    updateElevatorProximity() { return this.elevatorController.updateProximity(); }
    travelToLevelFloor(floorId) {
        const targetId = normalizeLevelId(floorId);
        if (this.currentLevelId === 1 && targetId !== 1) {
            this.progress.markFloor1ElevatorGuided();
        }
        this.elevatorController.travelToFloor(floorId);
    }
    syncClones(resetSchedule = true) { this.cloneController.sync(resetSchedule); }
    updateClones(dtMs) { this.cloneController.update(dtMs); }
    getAvailableLevels() { return getAvailableLevelsList(this.levelsById); }
    getLevelEntrancePosition(level = this.currentLevelData) { return getLevelEntrancePosition(level); }
    spawnFinishShockwave(x, y, isFirstClear = false) { this.worldEffects.spawnFinishShockwave(x, y, isFirstClear); }
    spawnCelebrationText(x, y, text, color = '#fef08a', duration = 1050, floatDistance = 48, options = {}) {
        this.worldEffects.spawnCelebrationText(x, y, text, color, duration, floatDistance, options);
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
        if (this.isCampaignMap() && this.builder?._buildUpgradeBlockHints) {
            let hintsMismatch = false;
            const lvlId = this.currentLevelId;
            (this.upgradeBlocks || []).forEach((ub) => {
                if (!ub) return;
                const isSkill = ub.upgradeId === 'dash_unlock' || ub.upgradeId === 'walljump_unlock';
                const shouldHaveHint = ((lvlId === 1 && this.progress.hasCompletedAnyRun()) || isSkill)
                    && this.progress.getUpgradeLevel(ub.upgradeId, lvlId) === 0;
                const hasHint = Boolean(this.upgradeHintsByBlock?.get(ub)?.active);
                if (shouldHaveHint !== hasHint) hintsMismatch = true;
            });
            if (hintsMismatch) {
                this.builder._buildUpgradeBlockHints(this.currentLevelData, this.progress);
            }
        }
        this.slotMachine?.refreshAffordability?.(this.progress.gold);
        this.plinkoGame?.refreshAffordability?.(this.progress.gold);
        this.vipRoom?.refreshAffordability?.(this.progress.gold);
        if (this.recordScreen) {
            const lvlId = this.currentLevelId;
            this.recordScreen.updateData?.(
                this.progress.getBestTimeMs(lvlId),
                this.progress.getCloneGoldPerRun(lvlId),
                this.progress.getPlayerRunGold(lvlId)
            );
        }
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
            this.hud.syncLastObservedGold(this.progress.gold);
        }
        this.refreshAllUI();
    }

    setGold(amount, immediateSave = true) {
        const nextGold = Math.max(0, Math.round((Number(amount) || 0) * 1000) / 1000);
        this.progress.gold = nextGold;
        this.progress.save(false, 1, immediateSave);
        if (this.hud) {
            this.hud.syncLastObservedGold(nextGold);
        }
        this.refreshAllUI();
        this.refreshWorldDisplays();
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
            if (this.currentLevelId === 1 && targetId !== 1) {
                this.progress.markFloor1ElevatorGuided();
            }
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
            this.slotMachine?.destroy();
            this.slotMachine = null;
            this.plinkoGame?.destroy();
            this.plinkoGame = null;
            this.vipRoom?.destroy();
            this.vipRoom = null;

            if (this.goalContainer) {
                this.goalContainer.destroy();
                this.goalContainer = null;
            }
            if (this.recordScreen) {
                this.recordScreen.destroy();
                this.recordScreen = null;
            }

            this.builder.updateCasinoBackgroundTheme?.(targetLevel);
            this.builder.createCampaignDecor(this.progress, false);
            this.builder.buildLevelEntities(targetLevel, this.progress);
            this.syncClones(true);
            soundFX.setMusicTrackForFloor(targetLevel.id);
            cgSDK.setGameContext({ level: targetLevel.id });
        }

        this.player.setVisible(true);
        this.player.resetState(entrancePos.x, entrancePos.y);
        this.player.facing = 1;
        this.player.turnAngle = 1;

        this.cameraController.invalidateBounds();
        this.setupCamera(targetLevel);
        this.cameraController.centerOnPlayer();
        this.refreshAllUI();
        this.refreshWorldDisplays();
        cgSDK.gameplayStart();
    }

    _openOfflineEarningsModal(offlineData) {
        if (!offlineData || !Number.isFinite(offlineData.gold) || offlineData.gold < 1) return;
        this.hud?.showOfflineEarnings?.(offlineData, {
            onClaim: (multiplier, screenX, screenY) => {
                const claimed = this.progress.claimOfflineEarnings?.(multiplier);
                if (!claimed) return;
                soundFX.playOfflineClaim();
                this.hud?.syncLastObservedGold(claimed.newGold);
                this.hud?.playOfflineClaimCoins?.(screenX, screenY, {
                    startGold: claimed.startGold,
                    earnedGold: claimed.earnedGold
                });
                this.spawnCelebrationText(
                    this.cameras.main.scrollX + screenX,
                    this.cameras.main.scrollY + screenY - 24,
                    t('goldEarned', { gold: formatGold(claimed.earnedGold) }),
                    '#fef08a',
                    1450,
                    68,
                    { fontSize: '26px', strokeThickness: 6, pop: true, clampToCamera: true }
                );
                this.refreshAllUI();
            }
        });
    }

    testOfflineEarningsMax() {
        const cappedSec = 7200;
        const ratePerSec = this.progress.getTotalGoldPerSecond(false);
        const offlineGold = Math.round(ratePerSec * cappedSec * 0.10 * 10) / 10;
        if (offlineGold < 1) {
            if (this.player) {
                this.spawnCelebrationText(
                    this.player.x,
                    this.player.y - 54,
                    '⏳ 0 gold/s (need active clone)',
                    '#fca5a5'
                );
            }
            return;
        }
        this.progress._pendingOfflineEarnings = {
            gold: offlineGold,
            awaySeconds: cappedSec
        };
        this.progress.save(false, 1, true);
        this._openOfflineEarningsModal({ ...this.progress._pendingOfflineEarnings });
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
        this.progress.maxLevelUpgrades(levelId, this.getLevelUpgradeIds(this.currentLevelData));
        this.vipRoom?.resetVisualState?.();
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
        this.vipRoom?.resetVisualState?.();
        this.player?.unlockAbility('dash', this.progress.hasDash);
        this.player?.unlockAbility('wallJump', this.progress.hasWallJump);
        this.syncClones(false);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, '👑 ALL LEVELS MAXED!', '#c7d2fe');
        }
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
        this.resetAfterLevel(5);
    }

    resetAfterLevel10() {
        this.resetAfterLevel(10);
    }

    resetAfterLevel(maxKeptLevel = 5) {
        const wasRidingElevator = this.isRidingElevator;
        this.progress.resetProgressKeepLevelsAndSkills(maxKeptLevel);
        this.cancelPendingActions();

        const safeLevelId = (getFloorOrder(this.currentLevelId) > getFloorOrder(maxKeptLevel) && !this.progress.isLevelUnlocked(this.currentLevelId))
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
        this.slotMachine?.resetVisualState?.();
        this.plinkoGame?.resetVisualState?.();
        this.vipRoom?.resetVisualState?.();
        this.hud?.goldHUD?.updateSlotBonusBadge?.(true);
        this.hud?.goldHUD?.updatePlinkoBadge?.(true);
        this.hud?.goldHUD?.updateVipBadge?.(true);
        this.refreshAllUI();
        this.refreshWorldDisplays();
        cgSDK.gameplayStart();
    }

    resetCurrentLevel() {
        const wasRidingElevator = this.isRidingElevator;
        const levelId = this.currentLevelId;
        this.progress.resetLevelProgress(levelId, this.getLevelUpgradeIds(this.currentLevelData));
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
        this.slotMachine?.resetVisualState?.();
        this.plinkoGame?.resetVisualState?.();
        this.vipRoom?.resetVisualState?.();
        this.hud?.goldHUD?.updateSlotBonusBadge?.(true);
        this.hud?.goldHUD?.updatePlinkoBadge?.(true);
        this.hud?.goldHUD?.updateVipBadge?.(true);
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
        this.slotMachine?.resetVisualState?.();
        this.plinkoGame?.resetVisualState?.();
        this.vipRoom?.resetVisualState?.();
        this.hud?.goldHUD?.updateSlotBonusBadge?.(true);
        this.hud?.goldHUD?.updatePlinkoBadge?.(true);
        this.hud?.goldHUD?.updateVipBadge?.(true);
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (this.player) {
            this.spawnCelebrationText(this.player.x, this.player.y - 54, `⏭️ ${formatFloorLabel(levelId)}+ RESET`, '#ffedd5');
        }
        cgSDK.gameplayStart();
    }

    rebuildLevelFromEditor(newLevelData, resetPlayer = false) {
        this.currentLevelData = newLevelData;
        this.physics.world.setBounds(0, -500, newLevelData.worldWidth, newLevelData.worldHeight + 700);

        this.levelVisuals.removeAll(true);
        this.activeColliders = [];
        this.upgradeBlocks.forEach((ub) => ub.destroy());
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform.clear();
        this.slotMachine?.destroy();
        this.slotMachine = null;
        this.plinkoGame?.destroy();
        this.plinkoGame = null;
        this.vipRoom?.destroy();
        this.vipRoom = null;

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

        this.runTracker.reset();
        this.builder.buildLevelEntities(newLevelData, this.progress);
        this.cameraController.invalidateBounds();
        this.updateCameraZoneBounds();
        this.refreshAllUI();
        this.refreshWorldDisplays();

        if (resetPlayer && newLevelData.spawn) {
            this.player.resetState(newLevelData.spawn.x, newLevelData.spawn.y);
            this.updateCameraZoneBounds();
        }
    }

    handleBlockHitFromBelow(platformData) {
        if (this.slotMachine?.handleBlockHitFromBelow(platformData)) {
            return;
        }
        if (this.plinkoGame?.handleBlockHitFromBelow(platformData)) {
            return;
        }
        if (this.vipRoom?.handleBlockHitFromBelow(platformData)) {
            return;
        }
        const ub = this.upgradeBlockByPlatform.get(platformData);
        if (!ub) return;

        ub.tryHitFromBelow(this.progress.gold, (cost, nextLevel) => {
            this.progress.applyUpgrade(ub.upgradeId, cost, nextLevel, ub.levelId);
            const blockHint = this.upgradeHintsByBlock?.get?.(ub);
            if (blockHint?.active) {
                this.upgradeHintsByBlock.delete(ub);
                const tweenTargets = [blockHint, ...(blockHint.list || [])];
                this.tweens.killTweensOf(tweenTargets);
                this.tweens.add({
                    targets: blockHint,
                    alpha: 0,
                    y: blockHint.y - 10,
                    duration: 220,
                    onComplete: () => { if (blockHint.active) blockHint.destroy(); }
                });
            }
            if (ub.upgradeId === 'clone_count') {
                this.syncClones(false);
            } else if (ub.upgradeId === 'dash_unlock') {
                this.player.unlockAbility('dash', this.progress.hasDash);
            } else if (ub.upgradeId === 'walljump_unlock') {
                this.player.unlockAbility('wallJump', this.progress.hasWallJump);
            } else if (ub.upgradeId === 'unlock_next_floor') {
                const unlockedNextId = Number(ub.levelId) + 1;
                cgSDK.happytime(true);
                if (unlockedNextId <= MAX_AVAILABLE_LEVEL) {
                    this.hud?.scheduleFloorUnlockedAnnouncement?.(unlockedNextId, null, 240);
                }
            }
            this.refreshAllUI();

            if (this.progress.checkAndMarkFloorNewlyMaxed(this.currentLevelId, this.getLevelUpgradeIds(this.currentLevelData))) {
                this.celebrateFloorMaxed();
            }
        });
    }

    celebrateFloorMaxed() {
        const floorLbl = formatFloorLabel(this.currentLevelId);
        cgSDK.happytime(true);
        soundFX.playFloorMaxed();
        this.cameras.main.shake(260, 0.01);

        // Onde de choc + pluie d'étincelles en cascade sur tous les blocs d'upgrade du hub
        const blocks = Array.isArray(this.upgradeBlocks) ? this.upgradeBlocks : [];
        blocks.forEach((b, idx) => {
            this.time.delayedCall(idx * 85, () => {
                if (!b?.root?.active) return;
                b.playBumpAnimation?.(true);
                b._spawnBlockSparks?.(0xfbbf24, 20);
                this.spawnFinishShockwave(b.cx, b.cy, idx === Math.floor(blocks.length * 0.5));
            });
        });

        const bannerX = blocks.length > 0
            ? Math.round(blocks.reduce((acc, b) => acc + b.cx, 0) / blocks.length)
            : (this.player?.x || 560);
        const bannerY = 195;

        this.spawnCelebrationText(
            bannerX,
            bannerY,
            t('floorMaxedBanner', { floor: floorLbl }),
            '#fef08a',
            1950,
            46,
            { fontSize: '28px', strokeThickness: 6, pop: true, clampToCamera: true }
        );
        this.spawnCelebrationText(
            bannerX,
            bannerY + 34,
            t('floorMaxedSub'),
            '#ddd6fe',
            1850,
            38,
            { fontSize: '15px', strokeThickness: 4, delay: 90, pop: true, clampToCamera: true }
        );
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

        const hub = this.currentLevelData.hub;
        const hasStage = Boolean(hub?.hasStage !== false && hub?.entryX != null);
        const wasInCampaignLevel = this.isCampaignMap() && hasStage && (this.inLevel || this.player.x >= hub.entryX - 40);
        this.runTracker.reset();
        soundFX.setMusicIntensity(false);
        this.hud.syncVisibility();

        soundFX.playHurt();
        this.cameras.main.shake(180, 0.012);
        this.worldEffects.spawnDeathBurst(this.player.x, this.player.y - 28);

        this.player.setVisible(false);
        this.player.vx = 0;
        this.player.vy = 0;

        this._pendingActionTimer = this.time.delayedCall(420, () => {
            this._pendingActionTimer = null;
            this.worldEffects.clearDeathBurst();
            this.player.setVisible(true);
            this.respawnPlayer(wasInCampaignLevel);
            this.isDead = false;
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
        const { finalTimeMs, recording } = this.runTracker.finalizeAndReset(this.player, campaign);
        soundFX.setMusicIntensity(false);

        const goal = this.currentLevelData.goal;
        const fxX = goal ? goal.x : this.player.x;
        const fxY = goal ? goal.y : this.player.y - 28;

        let isNewRecord = false;
        let isFirstClear = false;
        let earnedGold = 0;
        let firstClearBonus = 0;
        let prevBestMs = null;
        let starsInfo = null;
        let isNewStar = false;
        let newlyUnlockedFloorId = null;
        let newlyUnlockedBonusId = null;
        const startGold = this.progress.gold;

        if (campaign) {
            const completedLevelId = this.currentLevelId;
            prevBestMs = this.progress.getBestTimeMs(completedLevelId);
            const prevStars = evaluateStarsForTime(completedLevelId, prevBestMs)?.stars || 0;
            isFirstClear = this.progress.markLevelCompleted(completedLevelId);

            // L'enseigne START ➔ disparaît définitivement dès la toute première run finie
            if (this.startGateSign?.active) {
                const sign = this.startGateSign;
                this.startGateSign = null;
                this.tweens.killTweensOf([sign, ...(sign.list || [])]);
                this.tweens.add({
                    targets: sign,
                    alpha: 0,
                    scaleX: 1.15,
                    scaleY: 1.15,
                    duration: 260,
                    onComplete: () => { if (sign.active) sign.destroy(); }
                });
            }

            // Les guides d'appui court / long du Level 1 disparaissent aussi dès la 1re run finie
            if (this.level1JumpHintsContainer?.active) {
                const hints = this.level1JumpHintsContainer;
                this.level1JumpHintsContainer = null;
                this.tweens.add({
                    targets: hints,
                    alpha: 0,
                    duration: 260,
                    onComplete: () => { if (hints.active) hints.destroy(); }
                });
            }

            if (isFirstClear && typeof completedLevelId === 'number' && completedLevelId >= 5) {
                if (completedLevelId < FLOOR_UNLOCK_BLOCK_START_LEVEL && completedLevelId < MAX_AVAILABLE_LEVEL) {
                    newlyUnlockedFloorId = completedLevelId + 1;
                }
                if (completedLevelId === 5) newlyUnlockedBonusId = 'bonus_2';
                else if (completedLevelId === 10) newlyUnlockedBonusId = 'bonus_3';
            }

            const completedStandardCount = this.progress.completedLevels.filter((id) => typeof id === 'number').length;
            const pct = Math.min(100, Math.round((completedStandardCount / MAX_AVAILABLE_LEVEL) * 100));
            cgSDK.reportGameCompletedPercentage(pct);

            isNewRecord = this.progress.tryUpdateRecord(completedLevelId, finalTimeMs, recording);
            starsInfo = evaluateStarsForTime(completedLevelId, finalTimeMs);
            isNewStar = Boolean(starsInfo && starsInfo.stars > prevStars);

            if (isNewRecord) {
                this.syncClones(true);
                this.recordScreen?.flashNewRecord();
            }

            earnedGold = this.progress.getPlayerRunGold(completedLevelId);
            firstClearBonus = isFirstClear ? getFirstClearBonus(completedLevelId) : 0;
            this.addGold(earnedGold + firstClearBonus, false, true);
        }

        const plinkoMult = this.progress.getPlinkoMultiplier();
        if (goal) {
            this.worldEffects.spawnWinBurst(goal.x, goal.y, isFirstClear || plinkoMult >= 100);
            this.builder?.pulseGoalPortal?.(false);
        }
        this.spawnFinishShockwave(fxX, fxY, isFirstClear || plinkoMult >= 100);

        if (campaign) {
            if (plinkoMult > 1) {
                this.spawnCelebrationText(fxX, fxY - 46, `×${plinkoMult}!`, '#7dd3fc', 950, 62);
                if (plinkoMult >= 100) {
                    this.cameras.main.shake(plinkoMult >= 250 ? 220 : 140, plinkoMult >= 250 ? 0.008 : 0.005);
                }
            }
            this.hud?.playLevelFinishCoins(fxX, fxY, { isFirstClear: isFirstClear || plinkoMult >= 60, startGold });
            this.hud?.showRunSummary({
                finalTimeMs,
                prevBestMs,
                earnedGold,
                firstClearBonus,
                isFirstClear,
                isNewRecord,
                starsInfo,
                isNewStar,
                slotMultiplier: this.progress.getSlotGoldMultiplier(),
                plinkoMultiplier: plinkoMult
            });

            if (newlyUnlockedFloorId !== null || newlyUnlockedBonusId !== null) {
                this.hud?.scheduleFloorUnlockedAnnouncement?.(newlyUnlockedFloorId, newlyUnlockedBonusId, 1150);
            }
        }

        if (isFirstClear) {
            cgSDK.happytime(true);
            soundFX.playNewRecord();
        } else if (isNewRecord) {
            cgSDK.happytime(false);
            soundFX.playNewRecord();
        } else {
            soundFX.playWin();
        }

        this.refreshAllUI();
        if (isFirstClear) {
            this.refreshWorldDisplays();
        }

        this._pendingActionTimer = this.time.delayedCall(isFirstClear ? 1450 : 950, () => {
            this._pendingActionTimer = null;
            this.respawnPlayer(campaign);
            this.levelCompleted = false;
        });
    }

    respawnPlayer(atLevelEntrance = false) {
        this.runTracker.reset();
        soundFX.setMusicIntensity(false);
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

    updateLevelRunTracking(dtMs) {
        this.runTracker.update(dtMs, {
            isCampaign: this.isCampaignMap(),
            hub: this.currentLevelData.hub,
            player: this.player,
            worldWidth: this.currentLevelData.worldWidth,
            onEnter: () => {
                this.hud.setTimerMs(0);
                this.hud.syncVisibility();
                soundFX.playRunStart();
                soundFX.setMusicIntensity(true);
                this.builder?.flashStartGate?.();
            },
            onExit: () => {
                soundFX.setMusicIntensity(false);
                this.hud.syncVisibility();
            },
            onTick: (ms) => this.hud.setTimerMs(ms)
        });
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);

        this.levelEditor?.update(clampedDelta); // DEVTOOL
        this.hud.syncVisibility();

        if (this.physics.world.isPaused) return;

        this.updateClones(clampedDelta);
        this.slotMachine?.update(clampedDelta);
        this.plinkoGame?.update(clampedDelta);
        this.vipRoom?.update(clampedDelta);
        this.hud?.goldHUD?.updateSlotBonusBadge?.();
        this.hud?.goldHUD?.updatePlinkoBadge?.();
        if (this.isDead || this.levelCompleted || this.isRidingElevator) return;

        this.hud.updateTouchInputState();
        const touch = this.hud.touchInput;

        const hub = this.currentLevelData.hub;
        const hasStage = Boolean(hub?.hasStage !== false && hub?.entryX != null);
        const inLevelZone = this.isCampaignMap() && hasStage && (this.inLevel || this.player.x >= hub.entryX - 40);
        if (this.player.y > this.currentLevelData.worldHeight + 90 || this.inputController.consumeRespawnPressed(touch)) {
            this.respawnPlayer(inLevelZone);
        }

        const inElevator = this.updateElevatorProximity();
        if (this.isRidingElevator) return;

        const inputState = this.inputController.readGameplayInput(touch, inElevator);
        if (inElevator) {
            this.player.jumpBufferTimer = 0;
        }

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