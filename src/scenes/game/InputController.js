import Phaser from 'phaser';

export class InputController {
    constructor(scene) {
        this.scene = scene;
        this.keys = null;
        this.jumpWasDown = false;
    }

    setup() {
        this.keys = this.scene.input.keyboard.addKeys({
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
        return this.keys;
    }

    isUpJustPressed() {
        if (!this.keys) return false;
        return (
            Phaser.Input.Keyboard.JustDown(this.keys.upArrow) ||
            Phaser.Input.Keyboard.JustDown(this.keys.w) ||
            Phaser.Input.Keyboard.JustDown(this.keys.z)
        );
    }

    isDownJustPressed() {
        if (!this.keys) return false;
        return (
            Phaser.Input.Keyboard.JustDown(this.keys.downArrow) ||
            Phaser.Input.Keyboard.JustDown(this.keys.s)
        );
    }

    consumeRespawnPressed(touchInput) {
        const pressed = Boolean(this.keys && Phaser.Input.Keyboard.JustDown(this.keys.r))
            || Boolean(touchInput?.respawnJustPressed);
        if (touchInput) touchInput.respawnJustPressed = false;
        return pressed;
    }

    syncJumpWasDown(touchInput) {
        this.jumpWasDown = Boolean(
            (this.keys && (
                this.keys.upArrow.isDown ||
                this.keys.w.isDown ||
                this.keys.z.isDown
            )) ||
            touchInput?.jump
        );
    }

    readGameplayInput(touchInput, inElevator) {
        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown || Boolean(touchInput?.left);
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown || Boolean(touchInput?.right);
        const rawJumpDown = this.keys.upArrow.isDown || this.keys.w.isDown || this.keys.z.isDown || Boolean(touchInput?.jump);
        const rawDashJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.space)
            || Phaser.Input.Keyboard.JustDown(this.keys.shift)
            || Boolean(touchInput?.dashJustPressed);

        if (touchInput) touchInput.dashJustPressed = false;

        const inputState = {
            left,
            right,
            jumpDown: !inElevator && rawJumpDown,
            jumpJustPressed: !inElevator && rawJumpDown && !this.jumpWasDown,
            jumpJustReleased: !inElevator && !rawJumpDown && this.jumpWasDown,
            dashJustPressed: !inElevator && rawDashJustPressed
        };
        this.jumpWasDown = rawJumpDown;
        return inputState;
    }
}