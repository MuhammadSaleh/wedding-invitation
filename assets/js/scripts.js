// introVideo();
window.scrollTo({ top: 0 });

const introVideoWrapper = document.querySelector(".intro-video"),
  introVideo = introVideoWrapper?.querySelector("video");

introVideoWrapper?.addEventListener("click", (e) => {
  introVideo.play();

  setTimeout(() => {
    document.body.classList.remove("no-overflow");

    introVideoWrapper.classList.add('fade-out');

    startMusic();
    initSlideshow();

    setTimeout(() => {
      introVideoWrapper.remove();
      startAutoScroll({ speed: 0.5 })
    }, 2000)
  }, 5000)
}, { once: true });



function startMusic() {
  const audio = new Audio('./assets/music.mp3')
  audio.play();
}

const targetDate = new Date("2026-12-26T19:00:00+02:00");

function updateCountdown() {
  const remaining = targetDate.getTime() - Date.now();

  if (remaining <= 0) {
    document.querySelector("#days").textContent = "0";
    document.querySelector("#hours").textContent = "0";
    document.querySelector("#minutes").textContent = "0";
    return;
  }

  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);

  document.querySelector("#days").textContent = String(days);
  document.querySelector("#hours").textContent = String(hours);
  document.querySelector("#minutes").textContent = String(minutes);
}

// updateCountdown();
// setInterval(updateCountdown, 60000);

const form = document.querySelector("#rsvpForm");
const status = document.querySelector("#formStatus");

function reservationForm() {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = new FormData(form).get("name").trim();
    status.textContent = `شكرًا ${name}، تم تسجيل تأكيد حضورك.`;
  });

  const declineButton = document.querySelector("#declineButton");
  declineButton.addEventListener("click", () => {
    const nameInput = form.elements.name;
    const name = nameInput.value.trim();
    status.textContent = name ? `شكرًا ${name}، نأسف لعدم حضورك وسنفتقدك.` : "شكرًا، نأسف لعدم حضورك وسنفتقدك.";
  });

  document.querySelectorAll(".message-avatar").forEach((button) => {
    button.addEventListener("click", () => {
      button.blur();
    });
  });

}

function startAutoScroll({ speed = 1, pauseOnInput = true } = {}) {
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

// Usage:
// const scroller = startAutoScroll({ speed: 1.5 });
// Stop later: scroller.stop();




function initSlideshow() {
  new Splide(".splide", {
    type: "loop",
    rewind: true,
    perPage: 1,
    perMove: 1,
    direction: 'rtl',
    autoplay: true,
    autoPlay: true
  }).mount();
}



// Localizing
function localize() {
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang') || 'en';

  fetch(`./languages/${lang}.json`).then(r => r.text()).then(localizeTexts);
  document.documentElement.lang = lang;
  document.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
function localizeTexts(data) {
  data = JSON.parse(data);
  document.querySelectorAll('[data-lang]').forEach((node) => {
    const langkey = node.getAttribute('data-lang');
    node.innerText = data[langkey];
  })
}
localize();