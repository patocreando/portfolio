/* Unified on-demand video player: max 1 active <video> in the entire DOM. */
(function (window, document) {
  "use strict";

  var activeSlot = null;
  var activeVideo = null;

  function hostFor(slot) {
    return slot.closest(
      ".hero-device-wrap, .editorial-media-stack, .project-item, .club-workflow"
    ) || slot.parentElement;
  }

  function clearAncestorTransforms(slot) {
    var node = slot;
    var section = slot.closest("section");
    while (node && node !== document.body) {
      if (node.style) {
        node.style.transform = "";
        node.style.webkitTransform = "";
        node.style.filter = "";
      }
      if (node === section) break;
      node = node.parentElement;
    }
  }

  function releaseVideo(video) {
    if (!video) return;
    try { video.pause(); } catch (err) {}
    try {
      video.removeAttribute("src");
      video.load();
    } catch (err) {}
    if (video.parentNode) video.parentNode.removeChild(video);
  }

  function stopSlot(slot) {
    if (!slot) return;
    var existing = slot.querySelector("video.up-video");
    if (existing) releaseVideo(existing);
    slot.classList.remove("is-playing");
    var host = hostFor(slot);
    if (host) host.classList.remove("is-playing-host");
    if (activeSlot === slot) {
      activeSlot = null;
      activeVideo = null;
      window.__PATO_SOUND_ACTIVE_VIDEO__ = null;
    }
  }

  function stopAll(exceptSlot) {
    if (activeSlot && activeSlot !== exceptSlot) {
      stopSlot(activeSlot);
    }
    var stray = document.querySelectorAll("video.up-video");
    for (var i = 0; i < stray.length; i += 1) {
      var parent = stray[i].closest("[data-up-slot]");
      if (parent && parent !== exceptSlot) stopSlot(parent);
    }
  }

  function buildButton(slot) {
    if (slot.querySelector(".up-play-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "up-play-btn";
    var label = slot.getAttribute("data-video-label") || "Reproducir";
    var meta = slot.getAttribute("data-video-meta") || "9:16 · Con audio";
    btn.setAttribute("aria-label", label);

    var icon = document.createElement("span");
    icon.className = "up-play-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "\u25B6";

    var copy = document.createElement("span");
    copy.className = "up-play-copy";
    var strong = document.createElement("strong");
    strong.textContent = label;
    var small = document.createElement("small");
    small.textContent = meta;
    copy.appendChild(strong);
    copy.appendChild(small);

    btn.appendChild(icon);
    btn.appendChild(copy);
    slot.appendChild(btn);
  }

  function playSlot(slot) {
    if (!slot) return;
    var src = slot.getAttribute("data-src");
    if (!src) return;

    stopAll(slot);
    if (slot.classList.contains("is-playing") && slot.querySelector("video.up-video")) {
      return;
    }

    clearAncestorTransforms(slot);

    var video = document.createElement("video");
    video.className = "up-video";
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.playsInline = true;
    video.controls = true;
    video.preload = "auto";
    video.muted = false;
    video.defaultMuted = false;

    var poster = slot.getAttribute("data-poster") || "";
    if (poster) video.poster = poster;
    var aria = slot.getAttribute("data-video-aria") || slot.getAttribute("data-video-label") || "Video";
    video.setAttribute("aria-label", aria);
    video.src = src;

    slot.classList.add("is-playing");
    var host = hostFor(slot);
    if (host) host.classList.add("is-playing-host");

    slot.appendChild(video);
    activeSlot = slot;
    activeVideo = video;
    window.__PATO_SOUND_ACTIVE_VIDEO__ = video;

    video.addEventListener("ended", function () {
      if (activeSlot === slot) stopSlot(slot);
    });

    try {
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          /* Fallback: if browser blocks unmuted play, start muted with native controls visible. */
          video.muted = true;
          video.defaultMuted = true;
          try {
            var mp = video.play();
            if (mp && typeof mp.catch === "function") mp.catch(function () {});
          } catch (e) {}
        });
      }
    } catch (err) {
      video.muted = true;
    }
  }

  /* Stop the active video when it scrolls out of view (frees RAM, avoids audio off-screen). */
  var viewportObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          var slot = entries[i].target;
          if (!entries[i].isIntersecting && slot === activeSlot) stopSlot(slot);
        }
      }, { threshold: 0 })
    : null;

  /* Muted 3-second loop on hover for project cards (desktop pointers only). */
  var PREVIEW_SECONDS = 3;
  function previewAllowed() {
    if (!window.matchMedia) return false;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    var conn = navigator.connection;
    if (conn && conn.saveData) return false;
    return true;
  }

  function soundPlaying() {
    return Boolean(activeVideo && !activeVideo.paused && !activeVideo.muted);
  }

  function stopPreview(slot) {
    var preview = slot.querySelector("video.up-preview");
    if (preview) releaseVideo(preview);
    slot.classList.remove("is-previewing");
  }

  function startPreview(slot) {
    if (!previewAllowed() || soundPlaying()) return;
    if (slot.classList.contains("is-playing") || slot.querySelector("video.up-preview")) return;
    var src = slot.getAttribute("data-src");
    if (!src) return;
    var preview = document.createElement("video");
    preview.className = "up-preview";
    preview.muted = true;
    preview.defaultMuted = true;
    preview.playsInline = true;
    preview.setAttribute("playsinline", "");
    preview.setAttribute("aria-hidden", "true");
    preview.preload = "auto";
    preview.src = src;
    preview.addEventListener("timeupdate", function () {
      if (preview.currentTime >= PREVIEW_SECONDS) preview.currentTime = 0;
    });
    slot.appendChild(preview);
    slot.classList.add("is-previewing");
    var p = preview.play();
    if (p && typeof p.catch === "function") p.catch(function () { stopPreview(slot); });
  }

  function isCardSlot(slot) {
    return Boolean(slot.closest(".editorial-media-stack, .project-item"));
  }

  /* Opening switcher: buttons with data-opening-src inside the same case swap the slot source. */
  function bindOpenings(root) {
    var groups = root.querySelectorAll("[data-openings]");
    for (var g = 0; g < groups.length; g += 1) {
      (function (group) {
        if (group.dataset.openingsBound === "1") return;
        group.dataset.openingsBound = "1";
        var scope = group.closest("article") || group.parentElement;
        var slot = scope && scope.querySelector("[data-up-slot]");
        if (!slot) return;
        var buttons = group.querySelectorAll("[data-opening-src]");
        for (var b = 0; b < buttons.length; b += 1) {
          buttons[b].addEventListener("click", function (event) {
            var btn = event.currentTarget;
            if (btn.getAttribute("aria-pressed") === "true") return;
            for (var k = 0; k < buttons.length; k += 1) buttons[k].setAttribute("aria-pressed", "false");
            btn.setAttribute("aria-pressed", "true");
            var wasPlaying = slot.classList.contains("is-playing");
            stopPreview(slot);
            stopSlot(slot);
            slot.setAttribute("data-src", btn.getAttribute("data-opening-src"));
            var poster = btn.getAttribute("data-opening-poster");
            if (poster) {
              slot.setAttribute("data-poster", poster);
              var img = slot.querySelector(".up-poster");
              if (img) img.src = poster;
            }
            var meta = btn.getAttribute("data-opening-meta");
            if (meta) {
              slot.setAttribute("data-video-meta", meta);
              var small = slot.querySelector(".up-play-copy small");
              if (small) small.textContent = meta;
            }
            slot.classList.remove("is-swapped");
            void slot.offsetWidth;
            slot.classList.add("is-swapped");
            if (wasPlaying) playSlot(slot);
          });
        }
      })(groups[g]);
    }
  }

  /* Lightweight cursor spotlight across interactive cards (desktop fine pointer + reduced motion safe). */
  function bindCardSpotlight() {
    if (document.documentElement.dataset.spotlightBound === "1") return;
    if (!previewAllowed()) return;
    document.documentElement.dataset.spotlightBound = "1";
    var selector = ".wl-card, .editorial-case, .project-item, .service-card, .pricing-pack";
    document.addEventListener("pointermove", function (event) {
      var target = event.target instanceof Element ? event.target.closest(selector) : null;
      if (!target) return;
      var rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", (event.clientX - rect.left).toFixed(1) + "px");
      target.style.setProperty("--my", (event.clientY - rect.top).toFixed(1) + "px");
    }, { passive: true });
  }

  function bindSlot(slot) {
    if (!slot) return;
    buildButton(slot);
    if (slot.dataset.upBound === "1") return;
    slot.dataset.upBound = "1";
    slot.addEventListener("click", function (event) {
      if (slot.classList.contains("is-playing")) return;
      event.preventDefault();
      event.stopPropagation();
      stopPreview(slot);
      playSlot(slot);
    });
    if (isCardSlot(slot)) {
      if (!slot.querySelector(".up-preview-pill")) {
        var pill = document.createElement("span");
        pill.className = "up-preview-pill";
        pill.setAttribute("aria-hidden", "true");
        pill.textContent = "Preview 3 s · Sin audio";
        slot.appendChild(pill);
      }
      slot.addEventListener("mouseenter", function () { startPreview(slot); });
      slot.addEventListener("mouseleave", function () { stopPreview(slot); });
    }
    if (viewportObserver) viewportObserver.observe(slot);
  }

  function init() {
    var slots = document.querySelectorAll("[data-up-slot]");
    for (var i = 0; i < slots.length; i += 1) {
      bindSlot(slots[i]);
    }
    bindOpenings(document);
    bindCardSpotlight();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopAll(null);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.UnifiedPlayer = {
    init: init,
    bindSlot: bindSlot,
    playSlot: playSlot,
    stopSlot: stopSlot,
    stopAll: stopAll,
    getActiveVideo: function () { return activeVideo; }
  };
})(window, document);
