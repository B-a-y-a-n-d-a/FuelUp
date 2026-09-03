/* FuelUp — shared frontend wiring for the Stitch screens.
 *
 * These pages are static HTML served by the backend itself (see backend/src/index.js),
 * so the API is same-origin and there are no CORS games. Everything below is plain
 * DOM + fetch: no build step, no framework, nothing to compile mid-hackathon.
 */

const API = '/api/v1';

const ROUTES = {
  login: '/fuelup_login/code.html',
  home: '/fuelup_home/code.html',
  send: '/fuelup_send_fuel/code.html',
  qr: '/fuelup_my_qr/code.html',
  scanner: '/fuelup_attendant_scanner/code.html',
  charge: '/fuelup_charge_outcome_states/code.html',
};

/* ---------------- session ---------------- */

const Session = {
  get token() {
    return localStorage.getItem('fuelup_token');
  },
  get user() {
    try {
      return JSON.parse(localStorage.getItem('fuelup_user') || 'null');
    } catch {
      return null;
    }
  },
  save(token, user) {
    localStorage.setItem('fuelup_token', token);
    localStorage.setItem('fuelup_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('fuelup_token');
    localStorage.removeItem('fuelup_user');
    localStorage.removeItem('fuelup_active_voucher');
    localStorage.removeItem('fuelup_scanned_token');
  },
};

function signOut() {
  Session.clear();
  location.href = ROUTES.login;
}

// Every screen except login calls this first. `role` optionally pins the screen
// to one role so an attendant can't land on a consumer screen and vice versa.
function requireAuth(role) {
  if (!Session.token) {
    location.href = ROUTES.login;
    return false;
  }
  if (role && Session.user && Session.user.role !== role) {
    location.href = Session.user.role === 'MERCHANT' ? ROUTES.scanner : ROUTES.home;
    return false;
  }
  return true;
}

/* ---------------- api ---------------- */

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (Session.token) headers.Authorization = `Bearer ${Session.token}`;

  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw { error: 'NETWORK', message: 'Cannot reach the FuelUp API. Is the backend running?' };
  }

  if (res.status === 401) {
    Session.clear();
    location.href = ROUTES.login;
    throw { error: 'UNAUTHORIZED', message: 'Session expired.' };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, ...data, message: data.message || data.error || 'Something went wrong.' };
  return data;
}

/* ---------------- formatting ---------------- */

// JSON drops trailing zeros (149.5), so always format for display.
const money = (n) => 'R' + Number(n || 0).toFixed(2);

const timeOf = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }) : '';

/* ---------------- small UI helpers ---------------- */

