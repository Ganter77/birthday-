(() => {
  "use strict";

  const screens = [...document.querySelectorAll("[data-screen]")];
  const toast = document.getElementById("toast");
  const stageDots = [...document.querySelectorAll(".stage-dots span")];
  let toastTimer;
  let currentScreen = "home";

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 1900);
  }

  function setScreen(id, options = {}) {
    const { push = true } = options;
    const target = screens.find((screen) => screen.dataset.screen === id);
    if (!target) return;

    screens.forEach((screen) => {
      const active = screen === target;
      screen.classList.toggle("is-active", active);
      screen.setAttribute("aria-hidden", active ? "false" : "true");
    });
    currentScreen = id;

    if (push) {
      history.pushState({ screen: id }, "", `#${id}`);
    } else {
      history.replaceState({ screen: id }, "", `#${id}`);
    }

    if (id === "surprise") setStage(1);
    if (id === "message") resetLetter();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function setStage(number) {
    document.querySelectorAll("[data-stage]").forEach((stage) => {
      const active = Number(stage.dataset.stage) === number;
      stage.hidden = !active;
      stage.classList.toggle("is-current", active);
    });
    stageDots.forEach((dot, index) => dot.classList.toggle("active", index === number - 1));
  }

  function resetLetter() {
    const paper = document.getElementById("letterPaper");
    const scene = document.getElementById("letterScene");
    const openButton = document.getElementById("openLetter");
    const closeButton = document.getElementById("closeLetter");
    const hint = document.getElementById("letterHint");
    paper?.classList.remove("is-open");
    scene?.classList.remove("is-open");
    if (openButton) openButton.hidden = false;
    if (closeButton) closeButton.hidden = true;
    if (hint) hint.hidden = false;
    if (openButton) openButton.setAttribute("aria-expanded", "false");
    if (scene) {
      scene.setAttribute("aria-pressed", "false");
      scene.setAttribute("role", "button");
    }
  }

  function openLetter() {
    const paper = document.getElementById("letterPaper");
    const scene = document.getElementById("letterScene");
    const openButton = document.getElementById("openLetter");
    const closeButton = document.getElementById("closeLetter");
    const hint = document.getElementById("letterHint");
    if (!paper || paper.classList.contains("is-open")) return;
    paper.classList.add("is-open");
    scene?.classList.add("is-open");
    if (openButton) {
      openButton.hidden = true;
      openButton.setAttribute("aria-expanded", "true");
    }
    if (closeButton) closeButton.hidden = false;
    if (hint) hint.hidden = true;
    scene?.setAttribute("aria-pressed", "true");
  }

  document.addEventListener("click", (event) => {
    const navButton = event.target.closest("[data-go]");
    if (navButton) {
      setScreen(navButton.dataset.go);
      return;
    }

    const stageButton = event.target.closest("[data-stage-next]");
    if (stageButton) {
      setStage(Number(stageButton.dataset.stageNext));
      return;
    }

    const letterTrigger = event.target.closest("[data-letter-open]");
    if (letterTrigger) {
      openLetter();
      return;
    }

    const heartButton = event.target.closest("[data-heart]");
    if (heartButton) {
      heartButton.classList.toggle("is-loved");
      showToast(heartButton.classList.contains("is-loved") ? "A little heart for you ♡" : "A heart, always ♡");
    }
  });

  document.getElementById("closeLetter")?.addEventListener("click", resetLetter);

  document.getElementById("letterScene")?.addEventListener("keydown", (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLetter();
    }
  });

  window.addEventListener("popstate", (event) => {
    const id = event.state?.screen || "home";
    setScreen(id, { push: false });
  });

  // A few slow petals add movement without making the page busy.
  const petalField = document.getElementById("petalField");
  if (petalField && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < 8; i += 1) {
      const petal = document.createElement("span");
      petal.className = "petal";
      petal.style.left = `${8 + Math.random() * 84}%`;
      petal.style.animationDuration = `${17 + Math.random() * 15}s`;
      petal.style.animationDelay = `${-Math.random() * 28}s`;
      petal.style.opacity = `${0.12 + Math.random() * 0.16}`;
      petalField.appendChild(petal);
    }
  }

  const initialScreen = location.hash.slice(1);
  const validInitial = screens.some((screen) => screen.dataset.screen === initialScreen) ? initialScreen : "home";
  setScreen(validInitial, { push: false });
})();
