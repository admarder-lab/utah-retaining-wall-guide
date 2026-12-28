// Utah Retaining Wall Guide — calculator + quote form (Web3Forms endpoint; attribution fields only, no analytics)
(function () {
  "use strict";
  var RATES = {
    block:      { low: 45, high: 65, typical: 50, label: "segmental block" },
    boulder:    { low: 35, high: 55, typical: null, label: "boulder / natural stone" },
    engineered: { low: 40, high: 75, typical: null, label: "engineered poured / CMU" }
  };
  function fmt(n) { return "$" + (Math.round(n / 100) * 100).toLocaleString("en-US"); }

  var calc = document.getElementById("calc-form");
  if (calc) {
    var run = function (e) {
      if (e) e.preventDefault();
      var lengthEl = document.getElementById("calc-length");
      var heightEl = document.getElementById("calc-height");
      var length = parseFloat(lengthEl.value);
      var height = parseFloat(heightEl.value);
      var clampNote = "";
      if (length > 1000) { length = 1000; lengthEl.value = 1000; clampNote += " Length capped at 1,000 ft for this estimate."; }
      if (length > 0 && length < 1) { length = 1; lengthEl.value = 1; clampNote += " Length raised to the 1 ft minimum."; }
      if (height > 20) { height = 20; heightEl.value = 20; clampNote += " Height capped at 20 ft — taller walls need engineered design, not a web estimate."; }
      if (height > 0 && height < 1) { height = 1; heightEl.value = 1; clampNote += " Height raised to the 1 ft minimum."; }
      var material = document.getElementById("calc-material").value;
      var access = parseFloat(document.getElementById("calc-access").value);
      var rangeEl = document.getElementById("result-range");
      var detailEl = document.getElementById("result-detail");
      var permitEl = document.getElementById("result-permit");
      if (!(length > 0) || !(height > 0)) {
        rangeEl.textContent = "—";
        detailEl.textContent = "Enter a length and height greater than zero.";
        permitEl.textContent = "";
        return;
      }
      var area = length * height;
      var r = RATES[material];
      var low = area * r.low * access;
      var high = area * r.high * access;
      rangeEl.textContent = fmt(low) + " – " + fmt(high);
      var detail = area.toLocaleString("en-US") + " sq ft of wall face × $" + r.low + "–$" + r.high +
        "/sq ft (" + r.label + ", published Utah ranges)";
      if (access > 1) detail += " × " + access + " access allowance";
      if (r.typical) detail += ". At the typical ~$" + r.typical + "/sq ft: about " + fmt(area * r.typical * access) + ".";
      detail += " Excludes engineering, permit fees, stairs, and landscaping restoration." + clampNote;
      try { sessionStorage.setItem("calcEstimate", rangeEl.textContent); } catch (err) {}
      detailEl.textContent = detail;
      // Eagle Mountain rule (other cities differ): permit if >4 ft from bottom of footing (footing ~2.5 ft); 6 ft cap.
      if (height > 6) {
        permitEl.textContent = "Permit check (Eagle Mountain rule; other cities differ): at " + height + " ft exposed this exceeds Eagle Mountain's 6-foot wall-height cap — expect terracing into shorter tiers, engineered drawings, and a permit. Confirm with your city's Building Department before planning around this height.";
      } else if (height + 2.5 > 4) {
        permitEl.textContent = "Permit check (Eagle Mountain rule; other cities differ): at " + height + " ft exposed plus a typical 2.5 ft footing, this wall likely exceeds Eagle Mountain's 4-foot permit threshold — budget for engineered drawings and a permit, and confirm with your city's Building Department.";
      } else {
        permitEl.textContent = "Permit check (Eagle Mountain rule; other cities differ): this height may stay under Eagle Mountain's 4-foot-from-footing threshold, but surcharge (driveway/structure above) triggers a permit at any height. Confirm with your city's Building Department.";
      }
    };
    calc.addEventListener("submit", run);
    ["calc-length", "calc-height", "calc-material", "calc-access"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", run);
      document.getElementById(id).addEventListener("change", run);
    });
    run(null);
  }

  var form = document.getElementById("quote-form");
  if (form) {
    var formStartedAt = Date.now();
    // Attribution: capture UTMs/source once per session, populate hidden fields.
    try {
      var params = new URLSearchParams(window.location.search);
      ["utm_source","utm_medium","utm_campaign","utm_term","utm_content"].forEach(function (k) {
        var v = params.get(k);
        if (v) sessionStorage.setItem(k, v);
        if (form.elements[k]) form.elements[k].value = v || sessionStorage.getItem(k) || "";
      });
      if (!sessionStorage.getItem("source_page")) {
        sessionStorage.setItem("source_page", document.referrer || window.location.pathname);
      }
      if (form.elements["source_page"]) form.elements["source_page"].value =
        params.get("source_page") || sessionStorage.getItem("source_page") || "";
      if (form.elements["estimate_range"]) form.elements["estimate_range"].value =
        params.get("estimate_range") || params.get("estimate") || sessionStorage.getItem("calcEstimate") || "";
    } catch (err) { /* storage unavailable: fields stay blank, form still works */ }

    form.addEventListener("submit", function (e) {
      var err = document.getElementById("form-error");
      var name = form.elements["name"].value.trim();
      var phone = form.elements["phone"].value.replace(/\D/g, "");
      var email = form.elements["email"].value.trim();
      var city = form.elements["city"].value.trim();
      var zip = form.elements["zip"] ? form.elements["zip"].value.trim() : "";
      var lengthRaw = form.elements["length"].value.trim();
      var heightRaw = form.elements["height"].value.trim();
      var length = parseFloat(lengthRaw), height = parseFloat(heightRaw);
      var description = form.elements["description"].value.trim();
      var consent = form.elements["consent"].checked;
      var honeypot = form.elements["bot-field"].value;
      var botcheck = form.elements["botcheck"] && form.elements["botcheck"].checked;
      var problems = [];
      if (honeypot || botcheck) { e.preventDefault(); return; } // silent spam drop
      if (!name) problems.push("your name");
      var phone10 = phone.length === 11 && phone.charAt(0) === "1" ? phone.slice(1) : phone;
      var phoneOk = phone10.length === 10 && !/^(\d)\1+$/.test(phone10) &&
        phone10.slice(3, 6) !== "555" && phone10 !== "1234567890" && phone10 !== "0123456789";
      if (!phoneOk) problems.push("a valid 10-digit phone number");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("a valid email address");
      if (!city) problems.push("your city");
      if (!/^\d{5}(-\d{4})?$/.test(zip)) problems.push("a valid ZIP code");
      if (form.elements["preferred_contact"] && !form.elements["preferred_contact"].value) problems.push("how you prefer to be contacted");
      if (form.elements["property_owner"] && !form.elements["property_owner"].value) problems.push("whether you own the property");
      if (lengthRaw && !(length >= 1 && length <= 1000)) problems.push("a wall length between 1 and 1,000 ft");
      if (heightRaw && !(height >= 1 && height <= 20)) problems.push("a wall height between 1 and 20 ft");
      if (!description && !(lengthRaw && heightRaw)) problems.push("a short project description, or your wall length and height");
      if (!form.elements["material"].value) problems.push("a material interest (or \u201cNot sure yet\u201d)");
      if (!form.elements["timeline"].value) problems.push("your timeline");
      if (!consent) problems.push("consent to share your request with one partner contractor");
      if (problems.length) {
        e.preventDefault();
        err.textContent = "Please add: " + problems.join(", ") + ". If the form fails to send, please try again.";
        var firstBad = form.querySelector(":invalid") || form.querySelector("[required]");
        form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
        if (firstBad) { firstBad.setAttribute("aria-invalid", "true"); firstBad.focus(); }
        return;
      }
      // Consent/lead proof + dedupe keys for the lead log.
      try {
        if (form.elements["lead_id"]) form.elements["lead_id"].value =
          (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "lead-" + Date.now();
        if (form.elements["submitted_at"]) form.elements["submitted_at"].value = new Date().toISOString();
        if (form.elements["seconds_to_complete"]) form.elements["seconds_to_complete"].value =
          String(Math.round((Date.now() - formStartedAt) / 1000));
      } catch (err2) {}
      err.textContent = "";
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending\u2026"; }
      // Allow normal submission to Web3Forms.
    });
    if (new URLSearchParams(window.location.search).get("sent") === "1") {
      form.hidden = true;
      document.getElementById("thank-you").hidden = false;
    }
  }
})();


