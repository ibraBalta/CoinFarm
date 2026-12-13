import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { CloneRunner } from '../entities/CloneRunner.js';
import { LEVEL_1 } from '../levels/level1.js';
import { LEVEL_2 } from '../levels/level2.js';
import { formatRunTime, formatGold } from '../ui/RecordScreen.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { ProgressManager, MAX_AVAILABLE_LEVEL } from '../managers/ProgressManager.js';
import { LevelBuilder } from '../world/LevelBuilder.js';
import { GameHUD } from '../ui/GameHUD.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL
import { DevToolsPanel } from '../devtools/DevToolsPanel.js'; // DEVTOOL

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.levelsById = {
            1: LEVEL_1,
            2: LEVEL_2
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
        this.currentRunRecording = [];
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

        const arrivingViaElevator = Boolean(this.arrivingFromFloor && level.hub?.elevatorZone);
        this.builder.createCampaignDecor(this.progress, arrivingViaElevator);

        const spawnPos = arrivingViaElevator
            ? { x: level.hub.elevatorZone.x, y: level.hub.elevatorZone.y }
            : level.spawn;

        this.player = new CoinPlayer(this, spawnPos.x, spawnPos.y);
        this.player.unlockAbility('dash', this.progress.hasDash);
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
            this.time.delayedCall(120, () => {
                this.builder.setElevatorDoorsClosed(false, 260, () => {
                    this.isRidingElevator = false;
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
                cgSDK.gameplayStop();
            } else if (!this.levelCompleted && !this.isRidingElevator && !this.physics.world.isPaused) {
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
        return Boolean(level && level.hub && (!this.levelEditor || !this.levelEditor.isEditorActive));
    }

    travelToLevelFloor(floorNum) {
        if (this.isRidingElevator || this.isDead || this.levelCompleted) return;
        if (!this.progress.isLevelUnlocked(floorNum)) return;

        const targetLevel = this.levelsById[floorNum];
        if (!targetLevel) return;

        const currentFloor = this.currentLevelId;
        if (floorNum === currentFloor) {
            this.inLevel = false;
            this.levelRunTimeMs = 0;
            this.currentRunRecording = [];
            this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
            this.hud.syncVisibility();
            return;
        }

        const elev = this.currentLevelData.hub?.elevatorZone;
        if (!elev || !this.elevatorCabin) {
            this.scene.restart({ levelData: targetLevel, arrivingFromFloor: currentFloor });
            return;
        }

        // Début de la séquence verticale d'ascenseur (Level 2 au-dessus de Level 1)
        this.isRidingElevator = true;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];
        this.hud.setElevatorVisible(false);
        this.hud.syncVisibility();
        cgSDK.gameplayStop();

        const goingUp = floorNum > currentFloor;
        const floorDelta = floorNum - currentFloor;
        const verticalOffsetY = -floorDelta * 720; // Positif vers le bas, négatif (-720) vers le haut (Level 2)

        this.player.resetState(elev.x, elev.y);
        this.player.facing = 1;
        this.player.turnAngle = 1;

        soundFX.playElevatorDoor();

        // 1. Fermeture des portes de la cabine
        this.builder.setElevatorDoorsClosed(true, 220, () => {
            if (this.elevatorCabinDisplay) {
                this.elevatorCabinDisplay.setText(goingUp ? `▲ FL.${floorNum}` : `▼ FL.${floorNum}`);
            }

            // Construction de l'aperçu visuel de l'étage de destination au-dessus (y = -720) ou en dessous (y = +720)
            const destPreview = this._buildElevatorDestinationPreview(targetLevel, verticalOffsetY);

            // Extension temporaire des limites caméra pour le trajet vertical continu
            this.cameras.main.stopFollow();
            const minCamY = Math.min(0, verticalOffsetY);
            const maxCamY = Math.max(this.currentLevelData.worldHeight, verticalOffsetY + targetLevel.worldHeight);
            this.cameras.main.setBounds(0, minCamY, Math.max(this.currentLevelData.worldWidth, targetLevel.worldWidth), maxCamY - minCamY);

            soundFX.playElevatorMove(goingUp);

            // 2. Ascension / Descente verticale synchronisée (Cabine + Portes + Joueur + Caméra)
            const travelTargets = [this.elevatorCabin, this.elevatorDoorContainer, this.player];
            this.tweens.add({
                targets: travelTargets,
                y: `+=${verticalOffsetY}`,
                duration: 1150,
                ease: 'Cubic.easeInOut'
            });

            this.tweens.add({
                targets: this.cameras.main,
                scrollX: 0,
                scrollY: verticalOffsetY,
                duration: 1150,
                ease: 'Cubic.easeInOut',
                onComplete: () => {
                    destPreview.destroy();
                    this.scene.restart({
                        levelData: targetLevel,
                        arrivingFromFloor: currentFloor
                    });
                }
            });
        });
    }

    _buildElevatorDestinationPreview(targetLevel, offsetY) {
        const preview = this.add.container(0, offsetY).setDepth(3);
        const g = this.add.graphics();

        const topC = targetLevel.theme?.skyTop ?? 0x0b0510;
        const botC = targetLevel.theme?.skyBottom ?? 0x331119;
        g.fillGradientStyle(topC, topC, botC, botC, 1);
        g.fillRect(0, 0, targetLevel.worldWidth, targetLevel.worldHeight);

        // Sol, plafond et murs du hub de destination
        (targetLevel.platforms || []).forEach((p) => {
            if (p.type === 'spikes') return;
            const color = p.type === 'upgrade_block' ? 0x34d399 : 0x475569;
            g.fillStyle(color, 0.9).fillRoundedRect(p.x, p.y, p.width, p.height, 6);
        });

        // Gaine et palier d'arrivée de l'ascenseur à l'étage cible
        const destElev = targetLevel.hub?.elevatorZone;
        if (destElev) {
            const left = destElev.x - destElev.width * 0.5;
            const top = destElev.y - destElev.height;
            g.fillStyle(0x020617, 0.65).fillRect(left + 6, 0, destElev.width - 12, targetLevel.worldHeight);
            g.lineStyle(2, 0xfbbf24, 0.7).strokeRoundedRect(left, top, destElev.width, destElev.height, 10);

            const banner = this.add.text(destElev.x + 150, destElev.y - 95, `FLOOR ${targetLevel.id} • ${targetLevel.name.toUpperCase()}`, {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '18px',
                fontWeight: '900',
                color: '#fef08a',
                stroke: '#020617',
                strokeThickness: 4,
                resolution: TEXT_RESOLUTION
            }).setOrigin(0, 0.5);
            preview.add(banner);
        }

        preview.add(g);
        preview.sendToBack(g);
        return preview;
    }

    updateElevatorProximity() {
        const elev = this.currentLevelData.hub?.elevatorZone;
        if (!this.isCampaignMap() || this.inLevel || this.isRidingElevator || !elev) {
            this.hud.setElevatorVisible(false);
            return;
        }
        const insideX = Math.abs(this.player.x - elev.x) <= elev.width * 0.5 + 16;
        const insideY = this.player.y >= elev.y - elev.height - 20 && this.player.y <= elev.y + 12;
        const isInside = insideX && insideY;
        this.hud.setElevatorVisible(isInside);

        // Permet aussi d'utiliser Haut / Bas directement dans la cabine d'ascenseur
        if (isInside) {
            const currentFloor = this.currentLevelId;
            if (
                (Phaser.Input.Keyboard.JustDown(this.keys.upArrow) ||
                    Phaser.Input.Keyboard.JustDown(this.keys.w) ||
                    Phaser.Input.Keyboard.JustDown(this.keys.z)) &&
                this.progress.isLevelUnlocked(currentFloor + 1)
            ) {
                this.travelToLevelFloor(currentFloor + 1);
            } else if (
                (Phaser.Input.Keyboard.JustDown(this.keys.downArrow) ||
                    Phaser.Input.Keyboard.JustDown(this.keys.s)) &&
                currentFloor > 1 &&
                this.progress.isLevelUnlocked(currentFloor - 1)
            ) {
                this.travelToLevelFloor(currentFloor - 1);
            }
        }
    }

    syncClones(resetSchedule = true) {
        const levelId = this.currentLevelId;
        const levelBestTime = this.progress.getBestTimeMs(levelId);
        const levelRecording = this.progress.getBestRunRecording(levelId);

        const shouldRun = this.isCampaignMap() && levelBestTime !== null && levelRecording.length > 0;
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
            const intervalMs = levelBestTime / count;
            for (let i = 0; i < count; i++) {
                this.clones[i].setRun(levelRecording, levelBestTime, i * intervalMs);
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
        this.player.unlockAbility('dash', false);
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
        this.elevatorCabin?.setVisible(showCampaign);
        this.elevatorDoorContainer?.setVisible(showCampaign);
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
            this.progress.applyUpgrade(ub.upgradeId, cost, nextLevel, ub.levelId);
            if (ub.upgradeId === 'clone_count') {
                this.syncClones(true);
            } else if (ub.upgradeId === 'dash_unlock') {
                this.player.unlockAbility('dash', this.progress.hasDash);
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

        const entryX = this.currentLevelData.hub?.entryX ?? 0;
        const wasInCampaignLevel = this.isCampaignMap() && (this.inLevel || this.player.x >= entryX - 40);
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
        if (this.levelCompleted || this.isDead || this.isRidingElevator) return;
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
            const completedLevelId = this.currentLevelId;
            const wasLevel2UnlockedBefore = this.progress.isLevelUnlocked(2);
            this.progress.markLevelCompleted(completedLevelId);

            const pct = Math.min(100, Math.round((this.progress.completedLevels.length / MAX_AVAILABLE_LEVEL) * 100));
            cgSDK.reportGameCompletedPercentage(pct);

            const isNewRecord = this.progress.tryUpdateRecord(completedLevelId, finalTimeMs, this.currentRunRecording);
            if (isNewRecord) {
                this.syncClones(true);
                this.recordScreen?.flashNewRecord();
            }

            const earnedGold = this.progress.getGoldPerRun(completedLevelId);
            this.addGold(earnedGold, false);

            if (goal) {
                this.spawnCelebrationText(goal.x, goal.y - 42, `+${earnedGold} GOLD! (${formatRunTime(finalTimeMs)})`, '#fef08a');
                if (isNewRecord) {
                    this.spawnCelebrationText(goal.x, goal.y - 70, '★ NEW RECORD! ★', '#34d399');
                }
                if (!wasLevel2UnlockedBefore && this.progress.isLevelUnlocked(2)) {
                    this.spawnCelebrationText(goal.x, goal.y - 98, '▲ FLOOR 2 UNLOCKED IN ELEVATOR! ▲', '#67e8f9');
                }
            }
        }

        this.currentRunRecording = [];
        this.refreshAllUI();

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

        const hubRespawn = this.currentLevelData.hub?.respawn;
        if (atLevelEntrance && this.isCampaignMap() && hubRespawn) {
            this.player.resetState(hubRespawn.x, hubRespawn.y);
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
        const hub = this.currentLevelData.hub;
        if (!this.isCampaignMap() || !hub) return;

        if (!this.inLevel) {
            if (this.player.x >= hub.entryX && this.player.x < this.currentLevelData.worldWidth) {
                this.inLevel = true;
                this.levelRunTimeMs = 0;
                this.currentRunRecording = [this._capturePlayerFrame(0)];
                this.hud.setTimerMs(0);
                this.hud.syncVisibility();
            }
            return;
        }

        if (this.player.x < hub.entryX - 28) {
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
        const levelId = this.currentLevelId;

        for (let i = 0; i < this.clones.length; i++) {
            const clone = this.clones[i];
            if (!clone.activeRun) continue;

            clone.update(dtMs, this.activeColliders, (gx, gy) => {
                const cloneReward = this.progress.getCloneGoldPerRun(levelId);
                this.addGold(cloneReward, true);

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

                this.spawnCelebrationText(gx, gy - 44, `+${formatGold(cloneReward)} Gold`, '#67e8f9');
            });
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

        const entryX = this.currentLevelData.hub?.entryX ?? 0;
        const inLevelZone = this.isCampaignMap() && (this.inLevel || this.player.x >= entryX - 40);
        const respawnPressed = Phaser.Input.Keyboard.JustDown(this.keys.r) || touch.respawnJustPressed;
        touch.respawnJustPressed = false;
        if (this.player.y > this.currentLevelData.worldHeight + 90 || respawnPressed) {
            this.respawnPlayer(inLevelZone);
        }

        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown || touch.left;
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown || touch.right;
        const jumpDown = this.keys.upArrow.isDown || this.keys.w.isDown || this.keys.z.isDown || touch.jump;
        const dashJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.space)
            || Phaser.Input.Keyboard.JustDown(this.keys.shift)
            || touch.dashJustPressed;
        touch.dashJustPressed = false;

        const inputState = {
            left,
            right,
            jumpDown,
            jumpJustPressed: jumpDown && !this.jumpWasDown,
            jumpJustReleased: !jumpDown && this.jumpWasDown,
            dashJustPressed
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