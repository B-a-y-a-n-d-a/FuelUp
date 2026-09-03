// Money enters the system as either amount_cents (integer, exact) or amount
// (decimal Rand — e.g. 809.87, a friendlier input for Postman/a future UI).
// The float form is converted to an integer cents value at this single
// boundary and never touched as a float again — everywhere else (DB, MoMo
// calls, comparisons) only ever sees amount_cents. See CLAUDE.md rule #1.
function randToCents(amount) {
  return Math.round(Number(amount) * 100);
}

// Resolves either `amount` or `amount_cents` from a request body into a
// validated positive integer amount_cents, or null if missing/invalid.
function resolveAmountCents(body) {
  if (body.amount !== undefined && body.amount !== null && body.amount !== '') {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    return randToCents(amount);
  }
  if (body.amount_cents !== undefined && body.amount_cents !== null) {
    const cents = body.amount_cents;
    return Number.isInteger(cents) && cents > 0 ? cents : null;
  }
  return null;
}

// Integer cents -> decimal Rand, for API responses only. This is the output
// half of the same boundary: integers stay the internal representation
// everywhere (DB, MoMo, comparisons), decimals exist only on the wire.
function centsToRand(cents) {
  return Number((Number(cents) / 100).toFixed(2));
}

module.exports = { randToCents, resolveAmountCents, centsToRand };
