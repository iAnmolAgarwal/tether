/**
 * Runs every registered LEAF scenario in order in the preview and prints one
 * "[LEAF RESULT]" line per scenario. Off by default: turn on runOnStart, then
 * refresh the preview (or run from the LEAF panel instead, if installed).
 */
import { DefaultScenarioManager } from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { TetherDebugPose } from "../Lens/TetherDebugPose";

@component
export class TetherLeafRunner extends BaseScriptComponent {
    @input
    @hint("Run all LEAF scenarios when the Lens starts (test runs only)")
    runOnStart: boolean = false;

    onAwake(): void {
        if (this.runOnStart) {
            this.runAll()
                .then((summary) => print("[LEAF SUMMARY] " + summary))
                .catch((e) => print("[LEAF SUMMARY] runner error: " + e));
        }
    }

    private async runAll(): Promise<string> {
        const manager = DefaultScenarioManager.getInstance();
        await sleep(2500);
        let passed = 0;
        let failed = 0;
        for (const id of manager.listScenarioIds()) {
            try {
                await manager.startScenario(id);
                passed++;
                print("[LEAF RESULT] " + id + " PASS");
            } catch (e) {
                failed++;
                print("[LEAF RESULT] " + id + " FAIL: " + e);
            }
            await sleep(500);
        }
        const poseObj = findSceneObjectByName("TetherDebugPose");
        const pose = poseObj ? (poseObj.getComponent(TetherDebugPose.getTypeName() as any) as unknown as TetherDebugPose) : null;
        if (pose) {
            pose.release();
        }
        return passed + " passed, " + failed + " failed";
    }
}
