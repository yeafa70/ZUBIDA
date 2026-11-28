var GAS_URL = 'https://script.google.com/macros/s/AKfycbw6sS6qFtJUgIzg0rs3vuSBv7eb8LHnoEKOOwVMtHiJAbDnq35sAMLaweF5RnZgMqAg/exec';
var ZUBIDA_TRACKING_KEY = 'zubida_tracking_data';
var ZUBIDA_LINE_URL = 'https://lin.ee/XM7224r';

function trackEvent(eventName, eventParams) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, Object.assign({
        page_path: location.pathname,
        page_title: document.title
      }, eventParams || {}));
    }
  } catch (error) {}
}

function getFieldValue(id) {
  var field = document.getElementById(id);
  return field && field.value ? field.value.trim() : '';
}

function addHiddenField(form, name, value) {
  var input = document.createElement('input');
  input.type = 'hidden';
  input.name = name;
  input.value = value || '';
  form.appendChild(input);
}

function getUrlParam(name) {
  try {
    var params = new URLSearchParams(window.location.search);
    return params.get(name) || '';
  } catch (err) {
    return '';
  }
}

function safeSessionGet(key) {
  try {
    return sessionStorage.getItem(key);
  } catch (err) {
    return '';
  }
}

function safeSessionSet(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch (err) {}
}

function getCurrentTrackingSnapshot() {
  return {
    utm_source: getUrlParam('utm_source'),
    utm_medium: getUrlParam('utm_medium'),
    utm_campaign: getUrlParam('utm_campaign'),
    utm_content: getUrlParam('utm_content'),
    utm_term: getUrlParam('utm_term'),
    landing_page: location.href,
    referrer: document.referrer || '',
    first_visit_time: new Date().toISOString()
  };
}

function hasUtmTracking(tracking) {
  return Boolean(
    tracking.utm_source ||
    tracking.utm_medium ||
    tracking.utm_campaign ||
    tracking.utm_content ||
    tracking.utm_term
  );
}

function initMarketingTracking() {
  var tracking = getCurrentTrackingSnapshot();
  var existingRaw = safeSessionGet(ZUBIDA_TRACKING_KEY);

  if (hasUtmTracking(tracking)) {
    if (existingRaw) {
      try {
        var existing = JSON.parse(existingRaw);
        tracking.first_visit_time = existing.first_visit_time || tracking.first_visit_time;
      } catch (err) {}
    }
    safeSessionSet(ZUBIDA_TRACKING_KEY, JSON.stringify(tracking));
    return;
  }

  if (!existingRaw) {
    safeSessionSet(ZUBIDA_TRACKING_KEY, JSON.stringify(tracking));
  }
}

function getMarketingTracking() {
  var raw = safeSessionGet(ZUBIDA_TRACKING_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (err) {}
  }
  return getCurrentTrackingSnapshot();
}

function getPageName(pathname) {
  var path = pathname || '';
  if (path.indexOf('generator-guide') !== -1) return '發電機出租指南';
  if (path.indexOf('cooler-guide') !== -1) return '水冷扇降溫指南';
  if (path.indexOf('event-equipment-guide') !== -1) return '活動設備懶人包';
  if (path.indexOf('cases') !== -1) return '活動案例';
  if (path.indexOf('rent') !== -1) return '設備租賃目錄與詢價單';
  if (path.indexOf('generator') !== -1) return '發電機';
  if (path.indexOf('cooler') !== -1 || path.indexOf('water-cooler') !== -1) return '水冷扇';
  if (path.indexOf('tent') !== -1) return '活動帳篷';
  if (path.indexOf('404') !== -1) return '404頁面';
  if (path === '/' || path === '/ZUBIDA/' || path.indexOf('index') !== -1) return '首頁';
  return '官網頁面';
}

