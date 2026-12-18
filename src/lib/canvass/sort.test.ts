import assert from "node:assert/strict";
import test from "node:test";
import { compareNames, sortByName } from "./sort.ts";

test("alphabetical order ignores case", () => {
  const rows = [{ name: "bella" }, { name: "Atlas" }, { name: "cedar" }];
  assert.deepEqual(sortByName(rows, "az", (row) => row.name).map((row) => row.name), ["Atlas", "bella", "cedar"]);
});

test("Z to A reverses the same names", () => {
  const rows = [{ name: "Atlas" }, { name: "bella" }];
  assert.deepEqual(sortByName(rows, "za", (row) => row.name).map((row) => row.name), ["bella", "Atlas"]);
  assert.equal(compareNames("bella", "Atlas", "za") < 0, true);
});

test("sorting does not change the original list", () => {
  const rows = [{ name: "B" }, { name: "A" }];
  sortByName(rows, "az", (row) => row.name);
  assert.equal(rows[0].name, "B");
});
