import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { equalTo, getDatabase, onValue, orderByChild, push, query, ref, serverTimestamp, set } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyArMXfbrH3XqHXiOYkHXoubuhFIziPIBCQ",
  authDomain: "dimu-wedding-invitation-2026.firebaseapp.com",
  databaseURL: "https://dimu-wedding-invitation-2026-default-rtdb.firebaseio.com",
  projectId: "dimu-wedding-invitation-2026",
  storageBucket: "dimu-wedding-invitation-2026.firebasestorage.app",
  messagingSenderId: "857124892462",
  appId: "1:857124892462:web:114eb7563e8295569094bf"
};

const firebaseApp = initializeApp(firebaseConfig);
const database = getDatabase(firebaseApp);
let languageMessages = {};

const params = new URLSearchParams(location.search);
const lang = params.get('lang') || 'en';
const musicUrl = `./assets/sounds/music-${Math.round(Math.random() * 5) + 1}.mp3`;
let audioContext;



// Reset scroll position to top on page load
window.scrollTo({ top: 0 });

// Initialize the app
localize();
connectRsvpForm();
connectInstallPrompt();
listenForApprovedMessages();

// initSlideshow();
// startAnimation();
// startFallingDecorations();

const introVideoWrapper = document.querySelector(".intro-video"),
  introVideo = introVideoWrapper?.querySelector("video");

introVideoWrapper?.addEventListener("click", () => {
  audioContext = new AudioContext();
  audioContext.resume().catch((error) => {
    console.error("Unable to start background audio:", error);
  });
  observeWindowVisibilityChange();

  introVideo.play();

  setTimeout(() => {
    document.body.classList.remove("no-overflow");

    introVideoWrapper.classList.add('fade-out');

    startBackgroundMusic();

    // initSlideshow();
    startAnimation();
    startFallingDecorations();


    setTimeout(() => {
      introVideoWrapper.remove();
      startAutoScroll({ speed: 2, pauseOnInput: true });
    }, 5000)
  }, 5000)
}, { once: true });

async function startBackgroundMusic() {
  try {
    const response = await fetch(musicUrl);
    if (!response.ok) {
      throw new Error(`Music request failed with status ${response.status}`);
    }

    const musicBuffer = await audioContext.decodeAudioData(await response.arrayBuffer());
    const musicSource = audioContext.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.loop = true;
    musicSource.connect(audioContext.destination);
    musicSource.start();
  } catch (error) {
    console.error("Unable to play background music:", error);
  }
}


// Localizing
function localize() {
  fetch(`./languages/${lang}.json`).then(r => r.text()).then(localizeTexts);
  document.documentElement.lang = lang;
  document.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

function localizeTexts(data) {
  data = JSON.parse(data);
  languageMessages = data;
  document.querySelectorAll('[data-lang]').forEach((node) => {
    const langkey = node.getAttribute('data-lang');
    node.innerText = data[langkey];
  })
}

function listenForApprovedMessages() {
  const list = document.querySelector(".congts__list");
  const status = document.querySelector(".congts__status");
  if (!list || !status) return;

  const approvedMessages = query(ref(database, "rsvps"), orderByChild("approved"), equalTo(true));

  onValue(approvedMessages, (snapshot) => {
    let records = [];
    snapshot.forEach((record) => {
      records.push(record.val());
    });
    records.sort((first, second) => (second.timestamp || 0) - (first.timestamp || 0));
    list.replaceChildren(...records.map(createMessageItem));
    status.textContent = records.length
      ? ""
      : languageMessages["messages-empty"] || "No approved messages yet.";
  }, (error) => {
    console.error("Unable to load approved messages:", error);
    list.replaceChildren();
    status.textContent = languageMessages["messages-error"] || "Unable to load messages right now.";
  });
}

function createMessageItem(record) {
  const item = document.createElement("li");
  const avatar = document.createElement("span");
  const username = document.createElement("b");
  const message = document.createElement("p");
  message.dir = "auto";
  const name = typeof record?.username === "string" ? record.username.trim() : "";

  item.className = "congts__item";
  avatar.className = "congts__avatar";
  avatar.textContent = Array.from(name.split(/\s+/).slice(0, 2), (part) => Array.from(part)[0] || "").join(".");
  username.textContent = name;
  message.textContent = typeof record?.message === "string" ? record.message : "";
  item.append(avatar, username, message);

  return item;
}

function connectInstallPrompt() {
  const installButton = document.querySelector(".install-app-button");
  if (!installButton) return;

  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    installButton.classList.remove("hide");
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installButton.classList.add("hide");
  });

  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) {
      return;
    }

    const prompt = deferredPrompt;
    deferredPrompt = null;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") installButton.classList.add("hide");
  });
}

