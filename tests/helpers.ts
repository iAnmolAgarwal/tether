import assert from "node:assert/strict";
import { Evaluation, FailureCode } from "../Assets/Scripts/Core/Types";

/** Asserts two numbers are within `eps`. */
export function close(actual: number, expected: number, eps: number = 1e-9, message?: string): void {
    assert.ok(
        Number.isFinite(actual) && Math.abs(actual - expected) <= eps,
        (message ?? "value") + ": expected " + expected + " got " + actual,
    );
}

/** The failure codes of an evaluation, in order. */
export function codes(result: Evaluation): FailureCode[] {
    return result.failures.map((f) => f.code);
}
