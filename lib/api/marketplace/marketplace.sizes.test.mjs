import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatMarketplaceSize,
  marketplaceSizeLabel,
  nextPickedSize,
  resolvePickedSize,
  sizePickerChoices,
  toMarketplaceSizeScheme,
} from "./marketplace.sizes.ts";

const size = (value, extra = {}) => ({ id: `size-${value}`, size: value, ...extra });

test("reads only the size schemes the API knows", () => {
  assert.equal(toMarketplaceSizeScheme("shoe"), "shoe");
  assert.equal(toMarketplaceSizeScheme("one_size"), "one_size");
  assert.equal(toMarketplaceSizeScheme("unknown"), null);
  assert.equal(toMarketplaceSizeScheme(undefined), null);
});

test("formats sizes the same way the API labels them", () => {
  assert.equal(formatMarketplaceSize("ALL_SIZE", "apparel"), "All Size");
  assert.equal(formatMarketplaceSize("5", "ball"), "Size 5");
  assert.equal(formatMarketplaceSize("42", "shoe"), "42");
  assert.equal(formatMarketplaceSize(" M ", "apparel"), "M");
  assert.equal(formatMarketplaceSize("", "ball"), "");
  assert.equal(formatMarketplaceSize(null), "");
});

test("prefers the label sent by the API", () => {
  assert.equal(marketplaceSizeLabel(size("4", { size_label: "Size 4" }), null), "Size 4");
  assert.equal(marketplaceSizeLabel(size("4", { size_label: null }), "ball"), "Size 4");
  assert.equal(marketplaceSizeLabel(null, "ball"), "");
});

test("does not offer a picker for a product sold only as All Size", () => {
  const sizes = [size("ALL_SIZE", { size_label: "All Size" })];

  assert.deepEqual(sizePickerChoices(sizes, "one_size"), []);
  assert.equal(resolvePickedSize(sizes, null)?.id, "size-ALL_SIZE");
  assert.equal(resolvePickedSize(sizes, "M")?.id, "size-ALL_SIZE");
});

test("offers the product's own sizes in API order, never apparel sizes", () => {
  const shoes = [size("40"), size("41"), size("42")];

  assert.deepEqual(sizePickerChoices(shoes, "shoe"), [
    { value: "40", label: "40" },
    { value: "41", label: "41" },
    { value: "42", label: "42" },
  ]);
  assert.deepEqual(
    sizePickerChoices([size("3"), size("5")], "ball").map((choice) => choice.label),
    ["Size 3", "Size 5"],
  );
});

test("makes the buyer pick when there is more than one size", () => {
  const shoes = sizePickerChoices([size("40"), size("41")], "shoe");

  assert.equal(nextPickedSize(shoes, null), null);
  assert.equal(nextPickedSize(shoes, "41"), "41");
  assert.equal(nextPickedSize(shoes, "M"), null);
});

test("preselects the size when there is only one to choose", () => {
  assert.equal(nextPickedSize(sizePickerChoices([size("42")], "shoe"), null), "42");
  assert.equal(nextPickedSize([], "M"), null);
});

test("only resolves a size the buyer actually picked when there is a choice", () => {
  const sizes = [size("M"), size("ALL_SIZE")];

  assert.equal(resolvePickedSize(sizes, "M")?.id, "size-M");
  assert.equal(resolvePickedSize(sizes, "ALL_SIZE")?.id, "size-ALL_SIZE");
  assert.equal(resolvePickedSize(sizes, "XL"), undefined);
  assert.equal(resolvePickedSize(sizes, null), undefined);
  assert.equal(resolvePickedSize([], null), undefined);
});
