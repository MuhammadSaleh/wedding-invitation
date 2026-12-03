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
const audio = new Audio(`./assets/sounds/music-${Math.round(Math.random() * 5) + 1}.mp3`)



// Reset scroll position to top on page load
window.scrollTo({ top: 0 });

// Localizing
localize();
connectRsvpForm();
connectInstallPrompt();
listenForApprovedMessages();

// initSlideshow();
startAnimation();

const introVideoWrapper = document.querySelector(".intro-video"),
  introVideo = introVideoWrapper?.querySelector("video");

introVideoWrapper?.addEventListener("click", (e) => {
  introVideo.play();

  setTimeout(() => {
    document.body.classList.remove("no-overflow");

    introVideoWrapper.classList.add('fade-out');

    audio.play();
    audio.loop = true;

    // initSlideshow();
    startAnimation();
    observeWindowVisibilityChange();

    setTimeout(() => {
      introVideoWrapper.remove();
      startAutoScroll({ speed: 1 });
    }, 5000)
  }, 5000)
}, { once: true });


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

  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  ) {
    installButton.hidden = true;
    return;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installButton.hidden = true;
  });

  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) {
      return;
    }

    const prompt = deferredPrompt;
    deferredPrompt = null;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") installButton.hidden = true;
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

  function step() {
    if (!paused) {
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
    }, 1500);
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
  }

  if (pauseOnInput) {
    window.addEventListener("wheel", pauseTemporarily, { passive: true });
    window.addEventListener("touchstart", pauseTemporarily, { passive: true });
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
function applyAnimation(nodes, animation) {
  try {
    document.querySelectorAll(nodes).forEach(el => el.style.animationName = animation);
  }
  catch (e) { console.log(e, nodes, animation); }
}


function observeWindowVisibilityChange() {
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden && !audio.paused) {
      audio.pause();
    } else if (!document.hidden && audio.paused) {
      try {
        await audio.play();
      } catch (e) {
        console.log("Error resuming audio:", e);
      }
    }
  });
}
