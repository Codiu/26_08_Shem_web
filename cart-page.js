/**
 * Cart & Checkout Page Controller
 * Handles table rendering, quantity updates, total calculations, and order API submission
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const cartItemsContainer = document.getElementById('cartItemsList');
    const emptyState = document.getElementById('cartEmptyState');
    const cartContent = document.getElementById('cartContentLayout');
    const subtotalEl = document.getElementById('cartSubtotal');
    const grandTotalEl = document.getElementById('cartGrandTotal');
    const checkoutForm = document.getElementById('checkoutForm');
    const orderItemsField = document.getElementById('orderItemsField');
    const orderTotalField = document.getElementById('orderTotalField');
    const submitBtn = document.getElementById('checkoutSubmitBtn');
    const orderSuccessView = document.getElementById('orderSuccessView');
    const copyOrderBtn = document.getElementById('copyOrderBtn');
    const manualOrderMailto = document.getElementById('manualOrderMailto');

    function buildOrderPayload() {
      const cart = window.Cart ? window.Cart.getCart() : [];
      if (cart.length === 0) return null;

      const totals = window.Cart.getCartTotals(cart);
      const clientLastName = document.getElementById('clientLastName')?.value.trim() || '';
      const clientFirstName = document.getElementById('clientFirstName')?.value.trim() || '';
      const clientMiddleName = document.getElementById('clientMiddleName')?.value.trim() || '';
      const clientPhone = document.getElementById('clientPhone')?.value.trim() || '';
      const clientEmail = document.getElementById('clientEmail')?.value.trim() || '';
      const clientZip = document.getElementById('clientZip')?.value.trim() || '';
      const clientCity = document.getElementById('clientCity')?.value.trim() || '';
      const clientAddress = document.getElementById('clientAddress')?.value.trim() || '';
      const clientNotes = document.getElementById('clientNotes')?.value.trim() || '';

      // Generate a chronological order ID (e.g. 260809-1523 for YYMMDD-HHMM)
      const d = new Date();
      const yy = d.getFullYear().toString().slice(-2);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      const orderId = `${yy}${mm}${dd}-${hh}${min}`;

      let fullMessage = `📦 СОСТАВ ЗАКАЗА №${orderId}:\n`;
      fullMessage += `-------------------------------------------\n`;
      cart.forEach((item, index) => {
        const qty = item.quantity || 1;
        const itemSum = item.price * qty;
        fullMessage += `${index + 1}. ${item.title} (${qty} шт. x ${item.price} ₽)\n   Стоимость: ${itemSum} ₽\n`;
      });
      fullMessage += `-------------------------------------------\n`;
      fullMessage += `💰 ИТОГО: ${totals.formattedTotal}\n\n`;

      const fullName = `${clientLastName} ${clientFirstName} ${clientMiddleName}`.trim() || '(не указано)';
      const addressLine = [clientZip, clientCity ? `г. ${clientCity}` : '', clientAddress].filter(Boolean).join(', ') || '(не указано)';

      fullMessage += `👤 КОНТАКТНЫЕ ДАННЫЕ:\n`;
      fullMessage += `-------------------------------------------\n`;
      fullMessage += `Покупатель: ${fullName}\n`;
      fullMessage += `Телефон: ${clientPhone || '(не указано)'}\n`;
      fullMessage += `Email: ${clientEmail || '(не указано)'}\n\n`;

      fullMessage += `🚚 ДОСТАВКА:\n`;
      fullMessage += `-------------------------------------------\n`;
      fullMessage += `Адрес: ${addressLine}\n`;

      if (clientNotes) {
        fullMessage += `\n📝 ПРИМЕЧАНИЯ К ЗАКАЗУ:\n`;
        fullMessage += `-------------------------------------------\n`;
        fullMessage += `${clientNotes}\n`;
      }

      return {
        orderId,
        clientFirstName,
        clientLastName,
        clientPhone,
        clientEmail,
        totals,
        fullMessage
      };
    }

    async function copyTextToClipboard(text) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (!ok) {
        throw new Error('Clipboard copy failed');
      }
    }

    if (copyOrderBtn) {
      const defaultHtml = copyOrderBtn.innerHTML;
      let resetTimer = null;

      copyOrderBtn.addEventListener('click', async () => {
        const order = buildOrderPayload();
        if (!order) {
          alert('Ваша корзина пуста.');
          return;
        }
        try {
          await copyTextToClipboard(order.fullMessage);
          copyOrderBtn.classList.add('copied');
          copyOrderBtn.innerHTML = '<span>✓ Заказ скопирован в буфер</span>';
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            copyOrderBtn.classList.remove('copied');
            copyOrderBtn.innerHTML = defaultHtml;
          }, 3000);
        } catch (err) {
          console.error('Copy failed:', err);
          alert('Не удалось скопировать автоматически. Выделите данные вручную.');
        }
      });
    }

    if (manualOrderMailto) {
      manualOrderMailto.addEventListener('click', () => {
        const order = buildOrderPayload();
        if (!order) return;
        const subject = encodeURIComponent(`Заказ книг №${order.orderId}`);
        const body = encodeURIComponent(order.fullMessage.replace(/\n/g, '\r\n'));
        manualOrderMailto.setAttribute('href', `mailto:vfpz1@yandex.ru?subject=${subject}&body=${body}`);
      });
    }

    function renderCartPage() {
      if (!window.Cart) return;

      const cart = window.Cart.getCart();
      const totals = window.Cart.getCartTotals(cart);

      if (cart.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        if (cartContent) cartContent.style.display = 'none';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';
      if (cartContent) cartContent.style.display = 'grid';

      if (cartItemsContainer) {
        cartItemsContainer.innerHTML = cart.map(item => {
          const itemTotal = (item.price * item.quantity);
          const formattedItemTotal = new Intl.NumberFormat('ru-RU').format(itemTotal) + ' ₽';
          const formattedPrice = new Intl.NumberFormat('ru-RU').format(item.price) + ' ₽';

          return `
            <div class="cart-item-row" data-id="${item.id}">
              <div class="cart-item-thumb-wrap">
                <img src="${item.thumb}" alt="${item.title}" class="cart-item-thumb" onerror="this.src='/assets/images/books/thumbs/volhvy.svg'">
              </div>

              <div class="cart-item-details">
                <h4 class="cart-item-title">${item.title}</h4>
                <span class="cart-item-unit-price">${formattedPrice} / шт.</span>
              </div>

              <div class="cart-item-actions-bar">
                <div class="cart-item-qty">
                  <div class="qty-control">
                    <button type="button" class="btn-qty-minus" data-id="${item.id}" aria-label="Уменьшить">-</button>
                    <input type="number" class="qty-input" data-id="${item.id}" value="${item.quantity}" min="1" max="99" readonly>
                    <button type="button" class="btn-qty-plus" data-id="${item.id}" aria-label="Увеличить">+</button>
                  </div>
                </div>

                <div class="cart-item-subtotal">
                  <span class="subtotal-val">${formattedItemTotal}</span>
                </div>

                <div class="cart-item-remove">
                  <button type="button" class="btn-item-remove" data-id="${item.id}" title="Удалить из заказа">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      }

      if (subtotalEl) subtotalEl.textContent = totals.formattedTotal;
      if (grandTotalEl) grandTotalEl.textContent = totals.formattedTotal;
    }

    // Initial render
    renderCartPage();

    // Re-render when cart changes
    window.addEventListener('cart:updated', () => {
      renderCartPage();
    });

    // Handle Quantity and Remove Events
    if (cartItemsContainer) {
      cartItemsContainer.addEventListener('click', (e) => {
        const minusBtn = e.target.closest('.btn-qty-minus');
        if (minusBtn) {
          const id = minusBtn.dataset.id;
          const item = window.Cart.getCart().find(i => i.id === id);
          if (item) {
            window.Cart.updateQuantity(id, item.quantity - 1);
          }
          return;
        }

        const plusBtn = e.target.closest('.btn-qty-plus');
        if (plusBtn) {
          const id = plusBtn.dataset.id;
          const item = window.Cart.getCart().find(i => i.id === id);
          if (item) {
            window.Cart.updateQuantity(id, item.quantity + 1);
          }
          return;
        }

        const removeBtn = e.target.closest('.btn-item-remove');
        if (removeBtn) {
          const id = removeBtn.dataset.id;
          window.Cart.removeFromCart(id);
          return;
        }
      });
    }

    // Checkout Form Submission (Self-hosted Order API)
    if (checkoutForm) {
      const ORDER_API_URL = 'https://api.shemshuk.net/api/order';
      const HEALTH_API_URL = 'https://api.shemshuk.net/api/health';
      const MANUAL_FALLBACK_SUFFIX = 'попробуйте позже или отправьте заказ вручную - скопировав корзину в письмо ниже.';
      const defaultSubmitHtml = submitBtn ? submitBtn.innerHTML : '<span>Подтвердить заказ</span>';
      const checkoutStatus = document.getElementById('checkoutStatus');
      const phoneInput = document.getElementById('clientPhone');
      const zipInput = document.getElementById('clientZip');
      const emailInput = document.getElementById('clientEmail');
      let isSubmitting = false;

      function setCheckoutStatus(type, message) {
        if (!checkoutStatus) return;
        checkoutStatus.className = `checkout-status is-${type}`;
        checkoutStatus.textContent = message;
        checkoutStatus.hidden = false;
      }

      function clearCheckoutStatus() {
        if (!checkoutStatus) return;
        checkoutStatus.hidden = true;
        checkoutStatus.textContent = '';
        checkoutStatus.className = 'checkout-status';
      }

      function markFieldInvalid(el, message) {
        if (el) {
          el.classList.add('is-invalid');
          el.focus({ preventScroll: false });
        }
        setCheckoutStatus('error', message);
      }

      // Soft input sanitization so international formats stay allowed
      if (phoneInput) {
        phoneInput.addEventListener('input', () => {
          const cleaned = phoneInput.value.replace(/[^0-9+\-()\s]/g, '').slice(0, 25);
          if (phoneInput.value !== cleaned) {
            phoneInput.value = cleaned;
          }
        });
      }

      if (zipInput) {
        zipInput.addEventListener('input', () => {
          const cleaned = zipInput.value.replace(/[^0-9A-Za-z\-\s]/g, '').slice(0, 12);
          if (zipInput.value !== cleaned) {
            zipInput.value = cleaned;
          }
        });
      }

      checkoutForm.addEventListener('input', (e) => {
        const target = e.target;
        if (target && target.classList) {
          target.classList.remove('is-invalid');
        }
        if (!isSubmitting) {
          clearCheckoutStatus();
        }
      });

      function validateCheckoutFields(order) {
        const digitsCount = (order.clientPhone.match(/\d/g) || []).length;
        if (digitsCount < 7) {
          markFieldInvalid(phoneInput, 'Проверьте номер телефона: введите не меньше 7 цифр.');
          return false;
        }

        const email = order.clientEmail;
        if (!email || /[^\x21-\x7E]/.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          markFieldInvalid(emailInput, 'Проверьте email: используйте только латинские буквы, без пробелов и кириллицы.');
          return false;
        }

        const zip = zipInput ? zipInput.value.trim() : '';
        if (!/^[0-9A-Za-z\-\s]{3,12}$/.test(zip)) {
          markFieldInvalid(zipInput, 'Проверьте индекс: укажите от 3 до 12 символов (цифры или латиница).');
          return false;
        }

        return true;
      }

      checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;

        clearCheckoutStatus();

        const order = buildOrderPayload();
        if (!order) {
          setCheckoutStatus('error', 'Ваша корзина пуста.');
          return;
        }

        if (!validateCheckoutFields(order)) {
          return;
        }

        if (!navigator.onLine) {
          setCheckoutStatus(
            'error',
            `Нет подключения к интернету. Проверьте сеть и ${MANUAL_FALLBACK_SUFFIX}`
          );
          return;
        }

        const {
          orderId,
          clientFirstName,
          clientLastName,
          clientPhone,
          clientEmail,
          totals,
          fullMessage
        } = order;

        if (orderItemsField) orderItemsField.value = fullMessage;
        if (orderTotalField) orderTotalField.value = totals.formattedTotal;

        isSubmitting = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `
            <span class="spinner-icon"></span>
            <span>Отправка заказа...</span>
          `;
        }

        const websiteTrap = document.getElementById('orderWebsiteTrap')?.value || '';
        const payload = {
          order_id: orderId,
          customer_name: `${clientFirstName} ${clientLastName}`.trim(),
          customer_email: clientEmail,
          customer_phone: clientPhone,
          message: fullMessage,
          website: websiteTrap
        };

        const orderController = new AbortController();
        let currentHealthController = null;
        let orderSettled = false;
        let abortReason = '';
        let probeTimerId = null;
        let healthTimeoutId = null;

        const onOffline = () => {
          if (orderSettled) return;
          abortReason = 'offline';
          orderController.abort();
        };
        window.addEventListener('offline', onOffline);

        async function runHealthProbe() {
          if (orderSettled) return;

          currentHealthController = new AbortController();
          const controller = currentHealthController;
          clearTimeout(healthTimeoutId);
          healthTimeoutId = setTimeout(() => controller.abort(), 4000);

          try {
            const healthRes = await fetch(HEALTH_API_URL, {
              method: 'GET',
              cache: 'no-store',
              signal: controller.signal
            });
            const healthData = healthRes.ok ? await healthRes.json() : null;

            if (orderSettled) return;

            if (healthRes.ok && healthData && healthData.ok) {
              setCheckoutStatus('info', 'Соединение с сервером есть, ждём отправку письма...');
              probeTimerId = setTimeout(runHealthProbe, 5000);
            } else {
              abortReason = 'health_failed';
              orderController.abort();
            }
          } catch (_) {
            if (!orderSettled) {
              abortReason = 'health_failed';
              orderController.abort();
            }
          } finally {
            clearTimeout(healthTimeoutId);
          }
        }

        probeTimerId = setTimeout(runHealthProbe, 5000);

        const safetyTimerId = setTimeout(() => {
          if (orderSettled) return;
          abortReason = 'timeout';
          orderController.abort();
        }, 60000);

        try {
          const response = await fetch(ORDER_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: orderController.signal
          });

          let data = null;
          try {
            data = await response.json();
          } catch (_) {
            data = null;
          }

          if (response.ok && data && data.ok) {
            orderSettled = true;
            clearCheckoutStatus();
            window.Cart.clearCart();

            // Show Success View
            if (cartContent) cartContent.style.display = 'none';
            if (emptyState) emptyState.style.display = 'none';
            if (orderSuccessView) orderSuccessView.style.display = 'block';

            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }

          const serverError = data && data.error ? data.error : `Ошибка сервера (код ${response.status})`;
          const err = new Error(serverError);
          err.httpStatus = response.status;
          throw err;
        } catch (error) {
          orderSettled = true;
          console.error('Submission error:', error);

          if (abortReason === 'offline' || !navigator.onLine) {
            setCheckoutStatus(
              'error',
              `Нет подключения к интернету. Проверьте сеть и ${MANUAL_FALLBACK_SUFFIX}`
            );
          } else if (abortReason === 'health_failed') {
            setCheckoutStatus(
              'error',
              `Связь с сервером потеряна или слишком медленная. Проверьте интернет (или отключите VPN), ${MANUAL_FALLBACK_SUFFIX}`
            );
          } else if (abortReason === 'timeout' || (error && error.name === 'AbortError')) {
            setCheckoutStatus(
              'warning',
              `Сервер не ответил в течение минуты. Возможно, заказ уже оформился - проверьте вашу почту (и папку «Спам»). Если письма нет, ${MANUAL_FALLBACK_SUFFIX}`
            );
          } else if (error && error.name === 'TypeError') {
            setCheckoutStatus(
              'error',
              `Нет связи с сервером. Проверьте подключение к интернету и ${MANUAL_FALLBACK_SUFFIX}`
            );
          } else if (error && error.httpStatus === 429) {
            setCheckoutStatus('warning', error.message);
          } else {
            setCheckoutStatus(
              'error',
              (error && error.message) || `Не удалось отправить заказ. Попробуйте позже или отправьте заказ вручную - скопировав корзину в письмо ниже.`
            );
          }

          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = defaultSubmitHtml;
          }
        } finally {
          orderSettled = true;
          clearTimeout(probeTimerId);
          clearTimeout(safetyTimerId);
          clearTimeout(healthTimeoutId);
          if (currentHealthController) {
            currentHealthController.abort();
          }
          window.removeEventListener('offline', onOffline);
          isSubmitting = false;
        }
      });
    }

  });
})();
