/* My QR — renders fuelup://redeem/<token> and polls so the balance visibly
 * drops the moment an attendant charges it. */
(function () {
  const { api, money, ROUTES, toast, requireAuth } = window.FuelUp;
  if (!requireAuth()) return;

  let voucherId = null;
  let timer = null;

  function drawQR(token) {
    const host = document.getElementById('qr-canvas');
    if (!host) return;
    if (!window.QRCode) {
      toast('QR library failed to load — check your connection');
      return;
    }
    host.innerHTML = '';
    // Encoded as a real https URL, not a fuelup:// scheme, so BOTH work:
    //   - the attendant's in-app scanner parses the token straight out of it
    //   - a phone's stock camera app can simply open it (a custom scheme can't)
    // The backend's /r/:token route redirects into the charge screen.
    new window.QRCode(host, {
      text: location.origin + '/r/' + token,
      width: 256,
      height: 256,
      colorDark: '#141414',
      colorLight: '#FFFFFF',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  }

  function render(v) {
    const remaining = document.getElementById('qr-remaining');
    if (remaining) remaining.textContent = money(v.remaining);

    // The full code is what the attendant types when a scan fails, so show all
    // of it and make it one tap to copy.
    const tail = document.getElementById('qr-code-tail');
    if (tail && v.redemption_token) {
      tail.textContent = v.redemption_token;
      tail.dataset.code = v.redemption_token;
    }

    if (v.status === 'REDEEMED') {
      clearInterval(timer);
      const canvas = document.getElementById('qr-canvas');
      if (canvas && canvas.parentElement) {
        canvas.parentElement.innerHTML = `
          <div class="w-full h-full flex flex-col items-center justify-center gap-space-sm bg-white rounded-xl">
            <div class="w-20 h-20 rounded-full bg-tertiary flex items-center justify-center">
              <span class="material-symbols-outlined text-[44px] text-white" style="font-variation-settings:'FILL' 1;">check</span>
            </div>
            <span class="font-headline-md text-headline-md text-on-surface font-bold">Fully redeemed</span>
            <span class="font-body-md text-body-md text-secondary">${money(v.amount)} spent</span>
          </div>`;
      }
    }
  }

  // Shown instead of bouncing back to Home, so it's obvious *why* there's no QR.
  function emptyState(title, body) {
    const host = document.getElementById('qr-canvas');
    if (host) {
      host.innerHTML = `
        <div class="w-full h-full flex flex-col items-center justify-center gap-space-sm bg-white rounded-xl px-space-md text-center">
          <span class="material-symbols-outlined text-[44px] text-on-surface-variant">qr_code_2</span>
          <span class="font-headline-sm text-headline-sm text-on-surface font-bold">${title}</span>
          <span class="font-body-sm text-body-sm text-secondary">${body}</span>
          <a class="font-label-md text-label-md text-primary underline mt-space-xs" href="${ROUTES.home}">Back to home</a>
        </div>`;
    }
    const remaining = document.getElementById('qr-remaining');
    if (remaining) remaining.textContent = money(0);
  }

  async function load() {
    try {
      // Prefer the voucher tapped on Home, but fall back if it's stale or
      // belongs to a previously signed-in account.
      voucherId = localStorage.getItem('fuelup_active_voucher');

      let v = null;
      if (voucherId) {
        try {
          v = await api('/vouchers/' + voucherId);
        } catch {
          localStorage.removeItem('fuelup_active_voucher');
          voucherId = null;
        }
      }

      if (!v) {
        const received = await api('/vouchers/received');
        if (!received.vouchers.length) {
          emptyState('No fuel credit yet', 'Vouchers sent to your number appear here with a QR code to show the attendant.');
          return;
        }
        voucherId = received.vouchers[0].voucher_id;
        localStorage.setItem('fuelup_active_voucher', voucherId);
        v = await api('/vouchers/' + voucherId);
      }

      if (!v.redemption_token) {
        emptyState('Not your voucher', 'Only the person it was sent to can display this QR code.');
        return;
      }

      drawQR(v.redemption_token);
      render(v);

      timer = setInterval(async () => {
        try {
          render(await api('/vouchers/' + voucherId));
        } catch {
          /* keep the last good render on a blip */
        }
      }, 5000);
    } catch (err) {
      toast(err.message);
    }
  }

  async function copyCode() {
    const tail = document.getElementById('qr-code-tail');
    const code = tail && tail.dataset.code;
    if (!code) return toast('No code to copy');

    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard API needs a secure context — fall back for plain-http demos.
      const tmp = document.createElement('textarea');
      tmp.value = code;
      tmp.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand('copy');
      } catch {
        return toast('Copy not supported — long-press to select');
      } finally {
        tmp.remove();
      }
    }

    const icon = document.getElementById('copy-code-icon');
    if (icon) {
      icon.textContent = 'check';
      setTimeout(() => (icon.textContent = 'content_copy'), 1800);
    }
    toast('Code copied', 'ok');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const copyBtn = document.getElementById('copy-code-btn');
    if (copyBtn) copyBtn.addEventListener('click', copyCode);

    document.querySelectorAll('button[aria-label*="Close"], button[aria-label*="Back"], a[href="#"]').forEach((el) => {
      if (el.closest('nav')) return;
      el.addEventListener('click', (e) => {
        e.preventDefault();
        clearInterval(timer);
        location.href = ROUTES.home;
      });
    });
    load();
  });

  window.addEventListener('beforeunload', () => clearInterval(timer));
})();
