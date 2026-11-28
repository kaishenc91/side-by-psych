(() => {
  const script = document.currentScript;
  const measurementId = script?.dataset.measurementId || "";
  const consentKey = "sbp_measurement_consent_v2";
  const exclusionKey = "sbp_measurement_exclude_v1";
  const sourceKey = "sbp_broad_source_v1";
  const adsId = "AW-18433837593";
  const conversionDestination = adsId + "/En91CPGlxvIcEJmU-NVE";
  const isMandarin = document.documentElement.lang.toLowerCase().startsWith("zh");
  const readStorage = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const getConsent = () => readStorage(consentKey);
  const saveConsent = (value) => {
    try { localStorage.setItem(consentKey, value); } catch { /* Remain opted out. */ }
  };
  const params = new URLSearchParams(window.location.search);
  // Handle this browser-only staff switch before measurement can load.
  try {
    if (params.get("sbp_internal") === "1") localStorage.setItem(exclusionKey, "1");
    if (params.get("sbp_internal") === "0") localStorage.removeItem(exclusionKey);
  } catch { /* Preview hosts are still excluded below. */ }
  const isProduction = window.location.protocol === "https:" &&
    ["sidebypsych.com", "www.sidebypsych.com"].includes(window.location.hostname);
  const excluded = !isProduction || readStorage(exclusionKey) === "1";
  // Only public information pages can load measurement, never clinical tools.
  const pages = {
    "/": "Home",
    "/index.html": "Home",
    "/mandarin.html": "Home - Mandarin",
    "/psychotherapy-ampang.html": "Psychotherapy in Ampang",
    "/emotion-focused-therapy-malaysia.html": "Our approach",
    "/privacy.html": "Privacy"
  };
  const pagePath = window.location.pathname;
  if (!/^G-[A-Z0-9]+$/.test(measurementId) || !Object.hasOwn(pages, pagePath)) return;

  const labels = isMandarin
    ? {
        title: "网站统计，由您选择",
        body: "可选择统计浏览及联系按钮点击，或同时衡量广告成效。不传送表格答案或临床资料。",
        all: "统计与广告成效",
        allow: "仅网站统计",
        decline: "不允许",
        privacy: "隐私说明",
        preferences: "隐私设定"
      }
    : {
        title: "Your privacy choices",
        body: "Optional statistics count visits and contact-button taps, with a separate choice for ad measurement. No form answers or clinical details.",
        all: "Analytics + ads",
        allow: "Analytics only",
        decline: "No thanks",
        privacy: "Privacy notice",
        preferences: "Privacy choices"
      };

  const clearSource = () => {
    try { sessionStorage.removeItem(sourceKey); } catch { /* Storage unavailable. */ }
  };
  const deleteAnalyticsCookies = () => {
    document.cookie.split(";").forEach((cookie) => {
      const name = cookie.split("=")[0].trim();
      if (name === "_ga" || name.startsWith("_ga_") || name.startsWith("_gcl_")) {
        for (const domain of ["", "; domain=.sidebypsych.com", "; domain=" + window.location.hostname]) {
          document.cookie = name + "=; Max-Age=0; path=/; SameSite=Lax" + domain;
        }
      }
    });
  };

  // Only fixed, broad labels may leave the page. Never forward raw campaign names,
  // search terms, query strings, full referrers or contact-link destinations.
  const sources = {
    google_paid: { source: "google", medium: "cpc", campaign: "google_search" },
    google_organic: { source: "google", medium: "organic", campaign: "organic_search" },
    google_profile: { source: "google", medium: "organic", campaign: "business_profile" },
    bing_organic: { source: "bing", medium: "organic", campaign: "organic_search" },
    instagram: { source: "instagram", medium: "social", campaign: "social" },
    facebook: { source: "facebook", medium: "social", campaign: "social" },
    whatsapp: { source: "whatsapp", medium: "referral", campaign: "shared_link" },
    email: { source: "email", medium: "email", campaign: "shared_link" },
    other: { source: "other_referral", medium: "referral", campaign: "referral" }
  };
  const broadSource = () => {
    let key = "";
    const source = (params.get("utm_source") || "").toLowerCase();
    const medium = (params.get("utm_medium") || "").toLowerCase();
    const campaign = (params.get("utm_campaign") || "").toLowerCase();
    const paid = ["cpc", "ppc", "paidsearch", "paid_search"].includes(medium);
    if (["gclid", "gbraid", "wbraid"].some((name) => params.has(name))) key = "google_paid";
    else if (source === "google" && paid) key = "google_paid";
    else if (["google", "google_business_profile", "gbp"].includes(source)) {
      key = ["google_business_profile", "gbp"].includes(source) ||
        ["business_profile", "google_business_profile", "gbp"].includes(campaign)
        ? "google_profile" : "google_organic";
    } else if (["instagram", "ig"].includes(source)) key = "instagram";
    else if (["facebook", "fb", "meta"].includes(source)) key = "facebook";
    else if (source === "whatsapp") key = "whatsapp";
    else if (source === "email") key = "email";
    else if (source === "bing" && !paid) key = "bing_organic";

    let internal = false;
    if (!key && document.referrer) {
      try {
        const host = new URL(document.referrer).hostname.toLowerCase();
        internal = ["sidebypsych.com", "www.sidebypsych.com", window.location.hostname].includes(host);
        if (/(^|\.)google\.(com|com\.my|com\.sg|com\.au|co\.uk|com\.hk|com\.tw|co\.in)$/.test(host)) key = "google_organic";
        else if (/(^|\.)bing\.com$/.test(host)) key = "bing_organic";
        else if (/(^|\.)instagram\.com$/.test(host)) key = "instagram";
        else if (/(^|\.)facebook\.com$/.test(host) || host === "fb.com") key = "facebook";
        else if (/(^|\.)whatsapp\.com$/.test(host)) key = "whatsapp";
        else if (!internal) key = "other";
      } catch { /* Invalid referrers are ignored. */ }
    }
    // Store just an allowlisted category for up to 30 minutes, after consent.
    if (key) {
      try { sessionStorage.setItem(sourceKey, JSON.stringify({ key, time: Date.now() })); } catch { /* Optional. */ }
      return sources[key];
    }
    if (internal || !document.referrer) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(sourceKey) || "null");
        if (saved && Object.hasOwn(sources, saved.key) && Number.isFinite(saved.time) &&
            Date.now() >= saved.time && Date.now() - saved.time < 1800000) return sources[saved.key];
      } catch { /* Optional. */ }
    }
    return null;
  };

  const loadAnalytics = () => {
    if (excluded || window.sbpAnalyticsLoaded || !["analytics", "all"].includes(getConsent())) return;
    window.sbpAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    const adsAllowed = getConsent() === "all";
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: adsAllowed ? "granted" : "denied",
      ad_user_data: adsAllowed ? "granted" : "denied",
      ad_personalization: "denied"
    });
    window.gtag("set", "ads_data_redaction", true);
    window.gtag("set", "allow_ad_personalization_signals", false);
    window.gtag("set", "allow_google_signals", false);
    window.gtag("set", "page_location", "https://sidebypsych.com" + (pagePath === "/index.html" ? "/" : pagePath));
    window.gtag("set", "page_referrer", "");
    window.gtag("set", "page_title", "Side by Psych | " + pages[pagePath]);
    window.gtag("set", "campaign_id", "");
    window.gtag("set", "campaign_content", "");
    window.gtag("set", "campaign_term", "");
    window.gtag("js", new Date());
    const attribution = broadSource();
    window.gtag("set", "campaign_source", attribution?.source || "");
    window.gtag("set", "campaign_medium", attribution?.medium || "");
    window.gtag("set", "campaign_name", attribution?.campaign || "");
    window.gtag("config", measurementId, {
      send_page_view: false,
      allow_ad_personalization_signals: false,
      allow_google_signals: false,
      cookie_flags: "SameSite=Lax;Secure",
      campaign_source: attribution?.source || "",
      campaign_medium: attribution?.medium || "",
      campaign_name: attribution?.campaign || ""
    });
    // One deliberate page view; enhanced measurement remains disabled in GA4.
    window.gtag("event", "page_view", {
      send_to: measurementId,
      page_language: isMandarin ? "zh-Hans-MY" : "en-MY"
    });
    if (adsAllowed) {
      window.gtag("config", adsId, {
        allow_ad_personalization_signals: false,
        allow_enhanced_conversions: false,
        send_page_view: false
      });
    }
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(tag);
  };

  const recordEvent = (name, parameters = {}) => {
    if (excluded || !["analytics", "all"].includes(getConsent()) || typeof window.gtag !== "function") return;
    window.gtag("event", name, {
      send_to: measurementId,
      page_language: isMandarin ? "zh-Hans-MY" : "en-MY",
      page_path: pagePath === "/index.html" ? "/" : pagePath,
      ...parameters
    });
  };
  let lastContact = 0;
  const recordContact = (channel, eventName = "contact_click") => {
    if (excluded || (lastContact && Date.now() - lastContact < 1500)) return;
    if (!["analytics", "all"].includes(getConsent()) || typeof window.gtag !== "function") return;
    lastContact = Date.now();
    recordEvent(eventName, { contact_channel: channel });
    // This existing Ads action measures intent, never a confirmed enquiry.
    if (getConsent() !== "all") return;
    window.gtag("event", "conversion", {
      send_to: conversionDestination,
      value: 0,
      currency: "MYR"
    });
  };
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) recordContact("whatsapp");
    else if (href.startsWith("mailto:")) recordContact("email");
    else if (href.startsWith("tel:")) recordContact("phone");
    if (link.hasAttribute("hreflang") || link.classList.contains("language-link")) {
      recordEvent("language_switch", { destination_language: href.includes("mandarin") ? "zh-Hans-MY" : "en-MY" });
    }
  });
  document.addEventListener("submit", (event) => {
    if (!["enquiryForm", "enquiry-form"].includes(event.target?.id) || !event.target.checkValidity()) return;
    // A draft opening in another app cannot confirm message delivery.
    recordContact((event.submitter?.dataset?.send || event.submitter?.value) === "email" ? "email" : "whatsapp", "enquiry_draft_open");
  });

  const addBannerStyles = () => {
    if (document.getElementById("analyticsConsentStyles")) return;
    const style = document.createElement("style");
    style.id = "analyticsConsentStyles";
    style.textContent = [
      '.analytics-consent{position:relative;box-sizing:border-box;width:min(1120px,calc(100% - 48px));margin:14px auto 0;padding:14px 18px;border:1px solid #ded6cb;border-radius:12px;background:#f7f5f1;color:#242321;font:13px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 22px;align-items:center}',
      '.analytics-consent__heading{display:flex;gap:14px;align-items:baseline;flex-wrap:wrap}',
      '.analytics-consent strong{font-size:14px;font-weight:650}',
      '.analytics-consent p{margin:4px 0 0;color:#625c54;font:inherit}',
      '.analytics-consent__heading a{color:#70523b;text-decoration:underline;text-underline-offset:3px}',
      '.analytics-consent__actions{display:flex;gap:8px}',
      '.analytics-consent button{min-height:44px;padding:8px 12px;border:1px solid #aa9582;border-radius:8px;color:#63442c;background:#fff;font:inherit;font-weight:600;cursor:pointer}',
      '.analytics-consent button:focus-visible,.analytics-consent a:focus-visible{outline:3px solid #977452;outline-offset:3px}',
      '@media(max-width:900px){.analytics-consent{grid-template-columns:1fr;gap:10px}}',
      '@media(max-width:520px){.analytics-consent{width:calc(100% - 32px);margin-top:10px;padding:12px;font-size:12px}.analytics-consent__actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.analytics-consent button{padding:7px 6px;font-size:12px;line-height:1.3}}'
    ].join("");
    document.head.appendChild(style);
  };
  const showConsentBanner = () => {
    addBannerStyles();
    const banner = document.createElement("aside");
    banner.className = "analytics-consent";
    banner.setAttribute("aria-label", labels.title);
    banner.innerHTML =
      '<div><div class="analytics-consent__heading"><strong>' + labels.title +
      '</strong><a href="/privacy.html' + (isMandarin ? "#zh" : "") + '">' + labels.privacy +
      '</a></div><p>' + labels.body + '</p></div><div class="analytics-consent__actions">' +
      '<button class="analytics-consent__decline" type="button">' + labels.decline + '</button>' +
      '<button class="analytics-consent__allow" type="button">' + labels.allow + '</button>' +
      '<button class="analytics-consent__all" type="button">' + labels.all + '</button></div>';
    // Normal document flow: never overlay contact actions or the menu.
    const header = document.querySelector(".site-header");
    if (header) header.insertAdjacentElement("afterend", banner);
    else document.body.prepend(banner);
    for (const [selector, value] of [["decline", "denied"], ["allow", "analytics"], ["all", "all"]]) {
      banner.querySelector(".analytics-consent__" + selector).addEventListener("click", () => {
        saveConsent(value);
        banner.remove();
        if (value === "denied") { clearSource(); deleteAnalyticsCookies(); }
        else loadAnalytics();
      });
    }
  };

  let preferenceButtons = [...document.querySelectorAll("#analyticsPreferences, .analytics-preferences")];
  if (!preferenceButtons.length) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "analytics-preferences";
    button.textContent = labels.preferences;
    button.style.cssText = "display:block;margin:16px auto;padding:8px 12px;background:white;color:#333;border:1px solid #999;border-radius:4px;cursor:pointer";
    (document.querySelector("footer") || document.body).appendChild(button);
    preferenceButtons = [button];
  }
  for (const button of preferenceButtons) {
    button.addEventListener("click", () => {
      if (typeof window.gtag === "function") window.gtag("consent", "update", {
        analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
      });
      try { localStorage.removeItem(consentKey); } catch { /* Storage unavailable. */ }
      clearSource();
      deleteAnalyticsCookies();
      window.location.reload();
    });
  }
  const consent = getConsent();
  if (["analytics", "all"].includes(consent)) loadAnalytics();
  else if (consent !== "denied") showConsentBanner();
})();
