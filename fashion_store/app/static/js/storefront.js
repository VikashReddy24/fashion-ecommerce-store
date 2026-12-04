(function () {
  "use strict";

  const isAuthenticated = () => document.body.dataset.authenticated === "true";

  async function syncNavbarCounts() {
    if (!isAuthenticated()) return;
    try {
      const [cartData, wishlistData] = await Promise.all([
        VeloraAPI.get("/api/cart").catch(() => null),
        VeloraAPI.get("/api/wishlist").catch(() => null),
      ]);

      const cartBadge = document.getElementById("nav-cart-count");
      if (cartBadge && cartData) {
        const count = cartData.total_items || 0;
        cartBadge.textContent = count;
        cartBadge.classList.toggle("d-none", count === 0);
      }

      const wishlistBadge = document.getElementById("nav-wishlist-count");
      if (wishlistBadge && wishlistData) {
        const wCount = (wishlistData.items || []).length;
        wishlistBadge.textContent = wCount;
        wishlistBadge.classList.toggle("d-none", wCount === 0);
      }
    } catch (_) {
      // Silently ignore badge sync errors on public pages
    }
  }

  function initHeaderSearch() {
    const toggleBtn = document.getElementById("velora-search-toggle");
    const closeBtn = document.getElementById("velora-search-close");
    const searchBar = document.getElementById("velora-search-bar");
    const searchInput = document.getElementById("velora-header-search-input");
    const liveBox = document.getElementById("velora-live-search-results");

    if (!toggleBtn || !searchBar || !searchInput) return;

    toggleBtn.addEventListener("click", () => {
      const willOpen = searchBar.classList.contains("d-none");
      searchBar.classList.toggle("d-none");
      toggleBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) searchInput.focus();
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        searchBar.classList.add("d-none");
        toggleBtn.setAttribute("aria-expanded", "false");
        if (liveBox) liveBox.classList.add("d-none");
      });
    }

    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      const query = searchInput.value.trim();
      if (!liveBox) return;

      if (query.length < 2) {
        liveBox.classList.add("d-none");
        liveBox.innerHTML = "";
        return;
      }

      debounceTimer = setTimeout(async () => {
        try {
          const data = await VeloraAPI.get(`/api/products/search?q=${encodeURIComponent(query)}&limit=5`);
          const items = data.items || [];
          if (items.length === 0) {
            liveBox.innerHTML = `<div class="p-3 small text-muted">No pieces found for "${VeloraAPI.escapeHtml(query)}".</div>`;
          } else {
            liveBox.innerHTML = items
              .map((p) => {
                const displayPrice = p.discount_price && Number(p.discount_price) < Number(p.price)
                  ? p.discount_price
                  : p.price;
                return `
                  <a href="/products/${encodeURIComponent(p.slug)}" class="velora-live-result-item">
                    <img src="${VeloraAPI.escapeHtml(p.primary_image)}" alt="${VeloraAPI.escapeHtml(p.name)}">
                    <div class="flex-grow-1">
                      <div class="small fw-medium">${VeloraAPI.escapeHtml(p.name)}</div>
                      <div class="small text-muted">${VeloraAPI.escapeHtml(p.brand_name || "")}</div>
                    </div>
                    <div class="small fw-medium">${VeloraAPI.formatINR(displayPrice)}</div>
                  </a>
                `;
              })
              .join("");
          }
          liveBox.classList.remove("d-none");
        } catch (_) {
          liveBox.classList.add("d-none");
        }
      }, 280);
    });
  }

  function initLogoutHandlers() {
    const triggers = document.querySelectorAll("#velora-logout-btn, .js-logout-trigger");
    triggers.forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await VeloraAPI.post("/api/auth/logout");
          VeloraAPI.showToast("Signed out successfully.");
          window.location.href = "/";
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      });
    });
  }

  function initNewsletterForms() {
    document.querySelectorAll(".js-newsletter-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailInput = form.querySelector('input[name="email"]');
        const feedback = form.querySelector(".js-newsletter-feedback");
        const email = emailInput ? emailInput.value.trim() : "";

        if (!email) {
          if (feedback) {
            feedback.textContent = "Please enter an email address.";
            feedback.className = "small mt-2 js-newsletter-feedback text-danger";
          }
          return;
        }

        try {
          const res = await VeloraAPI.post("/api/newsletter", { email });
          if (feedback) {
            feedback.textContent = res.message || "Subscribed to VÉLORA Private Dispatch.";
            feedback.className = "small mt-2 js-newsletter-feedback text-success";
          }
          form.reset();
        } catch (err) {
          if (feedback) {
            feedback.textContent = err.message;
            feedback.className = "small mt-2 js-newsletter-feedback text-danger";
          }
        }
      });
    });
  }

  function initWishlistToggles() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest(".js-wishlist-toggle");
      if (!btn) return;
      e.preventDefault();

      if (!isAuthenticated()) {
        VeloraAPI.showToast("Please sign in to save items to your wishlist.", "warning");
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }

      const productId = Number(btn.dataset.productId);
      const isSaved = btn.classList.contains("active");

      try {
        if (isSaved) {
          await VeloraAPI.del(`/api/wishlist/${productId}`);
          btn.classList.remove("active");
          btn.querySelector("i")?.classList.replace("fa-solid", "fa-regular");
          VeloraAPI.showToast("Removed from wishlist.");
        } else {
          await VeloraAPI.post("/api/wishlist", { product_id: productId });
          btn.classList.add("active");
          btn.querySelector("i")?.classList.replace("fa-regular", "fa-solid");
          VeloraAPI.showToast("Saved to wishlist.");
        }
        syncNavbarCounts();
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });
  }

  function initQuickView() {
    const modalEl = document.getElementById("veloraQuickViewModal");
    if (!modalEl) return;
    const bsModal = new bootstrap.Modal(modalEl);

    let currentProduct = null;
    let selectedColor = null;
    let selectedVariant = null;

    const qvImage = document.getElementById("qv-image");
    const qvBrand = document.getElementById("qv-brand");
    const qvTitle = document.getElementById("qv-title");
    const qvPriceWrap = document.getElementById("qv-price-wrap");
    const qvDesc = document.getElementById("qv-description");
    const qvColors = document.getElementById("qv-colors");
    const qvColorLabel = document.getElementById("qv-selected-color-label");
    const qvSizes = document.getElementById("qv-sizes");
    const qvStock = document.getElementById("qv-stock-status");
    const qvQty = document.getElementById("qv-qty");
    const qvAddBtn = document.getElementById("qv-add-to-cart");
    const qvFullLink = document.getElementById("qv-full-link");

    function renderSizesForColor(colorName) {
      if (!currentProduct) return;
      const variants = (currentProduct.variants || []).filter((v) => v.color === colorName && v.is_active);
      selectedVariant = null;
      qvAddBtn.disabled = true;
      qvAddBtn.textContent = "Select Size to Add";
      qvStock.textContent = "Choose an available size.";
      qvStock.className = "small mb-3 text-muted";

      qvSizes.innerHTML = variants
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

    qvColors.addEventListener("click", (e) => {
      const btn = e.target.closest(".velora-color-btn");
      if (!btn || !currentProduct) return;
      selectedColor = btn.dataset.color;
      qvColors.querySelectorAll(".velora-color-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      qvColorLabel.textContent = selectedColor;

      const colorImg = (currentProduct.images || []).find((img) => img.color === selectedColor);
      if (colorImg) qvImage.src = colorImg.image_url;

      renderSizesForColor(selectedColor);
    });

    qvSizes.addEventListener("click", (e) => {
      const btn = e.target.closest(".velora-size-btn");
      if (!btn || !currentProduct) return;
      const vid = Number(btn.dataset.variantId);
      selectedVariant = (currentProduct.variants || []).find((v) => v.id === vid) || null;

      qvSizes.querySelectorAll(".velora-size-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      if (selectedVariant) {
        qvQty.max = Math.min(10, selectedVariant.stock_quantity);
        qvQty.value = 1;
        qvStock.textContent =
          selectedVariant.stock_quantity <= 5
            ? `Only ${selectedVariant.stock_quantity} left in stock`
            : `In stock (${selectedVariant.stock_quantity} available)`;
        qvStock.className =
          selectedVariant.stock_quantity <= 5 ? "small mb-3 text-warning fw-medium" : "small mb-3 text-success";
        qvAddBtn.disabled = false;
        qvAddBtn.textContent = "Add to Bag";
      }
    });

    qvAddBtn.addEventListener("click", async () => {
      if (!selectedVariant) return;
      if (!isAuthenticated()) {
        VeloraAPI.showToast("Please sign in to add items to your shopping bag.", "warning");
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }

      const quantity = Math.max(1, Number(qvQty.value) || 1);
      try {
        await VeloraAPI.post("/api/cart/items", {
          variant_id: selectedVariant.id,
          quantity,
        });
        VeloraAPI.showToast(`${currentProduct.name} (${selectedVariant.size}) added to bag.`);
        syncNavbarCounts();
        bsModal.hide();
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.addEventListener("click", async (e) => {
      const trigger = e.target.closest(".js-quick-view");
      if (!trigger) return;
      const productId = trigger.dataset.productId;
      try {
        currentProduct = await VeloraAPI.get(`/api/products/${productId}`);
        qvBrand.textContent = currentProduct.brand?.name || "";
        qvTitle.textContent = currentProduct.name;
        qvDesc.textContent = currentProduct.description;
        qvImage.src = currentProduct.primary_image || "";
        qvFullLink.href = `/products/${currentProduct.slug}`;

        if (currentProduct.discount_price && Number(currentProduct.discount_price) < Number(currentProduct.price)) {
          qvPriceWrap.innerHTML = `
            <span class="fs-5 fw-medium">${VeloraAPI.formatINR(currentProduct.discount_price)}</span>
            <span class="velora-price-compare">${VeloraAPI.formatINR(currentProduct.price)}</span>
          `;
        } else {
          qvPriceWrap.innerHTML = `<span class="fs-5 fw-medium">${VeloraAPI.formatINR(currentProduct.price)}</span>`;
        }

        const uniqueColors = [];
        const seenColors = new Set();
        (currentProduct.variants || []).forEach((v) => {
          if (v.is_active && !seenColors.has(v.color)) {
            seenColors.add(v.color);
            uniqueColors.push({ color: v.color, hex: v.color_hex });
          }
        });

        selectedColor = uniqueColors[0]?.color || null;
        qvColorLabel.textContent = selectedColor || "—";
        qvColors.innerHTML = uniqueColors
          .map(
            (c, idx) => `
            <button
              type="button"
              class="velora-color-btn ${idx === 0 ? "active" : ""}"
              style="background-color: ${VeloraAPI.escapeHtml(c.hex)};"
              data-color="${VeloraAPI.escapeHtml(c.color)}"
              title="${VeloraAPI.escapeHtml(c.color)}"
            ></button>
          `
          )
          .join("");

        if (selectedColor) {
          renderSizesForColor(selectedColor);
        } else {
          qvSizes.innerHTML = `<span class="small text-muted">No variants available.</span>`;
        }

        bsModal.show();
      } catch (err) {
        VeloraAPI.showToast(err.message || "Unable to load product preview.", "error");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    syncNavbarCounts();
    initHeaderSearch();
    initLogoutHandlers();
    initNewsletterForms();
    initWishlistToggles();
    initQuickView();
  });

  window.VeloraStorefront = { syncNavbarCounts };
})();
