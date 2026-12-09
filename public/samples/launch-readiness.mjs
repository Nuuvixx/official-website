// Synthetic checkout fixture. Run on Node.js 20 or later.
import assert from "node:assert/strict";
const fixed = process.argv.includes("--fixed");

function checkout(available) {
  const quantity = 2;
  const reserved = available >= quantity;
  return {
    screen: fixed && !reserved ? "OUT_OF_STOCK" : "ORDER_CONFIRMED",
    reservation: reserved ? "RESERVED" : "OUT_OF_STOCK",
    remaining: reserved ? available - quantity : available,
  };
}

const inStock = checkout(2);
const lowStock = checkout(1);
console.log({ inStock, lowStock });

assert.deepEqual(inStock, { screen: "ORDER_CONFIRMED", reservation: "RESERVED", remaining: 0 });
assert.deepEqual(lowStock, { screen: "OUT_OF_STOCK", reservation: "OUT_OF_STOCK", remaining: 1 });
console.log("Both acceptance checks passed.");
