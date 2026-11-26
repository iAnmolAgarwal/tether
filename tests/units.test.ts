import { test } from "node:test";
import assert from "node:assert/strict";
import {
    centimetresToMetres,
    feetToMetres,
    metresToCentimetres,
    metresToFeet,
    roundDownTo,
    roundTo,
    roundUpTo,
} from "../Assets/Scripts/Core";
import { close } from "./helpers";

test("metres and centimetres convert and round-trip", () => {
    close(metresToCentimetres(1.52), 152);
    close(centimetresToMetres(152), 1.52);
    for (const m of [0, 0.01, 1.83, 3, -2.5, 1234.5678]) {
        close(centimetresToMetres(metresToCentimetres(m)), m, 1e-12);
    }
});

test("feet and metres convert and round-trip", () => {
    close(feetToMetres(6), 1.8288);
    close(feetToMetres(17.5), 5.334);
    close(metresToFeet(0.3048), 1);
    for (const m of [0, 0.5, 3.81, -1]) {
        close(feetToMetres(metresToFeet(m)), m, 1e-12);
    }
});

test("roundTo rounds and never returns negative zero", () => {
    assert.equal(roundTo(0.81, 1), 0.8);
    assert.equal(roundTo(1.02, 1), 1);
    assert.ok(Object.is(roundTo(-0.04, 1), 0));
});

test("roundUpTo and roundDownTo round in one direction but ignore floating-point noise", () => {
    assert.equal(roundUpTo(0.811, 2), 0.82);
    assert.equal(roundUpTo(1.83 + 1.52, 2), 3.35); // 3.3500000000000005
    assert.equal(roundUpTo(3.81 - 3.0, 2), 0.81); // 0.81 plus noise
    assert.equal(roundDownTo(1.029, 2), 1.02);
    assert.equal(roundDownTo(3 - 1.98, 2), 1.02); // 1.02 minus noise
    assert.ok(Object.is(roundUpTo(-0.001, 2), 0));
    assert.ok(Object.is(roundDownTo(0.001, 2), 0));
});
