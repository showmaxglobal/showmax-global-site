/* Shared sub-page behaviour: scroll reveals driven by live geometry so lazy
   images, resizes and anchor jumps can never leave a section invisible. */
(function () {
  'use strict';
  var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!els.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var pending = els, queued = false;
  var sweep = function () {
    queued = false;
    var line = window.innerHeight * 0.92;
    for (var i = pending.length - 1; i >= 0; i--) {
      if (pending[i].getBoundingClientRect().top < line) {
        pending[i].classList.add('in');
        pending.splice(i, 1);
      }
    }
  };
  var request = function () {
    if (queued || !pending.length) return;
    queued = true;
    requestAnimationFrame(sweep);
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  window.addEventListener('load', request);
  sweep();
})();

/* ---------- Meta Pixel: Lead events on contact CTAs ---------- */
/* Fires a standard `Lead` event when a visitor clicks a WhatsApp / phone /
   email link on any sub-page. Safely no-ops if the pixel isn't present. */
(function leadTracking() {
  'use strict';
  /* Google Ads conversions (account 706-430-4701). Same three actions as our
     client setups: WhatsApp Click, Phone Tap, Website Form Submit. Each is set
     to Count = One in Google Ads, so a repeat tap after the same ad click never
     double-counts. gtag respects the visitor's cookie choice (consent mode). */
  var AW = 'AW-18403518784';
  var ADS = {
    'WhatsApp': AW + '/JTBDCP29v8odEMDSvcdE',
    'Phone call': AW + '/VLrCCIC-v8odEMDSvcdE',
    'Contact form': AW + '/VNc0CPq9v8odEMDSvcdE'
  };
  /* GA4 key events. Sent only to the GA4 property (send_to), so the Google Ads
     conversions below are unaffected. No personal details are included. */
  var GA4 = 'G-W0RM0134RV';
  var GA4_EVENTS = {
    'WhatsApp': 'whatsapp_click',
    'Contact form': 'generate_lead'
  };
  var lastAt = {};
  /* user: optional { email, phone_number } for enhanced conversions (form only). */
  function lead(channel, user) {
    var now = Date.now();
    if (lastAt[channel] && now - lastAt[channel] < 1000) return; // de-dupe rapid repeats
    lastAt[channel] = now;
    try {
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', { content_name: channel, content_category: 'contact' });
      }
    } catch (e) { /* never break the page */ }
    try {
      if (typeof window.gtag === 'function' && GA4_EVENTS[channel]) {
        window.gtag('event', GA4_EVENTS[channel], { send_to: GA4, method: channel });
      }
    } catch (e) { /* never break the page */ }
    try {
      if (typeof window.gtag === 'function' && ADS[channel]) {
        if (user && (user.email || user.phone_number)) {
          var ud = {};
          if (user.email) ud.email = String(user.email).trim().toLowerCase();
          if (user.phone_number) ud.phone_number = user.phone_number;
          window.gtag('set', 'user_data', ud);
        }
        window.gtag('event', 'conversion', { send_to: ADS[channel] });
      }
    } catch (e) { /* never break the page */ }
  }
  /* E.164 for enhanced conversions: only when the visitor typed an international number. */
  lead.e164 = function (raw) {
    var s = String(raw || '').trim().replace(/^00/, '+');
    var d = s.replace(/[^\d]/g, '');
    return s.charAt(0) === '+' && d.length >= 8 && d.length <= 15 ? '+' + d : '';
  };
  window.smxLead = lead;
  document.addEventListener('click', function (e) {
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/wa\.me|api\.whatsapp\.com/i.test(href)) lead('WhatsApp');
    else if (/^tel:/i.test(href)) lead('Phone call');
    else if (/^mailto:/i.test(href)) lead('Email');
  }, true);
})();