function toast(message, kind = 'error') {
  document.querySelectorAll('[data-fuelup-toast]').forEach((n) => n.remove());
  const el = document.createElement('div');
  el.setAttribute('data-fuelup-toast', '');
  el.textContent = message;
  el.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:9999;
    max-width:90vw;padding:12px 18px;border-radius:12px;font:600 14px Inter,sans-serif;
    color:${kind === 'error' ? '#fff' : '#141414'};background:${kind === 'error' ? '#DC2626' : '#FFCC00'};
    box-shadow:0 8px 24px rgba(20,20,20,.24)`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// A real account menu, opened from the header avatar or kebab, instead of a
// bare confirm() dialog.
function openAccountMenu() {
  if (document.getElementById('fuelup-account-menu')) return;
  const user = Session.user;
  const role = user && user.role === 'MERCHANT' ? 'Attendant' : 'Customer';

  const wrap = document.createElement('div');
  wrap.id = 'fuelup-account-menu';
  wrap.innerHTML = `
    <div style="position:fixed;inset:0;z-index:9998;background:rgba(20,20,20,.6);backdrop-filter:blur(4px)" data-close></div>
    <div style="position:fixed;left:0;right:0;bottom:0;z-index:9999;max-width:540px;margin:0 auto;
                background:#fff;border-radius:24px 24px 0 0;padding:20px 16px calc(20px + env(safe-area-inset-bottom,0px));
                box-shadow:0 -8px 32px rgba(20,20,20,.16);font-family:Inter,sans-serif">
      <div style="width:36px;height:4px;border-radius:999px;background:#e3e1ec;margin:0 auto 16px"></div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
        <div style="width:48px;height:48px;border-radius:999px;background:#FFCC00;display:flex;align-items:center;justify-content:center">
          <span class="material-symbols-outlined" style="color:#141414">person</span>
        </div>
        <div style="min-width:0">
          <div style="font-weight:700;font-size:16px;color:#141414">${user ? user.msisdn : 'Signed in'}</div>
          <div style="font-size:12px;color:#5f5e5e;text-transform:uppercase;letter-spacing:.06em;font-weight:700">${role}</div>
        </div>
      </div>
      <button id="fuelup-signout-btn" style="width:100%;height:56px;border:0;border-radius:16px;background:#141414;color:#fff;
              font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer">
        <span class="material-symbols-outlined" style="font-size:20px">logout</span> Sign out
      </button>
      <button style="width:100%;height:48px;margin-top:8px;border:0;background:transparent;color:#5f5e5e;
              font-weight:600;font-size:14px;cursor:pointer" data-close>Cancel</button>
    </div>`;
  document.body.appendChild(wrap);

  wrap.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => wrap.remove()));
  wrap.querySelector('#fuelup-signout-btn').addEventListener('click', signOut);
}

function wireSignOut() {
  document.querySelectorAll('[data-signout]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      signOut();
    });
  });

  // Header kebab and avatar both open the account sheet.
  document.querySelectorAll('button[aria-label="Mini App Options"]').forEach((btn) => {
    btn.setAttribute('title', 'Account');
    btn.addEventListener('click', openAccountMenu);
  });
  document.querySelectorAll('header .rounded-full').forEach((el) => {
    if (el.querySelector('.material-symbols-outlined')) {
      el.style.cursor = 'pointer';
      el.setAttribute('title', 'Account');
      el.addEventListener('click', openAccountMenu);
    }
  });

  // Stitch's header close button exits the Mini App back to login.
  document.querySelectorAll('button[aria-label="Close Mini App"]').forEach((btn) => {
    btn.addEventListener('click', () => signOut());
  });
}

// Stitch's bottom nav uses data-path; point those at real pages and keep the
// active item highlighted (Activity lives on Home, so it needs hash awareness).
function wireNav() {
  const map = { home: ROUTES.home, 'my-qr': ROUTES.qr, activity: ROUTES.home + '#activity' };

  const ACTIVE = ['text-on-surface', 'font-label-md'];
  const INACTIVE = ['text-on-surface-variant'];

  function paintActive() {
    const onHome = location.pathname === ROUTES.home;
    const current = location.pathname === ROUTES.qr ? 'my-qr' : onHome && location.hash === '#activity' ? 'activity' : onHome ? 'home' : null;

    document.querySelectorAll('nav a[data-path]').forEach((a) => {
      const isActive = a.getAttribute('data-path') === current;
      a.classList.toggle('active', isActive);
      ACTIVE.forEach((c) => a.classList.toggle(c, isActive));
      INACTIVE.forEach((c) => a.classList.toggle(c, !isActive));
      if (isActive) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  document.querySelectorAll('nav a[data-path]').forEach((a) => {
    const path = a.getAttribute('data-path');
    const target = map[path];
    if (!target) return;
    a.setAttribute('href', target);

    // Already on Home? Switching between Home/Activity is just a scroll.
    a.addEventListener('click', (e) => {
      if (location.pathname !== ROUTES.home) return;
      if (path === 'activity' || path === 'home') {
        e.preventDefault();
        history.replaceState(null, '', path === 'activity' ? '#activity' : ROUTES.home);
        const anchor = document.getElementById(path === 'activity' ? 'activity' : 'my-fuel-list');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        paintActive();
      }
    });
  });

  paintActive();
  window.addEventListener('hashchange', paintActive);
}

document.addEventListener('DOMContentLoaded', () => {
  wireSignOut();
  wireNav();
});

window.FuelUp = { API, ROUTES, Session, api, money, timeOf, dateOf, toast, signOut, requireAuth };
