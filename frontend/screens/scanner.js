/* Attendant scanner — camera scan of fuelup://redeem/<token>, plus a manual
 * fallback (laptops often have no usable camera, and a denied permission must
 * not kill the demo). */
(function () {
  const { api, ROUTES, toast, requireAuth, Session } = window.FuelUp;
  if (!requireAuth('MERCHANT')) return;

  let scanner = null;
  let handled = false;

  // Accepts every shape a code can arrive in: the https QR we now generate,
  // the original fuelup:// scheme (older printed/screenshotted codes), and a
  // bare token pasted into the manual field.
  function parseToken(text) {
    const raw = String(text || '').trim();
    const m =
      /\/r\/([0-9a-fA-F]{8,})/.exec(raw) ||
      /^fuelup:\/\/redeem\/([0-9a-fA-F]+)$/.exec(raw) ||
      /^([0-9a-fA-F]{32})$/.exec(raw);
    return m ? m[1] : null;
  }

  function proceed(token) {
    if (handled) return;
    handled = true;
    localStorage.setItem('fuelup_scanned_token', token);
    // stop() throws synchronously if the camera never started (blocked permission,
    // no device) — that must not stop us navigating on to the charge screen.
    try {
      if (scanner) Promise.resolve(scanner.stop()).catch(() => {});
    } catch {
      /* nothing to stop */
    }
    location.href = ROUTES.charge;
  }

  async function startCamera() {
    const host = document.getElementById('reader');
    if (!host || !window.Html5Qrcode) return false;
    try {
      scanner = new window.Html5Qrcode('reader', { verbose: false });
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => {
          const token = parseToken(text);
          if (token) proceed(token);
          else toast('Not a FuelUp code');
        },
        () => {}
      );
      return true;
    } catch {
      toast('Camera unavailable — use Enter code manually');
      return false;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    // Show which merchant this device is.
    try {
      const me = await api('/merchant/me');
      localStorage.setItem('fuelup_merchant', JSON.stringify(me));
      document.querySelectorAll('span').forEach((el) => {
        if (el.textContent.trim() === 'Engen Soweto') el.textContent = me.name;
      });
    } catch (err) {
      toast(err.status === 404 ? 'This account is not a merchant' : err.message);
      if (err.status === 404) setTimeout(() => (location.href = ROUTES.home), 1500);
      return;
    }

    // Mount the live camera over the static viewfinder artwork, but only hide
    // the artwork once the camera genuinely starts — otherwise a blocked
    // permission leaves an empty black rectangle.
    const art = document.querySelector('[data-alt]');
    if (art) {
      const mount = document.createElement('div');
      mount.id = 'reader';
      mount.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:hidden;z-index:1';
      art.parentElement.insertBefore(mount, art);
    }
    startCamera().then((started) => {
      if (started && art) art.style.display = 'none';
    });

    // The manual sheet is driven with INLINE styles on purpose. This page's own
    // Tailwind animation classes left the overlay at opacity:0 while it still
    // had pointer-events:auto — an invisible layer over the whole screen that
    // swallowed every click and made the page look frozen. Inline styles beat
    // whatever the class toggles do, so the closed state is always click-through.
    const modal = document.getElementById('manual-modal');
    const card = document.getElementById('modal-card');

    function setSheet(open) {
      if (!modal || !card) return;
      modal.style.opacity = open ? '1' : '0';
      modal.style.pointerEvents = open ? 'auto' : 'none';
      card.style.transform = open ? 'translateY(0)' : 'translateY(100%)';
    }

    setSheet(false); // never leave a dead overlay over the scanner

    const trigger = document.getElementById('manual-code-trigger');
    if (trigger) {
      trigger.addEventListener('click', () => {
        setSheet(true);
        const input = document.getElementById('manual-code-input');
        if (input) setTimeout(() => input.focus(), 120);
      });
    }

    const closeBtn = document.getElementById('close-modal');
    if (closeBtn) closeBtn.addEventListener('click', () => setSheet(false));

    // Tapping the dimmed backdrop closes it too.
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) setSheet(false);
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setSheet(false);
    });

    async function confirmManual() {
      const input = document.getElementById('manual-code-input');
      const raw = (input && input.value.trim()) || '';
      if (!raw) return toast('Enter the code');

      // Accept a full token, a fuelup:// URL, or just the last 6 characters.
      const direct = parseToken(raw) || (/^[0-9a-fA-F]{32}$/.test(raw) ? raw : null);
      if (direct) return proceed(direct);

      toast('Enter the full code — short codes need the customer to show the QR');
    }

    const confirm = document.getElementById('confirm-code-btn');
    if (confirm) confirm.addEventListener('click', confirmManual);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && modal && !modal.classList.contains('opacity-0')) confirmManual();
    });

    // Header identity → sign out.
    const user = Session.user;
    if (user) {
      document.querySelectorAll('span').forEach((el) => {
        if (el.textContent.trim() === 'Attendant') el.textContent = 'Attendant · ' + user.msisdn;
      });
    }
  });
})();
