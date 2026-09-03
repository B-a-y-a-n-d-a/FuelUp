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

  // One chronological feed of everything that happened to this account: credit
  // sent, credit received, and every draw at a pump — built from real data on
  // both endpoints rather than a separate "sent only" list that reads as empty
  // for anyone who has only ever received.
  // The WHEN line. "Today, 09:21" reads better than a bare date for the demo,
  // and the sender's whole point is knowing exactly when it happened.
  function whenOf(at) {
    if (!at) return '';
    const d = new Date(at);
    const today = new Date();
    const yesterday = new Date(today.getTime() - 86400000);
    if (d.toDateString() === today.toDateString()) return `Today, ${timeOf(at)}`;
    if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${timeOf(at)}`;
    return `${dateOf(at)}, ${timeOf(at)}`;
  }

  // Each row answers three things, in this order:
  //   WHERE  the headline  (the station, or who it went to / came from)
  //   WHEN   the line under it (full day and time — this is the sender's proof)
  //   HOW    the right-hand block (amount drawn, and what it left on the voucher)
  function activityRow(item) {
    const tone =
      item.kind === 'spent'
        ? { bg: 'bg-tertiary', icon: 'local_gas_station', sign: '-' }
        : item.kind === 'received'
        ? { bg: 'bg-primary-container', icon: 'south_west', sign: '+' }
        : { bg: 'bg-secondary-container', icon: 'north_east', sign: '' };

    return `
      <div class="bg-surface-container-lowest rounded-2xl p-space-md shadow-[0_2px_8px_rgba(20,20,20,0.04)] flex items-center justify-between gap-space-sm">
        <div class="flex items-center gap-space-sm min-w-0">
          <div class="w-11 h-11 rounded-full ${tone.bg} flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[20px] text-on-surface">${tone.icon}</span>
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-headline-sm text-headline-sm text-on-surface font-semibold truncate leading-tight">${esc(item.where)}</span>
            <span class="font-body-sm text-body-sm text-secondary truncate mt-0.5">${esc(whenOf(item.at))}</span>
          </div>
        </div>
        <div class="text-right shrink-0">
          <span class="font-headline-sm text-headline-sm text-on-surface font-extrabold tracking-tight">${tone.sign}${money(item.amount)}</span>
          ${item.how ? `<div class="font-body-sm text-body-sm text-secondary">${esc(item.how)}</div>` : ''}
        </div>
      </div>`;
  }

  function buildActivity(sent, received) {
    const items = [];

    (sent.vouchers || []).forEach((v) => {
      items.push({
        kind: 'sent',
        where: `Sent to ${v.holder_msisdn}`,
        amount: v.amount,
        how: v.status === 'REDEEMED' ? 'fully spent' : `${money(v.remaining)} left`,
        at: v.created_at,
      });
      (v.events || []).forEach((e) => {
        items.push({
          kind: 'spent',
          where: e.merchant_name, // the WHERE the sender actually cares about
          amount: e.amount,
          how: `of ${money(v.amount)}`,
          at: e.redeemed_at,
        });
      });
    });

    (received.vouchers || []).forEach((v) => {
      items.push({
        kind: 'received',
        where: `From ${v.sender_name || 'FuelUp'}`,
        amount: v.amount,
        // The right column stays about money; the message shows on the
        // voucher card above, where it belongs.
        how: v.remaining !== v.amount ? `${money(v.remaining)} left` : '',
        at: v.created_at,
      });
      (v.events || []).forEach((e) => {
        items.push({
          kind: 'spent',
          where: e.merchant_name,
          amount: e.amount,
          how: `of ${money(v.amount)}`,
          at: e.redeemed_at,
        });
      });
    });

    return items.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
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
    let receivedData = { vouchers: [] };

    try {
      const received = await api('/vouchers/received');
      receivedData = received;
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
      const feed = buildActivity(sent, receivedData);
      if (sentList) {
        sentList.innerHTML = feed.length
          ? feed.map(activityRow).join('')
          : emptyState('Nothing yet. Send or receive fuel credit and it shows up here.');
      }
      const countLabel = document.getElementById('activity-count');
      if (countLabel) countLabel.textContent = `${feed.length} event${feed.length === 1 ? '' : 's'}`;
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
