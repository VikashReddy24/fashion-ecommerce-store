(function () {
  "use strict";

  function updateSummaryUI(summary) {
    if (!summary) return;
    if (!summary.items || summary.items.length === 0) {
      window.location.reload();
      return;
    }

    document.getElementById("sum-count").textContent = summary.total_items;
    document.getElementById("sum-subtotal").textContent = VeloraAPI.formatINR(summary.subtotal);
    document.getElementById("sum-tax").textContent = VeloraAPI.formatINR(summary.tax_amount);
    document.getElementById("sum-total").textContent = VeloraAPI.formatINR(summary.total_amount);

    const shippingEl = document.getElementById("sum-shipping");
    shippingEl.textContent = Number(summary.shipping_fee) === 0 ? "Free" : VeloraAPI.formatINR(summary.shipping_fee);

    const discRow = document.getElementById("sum-discount-row");
    const discVal = document.getElementById("sum-discount");
    if (Number(summary.discount_total) > 0) {
      discRow?.classList.remove("d-none");
      if (discVal) discVal.textContent = `-${VeloraAPI.formatINR(summary.discount_total)}`;
    } else {
      discRow?.classList.add("d-none");
    }

    const shipNote = document.getElementById("cart-shipping-note");
    if (shipNote) {
      if (Number(summary.amount_to_free_shipping) <= 0) {
        shipNote.innerHTML = `<span class="text-success fw-medium"><i class="fa-solid fa-check me-1"></i> You qualify for complimentary shipping!</span>`;
      } else {
        shipNote.innerHTML = `Add <strong>${VeloraAPI.formatINR(summary.amount_to_free_shipping)}</strong> more for complimentary shipping.`;
      }
    }

    summary.items.forEach((item) => {
      const row = document.querySelector(`.cart-item-row[data-item-id="${item.id}"]`);
      if (!row) return;
      row.querySelector(".js-cart-qty-val").value = item.quantity;
      row.querySelector(".item-line-total").textContent = VeloraAPI.formatINR(item.line_total);
    });

    window.VeloraStorefront?.syncNavbarCounts();
  }

  function initCartHandlers() {
    const list = document.getElementById("cart-items-list");
    if (!list) return;

    list.addEventListener("click", async (e) => {
      const decBtn = e.target.closest(".js-cart-qty-dec");
      const incBtn = e.target.closest(".js-cart-qty-inc");
      const remBtn = e.target.closest(".js-cart-remove");

      if (decBtn || incBtn) {
        const btn = decBtn || incBtn;
        const itemId = btn.dataset.itemId;
        const row = btn.closest(".cart-item-row");
        const input = row.querySelector(".js-cart-qty-val");
        const current = Number(input.value) || 1;
        const max = Number(input.dataset.max) || 20;
        const nextQty = decBtn ? current - 1 : current + 1;

        if (nextQty < 1) return;
        if (nextQty > max) {
          VeloraAPI.showToast(`Only ${max} unit(s) available in stock.`, "warning");
          return;
        }

        try {
          const summary = await VeloraAPI.patch(`/api/cart/items/${itemId}`, { quantity: nextQty });
          updateSummaryUI(summary);
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }

      if (remBtn) {
        const itemId = remBtn.dataset.itemId;
        try {
          const summary = await VeloraAPI.del(`/api/cart/items/${itemId}`);
          remBtn.closest(".cart-item-row")?.remove();
          VeloraAPI.showToast("Item removed from bag.");
          updateSummaryUI(summary);
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });
  }

  function initCheckoutHandlers() {
    const root = document.getElementById("checkout-root");
    if (!root) return;

    function showStep(stepNumber) {
      document.querySelectorAll(".checkout-step-panel").forEach((panel) => {
        panel.classList.toggle("d-none", panel.id !== `checkout-step-${stepNumber}`);
      });
      document.querySelectorAll(".checkout-step-pill").forEach((pill) => {
        const active = Number(pill.dataset.step) === Number(stepNumber);
        pill.classList.toggle("bg-dark", active);
        pill.classList.toggle("text-white", active);
        pill.classList.toggle("bg-white", !active);
        pill.classList.toggle("text-muted", !active);
      });
    }

    document.querySelectorAll(".js-goto-step").forEach((btn) => {
      btn.addEventListener("click", () => showStep(btn.dataset.next));
    });

    const shippingForm = document.getElementById("checkout-shipping-form");
    document.getElementById("btn-reuse-profile")?.addEventListener("click", () => {
      if (!shippingForm) return;
      document.getElementById("ship-name").value = shippingForm.dataset.profileName || "";
      document.getElementById("ship-phone").value = shippingForm.dataset.profilePhone || "";
      document.getElementById("ship-address").value = shippingForm.dataset.profileAddress || "";
      document.getElementById("ship-city").value = shippingForm.dataset.profileCity || "";
      document.getElementById("ship-state").value = shippingForm.dataset.profileState || "";
      document.getElementById("ship-postal").value = shippingForm.dataset.profilePostal || "";
      document.getElementById("ship-country").value = shippingForm.dataset.profileCountry || "India";
      VeloraAPI.showToast("Loaded saved profile details.");
    });

    document.getElementById("btn-shipping-continue")?.addEventListener("click", () => {
      if (shippingForm && !shippingForm.reportValidity()) return;
      showStep(3);
    });

    const placeBtn = document.getElementById("btn-place-order");
    const initialPlaceBtnText = placeBtn ? placeBtn.textContent : "Place Order";
    placeBtn?.addEventListener("click", async () => {
      const paymentRadio = document.querySelector('input[name="payment_method"]:checked');
      const paymentMethod = paymentRadio ? paymentRadio.value : "cod";

      placeBtn.disabled = true;
      placeBtn.textContent = "Placing Order...";

      try {
        const order = await VeloraAPI.post("/api/orders/checkout", {
          shipping_full_name: document.getElementById("ship-name").value.trim(),
          shipping_phone: document.getElementById("ship-phone").value.trim(),
          shipping_address: document.getElementById("ship-address").value.trim(),
          shipping_city: document.getElementById("ship-city").value.trim(),
          shipping_state: document.getElementById("ship-state").value.trim(),
          shipping_postal_code: document.getElementById("ship-postal").value.trim(),
          shipping_country: document.getElementById("ship-country").value.trim(),
          notes: document.getElementById("ship-notes").value.trim() || null,
          payment_method: paymentMethod,
        });

        document.getElementById("conf-order-number").textContent = order.order_number;
        document.getElementById("conf-track-link").href = `/orders/${order.id}`;
        document.getElementById("conf-summary-body").innerHTML = `
          <div class="mb-2"><strong>Status:</strong> ${VeloraAPI.escapeHtml(order.status)} &middot; <strong>Payment:</strong> ${VeloraAPI.escapeHtml(order.payment_status)} (${order.payment_method === "cod" ? "Cash on Delivery" : "Online Demo"})</div>
          <div class="mb-2"><strong>Ship To:</strong> ${VeloraAPI.escapeHtml(order.shipping_full_name)}, ${VeloraAPI.escapeHtml(order.shipping_address)}, ${VeloraAPI.escapeHtml(order.shipping_city)}</div>
          <div class="mb-2"><strong>Total:</strong> ${VeloraAPI.formatINR(order.total_amount)}</div>
          <div class="mt-2"><strong>Items:</strong> ${(order.items || []).map((i) => `${VeloraAPI.escapeHtml(i.product_name_snapshot)} (${VeloraAPI.escapeHtml(i.size_snapshot)}) x${i.quantity}`).join(", ")}</div>
        `;
        document.getElementById("checkout-summary-col")?.classList.add("d-none");
        showStep(4);
        window.VeloraStorefront?.syncNavbarCounts();
        VeloraAPI.showToast(`Order ${order.order_number} confirmed!`);
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
        placeBtn.disabled = false;
        placeBtn.textContent = initialPlaceBtnText;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initCartHandlers();
    initCheckoutHandlers();
  });
})();
