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

  // The page ships mock-up decoration meant to sit over a *static* forecourt
  // photo: a full-bleed gradient with backdrop-blur, and a blurred panel behind
  // the reticle. Over a live camera those blur the actual view and make the
  // code hard to line up, so they come off once the camera is running.
  function styleVideo() {
    if (document.getElementById('fuelup-scanner-css')) return;
    const css = document.createElement('style');
    css.id = 'fuelup-scanner-css';
    css.textContent = `
      #reader { background:#000; }
      #reader video { width:100% !important; height:100% !important; object-fit:cover !important; display:block; }
      #reader img, #reader__dashboard, #reader__header_message { display:none !important; }
      #reader__scan_region { background:transparent !important; }
    `;
    document.head.appendChild(css);
  }

  function clearViewfinderDecoration() {
    document.querySelectorAll('[class*="backdrop-blur"]').forEach((el) => {
      if (el.closest('#manual-modal') || el.closest('header')) return; // keep chrome
      el.className = el.className.replace(/backdrop-blur-\S*/g, '');
      if (/bg-gradient-to-b/.test(el.className)) el.style.display = 'none';
    });
    // The dim panel behind the reticle.
    document.querySelectorAll('.-inset-6').forEach((el) => (el.style.display = 'none'));
    // Nothing decorative should intercept a tap.
    document.querySelectorAll('#reader ~ div, #reader + div').forEach((el) => {
      el.style.pointerEvents = 'none';
    });
  }

  async function startCamera() {
    const host = document.getElementById('reader');
    if (!host || !window.Html5Qrcode) return false;
    styleVideo();
    try {
      scanner = new window.Html5Qrcode('reader', {
        verbose: false,
        // Uses the browser's native BarcodeDetector where available (Android
        // Chrome), which is what makes this feel like the stock camera app
        // rather than a slow JS decode loop.
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      });
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 15,
          // No qrbox: scan the WHOLE frame. A fixed 240px box meant the code
          // only read when perfectly centred, which is the main reason this
          // felt broken.
          aspectRatio: 1.777,
        },
        (text) => {
          const token = parseToken(text);
          if (token) proceed(token);
          else toast('Not a FuelUp code');
        },
        () => {}
      );
      clearViewfinderDecoration();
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
