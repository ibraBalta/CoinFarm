import Phaser from 'phaser';

const CAMERA_FOLLOW_OFFSET_X = -50;
const CAMERA_FOLLOW_OFFSET_Y = 28;
const CAMERA_FOLLOW_SPEED_X = 12;
const CAMERA_FOLLOW_FAST_SPEED_X = 36;
const CAMERA_FAST_VELOCITY_X_THRESHOLD = 300;
const CAMERA_FOLLOW_SPEED_Y = 18;
const CAMERA_FOLLOW_FALL_SPEED_Y = 32;
const CAMERA_FALL_VELOCITY_THRESHOLD = 180;

export class CameraController {
    constructor(scene) {
        this.scene = scene;
        this._activeWidth = null;
        this._activeHeight = null;
        this._isFollowing = false;
    }

    invalidateBounds() {
        this._activeWidth = null;
        this._activeHeight = null;
    }

    isCampaignMap(level = this.scene.currentLevelData) {
        return Boolean(level && level.hub && (!this.scene.levelEditor || !this.scene.levelEditor.isEditorActive));
    }

    getActiveHeight(level = this.scene.currentLevelData) {
        const hub = level?.hub;
        if (!this.isCampaignMap(level) || !hub) {
            return level.worldHeight;
        }
        const hubH = hub.height || 720;
        const player = this.scene.player;
        if (!player || hub.hasStage === false || hub.entryX == null || player.x < hub.entryX) {
            return hubH;
        }
        const floorMargin = level.cameraFloorMargin ?? Math.round(hubH * 0.52);
        return Math.max(hubH, Math.min(level.worldHeight, Math.round(player.y + floorMargin)));
    }

    setup(level) {
        const activeHeight = this.getActiveHeight(level);
        this._activeWidth = level.worldWidth;
        this._activeHeight = activeHeight;

        const cam = this.scene.cameras.main;
        cam.setBounds(0, 0, level.worldWidth, activeHeight);
        this._isFollowing = level.worldWidth > this.scene.scale.width || level.worldHeight > this.scene.scale.height;

        if (this._isFollowing) {
            const initLerpX = 1 - Math.exp(-CAMERA_FOLLOW_SPEED_X / 60);
            const initLerpY = 1 - Math.exp(-CAMERA_FOLLOW_SPEED_Y / 60);
            cam.startFollow(this.scene.player, false, initLerpX, initLerpY);
            cam.setFollowOffset(CAMERA_FOLLOW_OFFSET_X, CAMERA_FOLLOW_OFFSET_Y);
        } else {
            cam.stopFollow();
            cam.setScroll(0, 0);
        }
    }

    updateZoneBounds() {
        const level = this.scene.currentLevelData;
        if (!level) return;

        const targetW = level.worldWidth;
        const targetH = this.getActiveHeight(level);
        if (this._activeWidth !== targetW || this._activeHeight !== targetH) {
            this._activeWidth = targetW;
            this._activeHeight = targetH;
            this.scene.cameras.main.setBounds(0, 0, targetW, targetH);
        }
    }

    updateFollow(dtMs) {
        const s = this.scene;
        if (!s.player || !this._isFollowing || s.isRidingElevator || s.levelEditor?.isEditorActive) return;

        const absVx = Math.abs(s.player.vx);
        const fastXRatio = absVx > CAMERA_FAST_VELOCITY_X_THRESHOLD
            ? Phaser.Math.Clamp((absVx - CAMERA_FAST_VELOCITY_X_THRESHOLD) / 500, 0, 1)
            : 0;
        const speedX = Phaser.Math.Linear(CAMERA_FOLLOW_SPEED_X, CAMERA_FOLLOW_FAST_SPEED_X, fastXRatio);

        const isFalling = !s.player.isGrounded && s.player.vy > CAMERA_FALL_VELOCITY_THRESHOLD;
        const fallRatio = isFalling
            ? Phaser.Math.Clamp((s.player.vy - CAMERA_FALL_VELOCITY_THRESHOLD) / 500, 0, 1)
            : 0;
        const speedY = Phaser.Math.Linear(CAMERA_FOLLOW_SPEED_Y, CAMERA_FOLLOW_FALL_SPEED_Y, fallRatio);

        const dtSec = dtMs / 1000;
        const lerpX = 1 - Math.exp(-speedX * dtSec);
        const lerpY = 1 - Math.exp(-speedY * dtSec);

        s.cameras.main.setLerp(lerpX, lerpY);
    }

    centerOnPlayer() {
        const player = this.scene.player;
        if (!player) return;
        this.scene.cameras.main.centerOn(
            player.x - CAMERA_FOLLOW_OFFSET_X,
            player.y - CAMERA_FOLLOW_OFFSET_Y
        );
    }

    prepareElevatorTravelBounds(currentLevel, targetLevel, verticalOffsetY) {
        this._isFollowing = false;
        const cam = this.scene.cameras.main;
        cam.stopFollow();

        const currentHubH = currentLevel.hub?.height || 720;
        const targetHubH = targetLevel.hub?.height || 720;
        const minCamY = Math.min(0, verticalOffsetY);
        const maxCamY = Math.max(currentHubH, verticalOffsetY + targetHubH);

        this.invalidateBounds();
        cam.setBounds(
            0,
            minCamY,
            Math.max(currentLevel.worldWidth, targetLevel.worldWidth),
            maxCamY - minCamY
        );
    }
}