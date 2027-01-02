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
      if (length > 1000) { length = 1000; lengthEl.value = 1000; clampNote += " Length capped at 1,000 ft."; }
      if (length > 0 && length < 1) { length = 1; lengthEl.value = 1; clampNote += " Length set to 1 ft minimum."; }
      if (height > 20) { height = 20; heightEl.value = 20; clampNote += " Height capped at 20 ft."; }
      if (height > 0 && height < 1) { height = 1; heightEl.value = 1; clampNote += " Height set to 1 ft minimum."; }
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
      var detail = area.toLocaleString("en-US") + " sq ft × $" + r.low + "–$" + r.high + "/sq ft";
      if (access > 1) detail += " · +" + Math.round((access - 1) * 100) + "% access";
      if (r.typical) detail += " · Typical ~" + fmt(area * r.typical * access);
      detail += "." + clampNote;
      try { sessionStorage.setItem("calcEstimate", rangeEl.textContent); } catch (err) {}
      detailEl.textContent = detail;
      // Eagle Mountain rule (other cities differ): permit if >4 ft from bottom of footing (footing ~2.5 ft); 6 ft cap.
      if (height > 6) {
        permitEl.textContent = "Permit likely. Over Eagle Mountain’s 6 ft cap — confirm with your city.";
      } else if (height + 2.5 > 4) {
        permitEl.textContent = "Permit likely in Eagle Mountain — footing counts. Confirm with your city.";
      } else {
        permitEl.textContent = "Permit may not be needed in Eagle Mountain. Surcharge triggers one — confirm locally.";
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
    // NOTE: field("length") returns the collection's control COUNT (built-in
    // property shadows the named input), which threw before preventDefault() and let
    // junk submissions through. Always look fields up with namedItem().
    var field = function (n) { return form.elements.namedItem(n); };
    var formStartedAt = Date.now();
    // Attribution: capture UTMs/source once per session, populate hidden fields.
    try {
      var params = new URLSearchParams(window.location.search);
      ["utm_source","utm_medium","utm_campaign","utm_term","utm_content"].forEach(function (k) {
        var v = params.get(k);
        if (v) sessionStorage.setItem(k, v);
        if (field(k)) field(k).value = v || sessionStorage.getItem(k) || "";
      });
      if (!sessionStorage.getItem("source_page")) {
        sessionStorage.setItem("source_page", document.referrer || window.location.pathname);
      }
      if (field("source_page")) field("source_page").value =
        params.get("source_page") || sessionStorage.getItem("source_page") || "";
      if (field("estimate_range")) field("estimate_range").value =
        params.get("estimate_range") || params.get("estimate") || sessionStorage.getItem("calcEstimate") || "";
      // Carry the calculator wall over so nobody re-enters it.
      var qLen = parseFloat(params.get("length")), qHgt = parseFloat(params.get("height"));
      if (qLen > 0 && field("length")) field("length").value = Math.min(1000, qLen);
      if (qHgt > 0 && field("height")) field("height").value = Math.min(20, qHgt);
      var matMap = { block: "Segmental block", boulder: "Boulder / natural stone", engineered: "Poured concrete" };
      if (matMap[params.get("material")] && field("material")) field("material").value = matMap[params.get("material")];
      var est = field("estimate_range") ? field("estimate_range").value : "";
      var sum = document.getElementById("estimate-summary");
      if (sum && est) {
        sum.textContent = "Your estimate: " + est + (qLen > 0 && qHgt > 0 ? " \u00b7 " + qLen + " \u00d7 " + qHgt + " ft" : "") + " \u00b7 planning range, not a quote.";
        sum.hidden = false;
      }
    } catch (err) { /* storage unavailable: fields stay blank, form still works */ }

    form.addEventListener("submit", function (e) {
      var err = document.getElementById("form-error");
      try { validateQuote(e, err); } catch (ex) {
        e.preventDefault();
        if (err) err.textContent = "Something went wrong checking the form \u2014 please review your entries and try again.";
      }
    });
    var validateQuote = function (e, err) {
      var name = field("name").value.trim();
      var phone = field("phone").value.replace(/\D/g, "");
      var email = field("email").value.trim();
      var city = field("city").value.trim();
      var zip = field("zip") ? field("zip").value.trim() : "";
      var lengthRaw = field("length").value.trim();
      var heightRaw = field("height").value.trim();
      var length = parseFloat(lengthRaw), height = parseFloat(heightRaw);
      var description = field("description").value.trim();
      var budget = field("budget_range") ? field("budget_range").value : "";
      var photoFile = field("attachment") && field("attachment").files && field("attachment").files[0] ? field("attachment").files[0] : null;
      var consent = field("consent").checked;
      var honeypot = field("bot-field").value;
      var botcheck = field("botcheck") && field("botcheck").checked;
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
      if (field("preferred_contact") && !field("preferred_contact").value) problems.push("how you prefer to be contacted");
      if (field("property_owner") && !field("property_owner").value) problems.push("whether you own the property");
      if (lengthRaw && !(length >= 1 && length <= 1000)) problems.push("a wall length between 1 and 1,000 ft");
      if (heightRaw && !(height >= 1 && height <= 20)) problems.push("a wall height between 1 and 20 ft");
      if (!description && !(lengthRaw && heightRaw)) problems.push("a short project description, or your wall length and height");
      if (!field("material").value) problems.push("a material interest (or \u201cNot sure yet\u201d)");
      if (!field("timeline").value) problems.push("your timeline");
      if (photoFile && photoFile.size > 10*1024*1024) problems.push("a yard photo under 10 MB, or remove it");
      if (photoFile && photoFile.type && photoFile.type.indexOf("image/") !== 0) problems.push("an image file for the yard photo, or remove it");
      if (!consent) problems.push("consent to share your request with one partner contractor");
      if (problems.length) {
        e.preventDefault();
        err.textContent = "Please add: " + problems.join(", ") + ". If the form fails to send, please try again.";
        var firstBad = form.querySelector(":invalid") || form.querySelector("[required]");
        form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
        if (firstBad) { firstBad.setAttribute("aria-invalid", "true"); firstBad.focus(); }
        return;
      }
      // Lead score (see LEAD-LOG.md rubric): owner 2/permission 1, timeline 3/2/1/0,
      // dimensions 2 (description only 1), budget >=$10k 2 / known 1, photo 1, Utah ZIP 1.
      var score = 0;
      var owner = field("property_owner") ? field("property_owner").value : "";
      if (owner === "Yes") score += 2; else if (owner.indexOf("permission") > -1) score += 1;
      var timeline = field("timeline").value;
      if (timeline === "As soon as possible") score += 3;
      else if (timeline.indexOf("1\u20133") > -1) score += 2;
      else if (timeline.indexOf("3\u20136") > -1) score += 1;
      if (lengthRaw && heightRaw) score += 2; else if (description) score += 1;
      if (/^(10000|20000|40000)/.test(budget)) score += 2; else if (budget && budget !== "not-sure") score += 1;
      if (photoFile) score += 1;
      if (/^84\d{3}/.test(zip)) score += 1;
      if (field("lead_score")) field("lead_score").value =
        (score >= 8 ? "A" : score >= 5 ? "B" : "C") + " (" + score + "/11)";
      // Consent/lead proof + dedupe keys for the lead log.
      try {
        if (field("lead_id")) field("lead_id").value =
          (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "lead-" + Date.now();
        if (field("submitted_at")) field("submitted_at").value = new Date().toISOString();
        if (field("seconds_to_complete")) field("seconds_to_complete").value =
          String(Math.round((Date.now() - formStartedAt) / 1000));
      } catch (err2) {}
      err.textContent = "";
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending\u2026"; }
      // Photo attached: Web3Forms free plan has no uploads, so route this
      // submission to FormSubmit (free, attachment emailed, 10 MB limit).
      // No photo: unchanged Web3Forms submission.
      if (photoFile) {
        form.action = "https://formsubmit.co/admarder+leads@gmail.com";
        form.enctype = "multipart/form-data";
      }
    };
    if (new URLSearchParams(window.location.search).get("sent") === "1") {
      form.hidden = true;
      document.getElementById("thank-you").hidden = false;
    }
  }
  // Email-my-estimate capture (calculator + homepage): sends the estimate the
  // visitor saw to the leads inbox for a follow-up email. Not a quote lead and
  // never shared with a partner unless they separately request a quote.
  var estimateForm = document.getElementById("estimate-form");
  if (estimateForm) {
    estimateForm.addEventListener("submit", function (e) {
      var emailEl = estimateForm.elements.namedItem("email");
      var errEl = document.getElementById("estimate-error");
      var email = emailEl ? emailEl.value.trim() : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        e.preventDefault();
        if (errEl) errEl.textContent = "Please add a valid email address.";
        if (emailEl) emailEl.focus();
        return;
      }
      var setHidden = function (n, v) {
        var el = estimateForm.elements.namedItem(n);
        if (el) el.value = v || "";
      };
      var range = document.getElementById("result-range");
      var detail = document.getElementById("result-detail");
      setHidden("estimate_range", range ? range.textContent.trim() : "");
      setHidden("estimate_detail", detail ? detail.textContent.trim() : "");
      var len = document.getElementById("calc-length");
      var hgt = document.getElementById("calc-height");
      var mat = document.getElementById("calc-material");
      setHidden("wall_dimensions",
        (len ? len.value : "?") + " ft x " + (hgt ? hgt.value : "?") + " ft, " +
        (mat ? mat.options[mat.selectedIndex].text : ""));
      if (errEl) errEl.textContent = "";
      var btn = estimateForm.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending\u2026"; }
    });
    if (new URLSearchParams(window.location.search).get("estimate_sent") === "1") {
      var note = document.getElementById("estimate-sent");
      if (note) note.hidden = false;
      estimateForm.hidden = true;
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

  // Reveals are fail-safe: CSS keeps .reveal visible by default and only
  // hides it after this code confirms an animation path (GSAP or IO).
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  function showReveal(el) {
    el.classList.add("reveal-shown");
    el.style.opacity = "1";
    el.style.transform = "none";
  }
  try {
    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var hasIO = "IntersectionObserver" in window;
    if (reduced || (!hasGsap && !hasIO)) {
      document.documentElement.classList.add("no-motion");
      revealEls.forEach(showReveal);
    } else {
      document.documentElement.classList.add("reveal-armed");
      // IntersectionObserver runs regardless of GSAP, as an independent
      // backup if the CDN tween or ScrollTrigger never fires.
      if (hasIO) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            io.unobserve(entry.target);
            if (!hasGsap) { showReveal(entry.target); return; }
            // With GSAP, IO is only a delayed backup so it cannot fight
            // the tween: if the element is still hidden after the tween
            // should have finished, force it visible.
            var el = entry.target;
            setTimeout(function () {
              var r = el.getBoundingClientRect();
              if (r.top < window.innerHeight && r.bottom > 0 &&
                  parseFloat(window.getComputedStyle(el).opacity) < 0.99) showReveal(el);
            }, 1600);
          });
        }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
        revealEls.forEach(function (el) { io.observe(el); });
      }
      if (hasGsap) {
        gsap.registerPlugin(ScrollTrigger);
        revealEls.forEach(function (el, i) {
          gsap.fromTo(el, { opacity: 0, y: 24 },
            { opacity: 1, y: 0, duration: 0.9, delay: (i % 3) * 0.08, ease: "power3.out",
              overwrite: "auto", onComplete: function () { showReveal(el); },
              scrollTrigger: { trigger: el, start: "top 92%", once: true } });
        });
        var heroImg = document.querySelector(".hero-photo img");
        if (heroImg) gsap.fromTo(heroImg, { scale: 1.12 }, { scale: 1, ease: "none",
          scrollTrigger: { trigger: heroImg, start: "top bottom", end: "bottom top", scrub: true } });
        window.addEventListener("load", function () { ScrollTrigger.refresh(); });
      }
      // Hard timeout: anything in or near the viewport becomes visible,
      // whatever the animation layer did. Below-fold items keep their
      // scroll reveal via GSAP/IO above.
      setTimeout(function () {
        revealEls.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight * 1.15 && r.bottom > 0) showReveal(el);
        });
      }, 2500);
    }
  } catch (err) {
    document.documentElement.classList.remove("reveal-armed");
    document.documentElement.classList.add("no-motion");
    revealEls.forEach(showReveal);
  }
})();

