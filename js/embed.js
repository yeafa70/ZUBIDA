/* ZUBIDA Live2D voice avatar widget loader (Lazy-mounted on interaction) */
(function () {
  'use strict';

  var NS_FROM_WIDGET = 'avatar-widget';
  var NS_TO_WIDGET = 'avatar-widget-host';
  var me = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i -= 1) {
      if (/embed\.js(\?|$)/.test(scripts[i].src || '')) return scripts[i];
    }
    return null;
  })();

  function attr(name, fallback) {
    if (!me) return fallback;
    var value = me.getAttribute(name);
    return value === null || value === '' ? fallback : value;
  }

  var base = me && me.src ? me.src.replace(/[^/]*$/, '') : 'js/';
  var widgetUrl = attr('data-widget', base + 'widget.html');
  var expandedWidth = parseInt(attr('data-width', '320'), 10) || 320;
  var expandedHeight = parseInt(attr('data-height', '400'), 10) || 400;
  var rightOffset = parseInt(attr('data-right', '16'), 10) || 16;
  var bottomOffset = parseInt(attr('data-bottom', '16'), 10) || 16;
  var startOpen = attr('data-open', 'false') === 'true';
  var isOpen = false;
  var iframe = null;
  var isWidgetReady = false;
  var pendingSayText = '';
  var hasPrefetched = false;

  var widgetOrigin = (function () {
    try { return new URL(widgetUrl, location.href).origin; } catch (err) { return '*'; }
  })();

  function resolveUrl(raw) {
    if (!raw) return '';
    try { return new URL(raw, location.href).href; } catch (err) { return raw; }
  }

  var params = new URLSearchParams();
  ['knowledge', 'model', 'api', 'voice', 'text', 'brand', 'title', 'log-api'].forEach(function (key) {
    var value = attr('data-' + key, '');
    if (!value) return;
    if (key === 'knowledge' || key === 'model' || key === 'api' || key === 'log-api') {
      value = resolveUrl(value);
    }
    params.set(key.replace(/-([a-z])/g, function (_, ch) { return ch.toUpperCase(); }), value);
  });
  var iframeSrc = widgetUrl + (params.toString() ? (widgetUrl.indexOf('?') < 0 ? '?' : '&') + params.toString() : '');

  var style = document.createElement('style');
  style.textContent =
    '#zubida-avatar-root{position:fixed;right:' + rightOffset + 'px;bottom:' + bottomOffset + 'px;z-index:2147483000;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;pointer-events:none;}' +
    '#zubida-avatar-root iframe,#zubida-avatar-root .zaw-bubble{pointer-events:auto;}' +
    '#zubida-avatar-root .zaw-bubble{transition:transform .16s,box-shadow .16s;}' +
    '#zubida-avatar-root .zaw-bubble:hover{transform:scale(1.06);box-shadow:0 14px 28px rgba(30,58,138,.36);}' +
    '#zubida-avatar-root .zaw-bubble:active{transform:scale(.96);}' +
    '#zubida-avatar-root .zaw-bubble:focus-visible{outline:3px solid rgba(245,158,11,.85);outline-offset:4px;}' +
    '@media (prefers-reduced-motion:no-preference){#zubida-avatar-root .zaw-bubble::after{content:"";position:absolute;inset:0;border-radius:999px;animation:zawpulse 2.4s ease-out infinite;pointer-events:none;}}' +
    '@keyframes zawpulse{0%{box-shadow:0 0 0 0 rgba(59,130,246,.45);}70%{box-shadow:0 0 0 15px rgba(59,130,246,0);}100%{box-shadow:0 0 0 0 rgba(59,130,246,0);}}' +
    '@media (max-width:480px){#zubida-avatar-root{right:12px!important;bottom:12px!important;}}';
  (document.head || document.documentElement).appendChild(style);

  var root = document.createElement('div');
  root.id = 'zubida-avatar-root';

  var bubble = document.createElement('button');
  bubble.type = 'button';
  bubble.className = 'zaw-bubble';
  bubble.setAttribute('aria-label', '開啟 ZUBIDA 租必達 AI 設備租賃客服');
  bubble.setAttribute('aria-expanded', 'false');

  var bubbleLabel = document.createElement('span');
  bubbleLabel.style.cssText = 'font-size:24px;line-height:1';
  bubbleLabel.textContent = '租';

  var bubbleBadge = document.createElement('span');
  bubbleBadge.setAttribute('aria-hidden', 'true');
  bubbleBadge.style.cssText = 'position:absolute;right:-4px;top:-5px;background:#f97316;color:#fff;border-radius:999px;font-size:15px;width:24px;height:24px;display:grid;place-items:center;border:2px solid #fff';
  bubbleBadge.textContent = '🎤';

  bubble.append(bubbleLabel, bubbleBadge);
  bubble.style.cssText = [
    'position:absolute', 'right:0', 'bottom:0', 'width:64px', 'height:64px',
    'border:0', 'border-radius:999px', 'cursor:pointer', 'font-weight:900',
    'background:linear-gradient(135deg,#1e3a8a,#3b82f6)', 'color:#fff',
    'box-shadow:0 10px 24px rgba(15,23,42,.28)',
    'display:flex', 'align-items:center', 'justify-content:center'
  ].join(';');

  root.appendChild(bubble);
  (document.body || document.documentElement).appendChild(root);

  function prefetchWidgetResources() {
    if (hasPrefetched || iframe) return;
    hasPrefetched = true;
    [widgetUrl, attr('data-knowledge', '')].forEach(function (href) {
      if (!href) return;
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      (document.head || document.documentElement).appendChild(link);
    });
  }

  function ensureIframe() {
    if (iframe) return iframe;
    iframe = document.createElement('iframe');
    iframe.src = iframeSrc;
    iframe.title = 'ZUBIDA 租必達 AI 設備租賃客服';
    iframe.setAttribute('allow', 'microphone; autoplay');
    iframe.style.cssText = 'width:100%;height:100%;border:0;background:transparent;color-scheme:normal;display:none;pointer-events:auto;';
    root.insertBefore(iframe, bubble);
    return iframe;
  }

  function notifyWidgetVisibility(open) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage({
        ns: NS_TO_WIDGET,
        type: 'visibility',
        open: !!open
      }, widgetOrigin);
    } catch (err) {}
  }

  function getOpenSize() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 360;
    var vh = window.innerHeight || document.documentElement.clientHeight || 640;
    var isMobile = vw <= 640;
    var maxWidth = Math.max(280, vw - 24);
    var maxHeight = isMobile ? Math.max(330, Math.floor(vh * 0.58)) : Math.max(360, vh - 48);
    return {
      w: Math.min(expandedWidth, maxWidth),
      h: Math.min(expandedHeight, maxHeight)
    };
  }

  function setOpen(open) {
    if (open) {
      var frame = ensureIframe();
      var size = getOpenSize();
      root.style.width = size.w + 'px';
      root.style.height = size.h + 'px';
      frame.style.display = 'block';
      bubble.style.display = 'none';
      bubble.setAttribute('aria-expanded', 'true');
      if (!isOpen) trackEvent('avatar_open', {});
      isOpen = true;
      notifyWidgetVisibility(true);
    } else {
      root.style.width = '64px';
      root.style.height = '64px';
      if (iframe) iframe.style.display = 'none';
      bubble.style.display = 'flex';
      bubble.setAttribute('aria-expanded', 'false');
      isOpen = false;
      notifyWidgetVisibility(false);
    }
  }

  bubble.addEventListener('pointerenter', prefetchWidgetResources, { once: true });
  bubble.addEventListener('focus', prefetchWidgetResources, { once: true });
  bubble.addEventListener('click', function () { setOpen(true); });

  function cleanTrackParams(params) {
    var source = params || {};
    var allowed = [
      'input_method',
      'question_category',
      'question_length',
      'matched_faq',
      'has_answer',
      'is_sensitive_removed',
      'page_path',
      'page_title'
    ];
    var out = {
      input_method: '',
      question_category: 'general',
      question_length: 0,
      matched_faq: '',
      has_answer: false,
      is_sensitive_removed: false
    };
    allowed.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(source, key)) out[key] = source[key];
    });
    if (!out.page_path) out.page_path = location.pathname + location.search;
    if (!out.page_title) out.page_title = document.title || '';
    return out;
  }

  function trackEvent(eventName, params) {
    if (!eventName || typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', eventName, cleanTrackParams(params));
    } catch (err) {
      if (window.console) console.warn('[ZUBIDA AI widget] GA4 event failed', err);
    }
  }

  window.addEventListener('message', function (event) {
    if (widgetOrigin !== '*' && event.origin !== widgetOrigin) return;
    var data = event.data || {};
    if (data.ns !== NS_FROM_WIDGET) return;
    if (data.type === 'close') {
      setOpen(false);
      bubble.focus();
      return;
    }
    if (data.type === 'ready') {
      isWidgetReady = true;
      notifyWidgetVisibility(isOpen);
      if (pendingSayText && iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          ns: NS_TO_WIDGET,
          type: 'say',
          text: pendingSayText
        }, widgetOrigin);
        pendingSayText = '';
      }
      return;
    }
    if (data.type === 'track') {
      trackEvent(data.eventName, data.params || {});
      return;
    }
    if (data.type === 'error' && window.console) console.warn('[ZUBIDA AI widget]', data.message || data);
  });

  window.addEventListener('resize', function () {
    if (isOpen) setOpen(true);
  });

  setOpen(startOpen);

  window.AvatarWidget = {
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    say: function (text) {
      var clean = String(text || '').slice(0, 600);
      setOpen(true);
      if (isWidgetReady && iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          ns: NS_TO_WIDGET,
          type: 'say',
          text: clean
        }, widgetOrigin);
      } else {
        pendingSayText = clean;
      }
    }
  };
})();