// --- Redesign motion layer: slider sync, price count-up, GSAP reveals ---
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !window.gsap) document.documentElement.classList.add("no-motion");

  // Sync homepage sliders with the number inputs the calculator reads.
  [["calc-length-range", "calc-length", "len-val"],
   ["calc-height-range", "calc-height", "hgt-val"]].forEach(function (t) {
    var range = document.getElementById(t[0]), num = document.getElementById(t[1]), val = document.getElementById(t[2]);
    if (!range || !num) return;
    range.addEventListener("input", function () {
      num.value = range.value; if (val) val.textContent = range.value;
      num.dispatchEvent(new Event("input", { bubbles: true }));
    });
    num.addEventListener("input", function () {
      if (num.value) { range.value = num.value; if (val) val.textContent = num.value; }
    });
  });

  // Count-up animation on the price range whenever it changes.
  var rangeEl = document.getElementById("result-range");
  if (rangeEl && window.gsap && !reduced) {
    var shown = { low: 0, high: 0 }, busy = false;
    var fmt = function (n) { return "$" + (Math.round(n / 100) * 100).toLocaleString("en-US"); };
    new MutationObserver(function () {
      if (busy) return;
      var m = rangeEl.textContent.replace(/,/g, "").match(/\$(\d+)\s*–\s*\$(\d+)/);
      if (!m) return;
      var target = { low: +m[1], high: +m[2] };
      if (target.low === shown.low && target.high === shown.high) return;
      busy = true;
      gsap.to(shown, { low: target.low, high: target.high, duration: 0.7, ease: "power3.out",
        onUpdate: function () { rangeEl.textContent = fmt(shown.low) + " – " + fmt(shown.high); },
        onComplete: function () { busy = false; } });
    }).observe(rangeEl, { childList: true, characterData: true, subtree: true });
  }

  // GSAP reveals + hero parallax.
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray(".reveal").forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%" } });
    });
    var heroImg = document.querySelector(".hero-photo img");
    if (heroImg) gsap.fromTo(heroImg, { scale: 1.12 }, { scale: 1, ease: "none",
      scrollTrigger: { trigger: heroImg, start: "top bottom", end: "bottom top", scrub: true } });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.style.opacity = 1; el.style.transform = "none"; });
  }
})();
