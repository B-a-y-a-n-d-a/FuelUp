// One canonical MSISDN form used everywhere we store or match on a number:
// digits only, country code, no leading zero, no plus.
//
//   "+27 82 222 2222"  -> "27822222222"
//   "0822222222"       -> "27822222222"
//   "27822222222"      -> "27822222222"
//   "270822222222"     -> "27822222222"   (stray local 0 after the country code)
//
// This matters because /vouchers/received matches holder_msisdn against the
// caller's own number with an exact string comparison — without normalising,
// a sender who types "+2782..." and a recipient who types "082..." never
// match and the recipient sees an empty wallet.
//
// It is also exactly the form MoMo wants, so nothing needs converting at the
// API boundary.
const COUNTRY_CODE = '27'; // South Africa

function normalizeMsisdn(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return '';

  // Local format: 082... -> 2782...
  if (digits.startsWith('0')) {
    return COUNTRY_CODE + digits.replace(/^0+/, '');
  }

  // Country code with a stray local leading zero: 270 82... -> 2782...
  if (digits.startsWith(`${COUNTRY_CODE}0`)) {
    return COUNTRY_CODE + digits.slice(COUNTRY_CODE.length).replace(/^0+/, '');
  }

  // Already country-coded, or a foreign/test number — leave the digits alone.
  return digits;
}

module.exports = { normalizeMsisdn, COUNTRY_CODE };
