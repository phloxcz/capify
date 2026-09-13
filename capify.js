/**
 * Capify.js v1.2.0 — Modern replacement for alert, confirm & prompt
 * phloxcz/capify
 * Zero dependencies · Themeable · Dark/light · Modal/non-modal · Popover
 *
 * Requires: capify.css (+ Bootstrap CSS or Tailwind CSS if using those themes)
 *
 * Usage:
 *   Capify.alert('Hello!')
 *   Capify.confirm('Sure?').then(ok => ...)
 *   Capify.prompt('Name?').then(val => ...)
 *
 * Loading (no buttons, closed programmatically):
 *   const loader = Capify.loading('<div class="cap-spinner"></div><span>Saving…</span>');
 *   await doSomethingLong();
 *   loader.close();
 *
 * Popover:
 *   Capify.prompt('Label:', {
 *     anchor: document.getElementById('btn'),
 *     placement: 'bottom-left',
 *     variant: 'popover',
 *   })
 */
;(function (root, factory) {
  if (typeof define === 'function' && define.amd) define(factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Capify = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  /* ───────── defaults ───────── */
  const defaults = {
    theme: 'default',
    modal: true,
    darkMode: 'auto',
    okText: 'OK',
    cancelText: 'Cancel',
    html: false,                  // when true, title/message are inserted as raw HTML instead of escaped
    animationDuration: 200,
    zIndex: 10000,
    closeOnOverlay: true,
    closeOnEscape: true,
    classes: {},
    // overlay appearance
    overlayBlur: 6,              // blur in px (0 = no blur)
    overlayBg: null,             // custom background, e.g. 'rgba(0,0,0,.7)' or 'rgba(255,255,255,.3)'
    overlayFilter: null,         // custom backdrop-filter, e.g. 'blur(10px) brightness(.8)'
    // popover defaults
    variant: 'dialog',
    anchor: null,
    placement: 'bottom-left',
  };

  let cfg = { ...defaults };

  /* ───────── helpers ───────── */
  let _darkModeOverride = null;

  const isDark = () => {
    const mode = _darkModeOverride || cfg.darkMode;
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  };

  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // When opts.html is true, content is inserted as-is (caller is responsible for sanitizing it)
  function escIf(s, html) {
    return html ? (s ?? '') : esc(s);
  }

  function cls(slot, themeClasses, optsClasses) {
    if (optsClasses && optsClasses[slot] !== undefined) return optsClasses[slot];
    if (cfg.classes && cfg.classes[slot] !== undefined) return cfg.classes[slot];
    return themeClasses[slot] || '';
  }

  /**
   * Apply overlay appearance CSS variables.
   * Priority: overlayFilter > overlayBlur (overlayFilter overrides blur).
   */
  function applyOverlayStyle(el, opts) {
    if (opts.overlayFilter) {
      el.style.setProperty('--cap-overlay-filter', opts.overlayFilter);
    } else if (opts.overlayBlur !== undefined) {
      el.style.setProperty('--cap-overlay-filter', opts.overlayBlur > 0 ? `blur(${opts.overlayBlur}px)` : 'none');
    }
    if (opts.overlayBg) {
      el.style.setProperty('--cap-overlay-bg', opts.overlayBg);
    }
  }

  /* ═══════════════════════════════════════════════
     Theme definitions
     ═══════════════════════════════════════════════ */
  const themes = {

    /* ── DEFAULT ── */
    default: {
      classes: {
        overlay:  '',
        dialog:   '',
        title:    'cap-title',
        body:     'cap-body',
        input:    'cap-input',
        actions:  'cap-actions',
        btnOk:    'cap-btn cap-btn-ok',
        btnCancel:'cap-btn cap-btn-cancel',
        // notify slots
        notifyCard:     'cap-notify',
        notifyTitle:    'cap-notify-title',
        notifyMsg:      'cap-notify-msg',
        notifyClose:    'cap-notify-close',
        notifyProgress: 'cap-notify-progress',
        // loading slots
        loadingBody:    'cap-loading-body',
      },
      wrap(el) { el.classList.add('cap-theme-default'); },
      dialogClass: '',
      dialog(title, msg, type, c, html) {
        let h = '';
        if (title) h += `<div class="${c('title')}">${escIf(title, html)}</div>`;
        h += `<div class="${c('body')}">${escIf(msg, html)}</div>`;
        if (type === 'prompt') h += `<input class="${c('input')}" type="text" />`;
        h += `<div class="${c('actions')}">`;
        if (type !== 'alert') h += `<button class="${c('btnCancel')} cap-btn-cancel">${esc(cfg.cancelText)}</button>`;
        h += `<button class="${c('btnOk')} cap-btn-ok">${esc(cfg.okText)}</button></div>`;
        return h;
      },
      loading(content, c, html) {
        return `<div class="cap-loading-content ${c('loadingBody')}">${escIf(content, html)}</div>`;
      },
      notify(title, msg, type, closable, showProgress, duration, c, html) {
        let h = '';
        if (title) h += `<div class="${c('notifyTitle')}">${escIf(title, html)}</div>`;
        h += `<div class="${c('notifyMsg')}">${escIf(msg, html)}</div>`;
        if (closable) h += `<button class="${c('notifyClose')} cap-notify-close" aria-label="Close">&times;</button>`;
        if (duration > 0 && showProgress) h += `<div class="${c('notifyProgress')} cap-notify-progress"></div>`;
        return h;
      }
    },

    /* ── BOOTSTRAP 5 ── */
    bootstrap: {
      classes: {
        overlay:  '',
        dialog:   'modal-dialog modal-dialog-centered',
        content:  'modal-content shadow-lg border-0 text-body bg-body',
        header:   'modal-header border-bottom',
        title:    'modal-title fw-semibold',
        body:     'modal-body',
        bodyText: 'mb-0',
        input:    'form-control cap-input mt-3',
        footer:   'modal-footer border-top',
        btnOk:    'btn btn-primary',
        btnCancel:'btn btn-outline-secondary',
        // notify slots
        notifyCard:     'alert shadow-sm mb-0',
        notifyCardInfo:    'alert-info',
        notifyCardSuccess: 'alert-success',
        notifyCardWarning: 'alert-warning',
        notifyCardError:   'alert-danger',
        notifyTitle:    'alert-heading fw-semibold mb-1 fs-6',
        notifyMsg:      'mb-0 small',
        notifyClose:    'btn-close',
        notifyProgress: 'cap-notify-progress',
        // loading slots
        loadingBody:    'text-center py-2',
      },
      wrap(el) {
        el.classList.add('modal');
        el.setAttribute('data-bs-theme', isDark() ? 'dark' : 'light');
      },
      get dialogClass() { return this.classes.dialog; },
      dialog(title, msg, type, c, html) {
        let h = `<div class="${c('content')}">`;
        if (title) {
          h += `<div class="${c('header')}"><h5 class="${c('title')}">${escIf(title, html)}</h5></div>`;
        }
        h += `<div class="${c('body')}${title ? '' : ' pt-4'}"><p class="${c('bodyText')}">${escIf(msg, html)}</p>`;
        if (type === 'prompt') h += `<input class="${c('input')}" type="text" />`;
        h += `</div><div class="${c('footer')}">`;
        if (type !== 'alert') h += `<button class="${c('btnCancel')} cap-btn-cancel">${esc(cfg.cancelText)}</button>`;
        h += `<button class="${c('btnOk')} cap-btn-ok">${esc(cfg.okText)}</button>`;
        h += `</div></div>`;
        return h;
      },
      loading(content, c, html) {
        return `<div class="${c('content')}"><div class="modal-body cap-loading-content ${c('loadingBody')}">${escIf(content, html)}</div></div>`;
      },
      notify(title, msg, type, closable, showProgress, duration, c, html) {
        const typeMap = { info: 'notifyCardInfo', success: 'notifyCardSuccess', warning: 'notifyCardWarning', error: 'notifyCardError' };
        const typeClass = c(typeMap[type] || typeMap.info);
        let h = `<div class="${c('notifyCard')} ${typeClass}${closable ? ' alert-dismissible' : ''}">`;
        if (title) h += `<div class="${c('notifyTitle')}">${escIf(title, html)}</div>`;
        h += `<div class="${c('notifyMsg')}">${escIf(msg, html)}</div>`;
        if (closable) h += `<button class="${c('notifyClose')} cap-notify-close" aria-label="Close"></button>`;
        if (duration > 0 && showProgress) h += `<div class="${c('notifyProgress')} cap-notify-progress"></div>`;
        h += `</div>`;
        return h;
      }
    },

    /* ── TAILWIND ── */
    tailwind: {
      classes: {
        overlay:  '',
        dialog:   '',
        card:     'rounded-xl shadow-2xl p-6 min-w-[320px] max-w-md w-full',
        cardLight:'bg-white text-gray-900 border border-gray-200',
        cardDark: 'bg-gray-800 text-gray-100 border border-gray-700',
        title:    'text-lg font-semibold mb-2',
        body:     'text-sm leading-relaxed mb-5',
        input:    'cap-input block w-full rounded-lg border px-3 py-2 text-sm mb-4 outline-none focus:ring-2',
        inputLight:'bg-gray-50 text-gray-900 border-gray-300 focus:border-blue-500 focus:ring-blue-500',
        inputDark: 'bg-gray-700 text-gray-100 border-gray-600 focus:border-blue-400 focus:ring-blue-400',
        actions:  'flex justify-end gap-3',
        btnOk:    'px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition',
        btnCancel:'px-4 py-2 text-sm font-medium rounded-lg transition',
        btnCancelLight: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
        btnCancelDark:  'bg-gray-700 hover:bg-gray-600 text-gray-200',
        // notify slots
        notifyCard:        'rounded-lg shadow-lg relative overflow-hidden',
        notifyCardLightInfo:    'bg-blue-50 text-blue-900 border border-blue-200',
        notifyCardLightSuccess: 'bg-green-50 text-green-900 border border-green-200',
        notifyCardLightWarning: 'bg-amber-50 text-amber-900 border border-amber-200',
        notifyCardLightError:   'bg-red-50 text-red-900 border border-red-200',
        notifyCardDarkInfo:     'bg-blue-950 text-blue-100 border border-blue-800',
        notifyCardDarkSuccess:  'bg-green-950 text-green-100 border border-green-800',
        notifyCardDarkWarning:  'bg-amber-950 text-amber-100 border border-amber-800',
        notifyCardDarkError:    'bg-red-950 text-red-100 border border-red-800',
        notifyTitle:    'font-semibold text-sm',
        notifyMsg:      'text-sm opacity-80',
        notifyClose:    'absolute top-2 right-2 w-5 h-5 flex items-center justify-center rounded text-current opacity-40 hover:opacity-80 transition',
        notifyProgress: 'cap-notify-progress',
        // loading slots
        loadingBody:    'text-center',
      },
      wrap(el) { /* nothing extra */ },
      dialogClass: '',
      dialog(title, msg, type, c, html) {
        const dark = isDark();
        const cardColors = dark ? c('cardDark') : c('cardLight');
        const inputColors = dark ? c('inputDark') : c('inputLight');
        const cancelColors = dark ? c('btnCancelDark') : c('btnCancelLight');

        let h = `<div class="${c('card')} ${cardColors}">`;
        if (title) h += `<h3 class="${c('title')}">${escIf(title, html)}</h3>`;
        h += `<p class="${c('body')}">${escIf(msg, html)}</p>`;
        if (type === 'prompt') h += `<input class="${c('input')} ${inputColors}" type="text" />`;
        h += `<div class="${c('actions')}">`;
        if (type !== 'alert') h += `<button class="${c('btnCancel')} ${cancelColors} cap-btn-cancel">${esc(cfg.cancelText)}</button>`;
        h += `<button class="${c('btnOk')} cap-btn-ok">${esc(cfg.okText)}</button>`;
        h += `</div></div>`;
        return h;
      },
      loading(content, c, html) {
        const dark = isDark();
        const cardColors = dark ? c('cardDark') : c('cardLight');
        return `<div class="${c('card')} ${cardColors} cap-loading-content ${c('loadingBody')}">${escIf(content, html)}</div>`;
      },
      notify(title, msg, type, closable, showProgress, duration, c, html) {
        const dark = isDark();
        const prefix = dark ? 'notifyCardDark' : 'notifyCardLight';
        const typeMap = { info: 'Info', success: 'Success', warning: 'Warning', error: 'Error' };
        const typeClass = c(prefix + (typeMap[type] || 'Info'));

        let h = `<div class="${c('notifyCard')} ${typeClass} p-3 pr-8">`;
        if (title) h += `<div class="${c('notifyTitle')}">${escIf(title, html)}</div>`;
        h += `<div class="${c('notifyMsg')}">${escIf(msg, html)}</div>`;
        if (closable) h += `<button class="${c('notifyClose')} cap-notify-close" aria-label="Close">&times;</button>`;
        if (duration > 0 && showProgress) h += `<div class="${c('notifyProgress')} cap-notify-progress"></div>`;
        h += `</div>`;
        return h;
      }
    }
  };

  /* ═══════════════════════════════════════════════
     Popover positioning
     ═══════════════════════════════════════════════ */
  const GAP = 8; // px between anchor and popover

  function computePosition(anchor, popover, placement) {
    const ar = anchor.getBoundingClientRect();
    const pr = popover.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let [yAxis, xAxis] = placement.split('-'); // e.g. 'bottom', 'left'

    // Flip Y if not enough space
    if (yAxis === 'bottom' && ar.bottom + GAP + pr.height > vh && ar.top - GAP - pr.height > 0) {
      yAxis = 'top';
    } else if (yAxis === 'top' && ar.top - GAP - pr.height < 0 && ar.bottom + GAP + pr.height < vh) {
      yAxis = 'bottom';
    }

    // Flip X if not enough space
    if (xAxis === 'left' && ar.left + pr.width > vw && ar.right - pr.width > 0) {
      xAxis = 'right';
    } else if (xAxis === 'right' && ar.right - pr.width < 0 && ar.left + pr.width < vw) {
      xAxis = 'left';
    }

    let top, left;

    // Y position
    if (yAxis === 'bottom') {
      top = ar.bottom + GAP;
    } else {
      top = ar.top - GAP - pr.height;
    }

    // X position
    if (xAxis === 'left') {
      left = ar.left;
    } else {
      left = ar.right - pr.width;
    }

    // Clamp to viewport
    left = Math.max(8, Math.min(left, vw - pr.width - 8));
    top = Math.max(8, Math.min(top, vh - pr.height - 8));

    return { top, left, yAxis, xAxis };
  }

  /* ═══════════════════════════════════════════════
     Popover show
     ═══════════════════════════════════════════════ */
  function showPopover(type, message, options = {}) {
    const opts = { ...cfg, ...options };
    _darkModeOverride = opts.darkMode;
    const dark = isDark();

    return new Promise((resolve) => {
      // Overlay (optional for popover)
      let overlay = null;
      if (opts.modal) {
        overlay = document.createElement('div');
        overlay.className = [
          'cap-overlay',
          dark ? 'cap-dark' : 'cap-light',
          'cap-modal',
        ].join(' ');
        overlay.style.setProperty('--cap-z', opts.zIndex - 1);
        overlay.style.setProperty('--cap-dur', opts.animationDuration + 'ms');
        applyOverlayStyle(overlay, opts);
        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('cap-visible'));
      }

      // Popover wrapper
      const wrap = document.createElement('div');
      wrap.className = `cap-popover-wrap ${dark ? 'cap-dark' : 'cap-light'}`;
      wrap.style.setProperty('--cap-z', opts.zIndex);
      wrap.style.setProperty('--cap-dur', opts.animationDuration + 'ms');

      // Build popover HTML
      const pop = document.createElement('div');
      pop.className = 'cap-popover';

      let h = '';
      h += `<div class="cap-pop-label">${escIf(message, opts.html)}</div>`;
      if (type === 'prompt') h += `<input class="cap-pop-input cap-input" type="text" />`;
      h += `<div class="cap-pop-actions">`;
      if (type !== 'alert') h += `<button class="cap-pop-btn cap-pop-btn-cancel cap-btn-cancel">${esc(opts.cancelText)}</button>`;
      h += `<button class="cap-pop-btn cap-pop-btn-ok cap-btn-ok">${esc(opts.okText)}</button>`;
      h += `</div>`;
      pop.innerHTML = h;

      wrap.appendChild(pop);
      document.body.appendChild(wrap);

      // Position
      const anchor = opts.anchor;
      const place = () => {
        const pos = computePosition(anchor, pop, opts.placement);
        wrap.style.top = pos.top + 'px';
        wrap.style.left = pos.left + 'px';
        // Arrow direction
        pop.setAttribute('data-arrow', pos.yAxis === 'bottom' ? 'top' : 'bottom');
        pop.setAttribute('data-arrow-x', pos.xAxis);
        // Arrow horizontal position
        const arrowEl = pop;
        if (pos.xAxis === 'left') {
          arrowEl.style.setProperty('--cap-arrow-h', '16px');
        } else {
          arrowEl.style.setProperty('--cap-arrow-h', 'calc(100% - 26px)');
        }
      };

      // Set arrow CSS custom prop for position
      const arrowStyle = document.createElement('style');
      arrowStyle.textContent = `
        .cap-popover[data-arrow-x="left"]::before { left: 16px; right: auto; }
        .cap-popover[data-arrow-x="right"]::before { right: 16px; left: auto; }
      `;
      pop.appendChild(arrowStyle);

      place();

      _darkModeOverride = null;

      // Refs
      const okBtn = pop.querySelector('.cap-btn-ok');
      const cancelBtn = pop.querySelector('.cap-btn-cancel');
      const input = pop.querySelector('.cap-input');

      // Show
      requestAnimationFrame(() => {
        wrap.classList.add('cap-visible');
        if (input) input.focus(); else okBtn?.focus();
      });

      // Reposition on scroll/resize
      const reposition = () => place();
      window.addEventListener('scroll', reposition, true);
      window.addEventListener('resize', reposition);

      const close = (value) => {
        wrap.classList.remove('cap-visible');
        if (overlay) overlay.classList.remove('cap-visible');
        window.removeEventListener('scroll', reposition, true);
        window.removeEventListener('resize', reposition);
        setTimeout(() => {
          wrap.remove();
          if (overlay) overlay.remove();
        }, opts.animationDuration);
        resolve(value);
      };

      okBtn?.addEventListener('click', () => {
        if (type === 'alert') close(true);
        else if (type === 'confirm') close(true);
        else close(input?.value ?? '');
      });

      cancelBtn?.addEventListener('click', () => {
        close(type === 'confirm' ? false : null);
      });

      if (overlay && opts.closeOnOverlay) {
        overlay.addEventListener('click', () => {
          close(type === 'confirm' ? false : null);
        });
      }

      if (opts.closeOnEscape) {
        const onEsc = (e) => {
          if (e.key === 'Escape') {
            document.removeEventListener('keydown', onEsc);
            close(type === 'confirm' ? false : null);
          }
        };
        document.addEventListener('keydown', onEsc);
      }

      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') okBtn?.click();
        });
      }
    });
  }

  /* ═══════════════════════════════════════════════
     Standard dialog show
     ═══════════════════════════════════════════════ */
  function show(type, message, options = {}) {
    const opts = { ...cfg, ...options };

    // Route to popover if variant is set and anchor exists
    if (opts.variant === 'popover' && opts.anchor) {
      return showPopover(type, message, options);
    }

    const optsClasses = options.classes || {};
    const theme = themes[opts.theme] || themes.default;

    _darkModeOverride = opts.darkMode;
    const dark = isDark();

    const c = (slot) => cls(slot, theme.classes, optsClasses);

    return new Promise((resolve) => {
      // overlay
      const overlay = document.createElement('div');
      const overlayExtra = c('overlay');
      overlay.className = [
        'cap-overlay',
        dark ? 'cap-dark' : 'cap-light',
        opts.modal ? 'cap-modal' : 'cap-nonmodal',
        overlayExtra
      ].filter(Boolean).join(' ');
      overlay.style.setProperty('--cap-z', opts.zIndex);
      overlay.style.setProperty('--cap-dur', opts.animationDuration + 'ms');
      applyOverlayStyle(overlay, opts);

      // dialog wrapper
      const dialog = document.createElement('div');
      const dClass = c('dialog') || theme.dialogClass || '';
      dialog.className = ('cap-dialog ' + dClass).trim();
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', opts.modal);
      dialog.innerHTML = theme.dialog(opts.title || '', message, type, c, opts.html);

      theme.wrap(overlay);
      _darkModeOverride = null;

      overlay.appendChild(dialog);
      document.body.appendChild(overlay);

      // refs
      const okBtn = dialog.querySelector('.cap-btn-ok');
      const cancelBtn = dialog.querySelector('.cap-btn-cancel');
      const input = dialog.querySelector('.cap-input');

      // focus
      requestAnimationFrame(() => {
        overlay.classList.add('cap-visible');
        if (input) input.focus(); else okBtn?.focus();
      });

      const close = (value) => {
        overlay.classList.remove('cap-visible');
        setTimeout(() => overlay.remove(), opts.animationDuration);
        resolve(value);
      };

      okBtn?.addEventListener('click', () => {
        if (type === 'alert') close(true);
        else if (type === 'confirm') close(true);
        else close(input?.value ?? '');
      });

      cancelBtn?.addEventListener('click', () => {
        close(type === 'confirm' ? false : null);
      });

      if (opts.closeOnOverlay && opts.modal) {
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) close(type === 'confirm' ? false : null);
        });
      }

      if (opts.closeOnEscape) {
        const onEsc = (e) => {
          if (e.key === 'Escape') {
            document.removeEventListener('keydown', onEsc);
            close(type === 'confirm' ? false : null);
          }
        };
        document.addEventListener('keydown', onEsc);
      }

      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') okBtn?.click();
        });
      }
    });
  }

  /* ═══════════════════════════════════════════════
     Loading dialog — no buttons, arbitrary HTML,
     closed programmatically via the returned handle
     ═══════════════════════════════════════════════ */
  function showLoadingPopover(content, opts) {
    _darkModeOverride = opts.darkMode;
    const dark = isDark();

    let overlay = null;
    if (opts.modal) {
      overlay = document.createElement('div');
      overlay.className = ['cap-overlay', dark ? 'cap-dark' : 'cap-light', 'cap-modal'].join(' ');
      overlay.style.setProperty('--cap-z', opts.zIndex - 1);
      overlay.style.setProperty('--cap-dur', opts.animationDuration + 'ms');
      applyOverlayStyle(overlay, opts);
      document.body.appendChild(overlay);
      requestAnimationFrame(() => overlay.classList.add('cap-visible'));
    }

    const wrap = document.createElement('div');
    wrap.className = `cap-popover-wrap ${dark ? 'cap-dark' : 'cap-light'}`;
    wrap.style.setProperty('--cap-z', opts.zIndex);
    wrap.style.setProperty('--cap-dur', opts.animationDuration + 'ms');

    const pop = document.createElement('div');
    pop.className = 'cap-popover cap-loading-dialog';
    pop.innerHTML = `<div class="cap-loading-content">${escIf(content, opts.html)}</div>`;

    const arrowStyle = document.createElement('style');
    arrowStyle.textContent = `
      .cap-popover[data-arrow-x="left"]::before { left: 16px; right: auto; }
      .cap-popover[data-arrow-x="right"]::before { right: 16px; left: auto; }
    `;
    pop.appendChild(arrowStyle);

    wrap.appendChild(pop);
    document.body.appendChild(wrap);

    const anchor = opts.anchor;
    const place = () => {
      const pos = computePosition(anchor, pop, opts.placement);
      wrap.style.top = pos.top + 'px';
      wrap.style.left = pos.left + 'px';
      pop.setAttribute('data-arrow', pos.yAxis === 'bottom' ? 'top' : 'bottom');
      pop.setAttribute('data-arrow-x', pos.xAxis);
    };
    place();

    _darkModeOverride = null;

    requestAnimationFrame(() => wrap.classList.add('cap-visible'));

    const reposition = () => place();
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      wrap.classList.remove('cap-visible');
      if (overlay) overlay.classList.remove('cap-visible');
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
      setTimeout(() => {
        wrap.remove();
        if (overlay) overlay.remove();
      }, opts.animationDuration);
    };

    const update = (newContent) => {
      if (closed) return;
      const body = pop.querySelector('.cap-loading-content');
      if (body) body.innerHTML = escIf(newContent, opts.html);
    };

    return { close, update };
  }

  function showLoading(content, options = {}) {
    const opts = { ...cfg, closeOnOverlay: false, closeOnEscape: false, html: true, ...options };

    if (opts.variant === 'popover' && opts.anchor) {
      return showLoadingPopover(content, opts);
    }

    const optsClasses = options.classes || {};
    const theme = themes[opts.theme] || themes.default;

    _darkModeOverride = opts.darkMode;
    const dark = isDark();

    const c = (slot) => cls(slot, theme.classes, optsClasses);

    const overlay = document.createElement('div');
    overlay.className = [
      'cap-overlay',
      dark ? 'cap-dark' : 'cap-light',
      opts.modal ? 'cap-modal' : 'cap-nonmodal',
      c('overlay')
    ].filter(Boolean).join(' ');
    overlay.style.setProperty('--cap-z', opts.zIndex);
    overlay.style.setProperty('--cap-dur', opts.animationDuration + 'ms');
    applyOverlayStyle(overlay, opts);

    const dialog = document.createElement('div');
    const dClass = c('dialog') || theme.dialogClass || '';
    dialog.className = ('cap-dialog cap-loading-dialog ' + dClass).trim();
    dialog.setAttribute('role', 'status');
    dialog.setAttribute('aria-live', 'polite');
    dialog.setAttribute('aria-modal', opts.modal);

    const render = theme.loading || themes.default.loading;
    dialog.innerHTML = render(content, c, opts.html);

    theme.wrap(overlay);
    _darkModeOverride = null;

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add('cap-visible'));

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      overlay.classList.remove('cap-visible');
      setTimeout(() => overlay.remove(), opts.animationDuration);
    };

    const update = (newContent) => {
      if (closed) return;
      const body = dialog.querySelector('.cap-loading-content');
      if (body) body.innerHTML = escIf(newContent, opts.html);
    };

    if (opts.closeOnOverlay && opts.modal) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
      });
    }

    if (opts.closeOnEscape) {
      const onEsc = (e) => {
        if (e.key === 'Escape') {
          document.removeEventListener('keydown', onEsc);
          close();
        }
      };
      document.addEventListener('keydown', onEsc);
    }

    return { close, update };
  }

  /* ═══════════════════════════════════════════════
     Notification system
     ═══════════════════════════════════════════════ */
  const notifyDefaults = {
    position: 'top-right',
    duration: 4000,
    type: 'info',
    title: '',
    closable: true,
    maxWidth: 380,
    showProgress: true,
    theme: null,              // null = use global cfg.theme
    html: false,              // when true, title/message are inserted as raw HTML instead of escaped
  };

  // One container per position, created on demand
  const containers = {};

  function getContainer(position, zIndex) {
    if (containers[position]) return containers[position];
    const el = document.createElement('div');
    el.className = 'cap-notify-container';
    el.setAttribute('data-pos', position);
    el.style.setProperty('--cap-z', zIndex);
    document.body.appendChild(el);
    containers[position] = el;
    return el;
  }

  function removeContainerIfEmpty(position) {
    const c = containers[position];
    if (c && c.children.length === 0) {
      c.remove();
      delete containers[position];
    }
  }

  function showNotify(message, options = {}) {
    const opts = { ...notifyDefaults, ...options };
    const themeName = opts.theme || cfg.theme || 'default';
    const theme = themes[themeName] || themes.default;
    const optsClasses = options.classes || {};

    _darkModeOverride = opts.darkMode || cfg.darkMode;
    const dark = isDark();
    _darkModeOverride = null;

    const c = (slot) => cls(slot, theme.classes, optsClasses);

    const container = getContainer(opts.position, opts.zIndex || cfg.zIndex);
    const dur = opts.animationDuration || cfg.animationDuration || 200;

    // Card wrapper — always has cap-notify for animations
    const card = document.createElement('div');
    card.className = `cap-notify ${dark ? 'cap-dark' : 'cap-light'}`;
    card.setAttribute('data-theme', themeName);
    card.style.setProperty('--cap-dur', dur + 'ms');
    card.style.setProperty('--cap-notify-max-w', opts.maxWidth + 'px');

    // Bootstrap dark mode
    if (themeName === 'bootstrap') {
      card.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
    }

    // Use theme's notify renderer if available
    const typeColors = { info: '#3b82f6', success: '#22c55e', warning: '#f59e0b', error: '#ef4444' };
    card.style.setProperty('--cap-notify-color', typeColors[opts.type] || typeColors.info);

    if (theme.notify) {
      card.innerHTML = theme.notify(opts.title, message, opts.type, opts.closable, opts.showProgress, opts.duration, c, opts.html);
      // Default theme uses data-type for CSS accent colors
      if (themeName === 'default') {
        card.setAttribute('data-type', opts.type);
      }
    } else {
      // Fallback — raw default
      card.setAttribute('data-type', opts.type);
      let h = '';
      if (opts.title) h += `<div class="cap-notify-title">${escIf(opts.title, opts.html)}</div>`;
      h += `<div class="cap-notify-msg">${escIf(message, opts.html)}</div>`;
      if (opts.closable) h += `<button class="cap-notify-close" aria-label="Close">&times;</button>`;
      if (opts.duration > 0 && opts.showProgress) h += `<div class="cap-notify-progress"></div>`;
      card.innerHTML = h;
    }

    // Insert: bottom positions prepend (stack upward), top positions append (stack downward)
    if (opts.position.startsWith('bottom')) {
      container.prepend(card);
    } else {
      container.appendChild(card);
    }

    // Animate in
    requestAnimationFrame(() => {
      card.classList.add('cap-notify-visible');
    });

    // Progress bar
    let progressEl = card.querySelector('.cap-notify-progress');
    if (progressEl && opts.duration > 0) {
      progressEl.style.width = '100%';
      requestAnimationFrame(() => {
        progressEl.style.transitionDuration = opts.duration + 'ms';
        progressEl.style.width = '0%';
      });
    }

    // Close logic
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      card.classList.remove('cap-notify-visible');
      card.classList.add('cap-notify-exit');
      setTimeout(() => {
        card.remove();
        removeContainerIfEmpty(opts.position);
      }, dur);
    };

    // Auto-dismiss
    let timer = null;
    if (opts.duration > 0) {
      timer = setTimeout(close, opts.duration);
    }

    // Pause on hover
    card.addEventListener('mouseenter', () => {
      if (timer) { clearTimeout(timer); timer = null; }
      if (progressEl) {
        progressEl.style.transitionDuration = '0ms';
        const current = progressEl.getBoundingClientRect().width;
        const total = card.getBoundingClientRect().width;
        progressEl.style.width = (current / total * 100) + '%';
      }
    });

    card.addEventListener('mouseleave', () => {
      if (opts.duration > 0 && !closed) {
        const remaining = progressEl
          ? (parseFloat(progressEl.style.width) / 100) * opts.duration
          : opts.duration * 0.5;
        if (progressEl) {
          progressEl.style.transitionDuration = remaining + 'ms';
          progressEl.style.width = '0%';
        }
        timer = setTimeout(close, remaining);
      }
    });

    // Close button
    const closeBtn = card.querySelector('.cap-notify-close');
    if (closeBtn) closeBtn.addEventListener('click', close);

    // Return handle
    return { close };
  }

  /* ───────── public API ───────── */
  return {
    config(opts) { Object.assign(cfg, opts); },
    alert(msg, opts)   { return show('alert', msg, opts); },
    confirm(msg, opts) { return show('confirm', msg, opts); },
    prompt(msg, opts)  { return show('prompt', msg, opts); },
    loading(content, opts) { return showLoading(content, opts); },
    notify(msg, opts)  { return showNotify(msg, opts); },
    registerTheme(name, renderer) { themes[name] = renderer; },
    reset() { cfg = { ...defaults, classes: {} }; },
    getThemeClasses(name) {
      const t = themes[name];
      return t ? { ...t.classes } : null;
    }
  };
});