function connectRsvpForm() {
  const form = document.querySelector("#rsvp-form");
  const status = form?.querySelector(".rsvp-status");
  const messageField = form?.querySelector('textarea[name="message"]');

  const resizeMessageField = () => {
    if (!messageField) return;

    messageField.style.height = "auto";
    messageField.style.height = `${messageField.scrollHeight}px`;
  };

  messageField?.addEventListener("input", resizeMessageField);
  resizeMessageField();

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = form.elements.namedItem("name").value.trim();
    const message = form.elements.namedItem("message").value.trim();
    const rsvp = event.submitter?.value;
    const buttons = form.querySelectorAll('button[type="submit"]');

    if (!username || !message || !["yes", "no"].includes(rsvp)) {
      status.textContent = languageMessages["rsvp-error-message"] || "Please complete the form and choose an RSVP option.";
      return;
    }

    buttons.forEach((button) => { button.disabled = true; });
    status.textContent = "";

    try {
      const recordRef = push(ref(database, "rsvps"));
      await set(recordRef, {
        id: recordRef.key,
        timestamp: serverTimestamp(),
        username,
        message,
        approved: false,
        rsvp
      });
      status.textContent = languageMessages["rsvp-success-message"] || "Thank you for your RSVP!";
      form.reset();
      resizeMessageField();
    } catch (error) {
      console.error("Unable to submit RSVP:", error);
      status.textContent = languageMessages["rsvp-error-message"] || "There was an error submitting your RSVP.";
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  });
}


function startAutoScroll({ speed = 2, pauseOnInput = true } = {}) {
  let rafId = null;
  let paused = false;
  let inputFocused = false;

  function step() {
    if (!paused && !inputFocused) {
      window.scrollBy(0, speed);
      const reachedBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
      if (reachedBottom) {
        stop();
        return;
      }
    }
    rafId = requestAnimationFrame(step);
  }

  function pauseTemporarily() {
    if (!pauseOnInput) return;
    paused = true;
    clearTimeout(pauseTemporarily._timer);
    pauseTemporarily._timer = setTimeout(() => {
      paused = false;
    }, 2000);
  }

  function trackInputFocus(event) {
    if (!event.target.matches("input, textarea")) return;
    inputFocused = event.type === "focusin" ||
      (event.relatedTarget instanceof Element && event.relatedTarget.matches("input, textarea"));
  }

  function stop() {
    paused = true;
    clearTimeout(pauseTemporarily._timer);
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("wheel", pauseTemporarily);
    window.removeEventListener("touchstart", pauseTemporarily);
    document.removeEventListener("focusin", trackInputFocus);
    document.removeEventListener("focusout", trackInputFocus);
  }

  if (pauseOnInput) {
    window.addEventListener("wheel", pauseTemporarily, { passive: true });
    window.addEventListener("touchstart", pauseTemporarily, { passive: true });
    document.addEventListener("focusin", trackInputFocus);
    document.addEventListener("focusout", trackInputFocus);
  }

  rafId = requestAnimationFrame(step);
  return { stop, pause: () => (paused = true), resume: () => (paused = false) };
}

// function initSlideshow() {
//   new Splide(".splide", {
//     type: "loop",
//     rewind: true,
//     perPage: 1,
//     perMove: 1,
//     direction: lang === 'ar' ? 'rtl' : 'ltr',
//     autoplay: true,
//     autoPlay: true
//   }).mount();
// }


function startAnimation() {
  applyAnimation("img.invt-ayah", "fadeInUp");
  applyAnimation(".invt-msg", "fadeInUp");
  applyAnimation(".invt-logo", "fadeIn");
  applyAnimation(".invt-groom, .invt-bride", "fadeIn");
  applyAnimation("span.invt-date", "fadeInUp");
  applyAnimation(".invt-portrait", "fadeIn");
}

function startFallingDecorations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const hero = document.querySelector(".hero-section");
  if (!hero) return;

  const layer = document.createElement("div");
  const colors = [
    { fill: "#e9c3b8", vein: "#c99890" },
    { fill: "#d98f94", vein: "#a95a68" }
  ];
  const particleCount = 14;
  layer.className = "falling-decorations";
  layer.setAttribute("aria-hidden", "true");
  hero.append(layer);

  function addParticle() {
    const particle = document.createElement("span");
    const color = colors[Math.floor(Math.random() * colors.length)];
    const width = 9 + Math.random() * 10;
    const duration = 12 + Math.random() * 8;
    const petal = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const body = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const vein = document.createElementNS("http://www.w3.org/2000/svg", "path");

    particle.className = "falling-decoration";
    petal.setAttribute("viewBox", "0 0 20 28");
    petal.setAttribute("width", "100%");
    petal.setAttribute("height", "100%");
    body.setAttribute("d", "M10 0C18 6 20 18 10 28 0 18 2 6 10 0Z");
    body.setAttribute("fill", color.fill);
    vein.setAttribute("d", "M10 3C14 9 14 19 10 26");
    vein.setAttribute("fill", "none");
    vein.setAttribute("stroke", color.vein);
    vein.setAttribute("stroke-width", "1");
    petal.append(body, vein);
    particle.append(petal);
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.width = `${width}px`;
    particle.style.height = `${width * 1.4}px`;
    particle.style.setProperty("--fall-duration", `${duration}s`);
    particle.style.setProperty("--sway", `${20 + Math.random() * 25}px`);
    particle.style.animationDelay = `${-Math.random() * duration}s`;
    layer.append(particle);
  }

  for (let index = 0; index < particleCount; index += 1) addParticle();
}

function applyAnimation(nodes, animation) {
  try {
    document.querySelectorAll(nodes).forEach(el => el.style.animationName = animation);
  }
  catch (e) { console.log(e, nodes, animation); }
}


function observeWindowVisibilityChange() {
  document.addEventListener("visibilitychange", () => {
    const stateChange = document.hidden
      ? audioContext.suspend()
      : audioContext.resume();
    stateChange.catch((error) => {
      console.error("Unable to update background audio state:", error);
    });
  });
}
