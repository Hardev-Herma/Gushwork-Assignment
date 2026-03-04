/* ══════════════════════════════════════════════════════════════
   script.js  —  Mangalam HDPE Pipes
   Contains ONLY:
     1. Carousel (slide switching + thumbnails + touch swipe)
     2. Carousel Zoom (lens + magnified preview box)
     3. Sticky Header
     4. Mobile Nav Hamburger
══════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   1. CAROUSEL
───────────────────────────────────────────── */
const IMAGES = [
  'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
  'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=800&q=80',
  'https://images.unsplash.com/photo-1565043589221-1a6fd9ae45c7?w=800&q=80',
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&q=80',
];
const ALTS = [
  'HDPE pipe manufacturing — workers processing orange nets',
  'Industrial pipe fitting close-up',
  'Worker operating extrusion machinery',
  'Pipe storage and logistics',
  'Quality inspection of finished pipes',
];

let currentIdx = 0;

const stage = document.getElementById('carouselStage');
const mainImg = document.getElementById('carouselMainImg');
const thumbStrip = document.getElementById('thumbStrip');
const thumbBtns = thumbStrip.querySelectorAll('.carousel__thumb');
const zoomLens = document.getElementById('zoomLens');
const zoomPreview = document.getElementById('zoomPreview');

/* Switch to slide by index */
function goTo(idx) {
  currentIdx = (idx + IMAGES.length) % IMAGES.length;

  /* Fade the main image out → swap src → fade in */
  mainImg.style.opacity = '0';
  setTimeout(() => {
    mainImg.src = IMAGES[currentIdx];
    mainImg.alt = ALTS[currentIdx];
    zoomPreview.style.backgroundImage = `url('${IMAGES[currentIdx]}')`;
    mainImg.style.opacity = '1';
  }, 200);

  /* Sync thumbnail active states */
  thumbBtns.forEach((btn, i) => {
    const active = i === currentIdx;
    btn.classList.toggle('carousel__thumb--active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

/* Arrow buttons */
document.getElementById('prevSlide').addEventListener('click', () => goTo(currentIdx - 1));
document.getElementById('nextSlide').addEventListener('click', () => goTo(currentIdx + 1));

/* Thumbnail clicks */
thumbStrip.addEventListener('click', e => {
  const btn = e.target.closest('.carousel__thumb');
  if (btn) goTo(parseInt(btn.dataset.idx, 10));
});

/* Touch swipe on stage */
let touchStartX = 0;
stage.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].clientX;
}, { passive: true });
stage.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 40) dx < 0 ? goTo(currentIdx + 1) : goTo(currentIdx - 1);
}, { passive: true });


/* ─────────────────────────────────────────────
   2. CAROUSEL ZOOM  (fixed — no glitch)

   HOW IT WORKS
   ────────────
   The zoom preview box (.carousel__zoom-preview) uses
   CSS  background-image + background-size + background-position
   to show a magnified crop of the current image.

   WHY background-position IN PIXELS, NOT PERCENT
   ───────────────────────────────────────────────
   CSS background-position in % does NOT mean
   "offset by X% of the container width".
   It means the X% point of the IMAGE aligns with the
   X% point of the CONTAINER — which causes the zoom
   region to jump/slide incorrectly near the edges.

   Using pixel values avoids this entirely:

     bgW = previewW * SCALE     ← scaled image width
     bgH = previewH * SCALE     ← scaled image height

   We want the cursor position (cx, cy) — expressed as a
   fraction of the stage — to appear at the centre of the
   preview box.  So the background-image must be offset by:

     bgX = -(cx / stageW) * bgW  +  previewW / 2
     bgY = -(cy / stageH) * bgH  +  previewH / 2

   Then clamp so the image never overflows past an edge:
     bgX = clamp(bgX,  previewW - bgW,  0)
     bgY = clamp(bgY,  previewH - bgH,  0)

   SCALE controls the magnification level.
   Larger values = stronger zoom.
───────────────────────────────────────────── */
const ZOOM_SCALE = 2.5;   /* magnification factor */

