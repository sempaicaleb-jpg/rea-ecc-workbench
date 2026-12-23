const header = document.querySelector('#site-header');
const menuToggle = document.querySelector('#menu-toggle');
const siteNav = document.querySelector('#site-nav');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
}

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  siteNav.classList.remove('is-open');
  header.classList.remove('menu-active');
  document.body.classList.remove('menu-open');
}

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  siteNav.classList.toggle('is-open', !isOpen);
  header.classList.toggle('menu-active', !isOpen);
  document.body.classList.toggle('menu-open', !isOpen);
});

siteNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('resize', () => {
  if (window.innerWidth > 900) closeMenu();
});
updateHeader();

const carousel = document.querySelector('#collection-stage');
const carouselSlides = Array.from(carousel.querySelectorAll('.car-slide'));
const carouselDots = Array.from(document.querySelectorAll('[data-carousel-to]'));
const carouselCurrent = document.querySelector('#carousel-current');
let currentSlide = 0;
let carouselTimer;

function showCarouselSlide(index) {
  currentSlide = (index + carouselSlides.length) % carouselSlides.length;
  carouselSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === currentSlide;
    slide.hidden = !isActive;
    slide.classList.toggle('is-active', isActive);
    slide.setAttribute('aria-hidden', String(!isActive));
  });
  carouselDots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === currentSlide;
    dot.classList.toggle('is-active', isActive);
    dot.setAttribute('aria-pressed', String(isActive));
  });
  carouselCurrent.textContent = String(currentSlide + 1).padStart(2, '0');
}

function stopCarousel() {
  window.clearInterval(carouselTimer);
}

function startCarousel() {
  stopCarousel();
  if (reduceMotion.matches) return;
  carouselTimer = window.setInterval(() => showCarouselSlide(currentSlide + 1), 7000);
}

document.querySelectorAll('[data-carousel]').forEach((button) => {
  button.addEventListener('click', () => {
    const direction = button.dataset.carousel === 'next' ? 1 : -1;
    showCarouselSlide(currentSlide + direction);
    startCarousel();
  });
});

carouselDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    showCarouselSlide(Number(dot.dataset.carouselTo));
    startCarousel();
  });
});

carousel.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showCarouselSlide(currentSlide + (event.key === 'ArrowRight' ? 1 : -1));
  startCarousel();
});

carousel.addEventListener('mouseenter', stopCarousel);
carousel.addEventListener('mouseleave', startCarousel);
carousel.addEventListener('focusin', stopCarousel);
carousel.addEventListener('focusout', (event) => {
  if (!carousel.contains(event.relatedTarget)) startCarousel();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCarousel();
  else startCarousel();
});

showCarouselSlide(0);
startCarousel();

const experienceDialog = document.querySelector('#experience-dialog');
const openExperience = document.querySelector('#open-experience');
const closeExperience = document.querySelector('#close-experience');
const experienceSlides = Array.from(experienceDialog.querySelectorAll('.dialog-slide'));
const experienceDots = Array.from(experienceDialog.querySelectorAll('[data-experience-to]'));
let currentExperienceSlide = 0;
let experienceTimer;

function showExperienceSlide(index) {
  currentExperienceSlide = (index + experienceSlides.length) % experienceSlides.length;
  experienceSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === currentExperienceSlide;
    slide.hidden = !isActive;
    slide.classList.toggle('is-active', isActive);
  });
  experienceDots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === currentExperienceSlide;
    dot.classList.toggle('is-active', isActive);
    dot.setAttribute('aria-pressed', String(isActive));
  });
}

function stopExperience() {
  window.clearInterval(experienceTimer);
}

function startExperience() {
  stopExperience();
  if (reduceMotion.matches) return;
  experienceTimer = window.setInterval(() => showExperienceSlide(currentExperienceSlide + 1), 4500);
}

openExperience.addEventListener('click', () => {
  showExperienceSlide(0);
  if (!experienceDialog.open) experienceDialog.showModal();
  startExperience();
});

closeExperience.addEventListener('click', () => experienceDialog.close());

experienceDialog.addEventListener('close', stopExperience);
experienceDialog.addEventListener('click', (event) => {
  if (event.target === experienceDialog) experienceDialog.close();
});
experienceDialog.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showExperienceSlide(currentExperienceSlide + (event.key === 'ArrowRight' ? 1 : -1));
  startExperience();
});

experienceDialog.querySelectorAll('[data-experience]').forEach((button) => {
  button.addEventListener('click', () => {
    const direction = button.dataset.experience === 'next' ? 1 : -1;
    showExperienceSlide(currentExperienceSlide + direction);
    startExperience();
  });
});

experienceDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    showExperienceSlide(Number(dot.dataset.experienceTo));
    startExperience();
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();