function getSourceName(tracking) {
  var source = (tracking.utm_source || '').toLowerCase();
  var medium = (tracking.utm_medium || '').toLowerCase();
  var referrer = (tracking.referrer || '').toLowerCase();

  if (source === 'google_business') return 'Google商家';
  if (source === 'google') return 'Google廣告或搜尋';
  if (source === 'facebook' && medium === 'fanpage') return 'Facebook粉專';
  if (source === 'facebook' && medium === 'social_post') return 'Facebook貼文';
  if (source === 'facebook_group') return 'Facebook社團';
  if (source === 'line') return 'LINE官方帳號';
  if (source === 'instagram') return 'Instagram';
  if (source) return tracking.utm_source;

  if (referrer) {
    if (referrer.indexOf('google') !== -1) return 'Google自然搜尋';
    if (referrer.indexOf('facebook') !== -1) return 'Facebook自然流量';
    if (referrer.indexOf('line') !== -1) return 'LINE自然流量';
    return '其他網站推薦';
  }

  return '直接流量';
}

function collectExtraFormNotes() {
  var fields = document.querySelectorAll('[data-form-extra]');
  var notes = [];
  for (var i = 0; i < fields.length; i += 1) {
    var label = fields[i].getAttribute('data-form-extra') || fields[i].name || fields[i].id;
    var value = fields[i].value ? fields[i].value.trim() : '';
    if (value) notes.push(label + '：' + value);
  }
  return notes;
}

/* Native <dialog> Modal Helper (with closedby="any" light-dismiss fallback) */
function ensureZubidaDialog() {
  var dialog = document.getElementById('zubidaDialog');
  if (dialog) return dialog;

  dialog = document.createElement('dialog');
  dialog.id = 'zubidaDialog';
  dialog.className = 'zubida-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'zubidaDialogTitle');
  document.body.appendChild(dialog);

  dialog.addEventListener('close', function () {
    dialog.returnValue = '';
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    var outside = function (e, el) {
      var r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    var pressedOutside = false;
    dialog.addEventListener('pointerdown', function (e) {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', function (e) {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }

  return dialog;
}

function showZubidaDialog(options) {
  var opts = options || {};
  var dialog = ensureZubidaDialog();

  var body = document.createElement('div');
  body.className = 'zubida-dialog-body';

  var badge = document.createElement('p');
  badge.className = 'text-sm font-black tracking-wider mb-1 ' + (opts.tone === 'warning' ? 'text-amber-600' : 'text-primary');
  badge.textContent = opts.eyebrow || 'ZUBIDA｜租必達通知';

  var title = document.createElement('h1');
  title.id = 'zubidaDialogTitle';
  title.className = 'zubida-dialog-title';
  title.textContent = opts.title || '通知';

  var message = document.createElement('p');
  message.className = 'text-gray-600 leading-relaxed text-sm';
  message.textContent = opts.message || '';

  body.append(badge, title, message);

  if (opts.summaryText) {
    var pre = document.createElement('pre');
    pre.className = 'mt-4 p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-700 whitespace-pre-wrap max-h-44 overflow-auto font-sans';
    pre.textContent = opts.summaryText;
    body.appendChild(pre);
  }

  var actions = document.createElement('form');
  actions.method = 'dialog';
  actions.className = 'zubida-dialog-actions';

  if (opts.copyAndLineText) {
    var lineBtn = document.createElement('button');
    lineBtn.type = 'button';
    lineBtn.className = 'bg-[#06C755] text-white font-bold px-5 py-3 rounded-xl hover:bg-green-600 transition text-sm';
    lineBtn.textContent = '複製明細並開啟 LINE 加速確認';
    lineBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(opts.copyAndLineText).catch(function () {});
      }
      trackEvent('click_contact_line', {
        link_url: ZUBIDA_LINE_URL,
        link_text: 'dialog_copy_and_open_line'
      });
      window.open(ZUBIDA_LINE_URL, '_blank', 'noopener');
      dialog.close();
    });
    actions.appendChild(lineBtn);
  }

  if (typeof opts.onPrimary === 'function' && opts.primaryLabel) {
    var actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'bg-primary text-white font-bold px-5 py-3 rounded-xl hover:bg-secondary transition text-sm';
    actionBtn.textContent = opts.primaryLabel;
    actionBtn.setAttribute('autofocus', '');
    actionBtn.addEventListener('click', function () {
      dialog.close();
      opts.onPrimary();
    });
    actions.appendChild(actionBtn);
  }

  var closeBtn = document.createElement('button');
  closeBtn.value = 'close';
  closeBtn.className = (opts.onPrimary ? 'border border-gray-300 text-gray-700 hover:bg-gray-50' : 'bg-primary text-white hover:bg-secondary') + ' font-bold px-5 py-3 rounded-xl transition text-sm';
  closeBtn.textContent = opts.closeLabel || '關閉';
  if (!opts.onPrimary) closeBtn.setAttribute('autofocus', '');
  actions.appendChild(closeBtn);

  body.appendChild(actions);
  dialog.replaceChildren(body);
  dialog.showModal();
}

window.showZubidaDialog = showZubidaDialog;

/* Mobile Navigation Menu + Light Dismiss */
function initMobileMenu() {
  var btn = document.getElementById('mobile-menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  function isMenuHidden() {
    return menu.classList.contains('hidden') || menu.style.display === 'none';
  }

  function closeMenu() {
    menu.classList.add('hidden');
    menu.style.display = 'none';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', '開啟網站選單');
    menu.setAttribute('aria-hidden', 'true');
  }

  function openMenu() {
    menu.classList.remove('hidden');
    menu.style.display = 'block';
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', '關閉網站選單');
    menu.setAttribute('aria-hidden', 'false');
  }

  btn.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    if (isMenuHidden()) openMenu();
    else closeMenu();
  });

  document.addEventListener('pointerdown', function (event) {
    if (isMenuHidden()) return;
    if (!menu.contains(event.target) && !btn.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !isMenuHidden()) {
      closeMenu();
      btn.focus();
    }
  });

  var links = menu.getElementsByTagName('a');
  for (var i = 0; i < links.length; i += 1) {
    links[i].addEventListener('click', closeMenu);
  }
}

