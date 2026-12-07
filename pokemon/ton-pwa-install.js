/* TON PWA INSTALL SYSTEM v2.0 — installation Android, iOS et ordinateur */
(() => {
  "use strict";
  const config = window.TON_PWA_CONFIG || {};
  const button = document.getElementById(config.installButtonId || "installBtn");
  const help = document.getElementById(config.helpModalId || "installHelp");
  if (!button) return;

  let deferredPrompt = null;
  const ua = navigator.userAgent || "";
  const isAppleMobile = /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
  const isAndroid = /android/i.test(ua);
  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function setStatus(message) {
    const status = document.getElementById(config.statusId || "status");
    if (status) status.textContent = message;
  }
  function closeHelp() {
    if (help) help.classList.remove("open");
  }
  function showHelp(message) {
    if (!help) {
      window.alert(message || (isAndroid
        ? (config.androidInstructions || "Ouvre le menu de Chrome puis choisis Installer l’application.")
        : isAppleMobile
          ? (config.iosInstructions || "Dans Safari, touche Partager puis Sur l’écran d’accueil.")
          : (config.desktopInstructions || "Utilise le menu du navigateur pour installer l’application.")));
      return;
    }
    const title = help.querySelector("h2");
    const paragraphs = help.querySelectorAll(".modalbox p");
    if (title && config.iosTitle) title.textContent = config.iosTitle;
    if (paragraphs[0]) {
      paragraphs[0].textContent = message || (isAppleMobile
        ? (config.iosInstructions || "Dans Safari, touche Partager puis « Sur l’écran d’accueil ».")
        : isAndroid
          ? (config.androidInstructions || "Ouvre ce site dans Chrome, puis le menu ⋮ et choisis « Installer l’application ».")
          : (config.desktopInstructions || "Utilise le menu ou la barre d’adresse de ton navigateur si l’installation est proposée."));
    }
    if (paragraphs[1]) paragraphs[1].hidden = !isAndroid;
    help.classList.add("open");
  }

  const closeButton = document.getElementById(config.closeButtonId || "closeInstallHelp");
  if (closeButton) closeButton.addEventListener("click", closeHelp);
  if (help) help.addEventListener("click", event => {
    if (event.target === help) closeHelp();
  });

  function refreshButton() {
    button.disabled = false;
    button.textContent = isStandalone()
      ? "Application déjà installée ✓"
      : (isAppleMobile ? "Ajouter à l’écran d’accueil" : "⬇ Installer l’application");
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    refreshButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    refreshButton();
    setStatus((config.appName || "Application") + " : installation confirmée par le navigateur.");
  });

  button.addEventListener("click", async () => {
    if (isStandalone()) {
      setStatus((config.appName || "Application") + " est déjà installée sur cet appareil.");
      return;
    }
    if (!window.isSecureContext) {
      showHelp("L’installation nécessite une adresse HTTPS sécurisée.");
      return;
    }
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        setStatus(choice && choice.outcome === "accepted"
          ? "Demande d’installation acceptée par le navigateur."
          : "Installation annulée. Tu peux réessayer quand tu veux.");
      } catch (error) {
        showHelp("Le navigateur n’a pas pu ouvrir la fenêtre d’installation. Utilise le menu de Chrome.");
      }
      refreshButton();
      return;
    }
    showHelp();
  });

  refreshButton();

  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
        if (registration.update) registration.update().catch(() => {});
      } catch (error) {
        console.error("[TON PWA INSTALL SYSTEM] Service worker non enregistré :", error);
      }
    }, { once: true });
  }
})();