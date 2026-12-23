(function () {
  var attendedInput = document.getElementById("calc-attended");
  var totalInput = document.getElementById("calc-total");
  var customTargetInput = document.getElementById("calc-custom-target");
  var targetPills = document.querySelectorAll("[data-target]");
  var pctEl = document.getElementById("result-pct");
  var barEl = document.getElementById("result-bar");
  var tickEl = document.getElementById("result-tick");
  var tickLabelEl = document.getElementById("result-tick-label");
  var verdictEl = document.getElementById("result-verdict");
  var quipEl = document.getElementById("result-quip");
  var whatifAttendedBtn = document.getElementById("whatif-attended");
  var whatifMissedBtn = document.getElementById("whatif-missed");
  var resetBtn = document.getElementById("calc-reset");

  if (!attendedInput || !totalInput || !pctEl) return;

  var DEFAULT_ATTENDED = 25;
  var DEFAULT_TOTAL = 30;
  var DEFAULT_TARGET = 75;
  var target = DEFAULT_TARGET;

  function toInt(val) {
    var n = parseInt(val, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function toTarget(val) {
    var n = parseFloat(val);
    if (!Number.isFinite(n)) return DEFAULT_TARGET;
    return Math.max(1, Math.min(100, n));
  }

  function fmtPct(v) {
    return (Math.round(v * 10) / 10).toFixed(1) + "%";
  }

  function setStatus(kind) {
    var cls = kind === "safe" ? "is-safe" : kind === "warn" ? "is-warn" : kind === "danger" ? "is-danger" : "";
    pctEl.className = "result-pct" + (cls ? " " + cls : "");
    barEl.className = "result-bar" + (cls ? " " + cls : "");
  }

  function render() {
    var attended = toInt(attendedInput.value);
    var total = toInt(totalInput.value);

    tickEl.style.left = target + "%";
    tickLabelEl.style.left = Math.max(7, Math.min(93, target)) + "%";
    tickLabelEl.textContent = (Math.round(target * 10) / 10) + "% goal";

    if (total === 0) {
      pctEl.textContent = "--";
      barEl.style.width = "0%";
      setStatus("");
      verdictEl.textContent = "Enter your classes to check";
      quipEl.textContent = "Either the semester just started or you really committed to skipping.";
      return;
    }

    if (attended > total) {
      pctEl.textContent = "--";
      barEl.style.width = "100%";
      setStatus("warn");
      verdictEl.textContent = "Attended cannot exceed total";
      quipEl.textContent = "Unless you found a parallel-universe lecture that counts twice.";
      return;
    }

    var pct = (attended / total) * 100;
    pctEl.textContent = fmtPct(pct);
    barEl.style.width = Math.max(0, Math.min(100, pct)) + "%";

    if (pct + 1e-9 >= target) {
      var safeSkips = Math.floor((attended * 100) / target - total);
      while (safeSkips > 0 && (attended / (total + safeSkips)) * 100 + 1e-9 < target) {
        safeSkips -= 1;
      }
      while ((attended / (total + safeSkips + 1)) * 100 + 1e-9 >= target) {
        safeSkips += 1;
      }

      if (safeSkips <= 0) {
        setStatus("warn");
        verdictEl.textContent = "Right on the line. Zero safe skips.";
        quipEl.textContent =
          "One missed class drops you to " +
          fmtPct((attended / (total + 1)) * 100) +
          ". Set an extra alarm tonight.";
      } else {
        var afterSkip = (attended / (total + safeSkips)) * 100;
        setStatus("safe");
        verdictEl.textContent =
          "Skip " + safeSkips + (safeSkips === 1 ? " class" : " classes") + " safely";
        if (pct === 100) {
          quipEl.textContent =
            "Front-row legend. Missing " +
            safeSkips +
            " still leaves you at " +
            fmtPct(afterSkip) +
            ".";
        } else if (safeSkips === 1) {
          quipEl.textContent =
            "One guilt-free morning left. After that you sit right at " +
            fmtPct(afterSkip) +
            ".";
        } else if (safeSkips >= 6) {
          quipEl.textContent =
            "You could vanish for " +
            safeSkips +
            " classes and still hold " +
            fmtPct(afterSkip) +
            ". Use this power wisely.";
        } else {
          quipEl.textContent =
            "Missing the next " +
            safeSkips +
            " still keeps you at " +
            fmtPct(afterSkip) +
            ". Your bed approves.";
        }
      }
    } else {
      setStatus("danger");
      if (target >= 100) {
        verdictEl.textContent = "100% is out of reach now";
        quipEl.textContent =
          "You already missed one, so math says no. Still worth showing up though.";
        return;
      }

      var needed = Math.ceil((target * total - 100 * attended) / (100 - target));
      while (needed > 0 && ((attended + needed - 1) / (total + needed - 1)) * 100 + 1e-9 >= target) {
        needed -= 1;
      }
      while (((attended + needed) / (total + needed)) * 100 + 1e-9 < target) {
        needed += 1;
      }

      var afterAttend = ((attended + needed) / (total + needed)) * 100;
      verdictEl.textContent =
        "Attend the next " + needed + (needed === 1 ? " class" : " classes");
      if (attended === 0) {
        quipEl.textContent =
          "Bold semester start. Show up for " +
          needed +
          " straight to reach " +
          fmtPct(afterAttend) +
          ".";
      } else if (needed === 1) {
        quipEl.textContent =
          "One comeback lecture away. That puts you right at " + fmtPct(afterAttend) + ".";
      } else if (needed >= 10) {
        quipEl.textContent =
          "Time to befriend the professor. " +
          needed +
          " straight gets you back to " +
          fmtPct(afterAttend) +
          ".";
      } else {
        quipEl.textContent =
          "No snooze button for the next " +
          needed +
          " classes. That lifts you back to " +
          fmtPct(afterAttend) +
          ".";
      }
    }
  }

  function syncTargetPills() {
    targetPills.forEach(function (pill) {
      var val = parseFloat(pill.getAttribute("data-target"));
      var active = Math.abs(val - target) < 0.001 && document.activeElement !== customTargetInput;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
  }

  // Steppers
  document.querySelectorAll("[data-step]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-for"));
      if (!input) return;
      var delta = parseInt(btn.getAttribute("data-step"), 10);
      var next = Math.max(0, toInt(input.value) + delta);
      input.value = String(next);
      // Keep total >= attended naturally when bumping attended up
      if (input === attendedInput && delta > 0 && next > toInt(totalInput.value)) {
        totalInput.value = String(next);
      }
      render();
    });
  });

  attendedInput.addEventListener("input", render);
  totalInput.addEventListener("input", render);

  targetPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      target = toTarget(pill.getAttribute("data-target"));
      if (customTargetInput) customTargetInput.value = "";
      syncTargetPills();
      render();
    });
  });

  if (customTargetInput) {
    customTargetInput.addEventListener("input", function () {
      if (customTargetInput.value.trim() === "") return;
      target = toTarget(customTargetInput.value);
      syncTargetPills();
      render();
    });
  }

  if (whatifAttendedBtn) {
    whatifAttendedBtn.addEventListener("click", function () {
      attendedInput.value = String(toInt(attendedInput.value) + 1);
      totalInput.value = String(toInt(totalInput.value) + 1);
      render();
    });
  }

  if (whatifMissedBtn) {
    whatifMissedBtn.addEventListener("click", function () {
      totalInput.value = String(toInt(totalInput.value) + 1);
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      attendedInput.value = String(DEFAULT_ATTENDED);
      totalInput.value = String(DEFAULT_TOTAL);
      target = DEFAULT_TARGET;
      if (customTargetInput) customTargetInput.value = "";
      syncTargetPills();
      render();
    });
  }

  syncTargetPills();
  render();
})();
