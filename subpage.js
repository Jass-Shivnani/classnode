(function () {
  var root = document.documentElement;
  var activeTransition = null;

  function applyTheme(next) {
    root.dataset.theme = next;
    try {
      localStorage.setItem("cn-theme", next);
    } catch {
      /* storage unavailable */
    }
    updateToggleState(next);
  }

  function updateToggleState(theme) {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    var isDark = theme === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  }

  function toggleTheme(event) {
    var current = root.dataset.theme === "dark" ? "dark" : "light";
    var next = current === "dark" ? "light" : "dark";
    var reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof document.startViewTransition !== "function" || reduceMotion) {
      applyTheme(next);
      return;
    }

    if (activeTransition && typeof activeTransition.skipTransition === "function") {
      try {
        activeTransition.skipTransition();
      } catch {
        /* transition already settled */
      }
      activeTransition = null;
    }

    var rect = event && event.currentTarget ? event.currentTarget.getBoundingClientRect() : null;
    var x = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
    var y = rect ? rect.top + rect.height / 2 : 32;
    var maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.classList.add("theme-vt");

    var transition = document.startViewTransition(function () {
      applyTheme(next);
    });
    activeTransition = transition;

    transition.ready
      .then(function () {
        document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + maxRadius + "px at " + x + "px " + y + "px)",
            ],
          },
          {
            duration: 500,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(function () {});

    transition.finished.finally(function () {
      if (activeTransition === transition) {
        activeTransition = null;
      }
      root.classList.remove("theme-vt");
    });
  }

  // Init theme toggle
  var toggleBtn = document.querySelector("[data-theme-toggle]");
  if (toggleBtn) {
    updateToggleState(root.dataset.theme === "dark" ? "dark" : "light");
    toggleBtn.addEventListener("click", toggleTheme);
  }

  // Header glass state on scroll
  var header = document.querySelector(".site-header");
  if (header) {
    function syncHeader() {
      header.classList.toggle("is-scrolled", window.scrollY > 10);
    }
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  // Footer year
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Copy-to-clipboard buttons
  document.querySelectorAll("[data-copy], [data-copy-target]").forEach(function (btn) {
    var labelEl = btn.querySelector("[data-copy-label]") || btn;
    var defaultLabel = labelEl.textContent;
    var timer = null;

    btn.addEventListener("click", function () {
      var targetSel = btn.getAttribute("data-copy-target");
      var value = targetSel
        ? (document.querySelector(targetSel) || {}).textContent || ""
        : btn.getAttribute("data-copy") || "";
      value = value.trim();
      if (!value) return;

      function onDone() {
        btn.classList.add("is-copied");
        labelEl.textContent = "Copied";
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove("is-copied");
          labelEl.textContent = defaultLabel;
        }, 1800);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(onDone).catch(function () {
          fallbackCopy(value, onDone);
        });
      } else {
        fallbackCopy(value, onDone);
      }
    });
  });

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      cb();
    } catch {
      /* clipboard blocked */
    }
  }
})();
