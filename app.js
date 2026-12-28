// Utah Retaining Wall Guide — calculator + quote form (no tracking, no endpoints wired)
(function () {
  "use strict";
  var RATES = {
    block:      { low: 45, high: 65, typical: 50, label: "segmental block" },
    boulder:    { low: 35, high: 55, typical: 45, label: "boulder / natural stone" },
    engineered: { low: 40, high: 75, typical: null, label: "engineered poured / CMU" }
  };
  function fmt(n) { return "$" + (Math.round(n / 100) * 100).toLocaleString("en-US"); }

  var calc = document.getElementById("calc-form");
  if (calc) {
    var run = function (e) {
      if (e) e.preventDefault();
      var length = parseFloat(document.getElementById("calc-length").value);
      var height = parseFloat(document.getElementById("calc-height").value);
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
      detail += " Excludes engineering, permit fees, stairs, and landscaping restoration.";
      detailEl.textContent = detail;
      // Eagle Mountain: permit if >4 ft from bottom of footing (footing ~2.5 ft)
      if (height + 2.5 > 4) {
        permitEl.textContent = "Permit check: at " + height + " ft exposed plus a typical 2.5 ft footing, this wall likely exceeds Eagle Mountain's 4-foot permit threshold — budget for engineered drawings and a permit, and confirm with the Building Department.";
      } else {
        permitEl.textContent = "Permit check: this height may stay under Eagle Mountain's 4-foot-from-footing threshold, but surcharge (driveway/structure above) triggers a permit at any height. Confirm with the Building Department.";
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
    form.addEventListener("submit", function (e) {
      var err = document.getElementById("form-error");
      var name = form.elements["name"].value.trim();
      var phone = form.elements["phone"].value.replace(/\D/g, "");
      var email = form.elements["email"].value.trim();
      var city = form.elements["city"].value.trim();
      var consent = form.elements["consent"].checked;
      var honeypot = form.elements["bot-field"].value;
      var problems = [];
      if (honeypot) { e.preventDefault(); return; } // silent spam drop
      if (!name) problems.push("your name");
      if (phone.length < 10) problems.push("a valid 10-digit phone number");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("a valid email address");
      if (!city) problems.push("your city");
      if (!consent) problems.push("consent to share your request with one partner contractor");
      if (problems.length) {
        e.preventDefault();
        err.textContent = "Please add: " + problems.join(", ") + ".";
        return;
      }
      err.textContent = "";
      if (form.dataset.endpoint === "placeholder") {
        // Preview only — no endpoint wired yet (see README / form comment).
        e.preventDefault();
        form.hidden = true;
        document.getElementById("thank-you").hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      // Otherwise allow normal submission to the wired endpoint.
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
