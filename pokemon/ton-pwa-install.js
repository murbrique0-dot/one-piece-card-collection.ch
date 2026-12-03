/* TON PWA INSTALL SYSTEM v1.0
   Installation PWA depuis le navigateur — aucun Play Store requis. */
(() => {
  "use strict";
  const config = window.TON_PWA_CONFIG || {};
  const button = document.getElementById(config.installButtonId || "installBtn");
  const help = document.getElementById(config.helpModalId || "installHelp");
  if (!button) return;

  let deferredPrompt = null;
  const isAppleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !window.MSStream;
  const isAndroid = /android/i.test(navigator.userAgent);
  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function showHelp(message) {
    if (help) {
      const title = help.querySelector("h2");
      const paragraphs = help.querySelectorAll(".modalbox p");
      if (title && config.iosTitle) title.textContent = config.iosTitle;
      if (paragraphs[0]) {
        paragraphs[0].textContent = isAppleMobile
          ? (config.iosInstructions || "Dans Safari, utilise Partager puis Ajouter à l’écran d’accueil.")
          : isAndroid
            ? (config.androidInstructions || "Dans Chrome, ouvre le menu puis choisis Installer l’application.")
            : (config.desktopInstructions || "Vérifie le menu ou la barre d’adresse de ton navigateur.");
      }
      if (paragraphs[1]) paragraphs[1].hidden = !isAndroid;
      help.classList.add("open");
    } else {
      const fallback = isAppleMobile
        ? (config.iosInstructions || "Dans Safari, touche Partager puis « Sur l’écran d’accueil ».")
        : isAndroid
          ? (config.androidInstructions || "Dans Chrome, ouvre le menu ⋮ puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».")
          : (config.desktopInstructions || "Utilise le menu ou la barre d’adresse du navigateur si l’installation est proposée.");
      window.alert(message || fallback);
    }
  }

  function refreshButton() {
    if (isStandalone()) {
      button.textContent = "Application déjà installée";
      button.disabled = true;
      button.setAttribute("aria-label", "Application déjà installée");
      return;
    }
    button.disabled = false;
    button.textContent = isAppleMobile
      ? "Installer sur l’écran d’accueil"
      : "⬇ Installer l’application";
    button.removeAttribute("aria-label");
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    refreshButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    refreshButton();
    const status = document.getElementById("status");
    if (status) status.textContent = config.appName
      ? config.appName + " est installée sur cet appareil."
      : "Application installée sur cet appareil.";
  });

  button.addEventListener("click", async () => {
    if (isStandalone()) {
      refreshButton();
      return;
    }
    if (!window.isSecureContext) {
      showHelp("L’installation PWA nécessite une connexion HTTPS.");
      return;
    }
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        const status = document.getElementById("status");
        if (status) status.textContent = choice && choice.outcome === "accepted"
          ? "Demande d’installation acceptée par le navigateur."
          : "Installation annulée. Tu peux réessayer quand tu veux.";
      } catch (error) {
        showHelp("Le navigateur n’a pas pu lancer l’installation. Utilise son menu pour ajouter le site à l’écran d’accueil.");
      }
      refreshButton();
      return;
    }
    showHelp();
  });

  window.addEventListener("pageshow", refreshButton);
  window.matchMedia("(display-mode: standalone)").addEventListener?.("change", refreshButton);
  refreshButton();

  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" })
        .catch(error => {
          console.error("[TON PWA INSTALL SYSTEM] Service worker non enregistré :", error);
        });
    }, { once: true });
  }
})();
