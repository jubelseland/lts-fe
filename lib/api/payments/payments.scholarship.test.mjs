import { test } from "node:test";
import assert from "node:assert/strict";
import { getBillScholarship } from "./payments.scholarship.ts";

test("a bill without a discount has no scholarship breakdown", () => {
  assert.equal(getBillScholarship({ original_amount: 500000, discount_amount: 0, amount_due: 500000 }), null);
  assert.equal(getBillScholarship({ original_amount: 500000, amount_due: 500000 }), null);
});

test("a full scholarship covers the whole bill", () => {
  assert.deepEqual(getBillScholarship({ original_amount: 500000, discount_amount: 500000, amount_due: 0 }), {
    originalAmount: 500000,
    discountAmount: 500000,
    fullyCovered: true,
  });
});

test("a partial scholarship leaves an amount to pay", () => {
  assert.deepEqual(getBillScholarship({ original_amount: 500000, discount_amount: 200000, amount_due: 300000 }), {
    originalAmount: 500000,
    discountAmount: 200000,
    fullyCovered: false,
  });
});

test("a discount larger than the bill is capped at the bill", () => {
  assert.deepEqual(getBillScholarship({ original_amount: 300000, discount_amount: 450000, amount_due: 0 }), {
    originalAmount: 300000,
    discountAmount: 300000,
    fullyCovered: true,
  });
});

test("a bill with no original amount shows no breakdown", () => {
  assert.equal(getBillScholarship({ original_amount: 0, discount_amount: 100000, amount_due: 0 }), null);
});

test("amounts sent as strings are read as numbers", () => {
  assert.deepEqual(getBillScholarship({ original_amount: "500000", discount_amount: "500000", amount_due: "0" }), {
    originalAmount: 500000,
    discountAmount: 500000,
    fullyCovered: true,
  });
});

test("a partial scholarship stays partial when amount_due is missing", () => {
  assert.equal(getBillScholarship({ original_amount: 500000, discount_amount: 200000 })?.fullyCovered, false);
});
