/* Lurus Launcher landing — progressive enhancement only. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ── Scroll reveal ────────────────────────────────────────────────────── */
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  const revealInView = () => {
    for (const node of revealNodes) {
      node.classList.add('is-visible');
    }
  };

  // Arm the reveal styles only when this script is actually running.
  doc.classList.add('js');

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    // Small stagger for paired cards.
    document.querySelectorAll('.features > .feature').forEach((node, index) => {
      node.style.setProperty('--delay', `${(index % 2) * 90}ms`);
    });
    document.querySelectorAll('.extras__list > .extra').forEach((node, index) => {
      node.style.setProperty('--delay', `${(index % 2) * 70}ms`);
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.08 },
    );

    for (const node of revealNodes) {
      revealObserver.observe(node);
    }

    // A very conservative safety net: if the observer never fires (odd embedded
    // webviews, print-to-PDF, restored tab), everything still becomes visible.
    window.setTimeout(revealInView, 6000);
  } else {
    revealInView();
  }

  /* ── Mobile menu ──────────────────────────────────────────────────────── */
  try {
    const menuButton = document.querySelector('.menu-toggle');
    const menu = document.getElementById('mobile-menu');
    const desktopQuery = window.matchMedia('(min-width: 1101px)');

    if (menuButton && menu) {
      const label = menuButton.querySelector('.menu-toggle__label');
      let isOpen = false;

      const setOpen = (next, { restoreFocus = false } = {}) => {
        if (next === isOpen) return;
        isOpen = next;
        menu.hidden = !isOpen;
        menuButton.setAttribute('aria-expanded', String(isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
        if (label) label.textContent = isOpen ? 'Закрыть' : 'Меню';
        document.body.classList.toggle('menu-open', isOpen);

        if (isOpen) {
          const firstLink = menu.querySelector('a[href]');
          if (firstLink) firstLink.focus({ preventScroll: true });
        } else if (restoreFocus) {
          menuButton.focus({ preventScroll: true });
        }
      };

      menuButton.addEventListener('click', () => setOpen(!isOpen));

      menu.addEventListener('click', (event) => {
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (link) setOpen(false);
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen) {
          event.preventDefault();
          setOpen(false, { restoreFocus: true });
        }
      });

      const handleDesktop = (event) => {
        if (event.matches && isOpen) setOpen(false);
      };

      if (typeof desktopQuery.addEventListener === 'function') {
        desktopQuery.addEventListener('change', handleDesktop);
      } else if (typeof desktopQuery.addListener === 'function') {
        desktopQuery.addListener(handleDesktop);
      }
    }
  } catch {
    /* Menu stays usable through the header CTA even if this optional layer fails. */
  }

  /* ── Active navigation item ───────────────────────────────────────────── */
  try {
    const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
    const markers = navLinks
      .map((link) => {
        const id = (link.getAttribute('href') || '').replace(/^#/, '');
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el, link } : null;
      })
      .filter(Boolean);

    let navFrame = 0;

    const updateNav = () => {
      navFrame = 0;
      const header = document.querySelector('.site-header');
      const headerHeight = header ? header.getBoundingClientRect().height : 76;
      const markerLine = window.scrollY + headerHeight + window.innerHeight * 0.36;
      let activeId = '';

      for (const marker of markers) {
        if (marker.el.getBoundingClientRect().top + window.scrollY <= markerLine) {
          activeId = marker.id;
        }
      }

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6;
      if (atBottom && markers.length) activeId = markers[markers.length - 1].id;

      for (const link of navLinks) {
        const active = link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };

    const requestNavUpdate = () => {
      if (!navFrame) navFrame = window.requestAnimationFrame(updateNav);
    };

    updateNav();
    window.addEventListener('scroll', requestNavUpdate, { passive: true });
    window.addEventListener('resize', requestNavUpdate);
  } catch {
    /* Navigation still works without the active-state decoration. */
  }

  /* ── Subtle pointer parallax for the hero sculpture ───────────────────── */
  try {
    const hero = document.querySelector('.hero');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (hero && finePointer.matches) {
      let rafId = 0;
      let pointerX = 0;
      let pointerY = 0;

      const paintParallax = () => {
        rafId = 0;
        hero.style.setProperty('--obj-x', `${(-pointerX * 10).toFixed(2)}px`);
        hero.style.setProperty('--obj-y', `${(-pointerY * 8).toFixed(2)}px`);
        hero.style.setProperty('--orb-x', `${(pointerX * 6).toFixed(2)}px`);
        hero.style.setProperty('--orb-y', `${(pointerY * 5).toFixed(2)}px`);
      };

      const scheduleParallax = () => {
        if (reduceMotion.matches) {
          hero.style.removeProperty('--obj-x');
          hero.style.removeProperty('--obj-y');
          hero.style.removeProperty('--orb-x');
          hero.style.removeProperty('--orb-y');
          return;
        }
        if (!rafId) rafId = window.requestAnimationFrame(paintParallax);
      };

      hero.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType === 'touch') return;
          const rect = hero.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          pointerX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
          pointerY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
          scheduleParallax();
        },
        { passive: true },
      );

      hero.addEventListener('pointerleave', () => {
        pointerX = 0;
        pointerY = 0;
        scheduleParallax();
      });

      if (typeof reduceMotion.addEventListener === 'function') {
        reduceMotion.addEventListener('change', scheduleParallax);
      } else if (typeof reduceMotion.addListener === 'function') {
        reduceMotion.addListener(scheduleParallax);
      }
    }
  } catch {
    /* Purely decorative. */
  }

  /* ── Resolve the latest Windows installer from GitHub Releases ────────── */
  try {
    const RELEASES_API =
      'https://api.github.com/repos/maynes01/Lurus-Launcher/releases?per_page=10';
    const CACHE_KEY = 'lurus-landing-release-v6';
    const CACHE_TTL = 30 * 60 * 1000;
    const downloadLinks = Array.from(document.querySelectorAll('[data-download-link]'));
    const releaseMeta = Array.from(document.querySelectorAll('[data-release-meta]'));
    const validVersion = (tag) =>
      typeof tag === 'string' &&
      /^v?\d+(?:\.\d+){1,2}(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?$/.test(tag);
    // Keep the public beta label visible for the numeric in-app update.
    const formatVersion = (tag) => {
      const match = /^v?(\d+(?:\.\d+){1,2})(?:-([0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?$/.exec(tag);
      if (!match) return tag;
      if (match[1] === '2.0.1' && !match[2]) return '2.0.0 beta-1 · сборка 2.0.1';
      if (match[1] === '2.0.0' && match[2] === 'beta.1') return '2.0.0 beta-1';
      if (!match[2]) return `v${match[1]}`;
      return `v${match[1]} ${match[2].replace(/[.-]+/g, ' ').toUpperCase()}`;
    };

    const isSafeInstallerUrl = (value) => {
      if (typeof value !== 'string') return false;
      try {
        const url = new URL(value);
        return (
          url.protocol === 'https:' &&
          url.hostname === 'github.com' &&
          url.pathname.startsWith(
            '/maynes01/Lurus-Launcher/releases/download/',
          ) &&
          /\.exe$/i.test(url.pathname)
        );
      } catch {
        return false;
      }
    };

    const megabytes = (bytes) => {
      if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
      try {
        return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(
          bytes / 1048576,
        )} МБ`;
      } catch {
        return `${Math.round(bytes / 1048576)} МБ`;
      }
    };

    const readCache = () => {
      try {
        const raw = window.sessionStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.release) return null;
        return parsed;
      } catch {
        return null;
      }
    };

    const writeCache = (release) => {
      try {
        window.sessionStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            savedAt: Date.now(),
            release: {
              tag_name: release.tag_name,
              html_url: release.html_url,
              assets: release.assets.map((asset) => ({
                name: asset.name,
                browser_download_url: asset.browser_download_url,
                size: asset.size,
              })),
            },
          }),
        );
      } catch {
        // Storage can be unavailable (private mode, quota). The page still works.
      }
    };

    const pickInstaller = (release) => {
      if (!release || release.draft || !Array.isArray(release.assets) || !validVersion(release.tag_name)) {
        return null;
      }

      const version = release.tag_name.replace(/^v/, '');
      if (!/^[1-9]\d*\.\d+\.\d+(?:-beta\.[1-9]\d*)?$/.test(version) || Number(version.split('.')[0]) < 2) return null;
      const filename = 'Lurus-Setup-' + version + '-x64.exe';
      const setups = release.assets.filter(
        (asset) =>
          asset &&
          typeof asset.name === 'string' &&
          typeof asset.browser_download_url === 'string' &&
          asset.name === filename && asset.browser_download_url.endsWith('/' + release.tag_name + '/' + filename) &&
          isSafeInstallerUrl(asset.browser_download_url),
      );
      return setups[0] || null;
    };

    const applyRelease = (release) => {
      const installer = pickInstaller(release);
      if (!installer) return false;

      for (const link of downloadLinks) {
        link.href = installer.browser_download_url;
        link.dataset.resolved = 'true';
      }

      const sums = document.getElementById('checksums-link');
      if (sums) sums.href = new URL('SHA256SUMS.txt', installer.browser_download_url).href;
      const details = [formatVersion(release.tag_name)];
      const size = megabytes(installer.size);
      if (size) details.push(size);
      details.push('Windows 10/11 · x64');

      for (const node of releaseMeta) {
        node.textContent = details.join(' · ');
      }
      return true;
    };

    const loadLatestRelease = async () => {
      if (typeof window.fetch !== 'function') return;

      const cached = readCache();
      const cacheUsable = cached && applyRelease(cached.release);
      if (cacheUsable && Date.now() - cached.savedAt < CACHE_TTL) return;

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 6000);

      try {
        const response = await fetch(RELEASES_API, {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store',
          credentials: 'omit',
          signal: controller.signal,
        });
        if (!response.ok) return;

        const payload = await response.json();
        // The list includes published prereleases. Skip drafts and releases without a compatible setup.
        const releases = Array.isArray(payload)
          ? payload
          : payload && Array.isArray(payload.assets)
            ? [payload]
            : [];
        const latest = releases.find(
          (release) => release && !release.draft && pickInstaller(release),
        );
        if (latest && applyRelease(latest)) writeCache(latest);
        // On failure the static latest-release link and fallback metadata remain.
      } catch {
        // Offline, rate-limited, or blocked: keep the verified fallback or cache.
      } finally {
        window.clearTimeout(timeout);
      }
    };

    loadLatestRelease();
  } catch {
    /* The HTML includes direct download links for the featured version. */
  }
})();
