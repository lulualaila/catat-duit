import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPassword, hashPassword } from "./password.ts";

test("password", async () => {
  const stored = await hashPassword("rahasia ayam");
  assert.ok(!stored.includes("rahasia"));
  assert.notEqual(stored, await hashPassword("rahasia ayam"));
  assert.equal(await checkPassword("rahasia ayam", stored), true);
  assert.equal(await checkPassword("rahasia ayan", stored), false);
});
