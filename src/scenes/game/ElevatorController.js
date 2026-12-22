import { cgSDK } from '../../sdk/crazygames.js';
import { soundFX } from '../../audio/SoundFX.js';
import {
    normalizeLevelId,
    getFloorOrder,
    getAdjacentLevelId,
    formatFloorShortLabel
} from '../../managers/ProgressManager.js';

export class ElevatorController {
    constructor(scene) {
        this.scene = scene;
        this._arrivalTimer = null;
    }

    clearTimers() {
        if (this._arrivalTimer) {
            this._arrivalTimer.remove(false);
            this._arrivalTimer = null;
        }
    }

    startArrival() {
        const s = this.scene;
        s.isRidingElevator = true;
        s.hud.syncVisibility();
        soundFX.playElevatorArrive();

        this._arrivalTimer = s.time.delayedCall(120, () => {
            this._arrivalTimer = null;
            s.builder.setElevatorDoorsClosed(false, 260, () => {
                s.isRidingElevator = false;
                s.inputController.syncJumpWasDown(s.hud?.touchInput);
                if (s.player) s.player.jumpBufferTimer = 0;
                s.hud.syncVisibility();
                if (!s.levelEditor?.isEditorActive) {
                    cgSDK.gameplayStart();
                }
            });
        });
    }

    isPlayerInside() {
        const s = this.scene;
        const elev = s.currentLevelData.hub?.elevatorZone;
        if (!s.isCampaignMap() || s.inLevel || s.isRidingElevator || !elev || !s.player) {
            return false;
        }
        const insideX = Math.abs(s.player.x - elev.x) <= elev.width * 0.5 + 16;
        const insideY = s.player.y >= elev.y - elev.height - 20 && s.player.y <= elev.y + 12;
        return insideX && insideY;
    }

    updateProximity() {
        const s = this.scene;
        const isInside = this.isPlayerInside();
        s.hud.setElevatorVisible(isInside);

        if (isInside) {
            const currentFloor = s.currentLevelId;
            if (s.inputController.isUpJustPressed()) {
                const nextFloor = getAdjacentLevelId(currentFloor, 1, s.levelsById);
                if (nextFloor !== null && s.progress.isLevelUnlocked(nextFloor)) {
                    this.travelToFloor(nextFloor);
                }
            } else if (s.inputController.isDownJustPressed()) {
                const prevFloor = getAdjacentLevelId(currentFloor, -1, s.levelsById);
                if (prevFloor !== null && s.progress.isLevelUnlocked(prevFloor)) {
                    this.travelToFloor(prevFloor);
                }
            }
        }

        return isInside;
    }

    travelToFloor(floorId) {
        const s = this.scene;
        if (s.isRidingElevator || s.isDead || s.levelCompleted) return;

        const targetFloor = normalizeLevelId(floorId);
        const currentFloor = s.currentLevelId;
        if (targetFloor === currentFloor) {
            s.hud.setElevatorVisible(false);
            return;
        }
        if (!s.progress.isLevelUnlocked(targetFloor)) return;

        const targetLevel = s.levelsById[targetFloor];
        if (!targetLevel) return;

        const elev = s.currentLevelData.hub?.elevatorZone;
        if (!elev || !s.elevatorCabin) {
            s.progress.snapshotLevelCloneTimers(currentFloor, s.clones);
            s.scene.restart({ levelData: targetLevel, arrivingFromFloor: currentFloor });
            return;
        }

        s.isRidingElevator = true;
        s.runTracker.reset();
        s.hud.setElevatorVisible(false);
        s.hud.syncVisibility();
        cgSDK.gameplayStop();

        const floorDelta = getFloorOrder(targetFloor) - getFloorOrder(currentFloor);
        const goingUp = floorDelta > 0;
        const verticalOffsetY = -floorDelta * 720;

        const p = s.player;
        p.vx = 0;
        p.vy = 0;
        p.dashTimerMs = 0;
        p.jumpBufferTimer = 0;
        p.coyoteTimer = 0;
        p.wallCoyoteTimer = 0;
        p.facing = 1;
        p.turnAngle = 1;
        p.scaleXVisual = 1;
        p.scaleYVisual = 1;
        p.coinTilt = 0;
        p.groundShadow?.clear();
        p.animate(0, true);

        s.tweens.add({
            targets: p,
            x: elev.x,
            y: elev.y,
            duration: 150,
            ease: 'Quad.easeOut'
        });

        soundFX.playElevatorDoor();

        s.builder.setElevatorDoorsClosed(true, 250, () => {
            if (s.elevatorCabinDisplay) {
                const shortLbl = formatFloorShortLabel(targetFloor);
                s.elevatorCabinDisplay.setText(goingUp ? `▲ ${shortLbl}` : `▼ ${shortLbl}`);
            }

            s.cameraController.prepareElevatorTravelBounds(s.currentLevelData, targetLevel, verticalOffsetY);
            soundFX.playElevatorMove(goingUp);

            const travelTargets = [
                s.elevatorCabin,
                s.elevatorDoorContainer,
                s.elevatorShaftMask,
                s.player
            ].filter(Boolean);

            s.tweens.add({
                targets: travelTargets,
                y: `+=${verticalOffsetY}`,
                duration: 1100,
                ease: 'Cubic.easeInOut'
            });

            s.tweens.add({
                targets: s.cameras.main,
                scrollX: 0,
                scrollY: verticalOffsetY,
                duration: 1100,
                ease: 'Cubic.easeInOut',
                onComplete: () => {
                    s.progress.snapshotLevelCloneTimers(currentFloor, s.clones);
                    s.scene.restart({
                        levelData: targetLevel,
                        arrivingFromFloor: currentFloor
                    });
                }
            });
        });
    }
}