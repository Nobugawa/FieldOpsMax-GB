import assert from "node:assert/strict";
import { test } from "node:test";
import { appPath } from "./public-url.ts";

test("app paths include the Pages subpath and a trailing slash", () => {
  const previous = process.env.NEXT_PUBLIC_BASE_PATH;
  process.env.NEXT_PUBLIC_BASE_PATH = "/FieldOpsMax-GB/";
  assert.equal(appPath("/schedule"), "/FieldOpsMax-GB/schedule/");
  assert.equal(appPath("pay/tok_pay_0438"), "/FieldOpsMax-GB/pay/tok_pay_0438/");
  assert.equal(appPath("/"), "/FieldOpsMax-GB/");

  process.env.NEXT_PUBLIC_BASE_PATH = "";
  assert.equal(appPath("/customers/cust_helen"), "/customers/cust_helen/");

  if (previous === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
  else process.env.NEXT_PUBLIC_BASE_PATH = previous;
});
