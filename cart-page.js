/**
 * Cart & Checkout Page Controller
 * Handles table rendering, quantity updates, total calculations, and Web3Forms submission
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

    // Checkout Form Submission (Web3Forms AJAX)
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const order = buildOrderPayload();
        if (!order) {
          alert('Ваша корзина пуста.');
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

        // Visual loading state on button
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `
            <span class="spinner-icon"></span>
            <span>Отправка заказа...</span>
          `;
        }

        const EMAILJS_PUBLIC_KEY = 'ZBY1t1jhJbqinZJYe';
        const EMAILJS_SERVICE_ID = 'service_u6tcyvm'; 
        const EMAILJS_TEMPLATE_ID = 'template_t4flego'; 

        const templateParams = {
          order_id: orderId,
          customer_name: `${clientFirstName} ${clientLastName}`,
          customer_email: clientEmail,
          email: clientEmail, // Added for the TO: {{email}} field
          customer_phone: clientPhone,
          message: fullMessage
        };

        try {
          const response = await emailjs.send(
            EMAILJS_SERVICE_ID, 
            EMAILJS_TEMPLATE_ID, 
            templateParams, 
            EMAILJS_PUBLIC_KEY
          );

          if (response.status === 200) {
            // Clear cart
            window.Cart.clearCart();

            // Show Success View
            if (cartContent) cartContent.style.display = 'none';
            if (emptyState) emptyState.style.display = 'none';
            if (orderSuccessView) orderSuccessView.style.display = 'block';

            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            throw new Error('EmailJS returned status ' + response.status);
          }
        } catch (error) {
          console.error('Submission error:', error);
          const errorMsg = error.text || error.message || 'Неизвестная ошибка';
          alert('Ошибка EmailJS: ' + errorMsg + '\n\nУбедитесь, что Service ID, Template ID верны и домен разрешен в настройках EmailJS.');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>Подтвердить и оформить заказ</span>`;
          }
        }
      });
    }

  });
})();
