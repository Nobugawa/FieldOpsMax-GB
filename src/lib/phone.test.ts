import assert from "node:assert/strict";
import test from "node:test";
import { formatPhone, formatPhoneInput, phoneMatches, telHref } from "./phone.ts";

test("ten digits use hyphens", () => {
  assert.equal(formatPhone("9732772420"), "973-277-2420");
  assert.equal(formatPhone("(973) 277-2420"), "973-277-2420");
});

test("partial typing grows the hyphens", () => {
  assert.equal(formatPhone("9"), "9");
  assert.equal(formatPhone("973"), "973");
  assert.equal(formatPhone("9732"), "973-2");
  assert.equal(formatPhone("973277"), "973-277");
  assert.equal(formatPhone("9732772"), "973-277-2");
});

test("eleven digits starting with 1 keep the country code", () => {
  assert.equal(formatPhone("19732772420"), "1-973-277-2420");
  assert.equal(formatPhone("+1 973 277 2420"), "1-973-277-2420");
});

test("extensions and other countries are not mangled", () => {
  assert.equal(formatPhone("9732772420 x123"), "973-277-2420 x123");
  assert.equal(formatPhone("9732772420 ext 123"), "973-277-2420 x123");
  assert.equal(formatPhone("+44 20 7946 0958"), "+44 20 7946 0958");
});

test("backspace on a hyphen removes the digit before it", () => {
  assert.equal(formatPhoneInput("973-277", "973-27"), "973-27");
  assert.equal(formatPhoneInput("973-277", "973277"), "973-27");
});

test("tel links use digits", () => {
  assert.equal(telHref("973-277-2420"), "tel:+19732772420");
  assert.equal(telHref("973-277-2420 x123"), "tel:+19732772420;ext=123");
  assert.equal(telHref("+44 20 7946 0958"), "tel:+442079460958");
});

test("search matches digits inside a formatted number", () => {
  assert.equal(phoneMatches("973-277", "9732772420"), true);
  assert.equal(phoneMatches("ali", "9732772420"), false);
});
