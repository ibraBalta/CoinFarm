import { UpgradeBlock } from '../entities/UpgradeBlock.js';
import { RecordScreen } from '../ui/RecordScreen.js';
import { MAX_AVAILABLE_LEVEL } from '../managers/ProgressManager.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export class LevelBuilder {
    constructor(scene) {
        this.scene = scene;
    }

    _ensureBackgroundTextures() {
        const s = this.scene;

        if (!s.textures.exists('casino_modern_grid')) {
            const size = 160;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            g.lineStyle(1, 0xfbbf24, 0.045);
            g.beginPath();
            g.moveTo(0, 0).lineTo(0, size).moveTo(size * 0.5, 0).lineTo(size * 0.5, size).strokePath();

            const cx = size * 0.5;
            const cy = size * 0.5;
            g.lineStyle(1.2, 0xfbbf24, 0.075);
            g.beginPath()
                .moveTo(cx, cy - 34).lineTo(cx + 24, cy).lineTo(cx, cy + 34).lineTo(cx - 24, cy)
                .closePath().strokePath();

            g.lineStyle(1, 0xfef3c7, 0.045);
            g.beginPath()
                .moveTo(cx, cy - 22).lineTo(cx + 15, cy).lineTo(cx, cy + 22).lineTo(cx - 15, cy)
                .closePath().strokePath();

            g.fillStyle(0xfbbf24, 0.12);
            g.fillCircle(0, 0, 1.8).fillCircle(cx, 0, 1.5).fillCircle(0, cy, 1.5);

            g.generateTexture('casino_modern_grid', size, size);
            g.destroy();
        }

        if (!s.textures.exists('casino_modern_arches')) {
            const w = 480;
            const h = 720;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            const archCenterX = w * 0.5;
            const archW = 280;
            const archRadius = archW * 0.5;
            const archTopY = 175;

            g.lineStyle(1.5, 0xfbbf24, 0.14);
            g.beginPath()
                .moveTo(archCenterX - archRadius, h)
                .lineTo(archCenterX - archRadius, archTopY + archRadius)
                .arc(archCenterX, archTopY + archRadius, archRadius, Math.PI, 0, false)
                .lineTo(archCenterX + archRadius, h)
                .strokePath();

            const innerR = archRadius - 12;
            g.lineStyle(1, 0xfef3c7, 0.06);
            g.beginPath()
                .moveTo(archCenterX - innerR, h)
                .lineTo(archCenterX - innerR, archTopY + archRadius)
                .arc(archCenterX, archTopY + archRadius, innerR, Math.PI, 0, false)
                .lineTo(archCenterX + innerR, h)
                .strokePath();

            g.fillStyle(0x09040c, 0.35).fillRect(0, 0, 14, h).fillRect(w - 14, 0, 14, h);
            g.fillStyle(0x08030a, 0.55).fillRect(0, h - 54, w, 54);
            g.lineStyle(1.5, 0xfbbf24, 0.15).beginPath().moveTo(0, h - 54).lineTo(w, h - 54).strokePath();

            g.generateTexture('casino_modern_arches', w, h);
            g.destroy();
        }
    }

    createCasinoBackground(level) {
        const s = this.scene;
        const { width, height } = s.scale;
        const theme = level?.theme || {};
        const topColor = theme.skyTop ?? 0x0b0510;
        const midColor = theme.skyMid ?? 0x1e0916;
        const bottomColor = theme.skyBottom ?? 0x331119;

        this._ensureBackgroundTextures();

        const backdrop = s.add.graphics().setScrollFactor(0).setDepth(0);
        const patternLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_grid')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.4);
        const archesLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_arches')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.8);
        const frameLayer = s.add.graphics().setScrollFactor(0).setDepth(1.2);

        const redrawResponsiveLayers = (w, h) => {
            backdrop.clear();
            backdrop.fillGradientStyle(topColor, topColor, midColor, midColor, 1);
            backdrop.fillRect(0, 0, w, h * 0.58);
            backdrop.fillGradientStyle(midColor, midColor, bottomColor, bottomColor, 1);
            backdrop.fillRect(0, h * 0.57, w, h * 0.44);

            patternLayer.setSize(w, h);
            archesLayer.setSize(w, h);
            archesLayer.tileScaleY = h / 720;
            archesLayer.tileScaleX = h / 720;

            frameLayer.clear();
            frameLayer.fillStyle(0x050208, 0.38).fillRect(0, 0, w, 26).fillRect(0, h - 20, w, 20);
        };

        redrawResponsiveLayers(width, height);

        const onPostUpdate = () => {
            const camX = s.cameras.main.scrollX;
            patternLayer.tilePositionX = camX * 0.08;
            archesLayer.tilePositionX = (camX * 0.22) / archesLayer.tileScaleX;
        };

        const onResize = (gameSize) => redrawResponsiveLayers(gameSize.width, gameSize.height);

        s.events.on('postupdate', onPostUpdate);
        s.scale.on('resize', onResize);

        s.events.once('shutdown', () => {
            s.events.off('postupdate', onPostUpdate);
            s.scale.off('resize', onResize);
        });
    }

    createCampaignDecor(progress, startDoorsClosed = false) {
        const s = this.scene;
        s.campaignDecorContainer.removeAll(true);
        s.campaignForegroundContainer.removeAll(true);
        if (s.recordScreen) {
            s.recordScreen.destroy();
            s.recordScreen = null;
        }
        if (s.elevatorCabin) {
            s.elevatorCabin.destroy();
            s.elevatorCabin = null;
        }
        if (s.elevatorDoorContainer) {
            s.elevatorDoorContainer.destroy();
            s.elevatorDoorContainer = null;
        }
        if (s.elevatorBlackoutOverlay) {
            s.elevatorBlackoutOverlay.destroy();
            s.elevatorBlackoutOverlay = null;
        }

        const level = s.currentLevelData;
        const hub = level?.hub;
        if (!hub) return;

        const floorId = level.id || 1;
        const elev = hub.elevatorZone;
        const elevW = elev.width;
        const elevH = elev.height;
        const elevLeft = elev.x - elevW * 0.5;
        const elevTopY = elev.y - elevH;

        // Gaine verticale de l'ascenseur
        const shaftG = s.add.graphics();
        const shaftTop = floorId < MAX_AVAILABLE_LEVEL ? -40 : elevTopY - 24;
        const shaftBottom = floorId > 1 ? level.worldHeight + 40 : elev.y;

        shaftG.fillStyle(0x020617, 0.55).fillRect(elevLeft + 6, shaftTop, elevW - 12, shaftBottom - shaftTop);
        shaftG.lineStyle(2, 0x334155, 0.85)
            .beginPath()
            .moveTo(elevLeft + 8, shaftTop).lineTo(elevLeft + 8, shaftBottom)
            .moveTo(elevLeft + elevW - 8, shaftTop).lineTo(elevLeft + elevW - 8, shaftBottom)
            .strokePath();

        shaftG.lineStyle(1.5, 0x94a3b8, 0.45)
            .beginPath()
            .moveTo(elev.x - 10, shaftTop).lineTo(elev.x - 10, elevTopY)
            .moveTo(elev.x + 10, shaftTop).lineTo(elev.x + 10, elevTopY)
            .strokePath();

        s.campaignDecorContainer.add(shaftG);

        if (floorId < MAX_AVAILABLE_LEVEL) {
            const upSign = s.add.text(elev.x, elevTopY - 22, `▲ FLOOR ${floorId + 1} ABOVE`, {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '10px',
                fontWeight: '900',
                color: '#34d399',
                stroke: '#020617',
                strokeThickness: 3,
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);
            s.campaignDecorContainer.add(upSign);
        }

        if (floorId > 1) {
            const downSign = s.add.text(elev.x, elev.y + 20, `▼ FLOOR ${floorId - 1} BELOW`, {
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '10px',
                fontWeight: '900',
                color: '#38bdf8',
                stroke: '#020617',
                strokeThickness: 3,
                resolution: TEXT_RESOLUTION
            }).setOrigin(0.5);
            s.campaignDecorContainer.add(downSign);
        }

        // Voile gris plein écran (depth 52) : masque tout l'écran sauf l'ascenseur (depths 54..56) quand les portes se ferment
        const blackout = s.add.graphics().setScrollFactor(0).setDepth(52);
        const drawBlackout = (w, h) => {
            blackout.clear();
            blackout.fillStyle(0x1f2937, 1).fillRect(0, 0, w, h);
            // Rails verticaux discrets de la gaine dans l'écran grisé
            blackout.lineStyle(2, 0x374151, 0.9)
                .beginPath()
                .moveTo(elevLeft + 4, 0).lineTo(elevLeft + 4, h)
                .moveTo(elevLeft + elevW - 4, 0).lineTo(elevLeft + elevW - 4, h)
                .strokePath();
        };
        drawBlackout(s.scale.width, s.scale.height);
        blackout.setAlpha(startDoorsClosed ? 0.97 : 0);
        s.elevatorBlackoutOverlay = blackout;

        const onResizeBlackout = (gameSize) => drawBlackout(gameSize.width, gameSize.height);
        s.scale.on('resize', onResizeBlackout);
        s.events.once('shutdown', () => s.scale.off('resize', onResizeBlackout));

        // Cabine d'ascenseur mobile (fond opaque pour rester 100% nette sur l'écran grisé)
        const cabin = s.add.container(elev.x, elev.y).setDepth(startDoorsClosed ? 54 : 6);
        const cabinBg = s.add.graphics();
        cabinBg.fillStyle(0x0f172a, 1).fillRoundedRect(-elevW * 0.5, -elevH, elevW, elevH, 10);
        cabinBg.fillStyle(0xfef08a, 0.1).fillRoundedRect(-elevW * 0.5 + 6, -elevH + 22, elevW - 12, elevH - 28, 6);
        cabinBg.lineStyle(2.6, 0xfbbf24, 1).strokeRoundedRect(-elevW * 0.5, -elevH, elevW, elevH, 10);

        cabinBg.fillStyle(0x1e293b, 1).fillRoundedRect(-28, -elevH + 5, 56, 16, 4);
        const floorDisplay = s.add.text(0, -elevH + 13, `FLOOR ${floorId}`, {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '10px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        cabin.add([cabinBg, floorDisplay]);
        s.elevatorCabin = cabin;
        s.elevatorCabinDisplay = floorDisplay;

        // Portes coulissantes
        const doorContainer = s.add.container(elev.x, elev.y).setDepth(startDoorsClosed ? 56 : 12);
        const doorW = (elevW - 12) * 0.5;
        const doorH = elevH - 26;
        const doorTop = -elevH + 22;

        const leftDoor = s.add.graphics();
        leftDoor.fillStyle(0x334155, 1).fillRoundedRect(0, doorTop, doorW, doorH, { tl: 4, tr: 0, bl: 4, br: 0 });
        leftDoor.lineStyle(1.6, 0xfbbf24, 0.85).strokeRoundedRect(0, doorTop, doorW, doorH, { tl: 4, tr: 0, bl: 4, br: 0 });

        const rightDoor = s.add.graphics();
        rightDoor.fillStyle(0x334155, 1).fillRoundedRect(0, doorTop, doorW, doorH, { tl: 0, tr: 4, bl: 0, br: 4 });
        rightDoor.lineStyle(1.6, 0xfbbf24, 0.85).strokeRoundedRect(0, doorTop, doorW, doorH, { tl: 0, tr: 4, bl: 0, br: 4 });

        const closedLeftX = -doorW;
        const closedRightX = 0;
        const openLeftX = -elevW * 0.5 + 3;
        const openRightX = elevW * 0.5 - 3 - doorW * 0.25;

        leftDoor.scaleX = startDoorsClosed ? 1 : 0.22;
        rightDoor.scaleX = startDoorsClosed ? 1 : 0.22;
        leftDoor.x = startDoorsClosed ? closedLeftX : openLeftX;
        rightDoor.x = startDoorsClosed ? closedRightX : openRightX;

        doorContainer.add([leftDoor, rightDoor]);
        s.elevatorDoorContainer = doorContainer;
        s.elevatorDoors = {
            leftDoor,
            rightDoor,
            closedLeftX,
            closedRightX,
            openLeftX,
            openRightX,
            isClosed: startDoorsClosed
        };

        // Écran de record du hub
        s.recordScreen = new RecordScreen(s, hub.recordScreen.x, hub.recordScreen.y, floorId);
        s.recordScreen.updateData(
            progress.getBestTimeMs(floorId),
            progress.getCloneGoldPerRun(floorId),
            progress.getGoldPerRun(floorId)
        );

        // Portail d'entrée vers le stage
        const gateTopY = 438;
        const gateBottomY = 580;
        const gateHeight = gateBottomY - gateTopY;

        const gateBeam = s.add.graphics();
        gateBeam.fillStyle(0x34d399, 0.16).fillRect(hub.entryX - 8, gateTopY, 16, gateHeight);
        gateBeam.fillStyle(0x6ee7b7, 0.55).fillRect(hub.entryX - 1.5, gateTopY, 3, gateHeight);
        s.campaignForegroundContainer.add(gateBeam);

        s.tweens.add({
            targets: gateBeam,
            alpha: 0.45,
            duration: 750,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    setElevatorDoorsClosed(closed, durationMs = 240, onComplete = null) {
        const s = this.scene;
        const doors = s.elevatorDoors;
        if (!doors) {
            if (onComplete) onComplete();
            return;
        }
        if (doors.isClosed === closed) {
            if (onComplete) onComplete();
            return;
        }
        doors.isClosed = closed;

        // Place l'ascenseur et le joueur au-dessus du voile gris (depth 52) pendant le trajet
        if (closed) {
            s.elevatorCabin?.setDepth(54);
            s.player?.setDepth(55);
            s.elevatorDoorContainer?.setDepth(56);
        }

        if (s.elevatorBlackoutOverlay) {
            s.tweens.killTweensOf(s.elevatorBlackoutOverlay);
            s.tweens.add({
                targets: s.elevatorBlackoutOverlay,
                alpha: closed ? 0.97 : 0,
                duration: durationMs,
                ease: 'Cubic.easeOut'
            });
        }

        s.tweens.killTweensOf([doors.leftDoor, doors.rightDoor]);
        s.tweens.add({
            targets: doors.leftDoor,
            x: closed ? doors.closedLeftX : doors.openLeftX,
            scaleX: closed ? 1 : 0.22,
            duration: durationMs,
            ease: 'Cubic.easeOut'
        });
        s.tweens.add({
            targets: doors.rightDoor,
            x: closed ? doors.closedRightX : doors.openRightX,
            scaleX: closed ? 1 : 0.22,
            duration: durationMs,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                if (!closed) {
                    s.elevatorCabin?.setDepth(6);
                    s.player?.setDepth(10);
                    s.elevatorDoorContainer?.setDepth(12);
                }
                if (onComplete) onComplete();
            }
        });
    }

    buildLevelEntities(level, progress) {
        const s = this.scene;
        s.activeColliders = [];
        const sortedPlatforms = [...(level.platforms || [])].sort((a, b) => (a.z || 0) - (b.z || 0));

        sortedPlatforms.forEach((p) => {
            if (p.type === 'upgrade_block') {
                const lvlId = p.levelId || level.id || 1;
                const initialLvl = progress.getUpgradeLevel(p.id, lvlId);
                const ub = new UpgradeBlock(s, p, initialLvl, progress.gold);
                s.upgradeBlocks.push(ub);
                s.upgradeBlockByPlatform.set(p, ub);
                s.activeColliders.push(p);
            } else if (p.type === 'spikes') {
                this.createRotatedSpikes(p);
                s.activeColliders.push(p);
            } else if (p.type === 'trampoline') {
                const slimeVis = this.createRotatedTrampoline(p);
                s.activeColliders.push({
                    ...p,
                    _onBounce: () => {
                        s.tweens.killTweensOf(slimeVis);
                        slimeVis.y = 4;
                        slimeVis.scaleY = 0.76;
                        s.tweens.add({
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
                s.activeColliders.push(p);
            } else if (p.type === 'chocolate') {
                this.createRotatedChocolate(p);
                s.activeColliders.push(p);
            } else {
                this.createRotatedBlock(p);
                s.activeColliders.push(p);
            }
        });

        if (level.goal) {
            this.createGoalPortal(level.goal);
        }
    }

    _createPlatformGraphics(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const container = this.scene.add.container(cx, cy).setAngle(p.angle || 0);
        this.scene.levelVisuals.add(container);
        const g = this.scene.add.graphics();
        container.add(g);
        return { container, g, hw: p.width / 2, hh: p.height / 2 };
    }

    createRotatedBlock(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.28).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);
        g.fillStyle(0x9c6234, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0xc08552, 1).fillRoundedRect(-hw, -hh, p.width, Math.min(20, p.height), { tl: 8, tr: 8, bl: 3, br: 3 });
        g.fillStyle(0xe6b88a, 0.7).fillRect(-hw + 4, -hh + 2, Math.max(0, p.width - 8), 3.5);
        g.lineStyle(2.5, 0x29170b, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createRotatedSpikes(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        const count = Math.max(1, Math.floor(p.width / 18));
        const step = p.width / count;

        g.fillStyle(0x1e293b, 1).fillRect(-hw, hh - 6, p.width, 6);
        for (let i = 0; i < count; i++) {
            const x1 = -hw + i * step;
            const y1 = hh - 5;
            const x2 = x1 + step * 0.5;
            const y2 = -hh;
            const x3 = x1 + step;

            g.fillStyle(0xe2e8f0, 1).fillTriangle(x1, y1, x2, y2, x3, y1);
            g.fillStyle(0x94a3b8, 0.75).fillTriangle((x1 + x3) * 0.5, y1, x2, y2, x3, y1);
            g.lineStyle(2, 0x18181b, 1).strokeTriangle(x1, y1, x2, y2, x3, y1);
        }
    }

    createRotatedTrampoline(p) {
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.28).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 9);
        g.fillStyle(0x5b21b6, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 9);
        g.fillStyle(0x7c3aed, 0.92).fillRoundedRect(-hw + 3, -hh + 3, Math.max(0, p.width - 6), Math.max(4, p.height - 6), 7);

        g.fillStyle(0xc4b5fd, 0.35);
        for (let bx = -hw + 16; bx < hw - 14; bx += 28) {
            const r = 2.5 + (Math.abs(Math.round(bx)) % 3);
            g.fillCircle(bx, 2, r);
            if (p.height > 24) g.fillCircle(bx + 10, -3, r * 0.75);
        }

        const slimeVis = this.scene.add.graphics();
        const slimeH = Math.min(13, p.height * 0.5);
        slimeVis.fillStyle(0xa855f7, 1).fillRoundedRect(-hw, -hh, p.width, slimeH, { tl: 9, tr: 9, bl: 4, br: 4 });

        for (let dx = -hw + 12; dx < hw - 12; dx += 20) {
            const dripLen = 5 + ((Math.abs(Math.round(dx)) * 5) % 8);
            if (slimeH + dripLen < p.height + 4) {
                slimeVis.fillRoundedRect(dx - 3.5, -hh + slimeH - 2, 7, dripLen, 3.5);
            }
        }
        slimeVis.fillStyle(0xf3e8ff, 0.72).fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 3, 2);
        container.add(slimeVis);

        g.lineStyle(2.5, 0x2e1065, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 9);
        return slimeVis;
    }

    createRotatedIce(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x0284c7, 0.92).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0x38bdf8, 0.85).fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 6), 6);
        g.fillStyle(0xe0f2fe, 0.95).fillRoundedRect(-hw, -hh, p.width, Math.min(8, p.height * 0.35), { tl: 8, tr: 8, bl: 2, br: 2 });

        g.fillStyle(0xffffff, 0.45);
        for (let sx = -hw + 14; sx < hw - 20; sx += 44) {
            g.beginPath()
                .moveTo(sx, -hh + 4).lineTo(sx + 10, -hh + 4)
                .lineTo(sx + 2, hh - 4).lineTo(sx - 8, hh - 4)
                .closePath().fillPath();
        }
        g.lineStyle(2.4, 0x0c4a6e, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createRotatedChocolate(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.3).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);
        g.fillStyle(0x2d0e06, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0x4e1c0d, 1).fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 4), 6);

        const tileW = 28;
        const padX = 6;
        const innerTop = -hh + 11;
        const innerH = Math.max(6, p.height - 16);

        if (p.height >= 22) {
            for (let tx = -hw + padX; tx < hw - padX - 10; tx += tileW) {
                const wCell = Math.min(tileW - 4, hw - padX - tx);
                if (wCell <= 6) continue;
                g.fillStyle(0x240a04, 0.9).fillRoundedRect(tx, innerTop, wCell, innerH, 3);
                g.fillStyle(0x632613, 1).fillRoundedRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), Math.max(2, innerH - 4), 2);
                g.fillStyle(0x8c3b1e, 0.65).fillRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), 2);
            }
        }

        const glazeH = Math.min(12, p.height * 0.45);
        g.fillStyle(0x6b2814, 1).fillRoundedRect(-hw, -hh, p.width, glazeH, { tl: 8, tr: 8, bl: 3, br: 3 });

        for (let dx = -hw + 14; dx < hw - 14; dx += 24) {
            const dripH = 4 + ((Math.abs(Math.round(dx)) * 7) % 7);
            if (glazeH + dripH < p.height - 2) {
                g.fillRoundedRect(dx - 4, -hh + glazeH - 2, 8, dripH, 4);
            }
        }
        g.fillStyle(0xd97706, 0.42).fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 2.8, 2);
        g.lineStyle(2.5, 0x180804, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createGoalPortal(goal) {
        const s = this.scene;
        s.goalContainer = s.add.container(goal.x, goal.y).setDepth(6);

        const aura = s.add.graphics().fillStyle(0xfbbf24, 0.22).fillCircle(0, 0, 40);
        const ring = s.add.graphics().lineStyle(4, 0xfbbf24, 1).strokeCircle(0, 0, 30);
        const innerRing = s.add.graphics().lineStyle(2, 0xfef08a, 0.9).strokeCircle(0, 0, 20);

        s.goalContainer.add([aura, ring, innerRing]);
        s.tweens.add({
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
}