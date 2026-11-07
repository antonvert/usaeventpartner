
  // Send a clean page address; campaign labels are separate from contact/form query strings.
  function analyticsContext() {
    const context = {
      page_location: location.origin + location.pathname,
      page_referrer: '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    };
    try { const ref = new URL(document.referrer); context.page_referrer = ref.origin + ref.pathname; } catch (_) {}
    const query = new URLSearchParams(location.search);
    for (const [utm, field] of Object.entries({utm_source:'campaign_source', utm_medium:'campaign_medium', utm_campaign:'campaign_name', utm_content:'campaign_content', utm_term:'campaign_term'})) {
      const value = query.get(utm);
      if (value && /^[a-zA-Z0-9_. -]{1,100}$/.test(value) && !/\d{7}/.test(value)) context[field] = value;
    }
    if (query.get('codex_test') === 'seo_20261107') { context.debug_mode = true; context.test_run = 'seo_20261107'; }
    return context;
  }
  function analyticsPage() {
    return {site: location.hostname.replace(/^www\./, ''), language: document.documentElement.lang || 'en', page_path: location.pathname};
  }
const dataLayer = (window.dataLayer = window.dataLayer || []);
const measurementId = document.querySelector('meta[name="ga4-measurement-id"]')?.content?.trim() || "";
const productionHost = ["usaeventpartner.com", "www.usaeventpartner.com"].includes(window.location.hostname);
const consentKey = "usa_event_partner_analytics_consent_v1";
let analyticsEnabled = false;
  let analyticsLoaded = false;

window.gtag = window.gtag || function gtag(){ dataLayer.push(arguments); };

const readConsent = () => {
  try { return window.localStorage.getItem(consentKey); } catch { return null; }
};

const writeConsent = (value) => {
  try { window.localStorage.setItem(consentKey, value); } catch { /* Analytics remains optional. */ }
};

const enableAnalytics = () => {
  if (!productionHost || !measurementId || analyticsEnabled) return;
  analyticsEnabled = true;
    window["ga-disable-" + measurementId] = false;
    window.gtag("consent", "update", { analytics_storage: "granted" });
    if (analyticsLoaded) return;
    analyticsLoaded = true;
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });
  window.gtag("consent", "update", { analytics_storage: "granted" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { ...analyticsContext(), anonymize_ip: true });
};

const mountConsent = (settings = false) => {
    if (document.querySelector(".analytics-consent")) return;
  if (!productionHost || !measurementId) return;
  const stored = readConsent();
  if (stored === "granted") { enableAnalytics(); if (!settings) return; }
  if (stored === "denied" && !settings) return;
  const banner = document.createElement("aside");
  banner.className = "analytics-consent";
  banner.setAttribute("aria-label", "Analytics preferences");
  banner.innerHTML = '<div><strong>Optional analytics</strong><p>Anonymous usage data helps us improve the site. It is never combined with form details.</p></div><div class="analytics-consent__actions"><button type="button" data-analytics-consent="denied">No thanks</button><button type="button" data-analytics-consent="granted">Allow analytics</button></div>';
  banner.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-analytics-consent]")?.dataset.analyticsConsent;
    if (!choice) return;
    writeConsent(choice);
    if (choice === "granted") enableAnalytics();
      else {
        analyticsEnabled = false;
        window["ga-disable-" + measurementId] = true;
        window.gtag("consent", "update", { analytics_storage: "denied" });
        for (const part of document.cookie.split(';')) {
          const name = part.split('=')[0].trim();
          if (!/^_ga(?:_|$)/.test(name)) continue;
          for (const domain of ['', location.hostname, '.' + location.hostname]) document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
        }
      }
    banner.remove();
  });
  document.body.append(banner);
};

const track = (event, params = {}) => {
  const safe = { ...params };
  if (analyticsEnabled) window.gtag("event", event, { ...analyticsPage(), ...safe });
  else if (!productionHost) dataLayer.push({ event, ...safe });
};

const normalizedEventName = (name) => ({
  telegram_click: "click_messenger",
  email_click: "click_email",
  phone_click: "click_phone",
  booking_click: "click_booking"
}[name] || name);

mountConsent();
  if (productionHost) {
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = document.documentElement.lang === 'ru' ? 'Настройки аналитики' : document.documentElement.lang === 'ka' ? 'ანალიტიკის პარამეტრები' : 'Analytics preferences';
    settings.addEventListener('click', () => mountConsent(true));
    (document.querySelector('footer') || document.body).appendChild(settings);
  }

const menuToggle = document.querySelector("[data-menu-toggle]");
const menu = document.querySelector("[data-menu]");
if (menuToggle && menu) {
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!open));
    menu.classList.toggle("is-open", !open);
    document.body.classList.toggle("menu-open", !open);
  });
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
    }
  });
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-event]");
  if (!target) return;
  const eventName = normalizedEventName(target.dataset.event);
  track(eventName, {
    label: target.dataset.eventLabel || target.textContent.trim().slice(0, 80),
    messenger: eventName === "click_messenger" ? "telegram" : ""
  });
});

const observed = new Set();
const observer = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const eventName = entry.target.dataset.observeEvent;
    if (eventName && !observed.has(eventName)) {
      observed.add(eventName);
      track(eventName);
    }
    observer.unobserve(entry.target);
  });
}, { threshold: 0.22 }) : null;

document.querySelectorAll("[data-observe-event]").forEach((element) => observer?.observe(element));

document.querySelectorAll("[data-lead-form]").forEach((form) => {
  const startedAt = form.querySelector("[data-started-at]");
  const startFormSession = () => {
    if (!startedAt) return;
    const value = String(Date.now());
    startedAt.value = value;
    startedAt.setAttribute("value", value);
  };
  startFormSession();
  window.addEventListener("pageshow", startFormSession);
  let formStarted = false;
  let submitting = false;
  form.addEventListener("focusin", () => {
    if (!startedAt?.value) startFormSession();
    if (!formStarted) {
      formStarted = true;
      track("form_start", { page: form.querySelector('[name="page"]')?.value || "unknown" });
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    const submit = form.querySelector("[data-submit-button]");
    const status = form.querySelector("[data-form-status]");
    status.textContent = "";
    status.className = "form-status";

    if (!form.reportValidity()) return;
    submitting = true;
    submit.disabled = true;
    submit.textContent = "Sending…";

    try {
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) throw new Error(body.message || body.code || "delivery_failed");
      const page = payload.page || "unknown";
      track("form_submit", { page });
      track("generate_lead", { page, lead_source: "contact_form" });
      status.textContent = "Thanks — your brief is on its way. We’ll come back with the next practical step.";
      status.classList.add("is-success");
      form.reset();
      startFormSession();
    } catch (error) {
      status.textContent = "We couldn’t send the brief. Please email order@swaggy.agency directly.";
      status.classList.add("is-error");
    } finally {
      submitting = false;
      submit.disabled = false;
      submit.innerHTML = 'Send Your Brief <span aria-hidden="true">↗</span>';
    }
  });
});
