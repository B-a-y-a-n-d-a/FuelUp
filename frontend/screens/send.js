/* Send fuel — form, then MoMo PIN wait. The backend reconciles with MoMo only
 * when the voucher is fetched (no webhooks), so the polling loop below is what
 * actually moves the voucher from PENDING_PAYMENT to ACTIVE. */
(function () {
  const { api, money, ROUTES, toast, requireAuth } = window.FuelUp;
  if (!requireAuth()) return;

  let pollTimer = null;

  // The typed field is the source of truth — chips just fill it in.
  const amountInput = () => document.getElementById('amount-input');

  function amountCentsValue() {
    const raw = (amountInput() || {}).value || '';
    const value = Number(String(raw).replace(/[^0-9.]/g, ''));
    return isFinite(value) && value > 0 ? Math.round(value * 100) : 0;
  }

  const setAmount = (cents) => {
    const el = amountInput();
    if (el) el.value = (cents / 100).toFixed(2);
  };

  function showWaiting() {
    const draft = document.getElementById('state-draft');
    const waiting = document.getElementById('state-waiting');
    if (draft) draft.classList.add('hidden');
    if (waiting) waiting.classList.remove('hidden');
  }

  function showDraft() {
    const draft = document.getElementById('state-draft');
    const waiting = document.getElementById('state-waiting');
    if (waiting) waiting.classList.add('hidden');
    if (draft) draft.classList.remove('hidden');
  }

  // Replaces the waiting panel's contents with a terminal result.
  function showResult({ ok, title, body, primary, onPrimary }) {
    const waiting = document.getElementById('state-waiting');
    if (!waiting) return;
    waiting.innerHTML = `
      <div class="flex flex-col items-center justify-center text-center px-margin-screen py-space-3xl gap-space-md">
        <div class="w-20 h-20 rounded-full flex items-center justify-center ${ok ? 'bg-tertiary' : 'bg-error'}">
          <span class="material-symbols-outlined text-[40px] text-white" style="font-variation-settings:'FILL' 1;">${ok ? 'check' : 'priority_high'}</span>
        </div>
        <h2 class="font-headline-lg text-headline-lg text-on-surface font-bold">${title}</h2>
        <p class="font-body-md text-body-md text-secondary max-w-[280px]">${body}</p>
        <button class="w-full h-14 bg-primary-container text-on-primary-fixed font-label-lg font-bold rounded-2xl mt-space-md" id="result-primary">${primary}</button>
        <a class="font-label-md text-label-md text-secondary underline" href="${ROUTES.home}">Back to home</a>
      </div>`;
    waiting.classList.remove('hidden');
    document.getElementById('result-primary').addEventListener('click', onPrimary);
  }

  // MoMo PIN prompts stay on the handset for minutes, not seconds — give the
  // payer a realistic 5-minute window before we call it a timeout.
  const LIMIT = 5 * 60 * 1000;

  function pollVoucher(voucherId) {
    const started = Date.now();

    const tick = async () => {
      let v;
      try {
        v = await api('/vouchers/' + voucherId);
      } catch {
        // transient — keep polling until the window closes
      }

      const countdown = document.querySelector('[data-countdown]');
      if (countdown) {
        const left = Math.max(0, Math.round((LIMIT - (Date.now() - started)) / 1000));
        countdown.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      }

      if (v && v.status === 'ACTIVE') {
        clearInterval(pollTimer);
        showResult({
          ok: true,
          title: 'Fuel credit sent',
          body: `${money(v.amount)} is now locked to fuel for ${v.holder_msisdn}.`,
          primary: 'Send another',
          onPrimary: () => location.reload(),
        });
        return;
      }
      if (v && v.status === 'FAILED') {
        clearInterval(pollTimer);
        showResult({
          ok: false,
          title: 'Payment not completed',
          body: "The PIN request wasn't approved, so no money left your wallet.",
          primary: 'Try again',
          onPrimary: () => location.reload(),
        });
        return;
      }
      if (Date.now() - started > LIMIT) {
        clearInterval(pollTimer);
        showResult({
          ok: false,
          title: 'Still waiting',
          body: 'We have not seen an approval yet. Check your phone, then refresh.',
          primary: 'Check again',
          onPrimary: () => {
            showWaiting();
            pollVoucher(voucherId);
          },
        });
      }
    };

    tick();
    pollTimer = setInterval(tick, 2000);
  }

  async function submit() {
    const recipient = (document.getElementById('recipient-input') || {}).value || '';
    const message = (document.getElementById('message-input') || {}).value || '';

    const amountCents = amountCentsValue();
    if (!recipient.replace(/\D/g, '')) return toast("Enter the recipient's number");
    if (amountCents <= 0) return toast('Enter an amount, e.g. 0.15');
    if (message && !/^[ 0-9a-zA-Z\-_]+$/.test(message)) {
      return toast('Message: letters, numbers, spaces, - and _ only');
    }

    const btn = document.getElementById('send-btn');
    if (btn) btn.disabled = true;

    try {
      const res = await api('/vouchers', {
        method: 'POST',
        body: { holder_msisdn: recipient, amount: amountCents / 100, message: message || undefined },
      });
      showWaiting();

      // Reflect the voucher actually being bought, not Stitch's mock values.
      const target = document.querySelector('[data-waiting-amount]');
      if (target) target.textContent = money(amountCents / 100);
      const who = document.getElementById('waiting-msisdn');
      if (who) who.textContent = recipient;
      const sub = document.getElementById('waiting-subtitle');
      if (sub) sub.textContent = message ? message : 'Locked to fuel';

      pollVoucher(res.voucher_id);
    } catch (err) {
      toast(err.message);
      if (btn) btn.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    showDraft();
    if (amountInput()) amountInput().value = ''; // let the 0.00 placeholder show

    document.querySelectorAll('[data-amount]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('[data-amount]').forEach((c) => {
          c.classList.remove('bg-primary-container', 'text-on-primary-fixed', 'shadow-sm');
          c.classList.add('bg-surface-container', 'text-on-surface');
        });
        chip.classList.remove('bg-surface-container', 'text-on-surface');
        chip.classList.add('bg-primary-container', 'text-on-primary-fixed', 'shadow-sm');
        setAmount(Number(chip.getAttribute('data-amount')) * 100);
      });
    });

    // Typing directly clears any selected chip; decimals like 0.15 are the point.
    const input = amountInput();
    if (input) {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
        input.style.width = Math.max(5, input.value.length + 1) + 'ch';
        document.querySelectorAll('[data-amount]').forEach((c) => {
          c.classList.remove('bg-primary-container', 'text-on-primary-fixed', 'shadow-sm');
          c.classList.add('bg-surface-container', 'text-on-surface');
        });
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submit();
      });
    }

    const btn = document.getElementById('send-btn');
    if (btn) btn.addEventListener('click', submit);

    document.querySelectorAll('button[aria-label="Dismiss sheet"], button[aria-label="Cancel authorization"]').forEach((b) =>
      b.addEventListener('click', () => {
        clearInterval(pollTimer);
        location.href = ROUTES.home;
      })
    );
  });
})();
