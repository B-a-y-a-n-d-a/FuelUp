/* Login — one screen for every role. The backend decides the role. */
(function () {
  const { api, Session, ROUTES, toast } = window.FuelUp;

  // Already signed in? Skip straight to the right home.
  if (Session.token && Session.user) {
    location.replace(Session.user.role === 'MERCHANT' ? ROUTES.scanner : ROUTES.home);
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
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