/* Lite YouTube Click-to-Play Facade */
function initLiteYouTube() {
  document.addEventListener('click', function (event) {
    var trigger = event.target && event.target.closest ? event.target.closest('.yt-lite[data-yt-id]') : null;
    if (!trigger) return;

    var videoId = trigger.getAttribute('data-yt-id');
    var videoTitle = trigger.getAttribute('data-yt-title') || 'YouTube 影片';
    var host = trigger.parentElement;
    if (!videoId || !host) return;

    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0&enablejsapi=1';
    iframe.title = videoTitle;
    iframe.className = trigger.getAttribute('data-yt-iframe-class') || 'w-full h-full';
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.setAttribute('allowfullscreen', '');

    var videoPlacement = trigger.getAttribute('data-yt-placement') || location.pathname;
    host.replaceChildren(iframe);
    trackEvent('play_video', {
      video_id: videoId,
      video_title: videoTitle,
      video_placement: videoPlacement
    });
  });
}

function initGaClickEvents() {
  var gaElements = document.querySelectorAll('[data-ga-event]');
  for (var i = 0; i < gaElements.length; i += 1) {
    gaElements[i].addEventListener('click', function () {
      var eventName = this.getAttribute('data-ga-event');
      var href = this.getAttribute('href') || '';
      if (eventName === 'click_line' || eventName === 'click_phone' || href.indexOf('lin.ee') !== -1 || href.indexOf('tel:') === 0) return;
      var eventParams = {
        event_label: this.getAttribute('data-ga-label') || this.textContent.trim(),
        page_path: location.pathname
      };
      var linkType = this.getAttribute('data-ga-link-type');
      var contentType = this.getAttribute('data-ga-content-type');
      var contentGroup = this.getAttribute('data-ga-content-group');
      var platform = this.getAttribute('data-ga-platform');
      if (href) eventParams.link_url = href;
      if (linkType) eventParams.link_type = linkType;
      if (contentType) eventParams.content_type = contentType;
      if (contentGroup) eventParams.content_group = contentGroup;
      if (platform) eventParams.platform = platform;
      trackEvent(eventName, eventParams);
    });
  }
}

