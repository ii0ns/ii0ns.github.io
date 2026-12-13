/* ============================================================
   Portfolio behaviour: theme, language, nav, scroll reveal
   Language model: content is authored twice, wrapped in
   [data-lang="fr"] / [data-lang="en"]; CSS shows the active one
   based on <html lang>. JS only flips the attribute + persists.
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Theme ---------- */
  var THEME_KEY = "ys-theme";
  function effectiveTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  }
  function syncThemeUI(theme) {
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(theme === "light"));
      var label = theme === "light" ? "Activer le mode sombre" : "Activer le mode clair";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    });
  }
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);   // explicit override
    syncThemeUI(theme);
  }
  var savedTheme = store.get(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
  } else {
    root.removeAttribute("data-theme");        // no choice stored → follow the system
    syncThemeUI(effectiveTheme());
  }
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
      if (!store.get(THEME_KEY)) syncThemeUI(e.matches ? "dark" : "light");
    });
  }

  /* ---------- Language ---------- */
  var LANG_KEY = "ys-lang";
  var META = {
    fr: {
      title: "Younes Sahraoui — Élève ingénieur en cybersécurité & réseaux",
      desc: "Portfolio de Younes Sahraoui, élève ingénieur en informatique spécialisé en cybersécurité, infrastructure réseau et IA appliquée à la sécurité."
    },
    en: {
      title: "Younes Sahraoui — Cybersecurity & network engineering student",
      desc: "Portfolio of Younes Sahraoui, computer engineering student focused on cybersecurity, network infrastructure and AI applied to security."
    }
  };
  function applyLang(lang) {
    if (lang !== "fr" && lang !== "en") lang = "fr";
    root.setAttribute("lang", lang);
    var m = META[lang];
    if (m) {
      var pageTitle = document.body.getAttribute("data-page-title-" + lang);
      document.title = pageTitle || m.title;
      var md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", m.desc);
    }
    document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang-btn") === lang));
    });
    // swap any element carrying explicit bilingual attribute values
    document.querySelectorAll("[data-href-fr]").forEach(function (el) {
      var v = el.getAttribute("data-href-" + lang);
      if (v) el.setAttribute("href", v);
    });
    buildTOC();
  }

  /* ---------- Article table of contents (scroll-spy + expand on hover) ---------- */
  function slugify(s) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "section";
  }
  var tocObserver = null;
  function buildTOC() {
    var old = document.querySelector(".article-toc");
    if (old) old.remove();
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    var prose = document.querySelector(".prose");
    if (!prose) return;
    var lang = root.getAttribute("lang") === "en" ? "en" : "fr";
    var heads = Array.prototype.filter.call(prose.querySelectorAll("h2"), function (h) {
      var dl = h.getAttribute("data-lang"); return !dl || dl === lang;
    });
    if (heads.length < 3) return;
    var nav = document.createElement("nav");
    nav.className = "article-toc";
    nav.setAttribute("aria-label", lang === "en" ? "On this page" : "Sur cette page");
    var head = document.createElement("div");
    head.className = "toc-head";
    head.textContent = lang === "en" ? "On this page" : "Sur cette page";
    nav.appendChild(head);
    var ul = document.createElement("ul");
    var links = [], byId = {};
    heads.forEach(function (h, i) {
      if (!h.id) h.id = slugify(h.textContent) + "-" + i;
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.innerHTML = '<span class="toc-tick"></span><span class="toc-label"></span>';
      a.querySelector(".toc-label").textContent = h.textContent;
      var li = document.createElement("li");
      li.appendChild(a); ul.appendChild(li);
      links.push(a); byId[h.id] = a;
    });
    nav.appendChild(ul);
    document.body.appendChild(nav);
    tocObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (x) { x.classList.remove("is-active"); });
          if (byId[en.target.id]) byId[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    heads.forEach(function (h) { tocObserver.observe(h); });
    if (links[0]) links[0].classList.add("is-active");
    // reveal the rail only once the page header is scrolled past, so the labels never overlap it
    var anchor = document.querySelector(".article-head");
    if (anchor && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        nav.classList.toggle("show", !es[0].isIntersecting);
      }).observe(anchor);
    } else {
      nav.classList.add("show");
    }
  }
  applyLang(store.get(LANG_KEY) || "fr");

  /* ---------- CV language menu ---------- */
  function closeCvMenus(except) {
    document.querySelectorAll(".cv-dropdown:not([hidden])").forEach(function (dd) {
      if (dd === except) return;
      dd.setAttribute("hidden", "");
      var t = dd.closest(".cv-menu").querySelector("[data-cv-toggle]");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }

  /* ---------- Toggle wiring ---------- */
  document.addEventListener("click", function (e) {
    var cvBtn = e.target.closest("[data-cv-toggle]");
    if (cvBtn) {
      var dd = cvBtn.closest(".cv-menu").querySelector(".cv-dropdown");
      var willOpen = dd.hasAttribute("hidden");
      closeCvMenus(dd);
      if (willOpen) { dd.removeAttribute("hidden"); cvBtn.setAttribute("aria-expanded", "true"); }
      else { dd.setAttribute("hidden", ""); cvBtn.setAttribute("aria-expanded", "false"); }
      return;
    }
    // any other click (menu item included) closes open CV menus, then falls through
    closeCvMenus(null);

    var tBtn = e.target.closest("[data-theme-toggle]");
    if (tBtn) {
      var next = effectiveTheme() === "light" ? "dark" : "light";
      store.set(THEME_KEY, next);
      applyTheme(next);
      return;
    }
    var lBtn = e.target.closest("[data-lang-btn]");
    if (lBtn) {
      var lang = lBtn.getAttribute("data-lang-btn");
      store.set(LANG_KEY, lang);
      applyLang(lang);
      return;
    }
    var nav = e.target.closest("[data-nav-toggle]");
    if (nav) {
      var links = document.getElementById("nav-links");
      if (links) {
        var open = links.classList.toggle("open");
        nav.setAttribute("aria-expanded", String(open));
      }
      return;
    }
    // close mobile nav after selecting a link
    if (e.target.closest("#nav-links a")) {
      var nl = document.getElementById("nav-links");
      if (nl) nl.classList.remove("open");
      var nt = document.querySelector("[data-nav-toggle]");
      if (nt) nt.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeCvMenus(null);
  });

  /* ---------- Sticky header shadow ---------- */
  var header = document.querySelector(".site-header, .subnav");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Active section in nav ---------- */
  var navMap = {};
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (a) {
    navMap[a.getAttribute("href").slice(1)] = a;
  });
  var sections = Object.keys(navMap).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = navMap[en.target.id];
        if (!a) return;
        if (en.isIntersecting) {
          document.querySelectorAll(".nav-links a").forEach(function (x) { x.removeAttribute("aria-current"); });
          a.setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------- Year ---------- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = String(new Date().getFullYear());
})();