/* Cache the wrap element — zooming class goes here so CSS
   .carousel-wrap.zooming .carousel__zoom-preview works    */
const carouselWrap = document.getElementById('carouselWrap');

/* Set initial background image */
zoomPreview.style.backgroundImage = `url('${IMAGES[0]}')`;

stage.addEventListener('mouseenter', () => {
  stage.classList.add('zooming');        /* shows the lens    */
  carouselWrap.classList.add('zooming'); /* shows the preview */
});

stage.addEventListener('mouseleave', () => {
  stage.classList.remove('zooming');
  carouselWrap.classList.remove('zooming');
});

stage.addEventListener('mousemove', e => {
  const stageRect = stage.getBoundingClientRect();

  /* Cursor position relative to top-left of stage */
  const cx = e.clientX - stageRect.left;
  const cy = e.clientY - stageRect.top;

  const stageW = stageRect.width;
  const stageH = stageRect.height;

  /* ── 1. Move the lens to follow the cursor ── */
  zoomLens.style.left = cx + 'px';
  zoomLens.style.top = cy + 'px';

  /* ── 2. Compute magnified background for preview box ──
     The preview box is 300 × 300 px (from CSS).
     The background-image is stretched to bgW × bgH.

     We want the pixel under the cursor to appear at the
     centre of the preview box.

     On the scaled image the cursor is at:
       imgX = (cx / stageW) * bgW
       imgY = (cy / stageH) * bgH

     To centre it in the preview box, offset by:
       bgX = previewW/2 - imgX
       bgY = previewH/2 - imgY

     Clamp so the image never scrolls past its own edges.
  */
  const previewW = zoomPreview.offsetWidth;
  const previewH = zoomPreview.offsetHeight;

  const bgW = stageW * ZOOM_SCALE;
  const bgH = stageH * ZOOM_SCALE;

  let bgX = previewW / 2 - (cx / stageW) * bgW;
  let bgY = previewH / 2 - (cy / stageH) * bgH;

  /* Clamp: bgX ∈ [ previewW - bgW , 0 ] */
  bgX = Math.min(0, Math.max(bgX, previewW - bgW));
  bgY = Math.min(0, Math.max(bgY, previewH - bgH));

  zoomPreview.style.backgroundSize = `${bgW}px ${bgH}px`;
  zoomPreview.style.backgroundPosition = `${bgX}px ${bgY}px`;
});


/* ─────────────────────────────────────────────
   3. STICKY HEADER
   Shows after user scrolls past the full height
   of #hero-section (the first fold).
   Uses requestAnimationFrame to avoid layout
   thrashing on every scroll tick.
───────────────────────────────────────────── */
const stickyHeader = document.getElementById('sticky-header');
const heroSection = document.getElementById('hero-section');

let rafPending = false;

function updateSticky() {
  /* Threshold = bottom edge of hero section */
  const threshold = heroSection.offsetTop + heroSection.offsetHeight;

  if (window.scrollY >= threshold) {
    stickyHeader.classList.add('visible');
    stickyHeader.removeAttribute('aria-hidden');
  } else {
    stickyHeader.classList.remove('visible');
    stickyHeader.setAttribute('aria-hidden', 'true');
  }
  rafPending = false;
}

window.addEventListener('scroll', () => {
  if (!rafPending) {
    requestAnimationFrame(updateSticky);
    rafPending = true;
  }
}, { passive: true });

/* Run once on load in case page opens already scrolled */
updateSticky();


/* ─────────────────────────────────────────────
   4. MOBILE NAV HAMBURGER
───────────────────────────────────────────── */
const hamburgerBtn = document.getElementById('hamburgerBtn');
const mobileMenu = document.getElementById('mobile-menu');

hamburgerBtn.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.toggle('open');
  hamburgerBtn.classList.toggle('open', isOpen);
  hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
});