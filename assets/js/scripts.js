const params = new URLSearchParams(location.search);
const lang = params.get('lang') || 'en';
const audio = new Audio(`./assets/sounds/music-${Math.round(Math.random() * 5) + 1}.mp3`)



// Reset scroll position to top on page load
window.scrollTo({ top: 0 });

// Localizing
localize();

// initSlideshow();
// startAnimation();

const introVideoWrapper = document.querySelector(".intro-video"),
  introVideo = introVideoWrapper?.querySelector("video");

introVideoWrapper?.addEventListener("click", (e) => {
  introVideo.play();

  setTimeout(() => {
    document.body.classList.remove("no-overflow");

    introVideoWrapper.classList.add('fade-out');

    audio.play();
    audio.loop = true;

    initSlideshow();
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
  document.querySelectorAll('[data-lang]').forEach((node) => {
    const langkey = node.getAttribute('data-lang');
    node.innerText = data[langkey];
  })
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

function initSlideshow() {
  new Splide(".splide", {
    type: "loop",
    rewind: true,
    perPage: 1,
    perMove: 1,
    direction: lang === 'ar' ? 'rtl' : 'ltr',
    autoplay: true,
    autoPlay: true
  }).mount();
}

// setTimeout(() => startAnimation(), 1e3)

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