// --- Sticky CTA: appear only after hero CTA/hero scrolls past; never on quote page ---
(function(){
  "use strict";
  var bar=document.querySelector(".sticky-cta"); if(!bar) return;
  if(/quote\.html$/.test(location.pathname)){bar.remove();return;}
  var hero=document.querySelector(".hero");
  function update(){
    var past = hero ? hero.getBoundingClientRect().bottom < 80 : window.scrollY>600;
    bar.classList.toggle("sticky-show", !!past);
  }
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update);
  update();
})();

// --- Growth Dec 30 2026: presets, shareable dimensions, calculator analytics ---
(function () {
  "use strict";
  var length = document.getElementById("calc-length");
  var height = document.getElementById("calc-height");
  var material = document.getElementById("calc-material");
  if (!length || !height || !material) return;
  function fire(name, params) {
    try { if (window.gtag) { var p=params||{}; p.transport_type="beacon"; window.gtag("event", name, p); } } catch (e) {}
  }
  function syncPresets() {
    document.querySelectorAll(".preset").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.length === String(length.value) && btn.dataset.height === String(height.value));
    });
  }
  // Shareable/backlink-ready URLs, e.g. calculator.html?length=40&height=4&material=block
  try {
    var q = new URLSearchParams(window.location.search);
    var ql = parseFloat(q.get("length")), qh = parseFloat(q.get("height")), qm = q.get("material"), qa = q.get("access");
    var accessEl = document.getElementById("calc-access");
    if (ql > 0) length.value = Math.min(1000, ql);
    if (qh > 0) height.value = Math.min(20, qh);
    if (qm && material.querySelector('option[value="' + qm + '"]')) material.value = qm;
    if (qa && accessEl && accessEl.querySelector('option[value="' + qa + '"]')) accessEl.value = qa;
    if (ql > 0 || qh > 0 || qm || qa) {
      [["calc-length-range", length], ["calc-height-range", height]].forEach(function (pair) {
        var range = document.getElementById(pair[0]);
        if (range) range.value = pair[1].value;
      });
      var lv = document.getElementById("len-val"), hv = document.getElementById("hgt-val");
      if (lv) lv.textContent = length.value;
      if (hv) hv.textContent = height.value;
      length.dispatchEvent(new Event("input", { bubbles: true }));
    }
  } catch (e) {}
  document.querySelectorAll(".preset").forEach(function (btn) {
    btn.addEventListener("click", function () {
      length.value = btn.dataset.length;
      height.value = btn.dataset.height;
      [["calc-length-range", length], ["calc-height-range", height]].forEach(function (pair) {
        var range = document.getElementById(pair[0]);
        if (range) range.value = pair[1].value;
      });
      var lv = document.getElementById("len-val"), hv = document.getElementById("hgt-val");
      if (lv) lv.textContent = length.value;
      if (hv) hv.textContent = height.value;
      length.dispatchEvent(new Event("input", { bubbles: true }));
      syncPresets();
      fire("calculator_preset", { wall_length: +length.value, wall_height: +height.value });
    });
  });
  var started = false;
  ["calc-length", "calc-height", "calc-material", "calc-access", "calc-length-range", "calc-height-range"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    ["input","change"].forEach(function (evt) {
      el.addEventListener(evt, function () {
        syncPresets();
        if (!started) { started = true; fire("calculator_start", { page_path: window.location.pathname }); }
      });
    });
  });
  document.querySelectorAll('#calc-result a[href="quote.html"]').forEach(function (a) {
    a.addEventListener("click", function () {
      var range = document.getElementById("result-range");
      fire("calculator_quote_click", { estimate_range: range ? range.textContent.trim() : "" });
      a.href = "quote.html?length=" + encodeURIComponent(length.value) +
        "&height=" + encodeURIComponent(height.value) +
        "&material=" + encodeURIComponent(material.value) +
        "&estimate=" + encodeURIComponent(range ? range.textContent.trim() : "");
    });
  });

  var shareBtn = document.getElementById("share-estimate");
  if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      var accessEl2 = document.getElementById("calc-access");
      var url = window.location.origin + "/calculator.html?length=" + encodeURIComponent(length.value) +
        "&height=" + encodeURIComponent(height.value) + "&material=" + encodeURIComponent(material.value) +
        (accessEl2 && accessEl2.value !== "1" ? "&access=" + encodeURIComponent(accessEl2.value) : "");
      var range = document.getElementById("result-range");
      var label = shareBtn.textContent;
      function done(method) {
        fire("calculator_share", { method: method, estimate_range: range ? range.textContent.trim() : "" });
        shareBtn.textContent = method === "share" ? "Shared" : "Link copied";
        setTimeout(function () { shareBtn.textContent = label; }, 2200);
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = url; ta.setAttribute("readonly",""); ta.style.position="fixed"; ta.style.opacity="0";
        document.body.appendChild(ta); ta.select();
        var ok=false; try { ok=document.execCommand("copy"); } catch(e) {}
        document.body.removeChild(ta);
        if (ok) done("copy"); else { window.prompt("Copy your estimate link:", url); done("prompt"); }
      }
      if (navigator.share) {
        navigator.share({ title: "My retaining wall estimate", text: range ? range.textContent.trim() : "", url: url })
          .then(function(){ done("share"); }).catch(function(err){ if (!err || err.name !== "AbortError") fallback(); });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function(){ done("copy"); }).catch(fallback);
      } else fallback();
    });
  }
  syncPresets();
})();
