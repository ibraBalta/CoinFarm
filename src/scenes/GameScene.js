import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { CloneRunner } from '../entities/CloneRunner.js';
import { UpgradeBlock } from '../entities/UpgradeBlock.js';
import { LEVEL_1, LEVEL1_OFFSET_X, LEVEL1_ENTRY_X, LEVEL1_RESPAWN } from '../levels/level1.js';
import { RecordScreen, formatRunTime, formatGold } from '../ui/RecordScreen.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL
import { DevToolsPanel } from '../devtools/DevToolsPanel.js'; // DEVTOOL

const PROGRESS_STORAGE_KEY = 'jumpfarm_progress_v1';
const REPLAY_STORAGE_KEY = 'jumpfarm_replay_v1';
const MUTE_STORAGE_KEY = 'jumpfarm_muted_v1';
const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.currentLevelData = LEVEL_1;
        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.clones = [];
    }

    init(data) {
        if (data && data.levelData) {
            this.currentLevelData = data.levelData;
        }
        this.levelCompleted = false;
        this.isDead = false;
        this.jumpWasDown = false;
        this.inLevel = false;
        this.levelRunTimeMs = 0;
        this.currentRunRecording = [];
        this.touchInput = {
            left: false,
            right: false,
            jump: false,
            respawnJustPressed: false
        };
        this.touchControls = null;
        this.unsubscribeSettings = null;
        this.onVisibilityChange = null;
    }

    loadProgress() {
        this.gold = 0;
        this.goldUpgradeLevel = 0;
        this.cloneUpgradeLevel = 0;
        this.cloneGoldUpgradeLevel = 0;
        this.goldPerRun = 1;
        this.cloneCount = 1;
        this.cloneGoldPerRun = 0.1;
        this.bestTimeMs = null;
        this.bestRunRecording = [];

        try {
            const rawMute = cgSDK.getDataItem(MUTE_STORAGE_KEY);
            if (rawMute !== null) {
                cgSDK.setUserMuted(rawMute === 'true');
            }

            const rawProgress = cgSDK.getDataItem(PROGRESS_STORAGE_KEY);
            if (rawProgress) {
                const parsed = JSON.parse(rawProgress);
                if (Number.isFinite(parsed.gold) && parsed.gold >= 0) {
                    this.gold = Math.round(parsed.gold * 10) / 10;
                }
                const gLvl = Number.isFinite(parsed.goldUpgradeLevel)
                    ? parsed.goldUpgradeLevel
                    : parsed.upgradeLevel;
                if (Number.isFinite(gLvl) && gLvl >= 0) {
                    this.goldUpgradeLevel = Math.floor(gLvl);
                    this.goldPerRun = 1 + this.goldUpgradeLevel;
                }
                if (Number.isFinite(parsed.cloneUpgradeLevel) && parsed.cloneUpgradeLevel >= 0) {
                    this.cloneUpgradeLevel = Math.floor(parsed.cloneUpgradeLevel);
                    this.cloneCount = 1 + this.cloneUpgradeLevel;
                }
                if (Number.isFinite(parsed.cloneGoldUpgradeLevel) && parsed.cloneGoldUpgradeLevel >= 0) {
                    this.cloneGoldUpgradeLevel = Math.floor(parsed.cloneGoldUpgradeLevel);
                    this.cloneGoldPerRun = Math.round((1 + this.cloneGoldUpgradeLevel) * 10) / 100;
                }
                if (Number.isFinite(parsed.bestTimeMs) && parsed.bestTimeMs > 0) {
                    this.bestTimeMs = parsed.bestTimeMs;
                }
            }

            const rawReplay = cgSDK.getDataItem(REPLAY_STORAGE_KEY);
            if (rawReplay) {
                const parsedReplay = JSON.parse(rawReplay);
                if (Array.isArray(parsedReplay) && parsedReplay.length > 0) {
                    this.bestRunRecording = parsedReplay;
                }
            }
        } catch {
            // Storage unavailable
        }
    }

    saveProgress(includeReplay = false) {
        try {
            cgSDK.setDataItem(
                PROGRESS_STORAGE_KEY,
                JSON.stringify({
                    gold: this.gold,
                    goldUpgradeLevel: this.goldUpgradeLevel,
                    cloneUpgradeLevel: this.cloneUpgradeLevel,
                    cloneGoldUpgradeLevel: this.cloneGoldUpgradeLevel,
                    bestTimeMs: this.bestTimeMs
                })
            );
            if (includeReplay && this.bestRunRecording.length > 0) {
                cgSDK.setDataItem(REPLAY_STORAGE_KEY, JSON.stringify(this.bestRunRecording));
            }
        } catch {
            // Ignore storage quota / access errors
        }
    }

    resetGameProgress() {
        cgSDK.removeDataItem(PROGRESS_STORAGE_KEY);
        cgSDK.removeDataItem(REPLAY_STORAGE_KEY);

        this.gold = 0;
        this.goldUpgradeLevel = 0;
        this.cloneUpgradeLevel = 0;
        this.cloneGoldUpgradeLevel = 0;
        this.goldPerRun = 1;
        this.cloneCount = 1;
        this.cloneGoldPerRun = 0.1;
        this.bestTimeMs = null;
        this.bestRunRecording = [];
        this.levelCompleted = false;
        this.isDead = false;

        this.syncClones(true);
        this.respawnPlayer(false);
        this.refreshAllUI();
    }

    preload() {
        if (!this.textures.exists('particle_soft')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff, 1);
            g.fillCircle(8, 8, 8);
            g.generateTexture('particle_soft', 16, 16);
            g.destroy();
        }
    }

    create() {
        const level = this.currentLevelData;
        this.loadProgress();

        this.physics.world.setBounds(0, -500, level.worldWidth, level.worldHeight + 700);

        // 1. Casino red-orange background
        this.createCasinoBackground(level);

        // 2. Visual container and unified OBB collider list
        this.levelVisuals = this.add.container(0, 0);
        this.levelVisuals.setDepth(5);
        this.campaignDecorContainer = this.add.container(0, 0);
        this.campaignDecorContainer.setDepth(2);
        this.campaignForegroundContainer = this.add.container(0, 0);
        this.campaignForegroundContainer.setDepth(8);

        this.activeColliders = [];
        this.upgradeBlocks = [];
        this.upgradeBlockByPlatform = new Map();
        this.clones = [];
        this.goalContainer = null;
        this.recordScreen = null;

        // 3. Path decor, record screen & Level 1 gate
        this.createCampaignDecor();

        // 4. Player & Staggered Clones
        this.player = new CoinPlayer(this, level.spawn.x, level.spawn.y);
        this.syncClones(true);

        // 5. Build level entities
        this.buildLevelEntities(level);

        // 6. Camera & HUD
        this.setupCamera(level);
        this.createHUD();
        this.refreshAllUI();

        // 7. Simultaneous QWERTY / AZERTY / Arrow / Space inputs (+ Touch on mobile/tablet)
        this.setupInputs();
        this.createTouchControls();

        // 8. CrazyGames SDK v3
        cgSDK.setGameContext({ level: level.id });
        cgSDK.gameplayStart();
        this.unsubscribeSettings = cgSDK.onSettingsChange(() => {
            this.refreshMuteButton();
        });

        this.onVisibilityChange = () => {
            if (document.hidden) {
                cgSDK.gameplayStop();
            } else if (!this.levelCompleted && !this.physics.world.isPaused) {
                cgSDK.gameplayStart();
            }
        };
        document.addEventListener('visibilitychange', this.onVisibilityChange);

        // 9. DevTools & Level Editor (remove before release)
        this.levelEditor = new LevelEditor(this, {
            showLauncher: false,
            onQuit: () => {
                if (this.devToolsPanel) this.devToolsPanel.setVisible(true);
            }
        }); // DEVTOOL
        this.devToolsPanel = new DevToolsPanel(this, this.levelEditor); // DEVTOOL

        this.events.once('shutdown', () => {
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
            if (this.devToolsPanel) this.devToolsPanel.destroy(); // DEVTOOL
            if (this.levelEditor) this.levelEditor.destroy(); // DEVTOOL
        });
    }

    isCampaignMap(level = this.currentLevelData) {
        return Boolean(level && level.name === 'Velvet Stage' && (!this.levelEditor || !this.levelEditor.isEditorActive));
    }

    syncClones(resetSchedule = true) {
        const shouldRun = this.isCampaignMap() && this.bestTimeMs !== null && this.bestRunRecording.length > 0;
        if (!shouldRun) {
            this.clones.forEach((c) => c.clearRun());
            return;
        }

        const count = this.cloneCount;
        while (this.clones.length < count) {
            this.clones.push(new CloneRunner(this));
        }

        for (let i = count; i < this.clones.length; i++) {
            this.clones[i].clearRun();
        }

        if (resetSchedule) {
            const intervalMs = this.bestTimeMs / count;
            for (let i = 0; i < count; i++) {
                this.clones[i].setRun(this.bestRunRecording, this.bestTimeMs, i * intervalMs);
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

    createCampaignDecor() {
        this.campaignDecorContainer.removeAll(true);
        this.campaignForegroundContainer.removeAll(true);
        if (this.recordScreen) {
            this.recordScreen.destroy();
            this.recordScreen = null;
        }

        const g = this.add.graphics();
        this.campaignDecorContainer.add(g);

        // Red & gold carpet path leading to Level 1 (no arrows)
        g.fillStyle(0x7f1d1d, 0.92);
        g.fillRoundedRect(495, 577, 725, 7, 3);
        g.fillStyle(0xfbbf24, 0.78);
        g.fillRect(501, 578, 713, 2);

        // Record monitor next to Level 1 entrance
        this.recordScreen = new RecordScreen(this, 1075, 580);
        this.recordScreen.updateData(this.bestTimeMs, this.cloneGoldPerRun, this.goldPerRun);

        const gateBeam = this.add.graphics();
        gateBeam.fillStyle(0x34d399, 0.18);
        gateBeam.fillRect(LEVEL1_ENTRY_X - 2, 402, 4, 158);
        this.campaignForegroundContainer.add(gateBeam);

        this.tweens.add({
            targets: gateBeam,
            alpha: 0.45,
            duration: 750,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    createHUD() {
        // 1. Top-left Gold HUD: displays only the coin icon + gold number (hidden inside levels)
        this.goldHudContainer = this.add.container(18, 16);
        this.goldHudContainer.setScrollFactor(0);
        this.goldHudContainer.setDepth(50);

        this.goldBg = this.add.graphics();

        const coinIcon = this.add.graphics();
        coinIcon.fillStyle(0xb45309, 1);
        coinIcon.fillCircle(25, 24, 12);
        coinIcon.fillStyle(0xfbbf24, 1);
        coinIcon.fillCircle(23, 22, 12);
        coinIcon.lineStyle(2, 0xfef08a, 0.95);
        coinIcon.strokeCircle(23, 22, 9.5);
        coinIcon.fillStyle(0xb45309, 0.9);
        coinIcon.fillRoundedRect(21.5, 16, 3, 12, 1.5);

        this.goldValueText = this.add.text(44, 22, '0', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '20px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0, 0.5);

        this.goldHudContainer.add([this.goldBg, coinIcon, this.goldValueText]);

        // 2. Top-center Level Timer HUD (shown only inside a level)
        this.timerHudContainer = this.add.container(this.scale.width * 0.5, 16);
        this.timerHudContainer.setScrollFactor(0);
        this.timerHudContainer.setDepth(50);

        const timerBg = this.add.graphics();
        timerBg.fillStyle(0x0f172a, 0.9);
        timerBg.fillRoundedRect(-110, 0, 220, 56, 12);
        timerBg.lineStyle(2, 0x38bdf8, 0.9);
        timerBg.strokeRoundedRect(-110, 0, 220, 56, 12);

        this.timerValueText = this.add.text(0, 21, '⏱ 0.00 s', {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: '21px',
            fontWeight: '900',
            color: '#ffffff',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.timerRecordText = this.add.text(0, 44, 'BEST: --.-- s', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '800',
            color: '#fbbf24',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.timerHudContainer.add([timerBg, this.timerValueText, this.timerRecordText]);

        // 3. Top-right Mute Audio button (CrazyGames requirement; SDK muteAudio has priority)
        this.muteButtonContainer = this.add.container(this.scale.width - 62, 16);
        this.muteButtonContainer.setScrollFactor(0);
        this.muteButtonContainer.setDepth(50);

        this.muteBtnBg = this.add.graphics();
        this.muteBtnIcon = this.add.graphics();
        const muteHitZone = this.add.zone(22, 22, 44, 44);
        muteHitZone.setScrollFactor(0);
        muteHitZone.setInteractive({ useHandCursor: true });
        this.muteButtonContainer.add([this.muteBtnBg, this.muteBtnIcon, muteHitZone]);

        muteHitZone.on('pointerdown', () => {
            if (cgSDK.isPlatformMuted()) return;
            cgSDK.toggleUserMute();
            cgSDK.setDataItem(MUTE_STORAGE_KEY, cgSDK.userMuted ? 'true' : 'false');
            this.refreshMuteButton();
        });
        this.refreshMuteButton();
    }

    refreshMuteButton() {
        if (!this.muteBtnBg || !this.muteBtnIcon) return;

        const muted = cgSDK.isMuted();
        const platformMuted = cgSDK.isPlatformMuted();

        this.muteBtnBg.clear();
        this.muteBtnBg.fillStyle(0x0f172a, 0.88);
        this.muteBtnBg.fillRoundedRect(0, 0, 44, 44, 12);
        this.muteBtnBg.lineStyle(2, muted ? 0xf87171 : 0xfbbf24, platformMuted ? 0.45 : 0.9);
        this.muteBtnBg.strokeRoundedRect(0, 0, 44, 44, 12);

        const g = this.muteBtnIcon;
        g.clear();
        const speakerColor = muted ? 0xfca5a5 : 0xfef08a;
        g.fillStyle(speakerColor, 1);
        g.fillRoundedRect(10, 17, 6, 10, 1.5);
        g.beginPath();
        g.moveTo(15, 17);
        g.lineTo(23, 11);
        g.lineTo(23, 33);
        g.lineTo(15, 27);
        g.closePath();
        g.fillPath();

        if (muted) {
            g.lineStyle(2.6, 0xef4444, 1);
            g.beginPath();
            g.moveTo(27, 16);
            g.lineTo(35, 28);
            g.moveTo(35, 16);
            g.lineTo(27, 28);
            g.strokePath();
        } else {
            g.lineStyle(2.2, 0xfef08a, 0.95);
            g.beginPath();
            g.arc(24, 22, 5.5, -0.7, 0.7, false);
            g.strokePath();
            g.beginPath();
            g.arc(24, 22, 10, -0.65, 0.65, false);
            g.strokePath();
        }

        this.muteButtonContainer.setAlpha(platformMuted ? 0.65 : 1);
    }

    createTouchControls() {
        const deviceType = cgSDK.getDeviceType();
        if (deviceType !== 'mobile' && deviceType !== 'tablet') {
            this.touchControls = null;
            return;
        }

        this.input.addPointer(2);

        const h = this.scale.height;
        const w = this.scale.width;

        const root = this.add.container(0, 0);
        root.setScrollFactor(0);
        root.setDepth(55);

        const makePadButton = (cx, cy, radius, symbol, accentColor) => {
            const c = this.add.container(cx, cy);
            const bg = this.add.graphics();
            bg.fillStyle(0x0f172a, 0.58);
            bg.fillCircle(0, 0, radius);
            bg.lineStyle(2.5, accentColor, 0.85);
            bg.strokeCircle(0, 0, radius);

            const txt = this.add.text(0, 0, symbol, {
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
        const resetBtn = makePadButton(w - 188, h - 60, 28, '↻', 0x38bdf8);

        const resetHitZone = this.add.zone(0, 0, 56, 56);
        resetHitZone.setScrollFactor(0);
        resetHitZone.setInteractive();
        resetBtn.container.add(resetHitZone);
        resetHitZone.on('pointerdown', () => {
            this.touchInput.respawnJustPressed = true;
            resetBtn.container.setScale(0.92);
        });
        resetHitZone.on('pointerup', () => resetBtn.container.setScale(1));
        resetHitZone.on('pointerout', () => resetBtn.container.setScale(1));

        this.touchControls = {
            root,
            leftBtn,
            rightBtn,
            jumpBtn,
            resetBtn
        };
    }

    updateTouchInputState() {
        if (!this.touchControls || !this.touchControls.root.visible) {
            this.touchInput.left = false;
            this.touchInput.right = false;
            this.touchInput.jump = false;
            return;
        }

        const { leftBtn, rightBtn, jumpBtn } = this.touchControls;
        const pointers = this.input.manager?.pointers || [this.input.activePointer];

        let leftDown = false;
        let rightDown = false;
        let jumpDown = false;

        const isInside = (px, py, btn) => {
            const dx = px - btn.cx;
            const dy = py - btn.cy;
            const hitR = btn.radius + 14;
            return dx * dx + dy * dy <= hitR * hitR;
        };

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

    refreshAllUI() {
        if (this.goldValueText && this.goldBg) {
            this.goldValueText.setText(formatGold(this.gold));
            const pillW = Math.max(92, 56 + this.goldValueText.width);
            this.goldBg.clear();
            this.goldBg.fillStyle(0x0f172a, 0.88);
            this.goldBg.fillRoundedRect(0, 0, pillW, 44, 12);
            this.goldBg.lineStyle(2, 0xfbbf24, 0.9);
            this.goldBg.strokeRoundedRect(0, 0, pillW, 44, 12);
        }
        if (this.timerRecordText) {
            this.timerRecordText.setText(`BEST: ${formatRunTime(this.bestTimeMs)}`);
        }
        if (this.recordScreen) {
            this.recordScreen.updateData(this.bestTimeMs, this.cloneGoldPerRun, this.goldPerRun);
        }
        this.upgradeBlocks.forEach((ub) => {
            const lvl = ub.upgradeId === 'clone_count'
                ? this.cloneUpgradeLevel
                : ub.upgradeId === 'clone_gold'
                    ? this.cloneGoldUpgradeLevel
                    : this.goldUpgradeLevel;
            ub.refreshInfo(lvl, this.gold);
        });
        this.syncHudVisibility();
    }

    syncHudVisibility() {
        const editorOpen = Boolean(this.levelEditor && this.levelEditor.isEditorActive);
        if (this.goldHudContainer) {
            this.goldHudContainer.setVisible(!editorOpen && !this.inLevel);
        }
        if (this.timerHudContainer) {
            this.timerHudContainer.setVisible(!editorOpen && this.inLevel);
        }
        if (this.muteButtonContainer) {
            this.muteButtonContainer.setVisible(!editorOpen);
        }
        if (this.touchControls && this.touchControls.root) {
            this.touchControls.root.setVisible(!editorOpen);
        }
    }

    addGold(amount, popHud = true) {
        if (amount <= 0) return;
        this.gold = Math.round((this.gold + amount) * 10) / 10;
        this.saveProgress(false);
        this.refreshAllUI();

        if (popHud && this.goldHudContainer && this.goldHudContainer.visible) {
            this.tweens.killTweensOf(this.goldHudContainer);
            this.goldHudContainer.setScale(1.08);
            this.tweens.add({
                targets: this.goldHudContainer,
                scaleX: 1,
                scaleY: 1,
                duration: 240,
                ease: 'Back.easeOut'
            });
        }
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
        if (this.campaignDecorContainer) this.campaignDecorContainer.setVisible(showCampaign);
        if (this.campaignForegroundContainer) this.campaignForegroundContainer.setVisible(showCampaign);
        if (this.recordScreen) this.recordScreen.setVisible(showCampaign);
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

        this.buildLevelEntities(newLevelData);
        this.cameras.main.setBounds(0, 0, newLevelData.worldWidth, newLevelData.worldHeight);
        this.refreshAllUI();

        if (resetPlayer && newLevelData.spawn) {
            this.player.resetState(newLevelData.spawn.x, newLevelData.spawn.y);
        }
    }

    createCasinoBackground(level) {
        const { width, height } = this.scale;
        const worldW = Math.max(width, level.worldWidth || width);

        // 0. Rich warm twilight-sunset sky (deep burgundy -> terracotta -> warm gold horizon)
        const sky = this.add.graphics();
        sky.fillGradientStyle(0x18040d, 0x18040d, 0x561019, 0x561019, 1);
        sky.fillRect(0, 0, width, height * 0.48);
        sky.fillGradientStyle(0x561019, 0x561019, 0xa23616, 0xa23616, 1);
        sky.fillRect(0, height * 0.47, width, height * 0.31);
        sky.fillGradientStyle(0xa23616, 0xa23616, 0xd47a1f, 0xd47a1f, 1);
        sky.fillRect(0, height * 0.77, width, height * 0.24);
        sky.setScrollFactor(0);
        sky.setDepth(0);

        // Warm sunset halo & soft twilight stars + atmospheric haze
        const atmosphere = this.add.graphics();
        const sunX = width * 0.62;
        const sunY = height * 0.64;
        atmosphere.fillStyle(0xfbbf24, 0.08);
        atmosphere.fillCircle(sunX, sunY, 340);
        atmosphere.fillStyle(0xfdba74, 0.08);
        atmosphere.fillCircle(sunX, sunY, 210);
        atmosphere.fillStyle(0xfef08a, 0.09);
        atmosphere.fillCircle(sunX, sunY, 105);

        // Subtle twinkling evening stars in upper sky
        const stars = [
            [95, 58, 1.3], [210, 102, 1.0], [340, 48, 1.5], [470, 92, 1.1],
            [620, 44, 1.4], [760, 114, 1.0], [890, 62, 1.6], [1040, 88, 1.2],
            [1170, 52, 1.3], [150, 152, 0.9], [540, 148, 1.0], [975, 142, 1.1]
        ];
        stars.forEach(([sx, sy, sr]) => {
            atmosphere.fillStyle(0xfef3c7, 0.32);
            atmosphere.fillCircle(sx, sy, sr);
        });

        // Soft dusk cloud wisps
        atmosphere.fillStyle(0xfdba74, 0.055);
        atmosphere.fillEllipse(240, 220, 320, 38);
        atmosphere.fillEllipse(720, 185, 380, 42);
        atmosphere.fillEllipse(1080, 250, 290, 34);
        atmosphere.fillStyle(0xfef3c7, 0.045);
        atmosphere.fillEllipse(440, 285, 360, 28);
        atmosphere.fillEllipse(910, 310, 310, 26);

        atmosphere.setScrollFactor(0.05);
        atmosphere.setDepth(0.4);

        // 1. Distant rolling natural coastal hills (Monte-Carlo twilight silhouettes)
        const farHills = this.add.graphics();
        const farSpan = worldW * 0.55 + width;
        farHills.fillStyle(0x360a17, 0.68);
        farHills.beginPath();
        farHills.moveTo(0, height);
        for (let x = 0; x <= farSpan; x += 40) {
            const ridgeY = 470 + Math.sin(x * 0.0042) * 34 + Math.cos(x * 0.0095) * 16;
            farHills.lineTo(x, ridgeY);
        }
        farHills.lineTo(farSpan, height);
        farHills.closePath();
        farHills.fillPath();

        // Soft warm rim light along far hilltops
        farHills.lineStyle(2, 0xfbbf24, 0.14);
        farHills.beginPath();
        for (let x = 0; x <= farSpan; x += 40) {
            const ridgeY = 470 + Math.sin(x * 0.0042) * 34 + Math.cos(x * 0.0095) * 16;
            if (x === 0) farHills.moveTo(x, ridgeY);
            else farHills.lineTo(x, ridgeY);
        }
        farHills.strokePath();
        farHills.setScrollFactor(0.14);
        farHills.setDepth(0.7);

        // 2. Closer dark garden hills + cypress & palm silhouettes
        const nearHills = this.add.graphics();
        const nearSpan = worldW * 0.65 + width;
        nearHills.fillStyle(0x23060f, 0.8);
        nearHills.beginPath();
        nearHills.moveTo(0, height);
        for (let x = 0; x <= nearSpan; x += 32) {
            const ridgeY = 528 + Math.sin(x * 0.006 + 1.2) * 26 + Math.cos(x * 0.013) * 12;
            nearHills.lineTo(x, ridgeY);
        }
        nearHills.lineTo(nearSpan, height);
        nearHills.closePath();
        nearHills.fillPath();

        // Natural Mediterranean cypress & palm accents along the ridge
        for (let tx = 90; tx < nearSpan - 80; tx += 195) {
            const baseY = 532 + Math.sin(tx * 0.006 + 1.2) * 26 + Math.cos(tx * 0.013) * 12;
            if ((Math.round(tx / 195) % 2) === 0) {
                // Slender cypress silhouette
                nearHills.fillStyle(0x1c050d, 0.85);
                nearHills.fillEllipse(tx, baseY - 26, 16, 62);
                nearHills.fillEllipse(tx + 14, baseY - 18, 12, 42);
            } else {
                // Graceful terrace palm silhouette
                nearHills.lineStyle(4, 0x1c050d, 0.85);
                nearHills.beginPath();
                nearHills.moveTo(tx, baseY + 6);
                nearHills.lineTo(tx + 4, baseY - 46);
                nearHills.strokePath();
                nearHills.fillStyle(0x1c050d, 0.85);
                for (let a = 0; a < 5; a++) {
                    const ang = -2.6 + a * 0.65;
                    nearHills.fillEllipse(
                        tx + 4 + Math.cos(ang) * 16,
                        baseY - 46 + Math.sin(ang) * 8,
                        28,
                        7
                    );
                }
            }
        }
        nearHills.setScrollFactor(0.22);
        nearHills.setDepth(0.9);

        // 3. Midground Casino Terrace Arches, Warm Sconces & Velvet Lounge Valance
        const casinoMid = this.add.graphics();
        const midSpan = worldW * 0.72 + width;
        const archSpacing = 220;

        for (let ax = 60; ax < midSpan; ax += archSpacing) {
            // Subtle architectural pillar & top arch
            casinoMid.fillStyle(0x2a0712, 0.42);
            casinoMid.fillRect(ax - 11, 70, 22, height - 70);
            casinoMid.fillStyle(0xfbbf24, 0.06);
            casinoMid.fillRect(ax - 9, 70, 3, height - 70);

            // Warm casino terrace lantern glow on alternating pillars
            const lanternY = 185;
            casinoMid.fillStyle(0xfbbf24, 0.07);
            casinoMid.fillCircle(ax, lanternY, 52);
            casinoMid.fillStyle(0xfde68a, 0.14);
            casinoMid.fillCircle(ax, lanternY, 18);
            casinoMid.fillStyle(0xfef9c3, 0.45);
            casinoMid.fillCircle(ax, lanternY, 5);

            // Subtle faint diamond casino motif centered between pillars
            const midX = ax + archSpacing * 0.5;
            casinoMid.fillStyle(0xfbbf24, 0.045);
            casinoMid.beginPath();
            casinoMid.moveTo(midX, 240);
            casinoMid.lineTo(midX + 16, 262);
            casinoMid.lineTo(midX, 284);
            casinoMid.lineTo(midX - 16, 262);
            casinoMid.closePath();
            casinoMid.fillPath();
        }

        // Subtle overhead velvet theater valance drapes
        casinoMid.fillStyle(0x22050e, 0.55);
        for (let vx = 0; vx < midSpan; vx += 140) {
            casinoMid.fillEllipse(vx + 70, 26, 152, 54);
        }
        casinoMid.lineStyle(1.5, 0xfbbf24, 0.16);
        for (let vx = 0; vx < midSpan; vx += 140) {
            casinoMid.strokeEllipse(vx + 70, 26, 152, 54);
        }

        casinoMid.setScrollFactor(0.34);
        casinoMid.setDepth(1.1);

        // 4. Soft stage light beams
        const beams = this.add.graphics();
        beams.fillStyle(0xfef3c7, 0.025);
        beams.fillTriangle(width * 0.22, 0, width * 0.34, 0, width * 0.62, height);
        beams.fillTriangle(width * 0.78, 0, width * 0.66, 0, width * 0.38, height);
        beams.setScrollFactor(0);
        beams.setDepth(1.3);

        // 5. Gentle floating warm golden motes
        const ambientMotes = this.add.particles(0, 0, 'particle_soft', {
            x: { min: 0, max: worldW },
            y: { min: 80, max: height - 60 },
            speedX: { min: -10, max: 10 },
            speedY: { min: -16, max: -5 },
            scale: { start: 0.28, end: 0.05 },
            alpha: { start: 0.24, end: 0 },
            tint: [0xfef08a, 0xfbbf24, 0xfdba74],
            lifespan: 4200,
            frequency: 360,
            quantity: 1
        });
        ambientMotes.setDepth(1.5);
    }

    buildLevelEntities(level) {
        this.activeColliders = [];
        const sortedPlatforms = [...(level.platforms || [])].sort((a, b) => (a.z || 0) - (b.z || 0));

        sortedPlatforms.forEach((p) => {
            if (p.type === 'upgrade_block') {
                const initialLvl = p.id === 'clone_count'
                    ? this.cloneUpgradeLevel
                    : p.id === 'clone_gold'
                        ? this.cloneGoldUpgradeLevel
                        : this.goldUpgradeLevel;
                const ub = new UpgradeBlock(this, p, initialLvl, this.gold);
                this.upgradeBlocks.push(ub);
                this.upgradeBlockByPlatform.set(p, ub);
                this.activeColliders.push(p);
            } else if (p.type === 'spikes') {
                this.createRotatedSpikes(p);
                this.activeColliders.push(p);
            } else if (p.type === 'trampoline') {
                const slimeVis = this.createRotatedTrampoline(p);
                this.activeColliders.push({
                    ...p,
                    _onBounce: () => {
                        this.tweens.killTweensOf(slimeVis);
                        slimeVis.y = 4;
                        slimeVis.scaleY = 0.76;
                        this.tweens.add({
                            targets: slimeVis,
                            y: 0,
                            scaleY: 1,
                            duration: 280,
                            ease: 'Elastic.easeOut'
                        });
                    }
                });
            } else if (p.type === 'ice') {
                this.createRotatedIce(p);
                this.activeColliders.push(p);
            } else if (p.type === 'chocolate') {
                this.createRotatedChocolate(p);
                this.activeColliders.push(p);
            } else {
                this.createRotatedBlock(p);
                this.activeColliders.push(p);
            }
        });

        if (level.goal) {
            this.createGoalPortal(level.goal);
        }
    }

    handleBlockHitFromBelow(platformData) {
        const ub = this.upgradeBlockByPlatform.get(platformData);
        if (!ub) return;

        ub.tryHitFromBelow(this.gold, (cost, nextLevel) => {
            this.gold = Math.max(0, Math.round((this.gold - cost) * 10) / 10);

            if (ub.upgradeId === 'clone_count') {
                this.cloneUpgradeLevel = nextLevel;
                this.cloneCount = 1 + nextLevel;
                this.syncClones(true);
            } else if (ub.upgradeId === 'clone_gold') {
                this.cloneGoldUpgradeLevel = nextLevel;
                this.cloneGoldPerRun = Math.round((1 + nextLevel) * 10) / 100;
            } else {
                this.goldUpgradeLevel = nextLevel;
                this.goldPerRun = 1 + nextLevel;
            }

            this.saveProgress(false);
            this.refreshAllUI();
        });
    }

    // 1. BASE BLOCK (Friction 0.5)
    createRotatedBlock(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.28);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);

        g.fillStyle(0x9c6234, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        const topH = Math.min(20, p.height);
        g.fillStyle(0xc08552, 1);
        g.fillRoundedRect(-hw, -hh, p.width, topH, { tl: 8, tr: 8, bl: 3, br: 3 });

        g.fillStyle(0xe6b88a, 0.7);
        g.fillRect(-hw + 4, -hh + 2, Math.max(0, p.width - 8), 3.5);

        g.lineStyle(2.5, 0x29170b, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    // 2. DEADLY SPIKES
    createRotatedSpikes(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        const count = Math.max(1, Math.floor(p.width / 18));
        const step = p.width / count;

        g.fillStyle(0x1e293b, 1);
        g.fillRect(-hw, hh - 6, p.width, 6);

        for (let i = 0; i < count; i++) {
            const x1 = -hw + i * step;
            const y1 = hh - 5;
            const x2 = x1 + step * 0.5;
            const y2 = -hh;
            const x3 = x1 + step;

            g.fillStyle(0xe2e8f0, 1);
            g.fillTriangle(x1, y1, x2, y2, x3, y1);

            g.fillStyle(0x94a3b8, 0.75);
            g.fillTriangle((x1 + x3) * 0.5, y1, x2, y2, x3, y1);

            g.lineStyle(2, 0x18181b, 1);
            g.strokeTriangle(x1, y1, x2, y2, x3, y1);
        }
    }

    // 3. TRAMPOLINE (Friction 0.2)
    createRotatedTrampoline(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.28);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 9);

        g.fillStyle(0x5b21b6, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 9);

        g.fillStyle(0x7c3aed, 0.92);
        g.fillRoundedRect(-hw + 3, -hh + 3, Math.max(0, p.width - 6), Math.max(4, p.height - 6), 7);

        g.fillStyle(0xc4b5fd, 0.35);
        for (let bx = -hw + 16; bx < hw - 14; bx += 28) {
            const r = 2.5 + (Math.abs(Math.round(bx)) % 3);
            g.fillCircle(bx, 2, r);
            if (p.height > 24) {
                g.fillCircle(bx + 10, -3, r * 0.75);
            }
        }

        const slimeVis = this.add.graphics();
        const slimeH = Math.min(13, p.height * 0.5);
        slimeVis.fillStyle(0xa855f7, 1);
        slimeVis.fillRoundedRect(-hw, -hh, p.width, slimeH, { tl: 9, tr: 9, bl: 4, br: 4 });

        for (let dx = -hw + 12; dx < hw - 12; dx += 20) {
            const dripLen = 5 + ((Math.abs(Math.round(dx)) * 5) % 8);
            if (slimeH + dripLen < p.height + 4) {
                slimeVis.fillRoundedRect(dx - 3.5, -hh + slimeH - 2, 7, dripLen, 3.5);
            }
        }

        slimeVis.fillStyle(0xf3e8ff, 0.72);
        slimeVis.fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 3, 2);

        container.add(slimeVis);

        g.lineStyle(2.5, 0x2e1065, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 9);

        return slimeVis;
    }

    // 4. ICE (Friction 0)
    createRotatedIce(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x0284c7, 0.92);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        g.fillStyle(0x38bdf8, 0.85);
        g.fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 6), 6);

        g.fillStyle(0xe0f2fe, 0.95);
        g.fillRoundedRect(-hw, -hh, p.width, Math.min(8, p.height * 0.35), { tl: 8, tr: 8, bl: 2, br: 2 });

        g.fillStyle(0xffffff, 0.45);
        for (let sx = -hw + 14; sx < hw - 20; sx += 44) {
            g.beginPath();
            g.moveTo(sx, -hh + 4);
            g.lineTo(sx + 10, -hh + 4);
            g.lineTo(sx + 2, hh - 4);
            g.lineTo(sx - 8, hh - 4);
            g.closePath();
            g.fillPath();
        }

        g.lineStyle(2.4, 0x0c4a6e, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    // 5. CHOCOLATE (Friction 1)
    createRotatedChocolate(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.3);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);

        g.fillStyle(0x2d0e06, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        g.fillStyle(0x4e1c0d, 1);
        g.fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 4), 6);

        const tileW = 28;
        const padX = 6;
        const innerTop = -hh + 11;
        const innerH = Math.max(6, p.height - 16);

        if (p.height >= 22) {
            for (let tx = -hw + padX; tx < hw - padX - 10; tx += tileW) {
                const wCell = Math.min(tileW - 4, hw - padX - tx);
                if (wCell <= 6) continue;

                g.fillStyle(0x240a04, 0.9);
                g.fillRoundedRect(tx, innerTop, wCell, innerH, 3);

                g.fillStyle(0x632613, 1);
                g.fillRoundedRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), Math.max(2, innerH - 4), 2);

                g.fillStyle(0x8c3b1e, 0.65);
                g.fillRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), 2);
            }
        }

        const glazeH = Math.min(12, p.height * 0.45);
        g.fillStyle(0x6b2814, 1);
        g.fillRoundedRect(-hw, -hh, p.width, glazeH, { tl: 8, tr: 8, bl: 3, br: 3 });

        for (let dx = -hw + 14; dx < hw - 14; dx += 24) {
            const dripH = 4 + ((Math.abs(Math.round(dx)) * 7) % 7);
            if (glazeH + dripH < p.height - 2) {
                g.fillRoundedRect(dx - 4, -hh + glazeH - 2, 8, dripH, 4);
            }
        }

        g.fillStyle(0xd97706, 0.42);
        g.fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 2.8, 2);

        g.lineStyle(2.5, 0x180804, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createGoalPortal(goal) {
        this.goalContainer = this.add.container(goal.x, goal.y);
        this.goalContainer.setDepth(6);

        const aura = this.add.graphics();
        aura.fillStyle(0xfbbf24, 0.22);
        aura.fillCircle(0, 0, 40);

        const ring = this.add.graphics();
        ring.lineStyle(4, 0xfbbf24, 1);
        ring.strokeCircle(0, 0, 30);

        const innerRing = this.add.graphics();
        innerRing.lineStyle(2, 0xfef08a, 0.9);
        innerRing.strokeCircle(0, 0, 20);

        this.goalContainer.add([aura, ring, innerRing]);

        this.tweens.add({
            targets: [aura, ring],
            scaleX: 1.1,
            scaleY: 1.1,
            alpha: 0.78,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    checkGoalOverlap() {
        const goal = this.currentLevelData.goal;
        if (!goal || this.levelCompleted || this.isDead) return;

        const playerCenterY = this.player.y - this.player.capsuleHeight * 0.5;
        const dx = Math.abs(this.player.x - goal.x);
        const dy = Math.abs(playerCenterY - goal.y);

        if (dx <= 34 && dy <= 48) {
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
        this.syncHudVisibility();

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
        });
        burst.setDepth(20);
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
            this.currentRunRecording.push({
                t: finalTimeMs,
                x: this.player.x,
                y: this.player.y,
                vx: this.player.vx,
                vy: this.player.vy,
                facing: this.player.facing,
                isGrounded: this.player.isGrounded
            });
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
            });
            winBurst.setDepth(25);
            winBurst.explode(20);
            this.time.delayedCall(500, () => winBurst.destroy());
        }

        if (campaign) {
            cgSDK.reportGameCompletedPercentage(100);
            const isNewRecord = this.bestTimeMs === null || finalTimeMs < this.bestTimeMs;
            if (isNewRecord) {
                this.bestTimeMs = finalTimeMs;
                this.bestRunRecording = this.currentRunRecording.slice();
                this.saveProgress(true);
                this.syncClones(true);
                if (this.recordScreen) this.recordScreen.flashNewRecord();
            }

            this.addGold(this.goldPerRun, false);

            if (goal) {
                this.spawnCelebrationText(goal.x, goal.y - 42, `+${this.goldPerRun} GOLD! (${formatRunTime(finalTimeMs)})`, '#fef08a');
                if (isNewRecord) {
                    this.spawnCelebrationText(goal.x, goal.y - 70, '★ NEW RECORD! ★', '#34d399');
                }
            }
        }

        this.currentRunRecording = [];
        this.syncHudVisibility();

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
        this.syncHudVisibility();

        if (atLevelEntrance && this.isCampaignMap()) {
            this.player.resetState(LEVEL1_RESPAWN.x, LEVEL1_RESPAWN.y);
            this.player.facing = 1;
            this.player.turnAngle = 1;
        } else {
            this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
        }
    }

    updateLevelRunTracking(dtMs) {
        if (!this.isCampaignMap()) return;

        if (!this.inLevel) {
            if (this.player.x >= LEVEL1_ENTRY_X) {
                this.inLevel = true;
                this.levelRunTimeMs = 0;
                this.currentRunRecording = [{
                    t: 0,
                    x: this.player.x,
                    y: this.player.y,
                    vx: this.player.vx,
                    vy: this.player.vy,
                    facing: this.player.facing,
                    isGrounded: this.player.isGrounded
                }];
                this.timerValueText.setText('⏱ 0.00 s');
                this.syncHudVisibility();
            }
            return;
        }

        // Stepping back into hub cancels active timer
        if (this.player.x < LEVEL1_ENTRY_X - 28) {
            this.inLevel = false;
            this.levelRunTimeMs = 0;
            this.currentRunRecording = [];
            this.syncHudVisibility();
            return;
        }

        this.levelRunTimeMs += dtMs;
        this.timerValueText.setText(`⏱ ${formatRunTime(this.levelRunTimeMs)}`);

        this.currentRunRecording.push({
            t: this.levelRunTimeMs,
            x: this.player.x,
            y: this.player.y,
            vx: this.player.vx,
            vy: this.player.vy,
            facing: this.player.facing,
            isGrounded: this.player.isGrounded
        });
    }

    updateClones(dtMs) {
        if (!this.isCampaignMap() || this.clones.length === 0) return;

        for (let i = 0; i < this.clones.length; i++) {
            const clone = this.clones[i];
            if (!clone.activeRun) continue;

            clone.update(dtMs, this.activeColliders, (gx, gy) => {
                this.addGold(this.cloneGoldPerRun, true);

                const miniBurst = this.add.particles(gx, gy - 26, 'particle_soft', {
                    speed: { min: 40, max: 110 },
                    scale: { start: 0.55, end: 0 },
                    alpha: { start: 0.9, end: 0 },
                    tint: [0x38bdf8, 0xfbbf24],
                    lifespan: 320,
                    quantity: 8,
                    emitting: false
                });
                miniBurst.setDepth(20);
                miniBurst.explode(8);
                this.time.delayedCall(350, () => miniBurst.destroy());

                this.spawnCelebrationText(gx, gy - 44, `+${formatGold(this.cloneGoldPerRun)} Gold`, '#67e8f9');
            });
        }
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);

        if (this.levelEditor) {
            this.levelEditor.update(clampedDelta); // DEVTOOL
        }

        this.syncHudVisibility();

        if (this.physics.world.isPaused) return;

        this.updateClones(clampedDelta);

        if (this.isDead || this.levelCompleted) return;

        this.updateTouchInputState();

        const inLevelZone = this.isCampaignMap() && (this.inLevel || this.player.x >= LEVEL1_ENTRY_X - 40);
        const respawnPressed = Phaser.Input.Keyboard.JustDown(this.keys.r) || this.touchInput.respawnJustPressed;
        this.touchInput.respawnJustPressed = false;
        if (this.player.y > this.currentLevelData.worldHeight + 90 || respawnPressed) {
            this.respawnPlayer(inLevelZone);
        }

        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown || this.touchInput.left;
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown || this.touchInput.right;
        const jumpDown =
            this.keys.upArrow.isDown ||
            this.keys.w.isDown ||
            this.keys.z.isDown ||
            this.keys.space.isDown ||
            this.touchInput.jump;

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

        this.updateLevelRunTracking(clampedDelta);
        this.checkGoalOverlap();
    }
}
