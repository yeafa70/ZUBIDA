(function () {
  'use strict';

  var storageKey = 'zubida_rental_inquiry_cart';
  var cart = loadCart();
  var hasTrackedBeginCheckout = false;
  var isFormVisible = false;

  function getValue(selector, root) {
    var node = (root || document).querySelector(selector);
    return node && typeof node.value === 'string' ? node.value.trim() : '';
  }

  function getText(id, fallback) {
    var node = document.getElementById(id);
    return node && typeof node.value === 'string' && node.value.trim() ? node.value.trim() : fallback;
  }

  function toQuantity(value) {
    var quantity = parseInt(value, 10);
    return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  }

  function getUnit(category) {
    if (category === '活動帳篷') return '頂';
    if (category === '現場條件' || category === '特殊需求') return '項';
    return '台';
  }

  function getDisplayName(item) {
    if (!item) return '';
    if (item.category === '水冷扇') return item.name;
    if (item.spec && item.spec.indexOf(item.name) !== -1) return item.spec;
    return item.spec ? item.spec + '｜' + item.name : item.name;
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem(storageKey);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch (error) {}
  }

  function track(eventName, params) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, Object.assign({
          page_path: location.pathname,
          page_title: document.title
        }, params || {}));
      }
    } catch (error) {}
  }

  function getCartItemsForGA4(sourceItems) {
    return (sourceItems || cart).map(function (item) {
      return {
        item_name: getDisplayName(item),
        item_category: item.category,
        item_variant: item.spec || '',
        quantity: item.quantity
      };
    });
  }

  function getTotalQuantity() {
    return cart.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  }

  function trackBeginCheckout() {
    if (hasTrackedBeginCheckout) return;
    hasTrackedBeginCheckout = true;
    track('begin_checkout', {
      currency: 'TWD',
      item_count: cart.length,
      total_quantity: getTotalQuantity(),
      items: getCartItemsForGA4()
    });
  }

  function getCartLines() {
    if (!cart.length) return ['尚未加入設備。'];
    return cart.map(function (item, index) {
      return (index + 1) + '. ' + getDisplayName(item) + ' × ' + item.quantity + ' ' + item.unit;
    });
  }

  function updateMobileCartBar(total) {
    var bar = document.getElementById('mobileCartBar');
    var mobileCount = document.getElementById('mobileCartCount');
    if (mobileCount) mobileCount.textContent = String(total);
    if (!bar) return;
    bar.hidden = total <= 0 || isFormVisible;
  }

  function renderCart() {
    var countNode = document.getElementById('cartCount');
    var itemsNode = document.getElementById('cartItems');
    var summaryNode = document.getElementById('cartSummary');
    var total = getTotalQuantity();

    if (countNode) countNode.textContent = String(total);
    if (summaryNode) summaryNode.value = getCartLines().join('\n');
    updateMobileCartBar(total);

    if (!itemsNode) return;

    if (!cart.length) {
      var emptyMsg = document.createElement('p');
      emptyMsg.className = 'text-gray-500';
      emptyMsg.textContent = '尚未加入設備，請先選擇規格與數量。';
      itemsNode.replaceChildren(emptyMsg);
      return;
    }

    var rows = cart.map(function (item, index) {
      var row = document.createElement('div');
      row.className = 'cart-row border-b border-gray-100 py-3 last:border-b-0';

      var flex = document.createElement('div');
      flex.className = 'flex items-start justify-between gap-3';

      var info = document.createElement('div');
      var nameP = document.createElement('p');
      nameP.className = 'font-bold text-gray-900';
      nameP.textContent = getDisplayName(item);

      var metaP = document.createElement('p');
      metaP.className = 'text-xs text-gray-500 mt-1';
      metaP.textContent = item.category + '｜數量 ' + item.quantity + ' ' + item.unit;
      info.append(nameP, metaP);

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'text-red-600 text-xs font-bold hover:text-red-800 px-2 py-1 rounded';
      removeBtn.setAttribute('aria-label', '移除 ' + getDisplayName(item));
      removeBtn.setAttribute('data-remove-cart', String(index));
      removeBtn.textContent = '移除';

      flex.append(info, removeBtn);
      row.appendChild(flex);
      return row;
    });

    itemsNode.replaceChildren.apply(itemsNode, rows);
  }

  function flashButtonAdded(button) {
    if (!button) return;
    if (!button.dataset.originalLabel) {
      button.dataset.originalLabel = button.textContent.trim();
    }
    button.textContent = '✓ 已加入詢價單';
    button.classList.add('btn-added-feedback');
    clearTimeout(button._addedTimer);
    button._addedTimer = setTimeout(function () {
      button.textContent = button.dataset.originalLabel || '加入詢價單';
      button.classList.remove('btn-added-feedback');
    }, 1200);
  }

  function addItemFromCard(card, triggerBtn) {
    if (!card) return;
    var name = getValue('[data-cart-name]', card);
    var category = getValue('[data-cart-category]', card);
    var spec = getValue('[data-cart-spec]', card);
    var quantity = toQuantity(getValue('[data-cart-qty]', card));
    if (!name || !category) return;

    var unit = getUnit(category);
    var existing = cart.find(function (item) {
      return item.name === name && item.category === category && item.spec === spec;
    });

    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({
        name: name,
        category: category,
        spec: spec,
        quantity: quantity,
        unit: unit
      });
    }

    saveCart();
    renderCart();
    flashButtonAdded(triggerBtn);

    var addedItem = existing || cart[cart.length - 1];
    track('add_to_cart', {
      currency: 'TWD',
      items: [{
        item_name: getDisplayName(addedItem),
        item_category: category,
        item_variant: spec || '',
        quantity: quantity
      }]
    });
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    track('inquiry_cart_clear');
  }

  function removeItem(index) {
    var removed = cart.splice(index, 1)[0];
    saveCart();
    renderCart();
    if (removed) {
      track('remove_from_cart', {
        currency: 'TWD',
        items: getCartItemsForGA4([removed])
      });
    }
  }

  function buildFullSummary() {
    var note = getText('entryMsg', '無');
    return [
      '【租必達設備詢價】',
      '',
      '姓名：' + getText('entryName', '未填'),
      '電話：' + getText('entryPhone', '未填'),
      '活動日期：' + getText('entryDate', '未填'),
      '租賃天數：' + getText('entryRentalDays', '未填'),
      '活動地點：' + getText('entryLocation', '未填'),
      '使用場景：' + getText('entryScene', '未填'),
      '配送需求：' + getText('entryDelivery', '未填'),
      '搭建需求：' + getText('entryInvoice', '未填'),
      '',
      '詢價設備：',
      getCartLines().join('\n'),
      '',
      '備註：',
      note
    ].join('\n');
  }

  function prepareInquirySummary(event) {
    if (!cart.length) {
      if (event && event.preventDefault) event.preventDefault();
      if (event && event.stopImmediatePropagation) event.stopImmediatePropagation();
      if (typeof window.showZubidaDialog === 'function') {
        window.showZubidaDialog({
          tone: 'warning',
          eyebrow: 'STEP 1｜尚未選擇設備',
          title: '請先加入至少一項設備再送出詢價',
          message: '您可以先從上方目錄選擇水冷扇、活動帳篷、發電機或特殊場地需求，再回來送出詢價資料。',
          primaryLabel: '前往選擇設備 ↑',
          onPrimary: function () {
            var catalog = document.getElementById('catalog');
            if (catalog) catalog.scrollIntoView({ behavior: 'smooth' });
          },
          closeLabel: '稍後再選'
        });
      }
      return false;
    }

    var summaryNode = document.getElementById('inquiryCartFullSummary');
    if (summaryNode) summaryNode.value = buildFullSummary();

    trackBeginCheckout();

    track('inquiry_cart_submit_ready', {
      item_count: cart.length,
      total_quantity: getTotalQuantity()
    });

    return true;
  }

  function init() {
    document.addEventListener('click', function (event) {
      if (!event.target || !event.target.closest) return;
      var addButton = event.target.closest('[data-add-cart]');
      if (addButton) {
        addItemFromCard(addButton.closest('[data-product-card]'), addButton);
        return;
      }

      var removeButton = event.target.closest('[data-remove-cart]');
      if (removeButton) {
        removeItem(parseInt(removeButton.getAttribute('data-remove-cart'), 10));
      }
    });

    var clearButton = document.getElementById('clearCart');
    if (clearButton) clearButton.addEventListener('click', clearCart);

    var formSection = document.getElementById('inquiry-form');
    if (formSection && 'IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        isFormVisible = Boolean(entries[0] && entries[0].isIntersecting);
        updateMobileCartBar(getTotalQuantity());
      }, { threshold: 0.15 });
      observer.observe(formSection);
    }

    var form = document.getElementById('rentalForm');
    if (form) {
      form.addEventListener('focusin', function (event) {
        if (event.target && event.target.matches && event.target.matches('input, select, textarea')) {
          trackBeginCheckout();
        }
      });
      form.addEventListener('submit', prepareInquirySummary, true);
    }

    renderCart();
  }

  window.getZubidaRentalCartItemsForGA4 = getCartItemsForGA4;
  window.refreshZubidaRentalCartSummary = renderCart;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
