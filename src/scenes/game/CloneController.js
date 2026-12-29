import { CloneRunner } from '../../entities/CloneRunner.js';
import { computeNextClonePhase } from '../../managers/ProgressManager.js';

export class CloneController {
    constructor(scene) {
        this.scene = scene;
    }

    sync(resetSchedule = true) {
        const s = this.scene;
        const levelId = s.currentLevelId;
        const levelBestTime = s.progress.getBestTimeMs(levelId);
        const levelRecording = s.progress.getBestRunRecording(levelId);
        const hasStage = s.currentLevelData?.hub?.hasStage !== false;

        const shouldRun = s.isCampaignMap() && hasStage && levelBestTime !== null && levelRecording.length > 0;
        if (!shouldRun) {
            s.clones.forEach((c) => c.clearRun());
            return;
        }

        const count = s.progress.getCloneCount(levelId);
        while (s.clones.length < count) {
            s.clones.push(new CloneRunner(s));
        }
        for (let i = count; i < s.clones.length; i++) {
            s.clones[i].clearRun();
        }

        if (resetSchedule) {
            const savedTimers = s.progress.getLevelCloneTimers(levelId);
            for (let i = 0; i < count; i++) {
                const phase = savedTimers[i] ?? 0;
                if (phase < 0) {
                    s.clones[i].setRun(levelRecording, levelBestTime, -phase);
                } else {
                    s.clones[i].setRun(levelRecording, levelBestTime, 0);
                    s.clones[i].elapsedMs = phase % levelBestTime;
                }
            }
        } else {
            const activePhases = [];
            for (let i = 0; i < count; i++) {
                const c = s.clones[i];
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
                const c = s.clones[i];
                if (!c.activeRun || c.durationMs !== levelBestTime) {
                    const nextPhase = computeNextClonePhase(activePhases, levelBestTime);
                    activePhases.push(nextPhase);
                    const startDelayMs = nextPhase > 0 ? levelBestTime - nextPhase : 0;
                    c.setRun(levelRecording, levelBestTime, startDelayMs);
                }
            }
        }

        s.progress.snapshotLevelCloneTimers(levelId, s.clones);
    }

    update(dtMs) {
        const s = this.scene;
        if (!s.isCampaignMap()) return;

        const levelId = s.currentLevelId;
        const cloneReward = s.progress.getCloneGoldPerRun(levelId);
        let totalFrameGain = 0;

        for (let i = 0; i < s.clones.length; i++) {
            const clone = s.clones[i];
            if (!clone.activeRun) continue;

            clone.update(dtMs, s.activeColliders, (_endX, _endY, isVisibleOnScreen) => {
                totalFrameGain += cloneReward;
                if (isVisibleOnScreen) {
                    s.builder?.pulseGoalPortal?.(true);
                }
            });
        }

        s.progress.tickBackgroundClones(dtMs, levelId, (totalBgGain, gainsByLevel) => {
            totalFrameGain += totalBgGain;
            if (s.hud?.showBackgroundCloneGain) {
                const maxPopups = Math.min(3, gainsByLevel.length);
                for (let i = 0; i < maxPopups; i++) {
                    s.hud.showBackgroundCloneGain(gainsByLevel[i].levelId, gainsByLevel[i].reward);
                }
            }
        });

        if (totalFrameGain > 0) {
            s.addGold(Math.round(totalFrameGain * 1000) / 1000, true, false);
        }
    }
}