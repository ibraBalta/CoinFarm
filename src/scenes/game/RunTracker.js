const REPLAY_SAMPLE_INTERVAL_MS = 40;

export class RunTracker {
    constructor() {
        this.reset();
    }

    reset() {
        this.inLevel = false;
        this.runTimeMs = 0;
        this.lastRecordedTimeMs = 0;
        this.recording = [];
    }

    capturePlayerFrame(player, t) {
        return {
            t: Math.round(t),
            x: Math.round(player.x),
            y: Math.round(player.y),
            vx: Math.round(player.vx),
            vy: Math.round(player.vy),
            facing: player.facing < 0 ? -1 : 1,
            isGrounded: Boolean(player.isGrounded)
        };
    }

    update(dtMs, { isCampaign, hub, player, worldWidth, onEnter, onExit, onTick }) {
        if (!isCampaign || !hub || hub.hasStage === false || hub.entryX == null || !player) return;

        if (!this.inLevel) {
            if (player.x >= hub.entryX && player.x < worldWidth) {
                this.inLevel = true;
                this.runTimeMs = 0;
                this.lastRecordedTimeMs = 0;
                this.recording = [this.capturePlayerFrame(player, 0)];
                onEnter?.();
            }
            return;
        }

        if (player.x < hub.entryX - 28) {
            this.reset();
            onExit?.();
            return;
        }

        this.runTimeMs += dtMs;
        onTick?.(this.runTimeMs);

        if (this.runTimeMs - this.lastRecordedTimeMs >= REPLAY_SAMPLE_INTERVAL_MS) {
            this.lastRecordedTimeMs = this.runTimeMs;
            this.recording.push(this.capturePlayerFrame(player, this.runTimeMs));
        }
    }

    finalizeAndReset(player, recordReplay) {
        const finalTimeMs = Math.max(100, Math.round(this.runTimeMs));
        const recording = this.recording;

        if (recordReplay && recording.length > 0 && player) {
            const last = recording[recording.length - 1];
            if (!last || last.t < finalTimeMs) {
                recording.push(this.capturePlayerFrame(player, finalTimeMs));
            }
        }

        this.reset();
        return { finalTimeMs, recording };
    }
}