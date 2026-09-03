/* Charge — attendant enters an amount and redeems against the scanned token.
 * Every outcome resolves in one of the four views Stitch already built. */
(function () {
  const { api, money, ROUTES, toast, requireAuth } = window.FuelUp;
  if (!requireAuth('MERCHANT')) return;

  // ?token= arrives when a stock phone camera opened the QR's https link and
  // the backend redirected here; otherwise it came from the in-app scanner.
  const fromUrl = new URLSearchParams(location.search).get('token');
  if (fromUrl && /^[0-9a-fA-F]{32}$/.test(fromUrl)) {
    localStorage.setItem('fuelup_scanned_token', fromUrl);
  }
  const token = localStorage.getItem('fuelup_scanned_token');
  let merchant = null;
  let digits = ''; // amount in cents, as typed

  const cents = () => Number(digits || '0');

  function paint() {
    const display = document.getElementById('charge-display');
    if (display) display.textContent = (cents() / 100).toFixed(2);
    const cta = document.getElementById('cta-button-text');
    if (cta) cta.textContent = 'Charge ' + money(cents() / 100);
  }

  function show(view) {
    ['charge', 'successA', 'successB', 'errorC'].forEach((v) => {
      const el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('hidden', v !== view);
      const tab = document.getElementById('tab-' + v);
      if (tab) tab.classList.toggle('hidden', true); // demo tab switcher isn't needed live
    });
  }

  async function charge() {
    if (!token) return toast('No code scanned');
    if (cents() <= 0) return toast('Enter an amount');
    if (!merchant) return toast('Merchant not loaded');

    const btn = document.getElementById('charge-btn');
    if (btn) btn.disabled = true;

    try {
      const res = await api('/merchant/redeem', {
        method: 'POST',
        body: { redemption_token: token, merchant_id: merchant.id, amount: cents() / 100 },
      });

      if (res.status === 'REDEEMED') {
        const a = document.getElementById('successB-amount');
        if (a) a.textContent = money(res.amount);
        show('successB');
      } else {
        const a = document.getElementById('successA-amount');
        if (a) a.textContent = money(res.amount);
        const rem = document.getElementById('successA-remaining');
        if (rem) rem.textContent = money(res.remaining);
        show('successA');
      }
      localStorage.removeItem('fuelup_scanned_token');
    } catch (err) {
      if (err.error === 'AMOUNT_EXCEEDS_BALANCE') {
        const rem = document.getElementById('errorC-remaining');
        if (rem) rem.textContent = money(err.remaining);
        const max = document.getElementById('errorC-max');
        if (max) max.textContent = 'Max permissible: ' + money(err.remaining);
        const setMax = document.getElementById('errorC-setmax');
        if (setMax) {
          setMax.textContent = 'Set to Maximum (' + money(err.remaining) + ')';
          setMax.onclick = () => {
            digits = String(Math.round(err.remaining * 100));
            paint();
            show('charge');
          };
        }
        show('errorC');
      } else if (err.error === 'VOUCHER_ALREADY_REDEEMED' || err.error === 'VOUCHER_NOT_ACTIVE') {
        toast('This voucher has already been fully redeemed.');
        localStorage.removeItem('fuelup_scanned_token');
        setTimeout(() => (location.href = ROUTES.scanner), 1500);
      } else {
        toast(err.message);
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!token) {
      toast('Scan a code first');
      setTimeout(() => (location.href = ROUTES.scanner), 1000);
      return;
    }

    try {
      merchant = JSON.parse(localStorage.getItem('fuelup_merchant') || 'null') || (await api('/merchant/me'));
    } catch (err) {
      toast(err.message);
      return;
    }

    // Take over Stitch's inline keypad handlers.
    window.appendNum = (n) => {
      if (digits.length < 8) digits = (digits + n).replace(/^0+(?=\d)/, '');
      paint();
    };
    window.setFastAmount = (v) => {
      digits = String(Math.round(Number(v) * 100));
      paint();
    };
    window.switchState = show;

    document.querySelectorAll('button').forEach((b) => {
      if (b.querySelector('.material-symbols-outlined')?.textContent.trim() === 'backspace') {
        b.addEventListener('click', () => {
          digits = digits.slice(0, -1);
          paint();
        });
      }
      if (b.textContent.trim() === 'CLR') {
        b.addEventListener('click', () => {
          digits = '';
          paint();
        });
      }
    });

    const chargeBtn = document.getElementById('charge-btn');
    if (chargeBtn) chargeBtn.addEventListener('click', charge);

    // "Scan next" style buttons anywhere in the success views.
    document.querySelectorAll('button, a').forEach((el) => {
      if (/scan next|next scan|new scan/i.test(el.textContent || '')) {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          localStorage.removeItem('fuelup_scanned_token');
          location.href = ROUTES.scanner;
        });
      }
      if (/change amount/i.test(el.textContent || '')) {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          show('charge');
        });
      }
    });

    digits = '';
    paint();
    show('charge');
  });
})();