function initContactClickTracking() {
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var link = target.closest('a');
    if (!link) return;

    var href = link.getAttribute('href') || '';
    var linkText = (link.textContent || '').trim();

    if (href.indexOf('lin.ee') !== -1) {
      trackEvent('click_contact_line', {
        link_url: href,
        link_text: linkText
      });
      return;
    }

    if (href.indexOf('tel:') === 0) {
      trackEvent('click_contact_phone', {
        phone_number: href.replace('tel:', ''),
        link_text: linkText
      });
    }
  });
}

/* Accessible Required Field Feedback (:user-invalid + aria-invalid sync) */
function initFormValidation(form) {
  if (!form) return;

  var linkError = function (el, shown) {
    var errorId = el.dataset ? el.dataset.error : '';
    if (!errorId) return;
    var ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (id) {
      return id && id !== errorId;
    });
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  var announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.appendChild(announcer);
  var announceTimer = null;
  var announcedField = null;

  var spokenText = function (node) {
    var copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach(function (n) { n.remove(); });
    copy.querySelectorAll('[role="img"][aria-label]').forEach(function (n) {
      n.replaceWith(n.getAttribute('aria-label') + '：');
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  var announceError = function (el) {
    var error = el.dataset && el.dataset.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    var label = el.labels && el.labels[0] ? spokenText(el.labels[0]) + '：' : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(function () {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  var supportsUserInvalid = Boolean(window.CSS && CSS.supports && CSS.supports('selector(:user-invalid)'));

  if (!supportsUserInvalid) {
    var dirtyState = new WeakMap();
    var updateFallback = function (input) {
      var isValid = input.validity.valid;
      input.classList.toggle('user-invalid-fallback', !isValid);
      input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
      linkError(input, !isValid);
    };
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
    });
    var handleFallback = function (event) {
      var input = event.target;
      if (event.type === 'reset') {
        Array.prototype.forEach.call(input.elements || [], function (ctrl) {
          dirtyState.delete(ctrl);
          ctrl.classList.remove('user-invalid-fallback');
          if (ctrl.matches && ctrl.matches('input, select, textarea')) ctrl.setAttribute('aria-invalid', 'false');
          if (ctrl.dataset && ctrl.dataset.error) linkError(ctrl, false);
        });
        return;
      }
      if (!input || !input.checkValidity) return;
      if (event.type === 'invalid') {
        dirtyState.set(input, { hasInteracted: true, hasBlurred: true });
        updateFallback(input);
        return;
      }
      var state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      if (event.type === 'input' || event.type === 'change') {
        state.hasInteracted = true;
        dirtyState.set(input, state);
        if (state.hasBlurred) updateFallback(input);
      } else if (event.type === 'blur') {
        state.hasBlurred = true;
        dirtyState.set(input, state);
        if (state.hasInteracted) updateFallback(input);
      }
    };
    form.addEventListener('blur', handleFallback, true);
    form.addEventListener('input', handleFallback);
    form.addEventListener('change', handleFallback);
    form.addEventListener('invalid', handleFallback, true);
    form.addEventListener('reset', handleFallback, true);
    return;
  }

  var flagged = new WeakSet();
  var announced = new WeakSet();
  var syncAria = function (el, announce) {
    if (!el || !el.matches || !el.matches('input, select, textarea')) return;
    var invalid = el.matches(':user-invalid');
    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  form.querySelectorAll('input, select, textarea').forEach(function (el) {
    syncAria(el, false);
  });
  form.addEventListener('blur', function (e) { syncAria(e.target, true); }, true);
  form.addEventListener('input', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) syncAria(e.target, false);
  });
  form.addEventListener('change', function (e) { syncAria(e.target, true); }, true);
  form.addEventListener('invalid', function (e) {
    announced.add(e.target);
    syncAria(e.target, false);
  }, true);
  form.addEventListener('reset', function (e) {
    setTimeout(function () {
      Array.prototype.forEach.call(e.target.elements || [], function (el) { syncAria(el, false); });
    });
  }, true);
}

function submitPayloadFallbackViaIframe(payload, onDone, onError) {
  var iframeName = 'gas-submit-frame';
  var iframe = document.querySelector('iframe[name="' + iframeName + '"]');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.name = iframeName;
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
  }
  var postForm = document.createElement('form');
  postForm.method = 'POST';
  postForm.action = GAS_URL;
  postForm.target = iframeName;
  postForm.style.display = 'none';

  for (var key in payload) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      addHiddenField(postForm, key, payload[key]);
    }
  }
  document.body.appendChild(postForm);

  var finished = false;
  var complete = function () {
    if (finished) return;
    finished = true;
    if (postForm.parentNode) postForm.parentNode.removeChild(postForm);
    onDone();
  };
  iframe.onload = complete;
  try {
    postForm.submit();
    window.setTimeout(complete, 1800);
  } catch (err) {
    finished = true;
    if (postForm.parentNode) postForm.parentNode.removeChild(postForm);
    onError(err);
  }
}

