import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv } from "crypto";
import {
  buildMonthlyStats,
  calculateAge,
  isSlotBooked,
  latestFirst,
  normaliseSlotTime,
  parseSlotDate,
  releaseSlot,
  slotTimePattern,
  summariseAppointments,
} from "../utils/slots.js";
import { generateToken04 } from "../utils/zegoToken.js";
import { errorMessage } from "../utils/http.js";

describe("slot helpers", () => {
  test("parseSlotDate accepts d_m_yyyy and rejects malformed or impossible dates", () => {
    const date = parseSlotDate("25_12_2026");
    assert.equal(date.getFullYear(), 2026);
    assert.equal(date.getMonth(), 11);
    assert.equal(date.getDate(), 25);

    assert.equal(parseSlotDate("31_02_2026"), null);
    assert.equal(parseSlotDate("2026-12-25"), null);
    assert.equal(parseSlotDate(""), null);
    assert.equal(parseSlotDate(undefined), null);
  });

  test("normaliseSlotTime canonicalises valid times and rejects invalid ones", () => {
    assert.equal(normaliseSlotTime("10:00 AM"), "10:00 AM");
    assert.equal(normaliseSlotTime("10:00 am"), "10:00 AM");
    assert.equal(normaliseSlotTime("07:30 pm"), "7:30 PM");
    assert.equal(normaliseSlotTime("7:30\u202fPM"), "7:30 PM");
    assert.equal(normaliseSlotTime("7:30\u00a0AM"), "7:30 AM");
    assert.equal(normaliseSlotTime(" 12:00 AM "), "12:00 AM");
    assert.equal(normaliseSlotTime("12:59 PM"), "12:59 PM");

    const invalid = ["0:30 AM", "13:00 PM", "10:60 AM", "14:00", "10am", "", null, undefined, 1000];
    for (const value of invalid) {
      assert.equal(normaliseSlotTime(value), null, `${String(value)} must be rejected`);
    }
  });

  test("slotTimePattern matches legacy spellings of the same clock time", () => {
    const pattern = slotTimePattern("7:30 PM");
    assert.ok(pattern instanceof RegExp);
    assert.equal(pattern.test("7:30 PM"), true);
    assert.equal(pattern.test("07:30 PM"), true);
    assert.equal(pattern.test("7:30\u202fpm"), true);
    assert.equal(pattern.test("7:30\u00a0PM"), true);
    assert.equal(pattern.test("7:30 AM"), false);
    assert.equal(pattern.test("17:30 PM"), false);
    assert.equal(slotTimePattern("not a time"), null);
    assert.equal(slotTimePattern("10:00 AM").test("10:00 AM"), true);
    assert.equal(slotTimePattern("10:00 AM").test("100:00 AM"), false);
  });

  test("isSlotBooked only matches the exact date and time", () => {
    const slots = { "25_12_2026": ["10:00 AM", "10:30 AM"] };
    assert.equal(isSlotBooked(slots, "25_12_2026", "10:00 AM"), true);
    assert.equal(isSlotBooked(slots, "25_12_2026", "11:00 AM"), false);
    assert.equal(isSlotBooked(slots, "26_12_2026", "10:00 AM"), false);
    assert.equal(isSlotBooked(undefined, "25_12_2026", "10:00 AM"), false);
  });

  test("releaseSlot removes a slot immutably and drops empty days", () => {
    const original = { "25_12_2026": ["10:00 AM", "10:30 AM"], "26_12_2026": ["09:00 AM"] };
    const next = releaseSlot(original, "25_12_2026", "10:00 AM");
    assert.deepEqual(next["25_12_2026"], ["10:30 AM"]);
    assert.deepEqual(original["25_12_2026"], ["10:00 AM", "10:30 AM"], "source must not be mutated");

    const emptied = releaseSlot(original, "26_12_2026", "09:00 AM");
    assert.equal("26_12_2026" in emptied, false);
    assert.deepEqual(releaseSlot(undefined, "x", "y"), {});
  });

  test("calculateAge handles birthdays, missing and invalid values", () => {
    const today = new Date();
    const birthYear = today.getFullYear() - 30;
    // Birthday already happened this year (1 January) → exactly 30.
    assert.equal(calculateAge(`${birthYear}-01-01`), "30");
    // Birthday later this year → still 29.
    assert.equal(calculateAge(`${birthYear}-12-31`), today.getMonth() === 11 && today.getDate() === 31 ? "30" : "29");
    assert.equal(calculateAge("Not Selected"), "N/A");
    assert.equal(calculateAge("not-a-date"), "N/A");
    assert.equal(calculateAge(undefined), "N/A");
  });
});

