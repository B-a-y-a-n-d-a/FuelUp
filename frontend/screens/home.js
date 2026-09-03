/* Home — fuel balance, vouchers I hold, and what I've sent (with draw history). */
(function () {
  const { api, money, timeOf, ROUTES, toast, requireAuth } = window.FuelUp;
  if (!requireAuth()) return;

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function voucherRow(v) {
    return `
      <button class="w-full text-left bg-surface-container-lowest rounded-2xl p-space-md shadow-[0_2px_8px_rgba(20,20,20,0.04)] flex items-center justify-between gap-space-sm hover:shadow-[0_4px_12px_rgba(20,20,20,0.06)] transition-shadow" data-voucher="${esc(v.voucher_id)}">
        <div class="flex items-center gap-space-sm min-w-0">
          <div class="w-11 h-11 rounded-full bg-primary-container/30 flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[22px] text-primary" style="font-variation-settings:'FILL' 1;">water_drop</span>
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-headline-sm text-headline-sm text-on-surface font-semibold truncate leading-tight">${esc(v.sender_name || 'FuelUp')}</span>
            <span class="font-body-sm text-body-sm text-secondary truncate mt-0.5">${esc(v.message || 'Fuel credit')}</span>
          </div>
        </div>
        <div class="text-right shrink-0">
          <span class="font-headline-sm text-headline-sm text-on-surface font-extrabold tracking-tight">${money(v.remaining)}</span>
          ${v.remaining !== v.amount ? `<div class="font-body-sm text-body-sm text-secondary">of ${money(v.amount)}</div>` : ''}
        </div>
      </button>`;
  }

  function sentRow(v) {
    const events = (v.events || [])
      .map(
        (e) => `
        <div class="flex items-center gap-space-sm pl-1">
          <div class="w-3 h-3 rounded-full bg-tertiary shrink-0 ring-4 ring-surface-container-lowest"></div>
          <span class="font-body-sm text-body-sm text-on-surface truncate">${esc(e.merchant_name)}</span>
          <span class="font-body-sm text-body-sm text-secondary">${timeOf(e.redeemed_at)}</span>
          <span class="ml-auto font-label-lg text-label-lg text-on-surface font-bold">${money(e.amount)}</span>
        </div>`
      )
      .join('');

    const badge =
      v.status === 'REDEEMED'
        ? '<span class="font-label-sm text-label-sm uppercase tracking-widest bg-tertiary text-white px-2 py-1 rounded-full">Fully redeemed</span>'
        : v.status === 'ACTIVE'
        ? '<span class="font-label-sm text-label-sm uppercase tracking-widest bg-primary-container text-on-primary-fixed px-2 py-1 rounded-full">Active</span>'
        : `<span class="font-label-sm text-label-sm uppercase tracking-widest bg-secondary-container text-on-secondary-container px-2 py-1 rounded-full">${esc(v.status)}</span>`;

    return `
      <div class="bg-surface-container-lowest rounded-2xl p-space-md shadow-[0_2px_8px_rgba(20,20,20,0.04)] flex flex-col">
        <div class="flex items-center justify-between gap-space-sm">
          <div class="flex items-center gap-space-sm min-w-0">
            <div class="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[22px]">contact_phone</span>
            </div>
            <div class="flex flex-col min-w-0">
              <span class="font-headline-sm text-headline-sm text-on-surface font-semibold truncate leading-tight">${esc(v.holder_msisdn)}</span>
              <div class="mt-1">${badge}</div>
            </div>
          </div>
          <span class="font-headline-sm text-headline-sm text-on-surface font-extrabold tracking-tight shrink-0">${money(v.amount)}</span>
        </div>
        ${events ? `<div class="mt-space-md pt-space-md border-t border-outline-variant/30 flex flex-col gap-space-sm">${events}</div>` : ''}
      </div>`;
  }

  const emptyState = (text) =>
    `<div class="bg-surface-container-lowest rounded-2xl p-space-lg text-center font-body-md text-body-md text-secondary">${text}</div>`;

  async function load() {
    const balanceEl = document.getElementById('fuel-balance');
    const countEl = document.getElementById('voucher-count');
    const fuelList = document.getElementById('my-fuel-list');
    const sentList = document.getElementById('sent-list');

    try {
      const received = await api('/vouchers/received');
      if (balanceEl) balanceEl.textContent = money(received.total_active);
      if (countEl) countEl.textContent = `${received.vouchers.length} voucher${received.vouchers.length === 1 ? '' : 's'}`;
      if (fuelList) {
        fuelList.innerHTML = received.vouchers.length
          ? received.vouchers.map(voucherRow).join('')
          : emptyState('No fuel credit yet.');
        fuelList.querySelectorAll('[data-voucher]').forEach((el) => {
          el.addEventListener('click', () => {
            localStorage.setItem('fuelup_active_voucher', el.getAttribute('data-voucher'));
            location.href = ROUTES.qr;
          });
        });
      }
    } catch (err) {
      toast(err.message);
      if (fuelList) fuelList.innerHTML = emptyState(err.message);
    }

    try {
      const sent = await api('/vouchers/sent');
      if (sentList) {
        sentList.innerHTML = sent.vouchers.length
          ? sent.vouchers.map(sentRow).join('')
          : emptyState("You haven't sent any fuel credit yet.");
      }
    } catch (err) {
      if (sentList) sentList.innerHTML = emptyState(err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const send = document.getElementById('action-send');
    if (send) send.addEventListener('click', () => (location.href = ROUTES.send));

    const qr = document.getElementById('action-qr');
    if (qr) qr.addEventListener('click', () => (location.href = ROUTES.qr));

    load();
  });
})();
