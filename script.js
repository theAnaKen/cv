/* ==========================================================================
   ANUBHAV PORTFOLIO - INTERACTIVE SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // 0. Theme Toggle (Dark theme by default)
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const storedTheme = localStorage.getItem('portfolio-theme');
  const initialTheme = storedTheme ? storedTheme : 'dark'; // Dark theme default

  document.documentElement.setAttribute('data-theme', initialTheme);
  updateThemeToggleUi(initialTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
      updateThemeToggleUi(next);
    });
  }

  function updateThemeToggleUi(theme) {
    if (!themeToggleBtn) return;
    const isDark = theme === 'dark';
    themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    themeToggleBtn.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  // 1. Navigation & Scroll Snapping State Variables
  let isSnapping = false;
  let lastScrollTop = 0;
  let snapTimeout = null;
  let smoothRafId = null;
  let smoothCurrentY = window.pageYOffset || document.documentElement.scrollTop || 0;
  let smoothTargetY = smoothCurrentY;
  let lastWheelFrameTime = 0;

  const cancelSmoothWheel = () => {
    if (smoothRafId !== null) {
      cancelAnimationFrame(smoothRafId);
      smoothRafId = null;
    }
    document.documentElement.style.scrollBehavior = '';
    const nowY = window.pageYOffset || document.documentElement.scrollTop || 0;
    smoothCurrentY = nowY;
    smoothTargetY = nowY;
  };

  const stickyNavbar = document.getElementById('stickyNavbar');
  const scrollIndicatorBtn = document.getElementById('scrollIndicatorBtn');
  const skillsSection = document.getElementById('skills');
  const navBrand = document.querySelector('.nav-brand');

  // Haptic vibration matching the playful "tun tunnn" cadence
  const triggerHaptic = () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        // [40ms tap for "tun", 60ms brief pause, 85ms pulse for "tunnn"]
        navigator.vibrate([40, 60, 85]);
      }
    } catch (e) {
      // Graceful fallback if haptics are unsupported or disabled
    }
  };

  // Web Audio API: Playful sad "tun tunnn" / fail sound effect
  let failAudioCtx = null;

  const playFailSound = () => {
    // Trigger haptic vibration on devices with vibration support
    triggerHaptic();

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!failAudioCtx) {
        failAudioCtx = new AudioCtx();
      }
      if (failAudioCtx.state === 'suspended') {
        failAudioCtx.resume();
      }

      const now = failAudioCtx.currentTime;

      // Master volume (gentle and subtle)
      const master = failAudioCtx.createGain();
      master.gain.setValueAtTime(0.18, now);
      master.connect(failAudioCtx.destination);

      // --- Note 1: "Tun" (short, slight drop) ---
      const osc1 = failAudioCtx.createOscillator();
      const gain1 = failAudioCtx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.exponentialRampToValueAtTime(190, now + 0.12);

      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.75, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc1.connect(gain1);
      gain1.connect(master);
      osc1.start(now);
      osc1.stop(now + 0.16);

      // --- Note 2: "Tunnn..." (lower, comedic sad downward droop) ---
      const t2 = now + 0.15;
      const osc2 = failAudioCtx.createOscillator();
      const gain2 = failAudioCtx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(160, t2);
      osc2.frequency.exponentialRampToValueAtTime(125, t2 + 0.38);

      gain2.gain.setValueAtTime(0.001, t2);
      gain2.gain.linearRampToValueAtTime(0.8, t2 + 0.03);
      gain2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.42);

      osc2.connect(gain2);
      gain2.connect(master);
      osc2.start(t2);
      osc2.stop(t2 + 0.45);
    } catch (e) {
      // Audio context graceful fallback if blocked by browser policy
    }
  };

  // Expose on window for easy testing in console: window.playFailSound() and window.triggerHaptic()
  window.playFailSound = playFailSound;
  window.triggerHaptic = triggerHaptic;

  // Trigger subtle "already here" feedback animation on any nav button or element
  const triggerAlreadyHereAnimation = (el) => {
    const targetEl = el || navBrand;
    if (!targetEl) return;
    targetEl.classList.remove('already-top');
    void targetEl.offsetWidth; // Force reflow to re-trigger if clicked repeatedly
    targetEl.classList.add('already-top');

    // Play playful "tun tunnn" fail sound
    playFailSound();

    if (targetEl._alreadyTopTimer) {
      clearTimeout(targetEl._alreadyTopTimer);
    }
    targetEl._alreadyTopTimer = setTimeout(() => {
      targetEl.classList.remove('already-top');
    }, 550);
  };

  const triggerAlreadyTopAnimation = () => triggerAlreadyHereAnimation(navBrand);

  // Function to smoothly scroll above the navbar to the very top (Hero landing)
  const scrollToTop = (callback) => {
    cancelSmoothWheel();
    isSnapping = true;
    if (snapTimeout) {
      clearTimeout(snapTimeout);
      snapTimeout = null;
    }

    const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
    if (currentScroll <= 15) {
      isSnapping = false;
      triggerAlreadyTopAnimation();
      if (typeof callback === 'function') callback();
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    const startTime = Date.now();
    const checkArrival = setInterval(() => {
      const current = window.pageYOffset || document.documentElement.scrollTop;
      if (current <= 2 || Date.now() - startTime > 1200) {
        isSnapping = false;
        lastScrollTop = 0;
        clearInterval(checkArrival);
        if (current <= 2 && typeof callback === 'function') {
          callback();
        }
      }
    }, 40);
  };

  // Function to smoothly scroll to any section target without being hijacked by hero scroll snap
  const smoothScrollToTarget = (targetElement) => {
    if (!targetElement) return;

    cancelSmoothWheel();
    isSnapping = true;
    if (snapTimeout) {
      clearTimeout(snapTimeout);
      snapTimeout = null;
    }

    const navbarHeight = stickyNavbar ? stickyNavbar.offsetHeight : 70;
    const elementRect = targetElement.getBoundingClientRect();
    const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
    const targetPosition = Math.max(0, Math.round(elementRect.top + currentScroll - navbarHeight));

    window.scrollTo({
      top: targetPosition,
      behavior: 'smooth'
    });

    const startTime = Date.now();
    const checkArrival = setInterval(() => {
      const current = window.pageYOffset || document.documentElement.scrollTop;
      if (Math.abs(current - targetPosition) <= 4 || Date.now() - startTime > 1400) {
        isSnapping = false;
        lastScrollTop = current;
        clearInterval(checkArrival);
      }
    }, 40);
  };

  if (scrollIndicatorBtn) {
    scrollIndicatorBtn.addEventListener('click', () => {
      if (skillsSection) {
        const navbarHeight = stickyNavbar ? stickyNavbar.offsetHeight : 70;
        const elementRect = skillsSection.getBoundingClientRect();
        const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
        const targetPosition = Math.max(0, Math.round(elementRect.top + currentScroll - navbarHeight));
        if (Math.abs(currentScroll - targetPosition) <= 35) {
          triggerAlreadyHereAnimation(scrollIndicatorBtn);
          return;
        }
        smoothScrollToTarget(skillsSection);
      }
    });
  }

  // 2. Intersection Observer for Dynamic Sticky Navbar Multi-Section Highlighting
  const navLinks = document.querySelectorAll('.nav-link');
  const activeSections = new Set();
  
  const targetMap = [
    { id: 'skills', key: 'skills' },
    { id: 'education', key: 'education' },
    { id: 'co-curricular', key: 'co-curricular' },
    { id: 'interests', key: 'interests' },
    { id: 'contact', key: 'contact' }
  ];

  function updateActiveNavLinks() {
    navLinks.forEach(link => {
      const sectionKey = link.getAttribute('data-section');
      if (activeSections.has(sectionKey)) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  const observerOptions = {
    root: null,
    rootMargin: '-5% 0px -15% 0px',
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const targetId = entry.target.getAttribute('id');
      const targetObj = targetMap.find(item => item.id === targetId);
      
      if (targetObj) {
        if (entry.isIntersecting) {
          activeSections.add(targetObj.key);
        } else {
          activeSections.delete(targetObj.key);
        }
      }
    });
    updateActiveNavLinks();
  }, observerOptions);

  // Observe all target section elements
  targetMap.forEach(target => {
    const el = document.getElementById(target.id);
    if (el) {
      observer.observe(el);
    }
  });

  // 3. Mobile Navigation Toggle
  const mobileToggle = document.getElementById('mobileToggle');
  const navMenu = document.getElementById('navMenu');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('open');
    });

    // Close menu when link clicked
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
      });
    });
  }

  // 4. Smooth Anchor Scrolling adjustment for Sticky Navbar height with "Already Here" feedback
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;
      
      const currentScroll = window.pageYOffset || document.documentElement.scrollTop;

      if (targetId === '#hero') {
        e.preventDefault();
        if (currentScroll <= 15) {
          triggerAlreadyHereAnimation(this);
          if (navBrand && this !== navBrand) triggerAlreadyHereAnimation(navBrand);
          return;
        }
        scrollToTop();
        return;
      }

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        const navbarHeight = stickyNavbar ? stickyNavbar.offsetHeight : 70;
        const elementRect = targetElement.getBoundingClientRect();
        const targetPosition = Math.max(0, Math.round(elementRect.top + currentScroll - navbarHeight));
        const distanceToTarget = Math.abs(currentScroll - targetPosition);

        // If user is already at this section (within 35px of target top):
        if (distanceToTarget <= 35) {
          triggerAlreadyHereAnimation(this);
          return;
        }

        smoothScrollToTarget(targetElement);
      }
    });
  });

  // Explicit click handler: clicking the name / logo anywhere in navbar scrolls to the top or triggers subtle animation if already there
  if (navBrand) {
    navBrand.addEventListener('click', function (e) {
      e.preventDefault();
      const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
      const hero = document.getElementById('hero');
      const heroHeight = hero ? hero.offsetHeight : window.innerHeight;

      // If already at or very near the top of the hero section
      if (currentScroll <= 15) {
        triggerAlreadyTopAnimation();
        return;
      }

      // If within upper hero section, smoothly snap to 0 and trigger feedback on arrival
      if (currentScroll < heroHeight * 0.45) {
        scrollToTop(() => {
          triggerAlreadyTopAnimation();
        });
        return;
      }

      scrollToTop();
    });
  }

  // Brand Logo Helper (Option 1: 'signature' [30%], Option 2: 'hollow' [70%])
  // Allows testing or manual switching in DevTools via window.setBrandLogo('signature') or window.setBrandLogo('hollow')
  window.setBrandLogo = function (mode) {
    if (navBrand && (mode === 'signature' || mode === 'hollow')) {
      navBrand.setAttribute('data-brand-mode', mode);
      console.log(`[Brand Logo] Switched to: ${mode} (${mode === 'signature' ? 'Option 1: Calligraphy Signature (30%)' : 'Option 2: Hollow Outlined Text (70%)'})`);
    }
  };

  // Ensure attribute is set in case inline script was skipped
  if (navBrand && !navBrand.hasAttribute('data-brand-mode')) {
    const isSignature = Math.random() < 0.3;
    navBrand.setAttribute('data-brand-mode', isSignature ? 'signature' : 'hollow');
  }

  // 5. Scroll Snap Assist — hero only (no snapping once navbar reaches top or below)

  window.addEventListener('scroll', () => {
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const hero = document.getElementById('hero');
    const heroHeight = hero ? hero.offsetHeight : window.innerHeight;

    // Below hero or navbar at the top: NEVER snap!
    if (currentScrollTop >= heroHeight - 5) {
      if (snapTimeout) {
        clearTimeout(snapTimeout);
        snapTimeout = null;
      }
      lastScrollTop = currentScrollTop;
      return;
    }

    if (isSnapping) {
      lastScrollTop = currentScrollTop;
      return;
    }

    const isScrollingDown = currentScrollTop > lastScrollTop;
    const snapThreshold = heroHeight * 0.45; // Halfway mark between top and navbar

    // Immediate snap on halfway scroll downwards (0 wait time)
    if (isScrollingDown && currentScrollTop >= snapThreshold) {
      if (snapTimeout) {
        clearTimeout(snapTimeout);
        snapTimeout = null;
      }
      cancelSmoothWheel();
      isSnapping = true;
      window.scrollTo({ top: heroHeight, behavior: 'smooth' });
      setTimeout(() => { isSnapping = false; }, 600);
      lastScrollTop = currentScrollTop;
      return;
    }

    // Immediate snap on halfway scroll upwards towards top (0 wait time)
    if (!isScrollingDown && currentScrollTop <= snapThreshold && currentScrollTop > 0 && lastScrollTop > snapThreshold) {
      if (snapTimeout) {
        clearTimeout(snapTimeout);
        snapTimeout = null;
      }
      cancelSmoothWheel();
      isSnapping = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => { isSnapping = false; }, 600);
      lastScrollTop = currentScrollTop;
      return;
    }

    // Wait until wheel glide settles before snapping hero back or forward
    clearTimeout(snapTimeout);
    snapTimeout = setTimeout(() => {
      const scrolledNow = window.pageYOffset || document.documentElement.scrollTop;

      // Guard: ignore while smooth wheel glide is actively animating or below hero
      if (scrolledNow >= heroHeight - 5 || isSnapping || smoothRafId !== null) {
        return;
      }

      cancelSmoothWheel();
      isSnapping = true;
      if (scrolledNow >= snapThreshold) {
        window.scrollTo({ top: heroHeight, behavior: 'smooth' });
      } else if (scrolledNow > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        isSnapping = false;
        return;
      }
      setTimeout(() => { isSnapping = false; }, 600);
    }, 160);

    lastScrollTop = currentScrollTop;
  }, { passive: true });

  // 6. Certificate Pop-up Lightbox Modal
  const certModal = document.getElementById('certificateModal');
  const certImg = document.getElementById('certificateImg');
  const certCloseBtn = document.getElementById('certificateCloseBtn');
  const certBackdrop = document.getElementById('certificateBackdrop');
  const certButtons = document.querySelectorAll('.btn-certificate');
  let lastFocusedElement = null;

  function openCertificate(imageSrc, altText, medSrc, lqipSrc, aspect) {
    if (!certModal || !certImg) return;
    lastFocusedElement = document.activeElement;
    if (aspect) {
      certImg.style.setProperty('--cert-ar', aspect);
    } else {
      certImg.style.removeProperty('--cert-ar');
    }
    certImg.alt = altText || 'Certificate Preview';

    if (window.__upgradeProgressiveImg && (lqipSrc || medSrc)) {
      window.__upgradeProgressiveImg(certImg, {
        lqip: lqipSrc || medSrc || imageSrc,
        med: medSrc || '',
        full: imageSrc
      });
    } else {
      certImg.removeAttribute('data-img-stage');
      certImg.src = imageSrc;
    }

    certModal.classList.add('active');
    certModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (certCloseBtn) {
      certCloseBtn.focus();
    }
  }

  function closeCertificate() {
    if (!certModal) return;
    certModal.classList.remove('active');
    certModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedElement) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  certButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const certSrc = btn.getAttribute('data-certificate') || './assets/events/internico.webp';
      const certMed = btn.getAttribute('data-certificate-med') || '';
      const certLqip = btn.getAttribute('data-certificate-lqip') || '';
      const certAr = btn.getAttribute('data-certificate-ar') || '';
      const certTitle = btn.getAttribute('data-title') || 'Certificate';
      openCertificate(certSrc, certTitle, certMed, certLqip, certAr);
    });
  });

  if (certCloseBtn) {
    certCloseBtn.addEventListener('click', closeCertificate);
  }

  if (certBackdrop) {
    certBackdrop.addEventListener('click', closeCertificate);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && certModal && certModal.classList.contains('active')) {
      closeCertificate();
    }
  });

  // --------------------------------------------------------------------------
  // 6B. CV PDF Preview Lightbox Modal
  // --------------------------------------------------------------------------
  const pdfBtn = document.getElementById('pdfDownloadBtn');
  const pdfModal = document.getElementById('pdfModal');
  const pdfDialog = pdfModal ? pdfModal.querySelector('.pdf-dialog') : null;
  const pdfBackdrop = document.getElementById('pdfBackdrop');
  const pdfCloseBtn = document.getElementById('pdfCloseBtn');
  const pdfModalBody = document.getElementById('pdfModalBody');
  const pdfCanvasContainer = document.getElementById('pdfCanvasContainer');
  const pdfLoadingState = document.getElementById('pdfLoadingState');
  const pdfFallbackFrame = document.getElementById('pdfFallbackFrame');
  const pdfZoomControls = document.getElementById('pdfZoomControls');
  const pdfZoomOutBtn = document.getElementById('pdfZoomOutBtn');
  const pdfZoomInBtn = document.getElementById('pdfZoomInBtn');
  const pdfZoomResetBtn = document.getElementById('pdfZoomResetBtn');
  const PDF_URL = './assets/pdf.pdf';
  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const MIN_ZOOM = 0.5;
  const MAX_ZOOM = 2.5;
  const ZOOM_STEP = 0.25;
  let pdfDocCache = null;
  let pdfBaseWidth = 0;
  let pdfLastContainerW = 0;
  let pdfLastViewportW = 0;
  let pdfZoom = 1.0;
  let pdfRenderedZoom = 1.0;
  let pdfRenderToken = 0;
  let pdfUsingFallback = false;
  let pdfLastFocused = null;
  let endPinchGesture = () => {};
  let resetTrackpadZoom = () => {};

  function clampZoom(value) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
  }

  function getSafePdfUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const parsed = new URL(rawUrl, location.href);
      if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
        return parsed.href;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function navigatePdfDestination(dest) {
    if (!pdfDocCache || !pdfCanvasContainer || !pdfModalBody) return;
    try {
      const resolved = typeof dest === 'string'
        ? await pdfDocCache.getDestination(dest)
        : dest;
      if (!Array.isArray(resolved) || !resolved[0]) return;
      const pageIndex = typeof resolved[0] === 'number'
        ? resolved[0]
        : await pdfDocCache.getPageIndex(resolved[0]);
      const targetWrapper = pdfCanvasContainer.querySelectorAll('.pdf-page-wrapper')[pageIndex];
      if (targetWrapper) {
        targetWrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch {
      // Ignore unresolvable internal destination
    }
  }

  function createPdfLinkLayer(annotations, baseViewport) {
    const linkLayer = document.createElement('div');
    linkLayer.className = 'pdf-link-layer';

    if (!Array.isArray(annotations) || baseViewport.width <= 0 || baseViewport.height <= 0) {
      return linkLayer;
    }

    annotations.forEach((ann) => {
      if (ann.subtype !== 'Link' || !Array.isArray(ann.rect) || ann.rect.length < 4) return;

      const safeUrl = getSafePdfUrl(ann.url || ann.unsafeUrl);
      const hasDest = Boolean(ann.dest);
      if (!safeUrl && !hasDest) return;

      const [x1, y1, x2, y2] = baseViewport.convertToViewportRectangle(ann.rect);
      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      if (width <= 0 || height <= 0) return;

      const link = document.createElement('a');
      link.className = 'pdf-link-annotation';
      link.draggable = false;
      link.style.left = `${(left / baseViewport.width) * 100}%`;
      link.style.top = `${(top / baseViewport.height) * 100}%`;
      link.style.width = `${(width / baseViewport.width) * 100}%`;
      link.style.height = `${(height / baseViewport.height) * 100}%`;

      if (safeUrl) {
        link.href = safeUrl;
        const isWebUrl = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
        if (isWebUrl) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        link.setAttribute('aria-label', safeUrl);
        link.title = safeUrl;
      } else {
        link.href = '#';
        link.setAttribute('aria-label', 'Jump to section in PDF');
        link.addEventListener('click', (e) => {
          e.preventDefault();
          navigatePdfDestination(ann.dest);
        });
      }

      linkLayer.appendChild(link);
    });

    return linkLayer;
  }

  function syncPdfBaseWidth() {
    const vw = window.innerWidth;
    if (vw <= 600) {
      if (pdfModalBody && (pdfModalBody.clientWidth !== pdfLastContainerW || !pdfBaseWidth)) {
        const bodyStyle = getComputedStyle(pdfModalBody);
        const hPad = (parseFloat(bodyStyle.paddingLeft) || 0) + (parseFloat(bodyStyle.paddingRight) || 0);
        pdfBaseWidth = Math.min(Math.max(240, pdfModalBody.clientWidth - hPad), 780);
        pdfLastContainerW = pdfModalBody.clientWidth;
      }
    } else if (pdfModalBody && (vw !== pdfLastViewportW || !pdfBaseWidth)) {
      const bodyStyle = getComputedStyle(pdfModalBody);
      const hPad = (parseFloat(bodyStyle.paddingLeft) || 0) + (parseFloat(bodyStyle.paddingRight) || 0);
      const baselineDialogW = Math.min(vw * 0.9, 920);
      const availW = Math.floor(baselineDialogW - 12 - hPad);
      pdfBaseWidth = Math.min(Math.max(240, availW), 780);
      pdfLastContainerW = pdfModalBody.clientWidth;
    }
    pdfLastViewportW = vw;
    return pdfBaseWidth || 740;
  }

  function syncPdfDialogWidth(displayW) {
    if (!pdfDialog) return;
    const vw = window.innerWidth;
    if (vw <= 600 || pdfUsingFallback || pdfZoom <= 1.001) {
      pdfDialog.style.width = '';
      pdfDialog.style.maxWidth = '';
      return;
    }
    const bodyStyle = pdfModalBody ? getComputedStyle(pdfModalBody) : null;
    const hPad = bodyStyle
      ? (parseFloat(bodyStyle.paddingLeft) || 0) + (parseFloat(bodyStyle.paddingRight) || 0)
      : 40;
    const baseDialogW = Math.min(920, Math.round(vw * 0.9));
    const maxViewportW = Math.round(vw * 0.95);
    const targetDialogW = Math.ceil(displayW + hPad + 14);
    const expandedW = Math.min(maxViewportW, Math.max(baseDialogW, targetDialogW));
    pdfDialog.style.width = `${expandedW}px`;
    pdfDialog.style.maxWidth = `${expandedW}px`;
  }

  function updateZoomUI() {
    if (pdfZoomControls) pdfZoomControls.hidden = pdfUsingFallback;
    if (pdfZoomResetBtn) pdfZoomResetBtn.textContent = `${Math.round(pdfZoom * 100)}%`;
    if (pdfZoomOutBtn) pdfZoomOutBtn.disabled = pdfZoom <= MIN_ZOOM + 0.001;
    if (pdfZoomInBtn) pdfZoomInBtn.disabled = pdfZoom >= MAX_ZOOM - 0.001;
  }

  function updatePanState() {
    if (!pdfModalBody) return;
    if (pdfUsingFallback) {
      pdfModalBody.classList.remove('is-pannable', 'is-grabbing');
      return;
    }
    const canPan = pdfZoom > 1.001 ||
      pdfModalBody.scrollWidth > pdfModalBody.clientWidth + 1 ||
      pdfModalBody.scrollHeight > pdfModalBody.clientHeight + 1;
    pdfModalBody.classList.toggle('is-pannable', canPan);
    if (!canPan) pdfModalBody.classList.remove('is-grabbing');
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.async = true;
      const timer = setTimeout(() => reject(new Error('PDF.js timeout')), 3500);
      s.onload = () => {
        clearTimeout(timer);
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('pdfjsLib missing'));
        }
      };
      s.onerror = () => {
        clearTimeout(timer);
        reject(new Error('PDF.js failed to load'));
      };
      document.head.appendChild(s);
    });
  }

  function showPdfIframeFallback() {
    pdfUsingFallback = true;
    syncPdfDialogWidth(0);
    updateZoomUI();
    updatePanState();
    if (pdfLoadingState) pdfLoadingState.hidden = true;
    if (pdfCanvasContainer) pdfCanvasContainer.hidden = true;
    if (pdfFallbackFrame) {
      if (!pdfFallbackFrame.getAttribute('src')) {
        pdfFallbackFrame.setAttribute('src', `${PDF_URL}#toolbar=0&navpanes=0&view=FitH`);
      }
      pdfFallbackFrame.hidden = false;
    }
  }

  async function renderPdfPages(scrollMode = 'none') {
    if (!pdfCanvasContainer) return;
    if (location.protocol === 'file:') {
      showPdfIframeFallback();
      return;
    }

    const token = ++pdfRenderToken;
    updateZoomUI();

    let scrollXRatio = 0.5;
    let scrollYRatio = 0;
    if (scrollMode === 'ratio' && pdfModalBody) {
      const maxX = Math.max(1, pdfModalBody.scrollWidth - pdfModalBody.clientWidth);
      const maxY = Math.max(1, pdfModalBody.scrollHeight - pdfModalBody.clientHeight);
      scrollXRatio = maxX > 1 ? pdfModalBody.scrollLeft / maxX : 0.5;
      scrollYRatio = maxY > 1 ? pdfModalBody.scrollTop / maxY : 0;
    }

    if (!pdfDocCache && pdfLoadingState) {
      pdfLoadingState.hidden = false;
    }

    try {
      if (!pdfDocCache) {
        const pdfjsLib = await loadPdfJs();
        pdfDocCache = await pdfjsLib.getDocument(PDF_URL).promise;
        if (token !== pdfRenderToken) return;
      }

      const displayW = Math.round(syncPdfBaseWidth() * pdfZoom);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      const frag = document.createDocumentFragment();
      for (let pageNum = 1; pageNum <= pdfDocCache.numPages; pageNum++) {
        const page = await pdfDocCache.getPage(pageNum);
        if (token !== pdfRenderToken) return;

        const baseViewport = page.getViewport({ scale: 1 });
        // Cap pixel scale cleanly so huge zoom stays razor-sharp without blowing mobile GPU canvas limits
        const rawScale = (displayW / baseViewport.width) * dpr;
        const maxSafeScale = Math.sqrt(12000000 / Math.max(1, baseViewport.width * baseViewport.height));
        const renderScale = Math.max(1, Math.min(rawScale, maxSafeScale));
        const viewport = page.getViewport({ scale: renderScale });

        const pageWrapper = document.createElement('div');
        pageWrapper.className = 'pdf-page-wrapper';
        pageWrapper.style.width = `${displayW}px`;

        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-page-canvas';
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        pageWrapper.appendChild(canvas);

        const ctx = canvas.getContext('2d', { alpha: false });
        const [, annotations] = await Promise.all([
          page.render({ canvasContext: ctx, viewport }).promise,
          page.getAnnotations().catch(() => [])
        ]);
        if (token !== pdfRenderToken) return;

        pageWrapper.appendChild(createPdfLinkLayer(annotations, baseViewport));
        frag.appendChild(pageWrapper);
      }

      pdfUsingFallback = false;
      pdfRenderedZoom = pdfZoom;
      updateZoomUI();
      if (pdfLoadingState) pdfLoadingState.hidden = true;
      if (pdfFallbackFrame) pdfFallbackFrame.hidden = true;
      pdfCanvasContainer.innerHTML = '';
      pdfCanvasContainer.appendChild(frag);
      pdfCanvasContainer.hidden = false;
      syncPdfDialogWidth(displayW);

      if (scrollMode === 'ratio' && pdfModalBody) {
        const maxX = Math.max(0, pdfModalBody.scrollWidth - pdfModalBody.clientWidth);
        const maxY = Math.max(0, pdfModalBody.scrollHeight - pdfModalBody.clientHeight);
        pdfModalBody.scrollLeft = Math.round(maxX * scrollXRatio);
        pdfModalBody.scrollTop = Math.round(maxY * scrollYRatio);
      }
      updatePanState();
    } catch (err) {
      if (token === pdfRenderToken) {
        showPdfIframeFallback();
      }
    }
  }

  function setPdfZoom(nextZoom) {
    const clamped = clampZoom(nextZoom);
    if (Math.abs(clamped - pdfZoom) < 0.001) return;
    pdfZoom = clamped;
    renderPdfPages('ratio');
  }

  function openPdfModal() {
    if (!pdfModal) return;
    pdfLastFocused = document.activeElement;
    pdfModal.classList.add('active');
    pdfModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    updateZoomUI();
    const needsRender =
      !pdfCanvasContainer ||
      pdfCanvasContainer.childElementCount === 0 ||
      window.innerWidth !== pdfLastViewportW ||
      (window.innerWidth <= 600 && pdfModalBody && pdfModalBody.clientWidth !== pdfLastContainerW);
    if (needsRender) {
      renderPdfPages('none');
    } else if (!pdfUsingFallback) {
      syncPdfDialogWidth(Math.round(syncPdfBaseWidth() * pdfZoom));
    }
    if (pdfCloseBtn) pdfCloseBtn.focus();
  }

  function closePdfModal() {
    if (!pdfModal) return;
    endPinchGesture(false);
    resetTrackpadZoom();
    pdfModal.classList.remove('active');
    pdfModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (pdfModalBody) pdfModalBody.classList.remove('is-grabbing', 'is-pinching');
    if (pdfLastFocused) {
      pdfLastFocused.focus();
      pdfLastFocused = null;
    }
  }

  // Mouse click-and-drag panning and two-finger touch pinch-to-zoom inside PDF preview
  if (pdfModalBody) {
    let isPanning = false;
    let panStartedOnLink = false;
    let panMoved = false;
    let suppressNextLinkClick = false;
    let panStartX = 0;
    let panStartY = 0;
    let panStartScrollLeft = 0;
    let panStartScrollTop = 0;

    pdfModalBody.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (!pdfModalBody.classList.contains('is-pannable')) return;
      isPanning = true;
      panStartedOnLink = Boolean(e.target.closest('.pdf-link-annotation'));
      panMoved = false;
      suppressNextLinkClick = false;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panStartScrollLeft = pdfModalBody.scrollLeft;
      panStartScrollTop = pdfModalBody.scrollTop;
      if (!panStartedOnLink) {
        pdfModalBody.classList.add('is-grabbing');
        e.preventDefault();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!isPanning) return;
      const dx = e.clientX - panStartX;
      const dy = e.clientY - panStartY;
      if (!panMoved) {
        if (Math.hypot(dx, dy) >= 4) {
          panMoved = true;
          suppressNextLinkClick = true;
          pdfModalBody.classList.add('is-grabbing');
        } else if (panStartedOnLink) {
          return;
        }
      }
      pdfModalBody.scrollLeft = panStartScrollLeft - dx;
      pdfModalBody.scrollTop = panStartScrollTop - dy;
    });

    const stopPanning = () => {
      if (!isPanning) return;
      isPanning = false;
      pdfModalBody.classList.remove('is-grabbing');
      if (panMoved) {
        setTimeout(() => { suppressNextLinkClick = false; }, 0);
      }
    };

    pdfModalBody.addEventListener('click', (e) => {
      if (suppressNextLinkClick && e.target.closest('.pdf-link-annotation')) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextLinkClick = false;
      }
    }, true);

    window.addEventListener('pointerup', stopPanning);
    window.addEventListener('pointercancel', stopPanning);
    window.addEventListener('blur', stopPanning);

    let isPinching = false;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let pinchAnchorX = 0.5;
    let pinchAnchorY = 0;

    const getTouchDistance = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const getTouchMidpoint = (t1, t2) => ({
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2,
    });

    const captureZoomAnchor = (clientX, clientY) => {
      if (pdfUsingFallback || !pdfCanvasContainer || pdfCanvasContainer.hidden) return null;
      const firstCanvas = pdfCanvasContainer.querySelector('.pdf-page-canvas');
      if (!firstCanvas) return null;
      const canvasRect = firstCanvas.getBoundingClientRect();
      const listRect = pdfCanvasContainer.getBoundingClientRect();
      return {
        anchorX: canvasRect.width > 0 ? (clientX - canvasRect.left) / canvasRect.width : 0.5,
        anchorY: listRect.height > 0 ? (clientY - listRect.top) / listRect.height : 0,
      };
    };

    const applyLiveZoomAtAnchor = (nextZoom, anchorX, anchorY, clientX, clientY) => {
      const firstCanvas = pdfCanvasContainer.querySelector('.pdf-page-canvas');
      if (!firstCanvas) return false;
      ++pdfRenderToken; // Prevent stale async HiDPI renders from overwriting live gesture state
      pdfZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(nextZoom * 1000) / 1000));
      updateZoomUI();

      const targetW = Math.round(syncPdfBaseWidth() * pdfZoom);
      pdfCanvasContainer.querySelectorAll('.pdf-page-wrapper').forEach((wrapper) => {
        wrapper.style.width = `${targetW}px`;
      });
      syncPdfDialogWidth(targetW);

      const newCanvasRect = firstCanvas.getBoundingClientRect();
      const newListRect = pdfCanvasContainer.getBoundingClientRect();
      pdfModalBody.scrollLeft += (newCanvasRect.left + anchorX * newCanvasRect.width) - clientX;
      pdfModalBody.scrollTop += (newListRect.top + anchorY * newListRect.height) - clientY;
      updatePanState();
      return true;
    };

    const startPinch = (e) => {
      if (e.touches.length !== 2) return false;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const mid = getTouchMidpoint(t1, t2);
      const anchor = captureZoomAnchor(mid.x, mid.y);
      if (!anchor) return false;

      if (e.cancelable) e.preventDefault();
      ++pdfRenderToken; // Cancel any pending HiDPI render while fingers resize live canvases
      syncPdfBaseWidth();

      isPinching = true;
      pinchStartDist = Math.max(10, getTouchDistance(t1, t2));
      pinchStartZoom = pdfZoom;
      pinchAnchorX = anchor.anchorX;
      pinchAnchorY = anchor.anchorY;
      pdfModalBody.classList.add('is-pinching');
      return true;
    };

    endPinchGesture = (rerender = true) => {
      if (!isPinching) return;
      isPinching = false;
      pdfModalBody.classList.remove('is-pinching');
      if (rerender && Math.abs(pdfZoom - pdfRenderedZoom) >= 0.005) {
        renderPdfPages('keep');
      }
    };

    pdfModalBody.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        startPinch(e);
      } else if (isPinching && e.touches.length !== 2) {
        endPinchGesture(true);
      }
    }, { passive: false });

    pdfModalBody.addEventListener('touchmove', (e) => {
      if (pdfUsingFallback || !pdfCanvasContainer || pdfCanvasContainer.hidden) return;
      if (e.touches.length !== 2) {
        if (isPinching) endPinchGesture(true);
        return;
      }
      if (!isPinching && !startPinch(e)) return;

      if (e.cancelable) e.preventDefault();
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = getTouchDistance(t1, t2);
      const mid = getTouchMidpoint(t1, t2);
      applyLiveZoomAtAnchor(pinchStartZoom * (dist / pinchStartDist), pinchAnchorX, pinchAnchorY, mid.x, mid.y);
    }, { passive: false });

    const onTouchEnd = (e) => {
      if (isPinching && e.touches.length < 2) {
        endPinchGesture(true);
      }
    };

    pdfModalBody.addEventListener('touchend', onTouchEnd, { passive: true });
    pdfModalBody.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('blur', () => {
      endPinchGesture(true);
      resetTrackpadZoom();
    });

    // Laptop trackpad pinch-to-zoom (Ctrl + wheel / Safari gesture events) scoped strictly to open PDF modal
    let wheelAnchor = null;
    let wheelAnchorClientX = 0;
    let wheelAnchorClientY = 0;
    let wheelRenderTimer = null;
    let sawCtrlWheelInGesture = false;
    let gestureStartZoom = 1.0;
    let gestureAnchor = null;

    resetTrackpadZoom = () => {
      clearTimeout(wheelRenderTimer);
      wheelRenderTimer = null;
      wheelAnchor = null;
      gestureAnchor = null;
      sawCtrlWheelInGesture = false;
    };

    const schedulePinchHiDpiRender = () => {
      clearTimeout(wheelRenderTimer);
      wheelRenderTimer = setTimeout(() => {
        wheelRenderTimer = null;
        wheelAnchor = null;
        if (Math.abs(pdfZoom - pdfRenderedZoom) >= 0.005 && pdfModal && pdfModal.classList.contains('active')) {
          renderPdfPages('keep');
        }
      }, 140);
    };

    const getFocalPointForModal = (clientX, clientY) => {
      const bodyRect = pdfModalBody.getBoundingClientRect();
      const insideBody =
        clientX >= bodyRect.left && clientX <= bodyRect.right &&
        clientY >= bodyRect.top && clientY <= bodyRect.bottom;
      return insideBody
        ? { x: clientX, y: clientY }
        : { x: bodyRect.left + bodyRect.width / 2, y: bodyRect.top + bodyRect.height / 2 };
    };

    if (pdfModal) {
      pdfModal.addEventListener('wheel', (e) => {
        if (!pdfModal.classList.contains('active') || !e.ctrlKey) return;
        e.preventDefault();
        sawCtrlWheelInGesture = true;

        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 16;
        else if (e.deltaMode === 2) dy *= 240;
        if (Math.abs(dy) < 0.01) return;

        // Keep trackpad pinch smooth and continuous while bounding discrete mouse-wheel notches
        const clampedDy = Math.max(-28, Math.min(28, dy));
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((pdfZoom * Math.exp(-clampedDy * 0.008)) * 1000) / 1000));
        if (Math.abs(nextZoom - pdfZoom) < 0.0005) return;
        const pt = getFocalPointForModal(e.clientX, e.clientY);

        if (!wheelAnchor || Math.abs(pt.x - wheelAnchorClientX) > 2 || Math.abs(pt.y - wheelAnchorClientY) > 2) {
          wheelAnchor = captureZoomAnchor(pt.x, pt.y);
          wheelAnchorClientX = pt.x;
          wheelAnchorClientY = pt.y;
        }
        if (!wheelAnchor) return;

        if (applyLiveZoomAtAnchor(nextZoom, wheelAnchor.anchorX, wheelAnchor.anchorY, pt.x, pt.y)) {
          schedulePinchHiDpiRender();
        }
      }, { passive: false });

      // macOS Safari desktop trackpad pinch sends proprietary gesture events
      pdfModal.addEventListener('gesturestart', (e) => {
        if (!pdfModal.classList.contains('active')) return;
        e.preventDefault();
        sawCtrlWheelInGesture = false;
        gestureStartZoom = pdfZoom;
        const pt = typeof e.clientX === 'number' && typeof e.clientY === 'number'
          ? getFocalPointForModal(e.clientX, e.clientY)
          : getFocalPointForModal(-1, -1);
        gestureAnchor = captureZoomAnchor(pt.x, pt.y);
      }, { passive: false });

      pdfModal.addEventListener('gesturechange', (e) => {
        if (!pdfModal.classList.contains('active')) return;
        e.preventDefault();
        if (sawCtrlWheelInGesture || !gestureAnchor || typeof e.scale !== 'number') return;
        const pt = typeof e.clientX === 'number' && typeof e.clientY === 'number'
          ? getFocalPointForModal(e.clientX, e.clientY)
          : getFocalPointForModal(-1, -1);
        applyLiveZoomAtAnchor(gestureStartZoom * e.scale, gestureAnchor.anchorX, gestureAnchor.anchorY, pt.x, pt.y);
      }, { passive: false });

      pdfModal.addEventListener('gestureend', (e) => {
        if (!pdfModal.classList.contains('active')) return;
        e.preventDefault();
        gestureAnchor = null;
        if (!sawCtrlWheelInGesture && Math.abs(pdfZoom - pdfRenderedZoom) >= 0.005) {
          renderPdfPages('keep');
        }
        sawCtrlWheelInGesture = false;
      }, { passive: false });
    }
  }

  if (pdfBtn) {
    pdfBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openPdfModal();
    });
  }
  if (pdfCloseBtn) pdfCloseBtn.addEventListener('click', closePdfModal);
  if (pdfBackdrop) pdfBackdrop.addEventListener('click', closePdfModal);
  if (pdfZoomOutBtn) pdfZoomOutBtn.addEventListener('click', () => setPdfZoom(pdfZoom - ZOOM_STEP));
  if (pdfZoomInBtn) pdfZoomInBtn.addEventListener('click', () => setPdfZoom(pdfZoom + ZOOM_STEP));
  if (pdfZoomResetBtn) pdfZoomResetBtn.addEventListener('click', () => setPdfZoom(1.0));

  document.addEventListener('keydown', (e) => {
    if (!pdfModal || !pdfModal.classList.contains('active')) return;
    if (e.key === 'Escape') {
      closePdfModal();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setPdfZoom(pdfZoom + ZOOM_STEP);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      setPdfZoom(pdfZoom - ZOOM_STEP);
    } else if (e.key === '0') {
      e.preventDefault();
      setPdfZoom(1.0);
    }
  });

  let pdfResizeRaf = 0;
  window.addEventListener('resize', () => {
    if (!pdfModal || !pdfModal.classList.contains('active') || pdfUsingFallback) return;
    cancelAnimationFrame(pdfResizeRaf);
    pdfResizeRaf = requestAnimationFrame(() => {
      const displayW = Math.round(syncPdfBaseWidth() * pdfZoom);
      if (pdfCanvasContainer) {
        pdfCanvasContainer.querySelectorAll('.pdf-page-wrapper').forEach((wrapper) => {
          wrapper.style.width = `${displayW}px`;
        });
      }
      syncPdfDialogWidth(displayW);
      updatePanState();
    });
  });



  // --------------------------------------------------------------------------
  // 7. Scroll-Based Reveal Animations (Reversible on Scroll Up)
  // --------------------------------------------------------------------------
  const revealElements = document.querySelectorAll('.scroll-reveal');
  
  if ('IntersectionObserver' in window && revealElements.length > 0) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
        } else {
          // Reverses animation when scrolling up/out of view
          entry.target.classList.remove('is-revealed');
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -40px 0px',
      threshold: 0.12
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // Internal scroll observer for .events-scroll-container
    const eventsScrollBox = document.querySelector('.events-scroll-container');
    if (eventsScrollBox) {
      const internalObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
          }
        });
      }, {
        root: eventsScrollBox,
        threshold: 0.1
      });
      eventsScrollBox.querySelectorAll('.scroll-reveal').forEach(el => internalObserver.observe(el));
    }
  } else {
    revealElements.forEach(el => el.classList.add('is-revealed'));
  }

  // --------------------------------------------------------------------------
  // 8. Sticky Navbar Scroll Reading Progress Bar
  // --------------------------------------------------------------------------
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  if (scrollProgressBar) {
    const updateScrollProgress = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      scrollProgressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    };

    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  // --------------------------------------------------------------------------
  // 9. Smooth Damped Momentum Scrolling Across the Page
  // --------------------------------------------------------------------------
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion) {
    const canScrollNestedContainer = (startEl, deltaY) => {
      let el = startEl;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.nodeType === 1) {
          const style = window.getComputedStyle(el);
          const overflowY = style.overflowY;
          if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) {
            if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
            if (deltaY < 0 && el.scrollTop > 1) return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const stepSmoothScroll = (timestamp) => {
      if (!lastWheelFrameTime) lastWheelFrameTime = timestamp;
      const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastWheelFrameTime) / 1000));
      lastWheelFrameTime = timestamp;

      // Exponential frame-rate independent damping
      const ease = 1 - Math.exp(-10.5 * dt);
      const diff = smoothTargetY - smoothCurrentY;

      if (Math.abs(diff) <= 0.6) {
        window.scrollTo({ top: Math.round(smoothTargetY), behavior: 'instant' });
        smoothCurrentY = smoothTargetY;
        smoothRafId = null;
        lastWheelFrameTime = 0;
        document.documentElement.style.scrollBehavior = '';
        return;
      }

      smoothCurrentY += diff * ease;
      window.scrollTo({ top: smoothCurrentY, behavior: 'instant' });
      smoothRafId = requestAnimationFrame(stepSmoothScroll);
    };

    window.addEventListener('wheel', (e) => {
      // Allow browser zoom, horizontal gestures, open modals, or programmatic snaps
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (document.body.style.overflow === 'hidden') return;
      if (isSnapping) return;

      // Normalize delta across pixel / line / page modes
      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 34;
      else if (e.deltaMode === 2) deltaY *= window.innerHeight * 0.85;

      if (Math.abs(deltaY) < 0.01) return;

      // Respect nested scrollable regions (like .events-scroll-container)
      if (canScrollNestedContainer(e.target, deltaY)) {
        cancelSmoothWheel();
        return;
      }

      e.preventDefault();

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (smoothRafId === null) {
        const currentY = window.pageYOffset || document.documentElement.scrollTop || 0;
        smoothCurrentY = currentY;
        smoothTargetY = currentY;
      }

      smoothTargetY = Math.max(0, Math.min(maxScroll, smoothTargetY + deltaY));
      document.documentElement.style.scrollBehavior = 'auto';

      if (smoothRafId === null) {
        lastWheelFrameTime = 0;
        smoothRafId = requestAnimationFrame(stepSmoothScroll);
      }
    }, { passive: false });

    // Cancel stale wheel momentum if user grabs the scrollbar or uses keyboard navigation
    window.addEventListener('mousedown', (e) => {
      if (e.clientX >= document.documentElement.clientWidth - 2) {
        cancelSmoothWheel();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        cancelSmoothWheel();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 10. Below-the-Fold Progressive Image Hydration
  //     Prioritizes Hero first, then progressively upgrades nav/logos/clubs
  // --------------------------------------------------------------------------
  if (window.__upgradeProgressiveImg && window.__hydrateProgressive) {
    const pendingProgressive = Array.from(
      document.querySelectorAll('.progressive-img[data-full-src]')
    ).filter(img => !img._progHydrated);

    if (pendingProgressive.length > 0) {
      if ('IntersectionObserver' in window) {
        const imgObserver = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              const target = entry.target;
              if (!target._progHydrated) {
                window.__upgradeProgressiveImg(target);
              }
              imgObserver.unobserve(target);
            }
          });
        }, { rootMargin: '450px 0px' });

        pendingProgressive.forEach(img => imgObserver.observe(img));
      }

      // Finish hydrating any offscreen images cleanly once Hero & initial load settle
      window.addEventListener('load', () => {
        const scheduleIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
        scheduleIdle(() => window.__hydrateProgressive(document));
      }, { once: true });
    }
  }

});