describe("dashboard aggregations", () => {
  const now = new Date(2026, 11, 25); // Dec 2026

  const appointments = [
    { userId: "u1", slotDate: "10_12_2026", amount: 500, isCompleted: true, cancelled: false, date: 1 },
    { userId: "u2", slotDate: "11_12_2026", amount: 700, isCompleted: true, cancelled: false, date: 2 },
    { userId: "u1", slotDate: "12_12_2026", amount: 500, isCompleted: false, cancelled: true, date: 3 },
    { userId: "u3", slotDate: "20_12_2026", amount: 300, isCompleted: false, cancelled: false, date: 4 },
    { userId: "u1", slotDate: "05_11_2026", amount: 900, isCompleted: true, cancelled: false, date: 5 },
    { userId: "u4", slotDate: "bad", amount: 100, isCompleted: true, cancelled: false, date: new Date(2026, 9, 15).getTime() },
    { userId: "u5", slotDate: "01_01_2020", amount: 999, isCompleted: true, cancelled: false, date: 6 },
  ];

  test("buildMonthlyStats returns six buckets with revenue only from completed, non-cancelled visits", () => {
    const stats = buildMonthlyStats(appointments, now);
    assert.equal(stats.length, 6);
    assert.deepEqual(stats.map((month) => month.month), ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);

    const december = stats.find((month) => month.month === "Dec");
    assert.equal(december.revenue, 1200);
    assert.equal(december.appointments, 4);
    assert.equal(december.patients, 3, "u1, u2, u3 are unique patients");

    const november = stats.find((month) => month.month === "Nov");
    assert.equal(november.revenue, 900);

    const october = stats.find((month) => month.month === "Oct");
    assert.equal(october.revenue, 100, "falls back to creation date when slotDate is invalid");
  });

  test("summariseAppointments classifies cancelled, completed and upcoming", () => {
    assert.deepEqual(summariseAppointments(appointments), {
      total: 7,
      completed: 5,
      cancelled: 1,
      upcoming: 1,
      revenue: 3199,
    });
    assert.deepEqual(summariseAppointments([]), {
      total: 0, completed: 0, cancelled: 0, upcoming: 0, revenue: 0,
    });
  });

  test("latestFirst sorts newest first, limits results and does not mutate input", () => {
    const source = [{ date: 1 }, { date: 3 }, { date: 2 }];
    const latest = latestFirst(source, 2);
    assert.deepEqual(latest.map((item) => item.date), [3, 2]);
    assert.deepEqual(source.map((item) => item.date), [1, 3, 2]);
  });
});

describe("ZEGO token generation", () => {
  test("produces a decryptable v04 token scoped to the room and user", () => {
    const secret = "0123456789abcdef0123456789abcdef";
    const payload = JSON.stringify({ room_id: "appointment_abc", privilege: { 1: 1, 2: 1 } });
    const token = generateToken04(123456789, "patient_1", secret, 3600, payload);

    assert.ok(token.startsWith("04"));
    const raw = Buffer.from(token.slice(2), "base64");
    const expire = raw.readBigInt64BE(0);
    const ivLength = raw.readUInt16BE(8);
    const encryptedLength = raw.readUInt16BE(10);
    const iv = raw.subarray(12, 12 + ivLength).toString();
    const encrypted = raw.subarray(12 + ivLength, 12 + ivLength + encryptedLength);

    const decipher = createDecipheriv("aes-256-cbc", Buffer.from(secret), Buffer.from(iv));
    const decoded = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));

    assert.equal(decoded.app_id, 123456789);
    assert.equal(decoded.user_id, "patient_1");
    assert.equal(decoded.payload, payload);
    const now = Math.floor(Date.now() / 1000);
    assert.ok(Number(expire) > now + 3500 && Number(expire) <= now + 3600);
  });

  test("rejects invalid input", () => {
    assert.throws(() => generateToken04("123", "u", "0".repeat(32), 60), /appID invalid/);
    assert.throws(() => generateToken04(1, "", "0".repeat(32), 60), /userId invalid/);
    assert.throws(() => generateToken04(1, "u", "short", 60), /32 byte/);
    assert.throws(() => generateToken04(1, "u", "0".repeat(32), 0), /effectiveTimeInSeconds/);
  });
});

describe("errorMessage", () => {
  test("maps database errors to friendly copy and hides internals in production", () => {
    assert.equal(errorMessage({ code: 11000 }), "An account with these details already exists");
    assert.equal(errorMessage({ name: "CastError" }), "Invalid identifier");
    assert.equal(
      errorMessage({ name: "ValidationError", errors: { email: { message: "Email is invalid" } } }),
      "Email is invalid"
    );
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    assert.equal(errorMessage(new Error("secret internal detail"), "Friendly"), "Friendly");
    process.env.NODE_ENV = previous;
  });
});