function submitRentalForm(event) {
  if (event && event.preventDefault) event.preventDefault();

  var form = document.getElementById('rentalForm');
  var btn = document.getElementById('submitBtn');
  if (!form) return false;

  var name = getFieldValue('entryName');
  var phone = getFieldValue('entryPhone');
  var service = getFieldValue('entryService');
  var date = getFieldValue('entryDate');
  var message = getFieldValue('entryMsg');

  if (!name || !phone || !service) {
    trackEvent('form_validation_error', {
      event_category: 'lead',
      error_type: 'missing_required_fields',
      page_path: location.pathname,
      page_title: document.title
    });
    if (form.reportValidity) form.reportValidity();
    var firstMissing = !name ? document.getElementById('entryName') : document.getElementById('entryPhone');
    if (firstMissing) firstMissing.focus();
    return false;
  }

  var oldLabel = btn ? btn.textContent : '送出詢價單';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '送出中...';
  }

  var fullSummaryEl = document.getElementById('inquiryCartFullSummary');
  var fullSummarySnapshot = fullSummaryEl && fullSummaryEl.value ? fullSummaryEl.value.trim() : '';

  var extraNotes = collectExtraFormNotes();
  if (extraNotes.length) {
    message = (message ? message + '\n\n' : '') + extraNotes.join('\n');
  }

  var tracking = getMarketingTracking();
  var sourceName = getSourceName(tracking);
  var pageName = getPageName(location.pathname);
  var sourcePath = sourceName + ' → ' + pageName + ' → 填表';

  var leadEventParams = {
    event_category: 'lead',
    service: service,
    source_name: sourceName,
    source_path: sourcePath,
    page_name: pageName,
    page_path: location.pathname,
    page_title: document.title
  };

  trackEvent('submit_quote_form', leadEventParams);
  trackEvent('form_submit_attempt', leadEventParams);

  var payload = {
    name: name,
    phone: phone,
    service: service,
    date: date,
    message: message,
    entryName: name,
    entryPhone: phone,
    entryService: service,
    entryDate: date,
    entryMsg: message,
    contact_name: name,
    contact_phone: phone,
    rental_item: service,
    event_date: date,
    note: message,
    userAgent: navigator.userAgent,
    utm_source: tracking.utm_source || '',
    utm_medium: tracking.utm_medium || '',
    utm_campaign: tracking.utm_campaign || '',
    utm_content: tracking.utm_content || '',
    utm_term: tracking.utm_term || '',
    landing_page: tracking.landing_page || '',
    referrer: tracking.referrer || '',
    first_visit_time: tracking.first_visit_time || '',
    source_name: sourceName,
    page_name: pageName,
    source_path: sourcePath,
    current_page: location.href,
    '姓名/單位': name,
    '電話': phone,
    '主要需求設備': service,
    '預計活動日期': date,
    '活動地點與需求備註': message,
    '來源頁面': location.href,
    '來源管道': sourceName,
    '頁面名稱': pageName,
    '來源路徑': sourcePath,
    'UTM來源': tracking.utm_source || '',
    'UTM媒介': tracking.utm_medium || '',
    'UTM活動': tracking.utm_campaign || '',
    'UTM內容': tracking.utm_content || '',
    'UTM關鍵字': tracking.utm_term || '',
    '首次到達頁': tracking.landing_page || '',
    '前頁來源': tracking.referrer || '',
    '首次到訪時間': tracking.first_visit_time || '',
    'User Agent': navigator.userAgent,
    'IP/備註': '',
    '處理狀態': '未處理',
    'Telegram通知狀態': '未通知',
    page: location.href,
    page_path: location.pathname,
    page_title: document.title,
    submitted_at: new Date().toISOString(),
    source: 'zubida_website'
  };

  var restoreBtn = function () {
    if (btn) {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  };

  var handleSuccess = function () {
    trackEvent('form_submit_success', leadEventParams);
    var leadParams = {
      lead_type: service,
      inquiry_source: location.pathname,
      source_name: sourceName,
      source_path: sourcePath,
      page_name: pageName,
      page_path: location.pathname,
      page_title: document.title
    };
    if (typeof window.getZubidaRentalCartItemsForGA4 === 'function') {
      var cartItems = window.getZubidaRentalCartItemsForGA4();
      if (cartItems && cartItems.length) leadParams.items = cartItems;
    }
    trackEvent('generate_lead', leadParams);
    form.reset();
    if (typeof window.refreshZubidaRentalCartSummary === 'function') {
      window.refreshZubidaRentalCartSummary();
    }
    restoreBtn();

    showZubidaDialog({
      eyebrow: 'INQUIRY SENT｜詢價單已送出',
      title: '租必達已收到您的詢價需求！',
      message: '我們將依您提供的活動日期、地點與設備數量儘快與您聯繫確認檔期與報價。若活動日期較近，可點擊下方按鈕直接複製明細傳至官方 LINE，或來電 0920-633-116。',
      summaryText: fullSummarySnapshot || message,
      copyAndLineText: fullSummarySnapshot || message,
      closeLabel: '完成並關閉'
    });
  };

  var handleFailure = function (err) {
    trackEvent('form_submit_error', {
      event_category: 'lead',
      error_type: 'post_form_submit_failed',
      error_message: err && err.message ? err.message : '',
      page_path: location.pathname,
      page_title: document.title
    });
    restoreBtn();
    showZubidaDialog({
      tone: 'warning',
      eyebrow: 'NOTICE｜連線異常提醒',
      title: '表單傳送時發生網路問題',
      message: '您可以點擊下方按鈕複製剛才填好的明細直接傳到官方 LINE，或撥打 0920-633-116 由專人立即為您處理。',
      summaryText: fullSummarySnapshot || message,
      copyAndLineText: fullSummarySnapshot || message,
      closeLabel: '關閉'
    });
  };

  if (typeof window.fetch === 'function') {
    var bodyParams = new URLSearchParams();
    for (var k in payload) {
      if (Object.prototype.hasOwnProperty.call(payload, k)) {
        bodyParams.set(k, payload[k]);
      }
    }
    fetch(GAS_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: bodyParams.toString()
    }).then(handleSuccess).catch(function () {
      submitPayloadFallbackViaIframe(payload, handleSuccess, handleFailure);
    });
  } else {
    submitPayloadFallbackViaIframe(payload, handleSuccess, handleFailure);
  }

  return false;
}

function initRentalForm() {
  var form = document.getElementById('rentalForm');
  if (!form) return;
  initFormValidation(form);
  form.addEventListener('submit', submitRentalForm);
}

document.addEventListener('DOMContentLoaded', function () {
  initMarketingTracking();
  initMobileMenu();
  initLiteYouTube();
  initContactClickTracking();
  initGaClickEvents();
  initRentalForm();
});
