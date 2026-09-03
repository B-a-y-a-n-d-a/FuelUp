/* Login — one screen for every role. The backend decides the role. */
(function () {
  const { api, Session, ROUTES, toast } = window.FuelUp;

  // Already signed in? Skip straight to the right home.
  if (Session.token && Session.user) {
    location.replace(Session.user.role === 'MERCHANT' ? ROUTES.scanner : ROUTES.home);
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Nobody is signed in yet, so hide everything that implies a session:
    // the account avatar, the options kebab, the "HOME" crumb and the bottom nav.
    document.querySelectorAll('nav').forEach((n) => (n.style.display = 'none'));
    document.querySelectorAll('header button[aria-label="Mini App Options"]').forEach((b) => (b.style.display = 'none'));
    document.querySelectorAll('header .rounded-full').forEach((el) => {
      if (el.querySelector('.material-symbols-outlined')) el.style.display = 'none';
    });
    document.querySelectorAll('header span').forEach((el) => {
      if (el.textContent.trim().toUpperCase() === 'HOME') {
        el.style.display = 'none';
        const divider = el.previousElementSibling;
        if (divider && !divider.textContent.trim()) divider.style.display = 'none';
      }
    });
    // Body reserves space for the fixed bottom nav that no longer exists.
    document.body.style.paddingBottom = '0';
    document.querySelectorAll('main').forEach((m) => m.classList.remove('pb-24'));

    const input = document.getElementById('momo-input');
    const btn = document.getElementById('continue-btn');
    if (!input || !btn) return;

    input.value = '';
    input.placeholder = '082 123 4567';

    async function submit() {
      const msisdn = input.value.trim();
      if (!msisdn.replace(/\D/g, '')) {
        toast('Enter your MoMo number');
        input.focus();
        return;
      }

      const original = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="font-headline-sm">Signing in…</span>';

      try {
        // Any format works — the backend normalises it.
        const data = await api('/auth/login', { method: 'POST', body: { msisdn } });
        Session.save(data.token, data.user);
        location.href = data.user.role === 'MERCHANT' ? ROUTES.scanner : ROUTES.home;
      } catch (err) {
        toast(err.message);
        btn.disabled = false;
        btn.innerHTML = original;
      }
    }

    btn.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
  });
})();
