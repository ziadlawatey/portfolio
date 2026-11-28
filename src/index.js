const header = document.querySelector("header");
const backToTop = document.querySelector(".back-to-top");
const footer = document.querySelector("footer");

function updateHeader() {
  header.classList.toggle("scrolled", header.getBoundingClientRect().top <= 13);
}

function updateScroll() {
  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;

  const threshold = scrollableHeight * 0.4;

  backToTop.classList.toggle("show", window.scrollY > threshold);

  const footerRect = footer.getBoundingClientRect();
  const bottomGap = 20;

  const overlap = window.innerHeight - footerRect.top;

  backToTop.style.bottom = `${Math.max(30, overlap + bottomGap)}px`;
}

window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("scroll", updateScroll, { passive: true });

window.addEventListener("resize", updateScroll);

updateHeader();
updateScroll();
