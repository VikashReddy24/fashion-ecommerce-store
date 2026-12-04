(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("product-detail-root");
    const jsonEl = document.getElementById("product-json-payload");
    if (!root || !jsonEl) return;

    const product = JSON.parse(jsonEl.textContent);
    const isAuth = () => document.body.dataset.authenticated === "true";

    const mainImg = document.getElementById("pd-main-image");
    const colorsEl = document.getElementById("pd-colors");
    const colorLabel = document.getElementById("pd-color-label");
    const sizesEl = document.getElementById("pd-sizes");
    const stockInfo = document.getElementById("pd-stock-info");
    const qtyInput = document.getElementById("pd-qty");
    const qtyDec = document.getElementById("pd-qty-dec");
    const qtyInc = document.getElementById("pd-qty-inc");
    const addBtn = document.getElementById("pd-add-to-cart");
    const buyBtn = document.getElementById("pd-buy-now");

    let selectedColor = null;
    let selectedVariant = null;

    // Thumbnail switching
    document.querySelectorAll(".js-pd-thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        mainImg.src = btn.dataset.imageUrl;
        document.querySelectorAll(".js-pd-thumb").forEach((b) => b.classList.remove("border-dark"));
        btn.classList.add("border-dark");
      });
    });

    function renderColors() {
      const seen = new Set();
      const uniqueColors = [];
      (product.variants || []).forEach((v) => {
        if (v.is_active && !seen.has(v.color)) {
          seen.add(v.color);
          uniqueColors.push({ color: v.color, hex: v.color_hex });
        }
      });

      if (uniqueColors.length === 0) {
        colorsEl.innerHTML = `<span class="small text-muted">Unavailable</span>`;
        return;
      }

      selectedColor = uniqueColors[0].color;
      colorLabel.textContent = selectedColor;

      colorsEl.innerHTML = uniqueColors
        .map(
          (c, i) => `
          <button
            type="button"
            class="velora-color-btn ${i === 0 ? "active" : ""}"
            style="background-color: ${VeloraAPI.escapeHtml(c.hex)};"
            data-color="${VeloraAPI.escapeHtml(c.color)}"
            title="${VeloraAPI.escapeHtml(c.color)}"
          ></button>
        `
        )
        .join("");

      renderSizesForColor(selectedColor);
    }

    function renderSizesForColor(colorName) {
      const variants = (product.variants || []).filter((v) => v.color === colorName && v.is_active);
      selectedVariant = null;
      addBtn.disabled = true;
      buyBtn.disabled = true;
      addBtn.textContent = "Select a Size";
      stockInfo.textContent = "Please select a size to verify stock availability.";
      stockInfo.className = "small mb-4 text-muted";

      sizesEl.innerHTML = variants
        .map(
          (v) => `
          <button
            type="button"
            class="velora-size-btn"
            data-variant-id="${v.id}"
            ${v.stock_quantity <= 0 ? "disabled" : ""}
          >${VeloraAPI.escapeHtml(v.size)}</button>
        `
        )
        .join("");
    }

    colorsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".velora-color-btn");
      if (!btn) return;
      selectedColor = btn.dataset.color;
      colorLabel.textContent = selectedColor;
      colorsEl.querySelectorAll(".velora-color-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const matchingImage = (product.images || []).find(
        (img) => img.color && img.color.toLowerCase() === selectedColor.toLowerCase()
      );
      if (matchingImage) {
        mainImg.src = matchingImage.image_url;
      }
      renderSizesForColor(selectedColor);
    });

    sizesEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".velora-size-btn");
      if (!btn) return;
      const vid = Number(btn.dataset.variantId);
      selectedVariant = (product.variants || []).find((v) => v.id === vid) || null;
      sizesEl.querySelectorAll(".velora-size-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      if (selectedVariant) {
        const maxQty = Math.min(20, selectedVariant.stock_quantity);
        qtyInput.max = maxQty;
        if (Number(qtyInput.value) > maxQty) qtyInput.value = maxQty;

        stockInfo.textContent =
          selectedVariant.stock_quantity <= 5
            ? `Low stock: Only ${selectedVariant.stock_quantity} remaining (SKU: ${selectedVariant.sku})`
            : `In stock — ${selectedVariant.stock_quantity} available (SKU: ${selectedVariant.sku})`;
        stockInfo.className =
          selectedVariant.stock_quantity <= 5 ? "small mb-4 text-warning fw-medium" : "small mb-4 text-success";

        addBtn.disabled = false;
        buyBtn.disabled = false;
        addBtn.textContent = "Add to Bag";
      }
    });

    qtyDec?.addEventListener("click", () => {
      const current = Number(qtyInput.value) || 1;
      if (current > 1) qtyInput.value = current - 1;
    });

    qtyInc?.addEventListener("click", () => {
      const current = Number(qtyInput.value) || 1;
      const max = selectedVariant ? Math.min(20, selectedVariant.stock_quantity) : 10;
      if (current < max) qtyInput.value = current + 1;
    });

    async function handleAdd(redirectToCheckout) {
      if (!selectedVariant) {
        VeloraAPI.showToast("Please select a size first.", "warning");
        return;
      }
      if (!isAuth()) {
        VeloraAPI.showToast("Please sign in to add items to your bag.", "warning");
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }

      const quantity = Math.max(1, Number(qtyInput.value) || 1);
      if (quantity > selectedVariant.stock_quantity) {
        VeloraAPI.showToast(`Only ${selectedVariant.stock_quantity} unit(s) available.`, "error");
        return;
      }

      const targetBtn = redirectToCheckout ? buyBtn : addBtn;
      const initialLabel = targetBtn ? targetBtn.textContent : "";
      if (addBtn) addBtn.disabled = true;
      if (buyBtn) buyBtn.disabled = true;
      if (targetBtn) targetBtn.textContent = redirectToCheckout ? "Redirecting..." : "Adding...";

      try {
        await VeloraAPI.post("/api/cart/items", {
          variant_id: selectedVariant.id,
          quantity,
        });
        window.VeloraStorefront?.syncNavbarCounts();
        if (redirectToCheckout) {
          window.location.href = "/checkout";
        } else {
          VeloraAPI.showToast(`${product.name} (${selectedVariant.size}) added to bag.`);
          if (addBtn) {
            addBtn.disabled = false;
            addBtn.textContent = initialLabel || "Add to Bag";
          }
          if (buyBtn) buyBtn.disabled = false;
        }
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
        if (addBtn) {
          addBtn.disabled = false;
          if (!redirectToCheckout) addBtn.textContent = initialLabel || "Add to Bag";
        }
        if (buyBtn) {
          buyBtn.disabled = false;
          if (redirectToCheckout) buyBtn.textContent = initialLabel || "Buy Now";
        }
      }
    }

    addBtn?.addEventListener("click", () => handleAdd(false));
    buyBtn?.addEventListener("click", () => handleAdd(true));

    // Rule-Based Size Recommender
    const srForm = document.getElementById("size-recommender-form");
    srForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const chest = document.getElementById("sr-chest").value;
      const waist = document.getElementById("sr-waist").value;
      const hip = document.getElementById("sr-hip").value;

      try {
        const res = await VeloraAPI.post("/api/size-recommendation", {
          product_id: Number(root.dataset.productId),
          category_slug: root.dataset.categorySlug,
          height_cm: Number(document.getElementById("sr-height").value),
          weight_kg: Number(document.getElementById("sr-weight").value),
          chest_cm: chest ? Number(chest) : null,
          waist_cm: waist ? Number(waist) : null,
          hip_cm: hip ? Number(hip) : null,
          fit_preference: document.getElementById("sr-fit").value,
        });

        document.getElementById("sr-size-output").textContent = res.recommended_size;
        document.getElementById("sr-confidence").textContent = res.confidence_note;
        document.getElementById("sr-explanation").textContent = res.explanation;
        document.getElementById("sr-disclaimer").textContent = res.disclaimer;
        document.getElementById("sr-result-box").classList.remove("d-none");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    // Reviews submission
    const reviewForm = document.getElementById("pd-review-form");
    reviewForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.post(`/api/products/${product.id}/reviews`, {
          rating: Number(document.getElementById("review-rating").value),
          title: document.getElementById("review-title").value.trim() || null,
          comment: document.getElementById("review-comment").value.trim(),
        });
        VeloraAPI.showToast("Thank you — your review has been saved.");
        window.location.reload();
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    renderColors();
  });
})();
