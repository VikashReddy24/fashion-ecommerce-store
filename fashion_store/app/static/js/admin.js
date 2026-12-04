(function () {
  "use strict";

  function isValidImageReference(raw) {
    if (!raw) return true;
    const val = raw.trim();
    if (!val) return true;
    if (val.includes("\\") || val.includes("..")) return false;
    const lower = val.toLowerCase();
    if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
      return false;
    }
    if (val.startsWith("/")) {
      return !val.startsWith("//");
    }
    try {
      const u = new URL(val);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch (_) {
      return false;
    }
  }

  function confirmAction(message, title = "Confirm Deletion", confirmLabel = "Delete") {
    const modalEl = document.getElementById("adminConfirmModal");
    if (!modalEl) return Promise.resolve(true);

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    document.getElementById("adminConfirmTitle").textContent = title;
    document.getElementById("adminConfirmMessage").textContent = message;
    const okBtn = document.getElementById("adminConfirmOkBtn");
    okBtn.textContent = confirmLabel;

    return new Promise((resolve) => {
      let settled = false;
      function cleanup() {
        okBtn.removeEventListener("click", onConfirm);
        modalEl.removeEventListener("hidden.bs.modal", onHide);
      }
      function onConfirm() {
        settled = true;
        cleanup();
        bsModal.hide();
        resolve(true);
      }
      function onHide() {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(false);
        }
      }
      okBtn.addEventListener("click", onConfirm);
      modalEl.addEventListener("hidden.bs.modal", onHide);
      bsModal.show();
    });
  }

  async function initDashboard() {
    const root = document.getElementById("admin-dashboard-root");
    if (!root) return;

    try {
      const [metrics, orders] = await Promise.all([
        VeloraAPI.get("/api/admin/dashboard"),
        VeloraAPI.get("/api/admin/orders"),
      ]);

      document.getElementById("kpi-revenue").textContent = VeloraAPI.formatINR(metrics.total_revenue);
      document.getElementById("kpi-orders").textContent = metrics.total_orders;
      document.getElementById("kpi-pending").textContent = metrics.pending_orders;
      document.getElementById("kpi-products").textContent = metrics.total_products;
      document.getElementById("kpi-customers").textContent = metrics.total_customers;

      const lowBody = document.getElementById("dashboard-low-stock-body");
      if (!metrics.low_stock_products.length) {
        lowBody.innerHTML = `<tr><td colspan="4" class="text-muted small py-3">All active variants are adequately stocked.</td></tr>`;
      } else {
        lowBody.innerHTML = metrics.low_stock_products
          .map(
            (v) => `
            <tr>
              <td>${VeloraAPI.escapeHtml(v.product_name)}</td>
              <td>${VeloraAPI.escapeHtml(v.size)} / ${VeloraAPI.escapeHtml(v.color)}</td>
              <td class="small text-muted">${VeloraAPI.escapeHtml(v.sku)}</td>
              <td class="text-end fw-semibold ${v.stock_quantity === 0 ? "text-danger" : "text-warning"}">${v.stock_quantity}</td>
            </tr>
          `
          )
          .join("");
      }

      const ordBody = document.getElementById("dashboard-recent-orders-body");
      if (!orders.length) {
        ordBody.innerHTML = `<tr><td colspan="4" class="text-muted small py-3">No orders placed yet.</td></tr>`;
      } else {
        ordBody.innerHTML = orders
          .slice(0, 8)
          .map(
            (o) => `
            <tr>
              <td class="fw-medium">${VeloraAPI.escapeHtml(o.order_number)}</td>
              <td>${VeloraAPI.escapeHtml(o.shipping_full_name)}</td>
              <td><span class="badge text-bg-secondary">${VeloraAPI.escapeHtml(o.status)}</span></td>
              <td class="text-end">${VeloraAPI.formatINR(o.total_amount)}</td>
            </tr>
          `
          )
          .join("");
      }
    } catch (err) {
      VeloraAPI.showToast(err.message, "error");
    }
  }

  async function initProductsPage() {
    const root = document.getElementById("admin-products-root");
    if (!root) return;

    const tbody = document.getElementById("admin-products-tbody");
    const prodModal = new bootstrap.Modal(document.getElementById("adminProductModal"));
    const varModal = new bootstrap.Modal(document.getElementById("adminVariantsModal"));

    async function loadProducts(q = "") {
      const res = await VeloraAPI.get(`/api/admin/products?page_size=100&q=${encodeURIComponent(q)}`);
      if (!res.items.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-muted small py-3">No products found.</td></tr>`;
        return;
      }
      tbody.innerHTML = res.items
        .map(
          (p) => `
          <tr>
            <td>
              <div class="d-flex align-items-center gap-2">
                <img src="${VeloraAPI.escapeHtml(p.primary_image)}" alt="" style="width: 38px; height: 48px; object-fit: cover;">
                <div>
                  <div class="fw-medium">${VeloraAPI.escapeHtml(p.name)}</div>
                  <div class="small text-muted">${VeloraAPI.escapeHtml(p.gender)}</div>
                </div>
              </div>
            </td>
            <td class="small">${VeloraAPI.escapeHtml(p.category_name)}<br><span class="text-muted">${VeloraAPI.escapeHtml(p.brand_name)}</span></td>
            <td>${VeloraAPI.formatINR(p.effective_price)}</td>
            <td>${p.total_stock}</td>
            <td>
              <span class="badge ${p.is_active ? "text-bg-success" : "text-bg-secondary"}">${p.is_active ? "Active" : "Inactive"}</span>
            </td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-outline-dark btn-sm js-admin-variants" data-id="${p.id}">Variants</button>
              <button type="button" class="btn btn-outline-secondary btn-sm js-admin-edit-prod" data-id="${p.id}">Edit</button>
              <button type="button" class="btn btn-outline-danger btn-sm js-admin-del-prod" data-id="${p.id}" data-name="${VeloraAPI.escapeHtml(p.name)}">Delete</button>
            </td>
          </tr>
        `
        )
        .join("");
    }

    async function loadVariantsModal(productId) {
      const p = await VeloraAPI.get(`/api/admin/products/${productId}`);
      if (!p) return;

      document.getElementById("av-product-id").value = p.id;
      document.getElementById("av-modal-title").textContent = `Variants & Images — ${p.name}`;

      const vBody = document.getElementById("av-variants-tbody");
      vBody.innerHTML = (p.variants || []).length
        ? p.variants
            .map(
              (v) => `
            <tr>
              <td>${VeloraAPI.escapeHtml(v.size)}</td>
              <td><span class="d-inline-block me-1" style="width:10px;height:10px;border-radius:50%;background:${VeloraAPI.escapeHtml(v.color_hex)}"></span>${VeloraAPI.escapeHtml(v.color)}</td>
              <td class="small">${VeloraAPI.escapeHtml(v.sku)}</td>
              <td>
                <div class="input-group input-group-sm" style="width: 110px;">
                  <input type="number" class="form-control js-var-stock-input" value="${v.stock_quantity}" min="0" data-vid="${v.id}">
                  <button type="button" class="btn btn-outline-dark js-var-stock-save" data-vid="${v.id}">Save</button>
                </div>
              </td>
              <td class="text-end">
                <button type="button" class="btn btn-link btn-sm text-danger js-var-del" data-vid="${v.id}" aria-label="Remove variant">&times;</button>
              </td>
            </tr>
          `
            )
            .join("")
        : `<tr><td colspan="5" class="small text-muted">No variants yet. Add one above.</td></tr>`;

      const imgList = document.getElementById("av-images-list");
      imgList.innerHTML = (p.images || []).length
        ? p.images
            .map(
              (img) => `
            <div class="d-flex align-items-center justify-content-between border p-2">
              <div class="d-flex align-items-center gap-2">
                <img src="${VeloraAPI.escapeHtml(img.image_url)}" style="width: 40px; height: 50px; object-fit: cover;">
                <div class="small">
                  <div>${img.is_primary ? "<strong>Primary</strong>" : "Gallery"} ${img.color ? `(${VeloraAPI.escapeHtml(img.color)})` : ""}</div>
                </div>
              </div>
              <button type="button" class="btn btn-outline-danger btn-sm js-img-del" data-img-id="${img.id}">Remove</button>
            </div>
          `
            )
            .join("")
        : `<div class="small text-muted">No images attached.</div>`;
    }

    document.getElementById("admin-prod-search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      loadProducts(document.getElementById("admin-prod-search").value.trim());
    });

    document.getElementById("btn-open-new-product")?.addEventListener("click", () => {
      document.getElementById("admin-product-form").reset();
      document.getElementById("ap-id").value = "";
      document.getElementById("ap-active").checked = true;
      document.getElementById("ap-image-group").classList.remove("d-none");
      document.getElementById("adminProductModalTitle").textContent = "Add Product";
      prodModal.show();
    });

    document.getElementById("admin-product-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("ap-id").value;
      const discountVal = document.getElementById("ap-discount").value;
      const rawImageUrl = document.getElementById("ap-image-url").value.trim();

      if (!id && rawImageUrl && !isValidImageReference(rawImageUrl)) {
        VeloraAPI.showToast("Provide a valid http(s) URL or /static/... image path.", "error");
        return;
      }

      const payload = {
        name: document.getElementById("ap-name").value.trim(),
        gender: document.getElementById("ap-gender").value,
        category_id: Number(document.getElementById("ap-category").value),
        brand_id: Number(document.getElementById("ap-brand").value),
        price: Number(document.getElementById("ap-price").value),
        discount_price: discountVal ? Number(discountVal) : null,
        is_featured: document.getElementById("ap-featured").checked,
        is_bestseller: document.getElementById("ap-bestseller").checked,
        is_active: document.getElementById("ap-active").checked,
        description: document.getElementById("ap-description").value.trim(),
      };

      try {
        if (id) {
          await VeloraAPI.patch(`/api/admin/products/${id}`, payload);
          VeloraAPI.showToast("Product updated.");
        } else {
          payload.primary_image_url = rawImageUrl || null;
          await VeloraAPI.post("/api/admin/products", payload);
          VeloraAPI.showToast("Product created.");
        }
        prodModal.hide();
        loadProducts(document.getElementById("admin-prod-search").value.trim());
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    tbody.addEventListener("click", async (e) => {
      const varBtn = e.target.closest(".js-admin-variants");
      const editBtn = e.target.closest(".js-admin-edit-prod");
      const delBtn = e.target.closest(".js-admin-del-prod");

      if (varBtn) {
        await loadVariantsModal(varBtn.dataset.id);
        varModal.show();
      }

      if (editBtn) {
        const p = await VeloraAPI.get(`/api/admin/products/${editBtn.dataset.id}`);
        document.getElementById("ap-id").value = p.id;
        document.getElementById("ap-name").value = p.name;
        document.getElementById("ap-gender").value = p.gender;
        document.getElementById("ap-category").value = p.category_id;
        document.getElementById("ap-brand").value = p.brand_id;
        document.getElementById("ap-price").value = p.price;
        document.getElementById("ap-discount").value = p.discount_price || "";
        document.getElementById("ap-featured").checked = p.is_featured;
        document.getElementById("ap-bestseller").checked = p.is_bestseller;
        document.getElementById("ap-active").checked = p.is_active;
        document.getElementById("ap-description").value = p.description;
        document.getElementById("ap-image-group").classList.add("d-none");
        document.getElementById("adminProductModalTitle").textContent = `Edit ${p.name}`;
        prodModal.show();
      }

      if (delBtn) {
        const ok = await confirmAction(`Delete "${delBtn.dataset.name}" and all its variants? This cannot be undone.`);
        if (!ok) return;
        try {
          await VeloraAPI.del(`/api/admin/products/${delBtn.dataset.id}`);
          VeloraAPI.showToast("Product deleted.");
          loadProducts(document.getElementById("admin-prod-search").value.trim());
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });

    document.getElementById("admin-add-variant-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = document.getElementById("av-product-id").value;
      try {
        await VeloraAPI.post(`/api/admin/products/${pid}/variants`, {
          size: document.getElementById("av-size").value.trim(),
          color: document.getElementById("av-color").value.trim(),
          color_hex: document.getElementById("av-hex").value,
          stock_quantity: Number(document.getElementById("av-stock").value),
          sku: document.getElementById("av-sku").value.trim(),
        });
        e.target.reset();
        await loadVariantsModal(pid);
        await loadProducts(document.getElementById("admin-prod-search").value.trim());
        VeloraAPI.showToast("Variant added.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.getElementById("av-variants-tbody")?.addEventListener("click", async (e) => {
      const saveBtn = e.target.closest(".js-var-stock-save");
      const delBtn = e.target.closest(".js-var-del");
      const pid = document.getElementById("av-product-id").value;

      if (saveBtn) {
        const vid = saveBtn.dataset.vid;
        const input = document.querySelector(`.js-var-stock-input[data-vid="${vid}"]`);
        try {
          await VeloraAPI.patch(`/api/admin/variants/${vid}`, { stock_quantity: Number(input.value) });
          await loadProducts(document.getElementById("admin-prod-search").value.trim());
          VeloraAPI.showToast("Stock updated.");
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }

      if (delBtn) {
        const ok = await confirmAction("Remove this product variant?", "Remove Variant", "Remove");
        if (!ok) return;
        try {
          await VeloraAPI.del(`/api/admin/variants/${delBtn.dataset.vid}`);
          await loadVariantsModal(pid);
          await loadProducts(document.getElementById("admin-prod-search").value.trim());
          VeloraAPI.showToast("Variant removed.");
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });

    document.getElementById("admin-add-image-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = document.getElementById("av-product-id").value;
      const imageUrl = document.getElementById("ai-url").value.trim();
      if (!isValidImageReference(imageUrl)) {
        VeloraAPI.showToast("Provide a valid http(s) URL or /static/... image path.", "error");
        return;
      }
      try {
        await VeloraAPI.post(`/api/admin/products/${pid}/images`, {
          image_url: imageUrl,
          color: document.getElementById("ai-color").value.trim() || null,
          is_primary: document.getElementById("ai-primary").checked,
        });
        e.target.reset();
        await loadVariantsModal(pid);
        await loadProducts(document.getElementById("admin-prod-search").value.trim());
        VeloraAPI.showToast("Image added.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.getElementById("av-images-list")?.addEventListener("click", async (e) => {
      const delBtn = e.target.closest(".js-img-del");
      if (!delBtn) return;
      const ok = await confirmAction("Remove this image from the product gallery?", "Remove Image", "Remove");
      if (!ok) return;
      const pid = document.getElementById("av-product-id").value;
      try {
        await VeloraAPI.del(`/api/admin/images/${delBtn.dataset.imgId}`);
        await loadVariantsModal(pid);
        await loadProducts(document.getElementById("admin-prod-search").value.trim());
        VeloraAPI.showToast("Image removed.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    loadProducts();
  }

  async function initTaxonomiesPage() {
    const root = document.getElementById("admin-taxonomies-root");
    if (!root) return;

    const catBody = document.getElementById("admin-categories-tbody");
    const brandBody = document.getElementById("admin-brands-tbody");
    const editCatModal = new bootstrap.Modal(document.getElementById("adminEditCategoryModal"));
    const editBrandModal = new bootstrap.Modal(document.getElementById("adminEditBrandModal"));

    let categoriesCache = [];
    let brandsCache = [];

    async function loadAll() {
      const [cats, brands] = await Promise.all([
        VeloraAPI.get("/api/admin/categories"),
        VeloraAPI.get("/api/admin/brands"),
      ]);
      categoriesCache = cats;
      brandsCache = brands;

      catBody.innerHTML = cats
        .map(
          (c) => `
          <tr>
            <td>${VeloraAPI.escapeHtml(c.name)}</td>
            <td class="small text-muted">${VeloraAPI.escapeHtml(c.slug)}</td>
            <td><span class="badge ${c.is_active ? "text-bg-success" : "text-bg-secondary"}">${c.is_active ? "Active" : "Hidden"}</span></td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-outline-secondary btn-sm js-edit-cat" data-id="${c.id}">Edit</button>
              <button type="button" class="btn btn-outline-dark btn-sm js-toggle-cat" data-id="${c.id}" data-active="${c.is_active}">${c.is_active ? "Hide" : "Activate"}</button>
              <button type="button" class="btn btn-outline-danger btn-sm js-del-cat" data-id="${c.id}" data-name="${VeloraAPI.escapeHtml(c.name)}">Delete</button>
            </td>
          </tr>
        `
        )
        .join("");

      brandBody.innerHTML = brands
        .map(
          (b) => `
          <tr>
            <td>${VeloraAPI.escapeHtml(b.name)}</td>
            <td class="small text-muted">${VeloraAPI.escapeHtml(b.slug)}</td>
            <td><span class="badge ${b.is_active ? "text-bg-success" : "text-bg-secondary"}">${b.is_active ? "Active" : "Hidden"}</span></td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-outline-secondary btn-sm js-edit-brand" data-id="${b.id}">Edit</button>
              <button type="button" class="btn btn-outline-dark btn-sm js-toggle-brand" data-id="${b.id}" data-active="${b.is_active}">${b.is_active ? "Hide" : "Activate"}</button>
              <button type="button" class="btn btn-outline-danger btn-sm js-del-brand" data-id="${b.id}" data-name="${VeloraAPI.escapeHtml(b.name)}">Delete</button>
            </td>
          </tr>
        `
        )
        .join("");
    }

    document.getElementById("admin-create-category-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const imageUrl = document.getElementById("ac-img").value.trim();
      if (imageUrl && !isValidImageReference(imageUrl)) {
        VeloraAPI.showToast("Provide a valid http(s) URL or /static/... image path.", "error");
        return;
      }
      try {
        await VeloraAPI.post("/api/admin/categories", {
          name: document.getElementById("ac-name").value.trim(),
          image_url: imageUrl || null,
        });
        e.target.reset();
        loadAll();
        VeloraAPI.showToast("Category created.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.getElementById("admin-create-brand-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.post("/api/admin/brands", {
          name: document.getElementById("ab-name").value.trim(),
          description: document.getElementById("ab-desc").value.trim() || null,
        });
        e.target.reset();
        loadAll();
        VeloraAPI.showToast("Brand created.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.getElementById("admin-edit-category-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("ec-id").value;
      const imageUrl = document.getElementById("ec-img").value.trim();
      if (imageUrl && !isValidImageReference(imageUrl)) {
        VeloraAPI.showToast("Provide a valid http(s) URL or /static/... image path.", "error");
        return;
      }
      try {
        await VeloraAPI.patch(`/api/admin/categories/${id}`, {
          name: document.getElementById("ec-name").value.trim(),
          slug: document.getElementById("ec-slug").value.trim() || undefined,
          image_url: imageUrl || null,
          description: document.getElementById("ec-desc").value.trim() || null,
          display_order: Number(document.getElementById("ec-order").value) || 0,
          is_active: document.getElementById("ec-active").checked,
        });
        editCatModal.hide();
        loadAll();
        VeloraAPI.showToast("Category updated.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    document.getElementById("admin-edit-brand-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("eb-id").value;
      try {
        await VeloraAPI.patch(`/api/admin/brands/${id}`, {
          name: document.getElementById("eb-name").value.trim(),
          slug: document.getElementById("eb-slug").value.trim() || undefined,
          description: document.getElementById("eb-desc").value.trim() || null,
          is_active: document.getElementById("eb-active").checked,
        });
        editBrandModal.hide();
        loadAll();
        VeloraAPI.showToast("Brand updated.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    catBody.addEventListener("click", async (e) => {
      const editBtn = e.target.closest(".js-edit-cat");
      const toggleBtn = e.target.closest(".js-toggle-cat");
      const delBtn = e.target.closest(".js-del-cat");

      if (editBtn) {
        const c = categoriesCache.find((item) => item.id === Number(editBtn.dataset.id));
        if (!c) return;
        document.getElementById("ec-id").value = c.id;
        document.getElementById("ec-name").value = c.name;
        document.getElementById("ec-slug").value = c.slug;
        document.getElementById("ec-img").value = c.image_url || "";
        document.getElementById("ec-desc").value = c.description || "";
        document.getElementById("ec-order").value = c.display_order || 0;
        document.getElementById("ec-active").checked = Boolean(c.is_active);
        editCatModal.show();
      }

      if (toggleBtn) {
        const currentlyActive = toggleBtn.dataset.active === "true";
        try {
          await VeloraAPI.patch(`/api/admin/categories/${toggleBtn.dataset.id}`, { is_active: !currentlyActive });
          loadAll();
          VeloraAPI.showToast(`Category ${currentlyActive ? "hidden" : "activated"}.`);
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }

      if (delBtn) {
        const ok = await confirmAction(`Delete category "${delBtn.dataset.name}"?`);
        if (!ok) return;
        try {
          await VeloraAPI.del(`/api/admin/categories/${delBtn.dataset.id}`);
          loadAll();
          VeloraAPI.showToast("Category deleted.");
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });

    brandBody.addEventListener("click", async (e) => {
      const editBtn = e.target.closest(".js-edit-brand");
      const toggleBtn = e.target.closest(".js-toggle-brand");
      const delBtn = e.target.closest(".js-del-brand");

      if (editBtn) {
        const b = brandsCache.find((item) => item.id === Number(editBtn.dataset.id));
        if (!b) return;
        document.getElementById("eb-id").value = b.id;
        document.getElementById("eb-name").value = b.name;
        document.getElementById("eb-slug").value = b.slug;
        document.getElementById("eb-desc").value = b.description || "";
        document.getElementById("eb-active").checked = Boolean(b.is_active);
        editBrandModal.show();
      }

      if (toggleBtn) {
        const currentlyActive = toggleBtn.dataset.active === "true";
        try {
          await VeloraAPI.patch(`/api/admin/brands/${toggleBtn.dataset.id}`, { is_active: !currentlyActive });
          loadAll();
          VeloraAPI.showToast(`Brand ${currentlyActive ? "hidden" : "activated"}.`);
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }

      if (delBtn) {
        const ok = await confirmAction(`Delete brand "${delBtn.dataset.name}"?`);
        if (!ok) return;
        try {
          await VeloraAPI.del(`/api/admin/brands/${delBtn.dataset.id}`);
          loadAll();
          VeloraAPI.showToast("Brand deleted.");
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });

    loadAll();
  }

  async function initOrdersPage() {
    const root = document.getElementById("admin-orders-root");
    if (!root) return;

    const tbody = document.getElementById("admin-orders-tbody");
    const detailModal = new bootstrap.Modal(document.getElementById("adminOrderDetailModal"));
    const statuses = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
    const payStatuses = ["Pending", "Paid", "Failed", "Refunded"];

    async function loadOrders() {
      const q = document.getElementById("admin-order-search").value.trim();
      const statusVal = document.getElementById("admin-order-status-filter").value;
      const orders = await VeloraAPI.get(`/api/admin/orders?q=${encodeURIComponent(q)}&status=${encodeURIComponent(statusVal)}`);

      if (!orders.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-muted small py-3">No orders found.</td></tr>`;
        return;
      }

      tbody.innerHTML = orders
        .map(
          (o) => `
          <tr>
            <td class="fw-medium">${VeloraAPI.escapeHtml(o.order_number)}</td>
            <td>${VeloraAPI.escapeHtml(o.shipping_full_name)}<br><span class="small text-muted">${VeloraAPI.escapeHtml(o.shipping_city)}</span></td>
            <td class="small">${new Date(o.created_at).toLocaleDateString()}</td>
            <td class="fw-medium">${VeloraAPI.formatINR(o.total_amount)}</td>
            <td>
              <select class="form-select form-select-sm js-order-status-sel" data-id="${o.id}">
                ${statuses.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </td>
            <td>
              <select class="form-select form-select-sm js-order-pay-sel" data-id="${o.id}">
                ${payStatuses.map((ps) => `<option value="${ps}" ${o.payment_status === ps ? "selected" : ""}>${ps}</option>`).join("")}
              </select>
            </td>
            <td class="text-end">
              <button type="button" class="btn btn-outline-dark btn-sm js-view-order-btn" data-id="${o.id}">View</button>
            </td>
          </tr>
        `
        )
        .join("");
    }

    document.getElementById("admin-order-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      loadOrders();
    });
    document.getElementById("admin-order-status-filter")?.addEventListener("change", loadOrders);

    tbody.addEventListener("change", async (e) => {
      const statusSel = e.target.closest(".js-order-status-sel");
      const paySel = e.target.closest(".js-order-pay-sel");
      if (statusSel) {
        try {
          await VeloraAPI.patch(`/api/admin/orders/${statusSel.dataset.id}`, { status: statusSel.value });
          VeloraAPI.showToast(
            statusSel.value === "Cancelled"
              ? "Order cancelled and variant inventory restored."
              : "Order status updated."
          );
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
          loadOrders();
        }
      }
      if (paySel) {
        try {
          await VeloraAPI.patch(`/api/admin/orders/${paySel.dataset.id}`, { payment_status: paySel.value });
          VeloraAPI.showToast("Payment status updated.");
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
          loadOrders();
        }
      }
    });

    tbody.addEventListener("click", async (e) => {
      const btn = e.target.closest(".js-view-order-btn");
      if (!btn) return;
      const o = await VeloraAPI.get(`/api/admin/orders/${btn.dataset.id}`);
      document.getElementById("aod-title").textContent = `Order ${o.order_number}`;
      const savingsRow = Number(o.discount_amount) > 0
        ? `<div class="small text-success">Catalog Savings: -${VeloraAPI.formatINR(o.discount_amount)}</div>`
        : "";
      document.getElementById("aod-body").innerHTML = `
        <div class="small mb-3">
          <strong>Recipient:</strong> ${VeloraAPI.escapeHtml(o.shipping_full_name)} (${VeloraAPI.escapeHtml(o.shipping_phone)})<br>
          <strong>Address:</strong> ${VeloraAPI.escapeHtml(o.shipping_address)}, ${VeloraAPI.escapeHtml(o.shipping_city)}, ${VeloraAPI.escapeHtml(o.shipping_state)} ${VeloraAPI.escapeHtml(o.shipping_postal_code)}
        </div>
        <table class="table table-sm">
          <thead><tr><th>Item</th><th>Variant</th><th>Qty</th><th class="text-end">Line Total</th></tr></thead>
          <tbody>
            ${o.items
              .map(
                (i) => `<tr>
                <td>${VeloraAPI.escapeHtml(i.product_name_snapshot)}</td>
                <td>${VeloraAPI.escapeHtml(i.size_snapshot)} / ${VeloraAPI.escapeHtml(i.color_snapshot)}</td>
                <td>${i.quantity}</td>
                <td class="text-end">${VeloraAPI.formatINR(i.line_total)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="text-end">
          ${savingsRow}
          <div class="fw-semibold">Total: ${VeloraAPI.formatINR(o.total_amount)}</div>
        </div>
      `;
      detailModal.show();
    });

    loadOrders();
  }

  async function initCustomersPage() {
    const root = document.getElementById("admin-customers-root");
    if (!root) return;

    const tbody = document.getElementById("admin-customers-tbody");
    const ordersModal = new bootstrap.Modal(document.getElementById("adminCustomerOrdersModal"));

    async function loadCustomers() {
      const customers = await VeloraAPI.get("/api/admin/customers");
      if (!customers.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-muted small py-3">No registered customers yet.</td></tr>`;
        return;
      }

      tbody.innerHTML = customers
        .map(
          (c) => `
          <tr>
            <td class="fw-medium">${VeloraAPI.escapeHtml(c.first_name)} ${VeloraAPI.escapeHtml(c.last_name)}<br><span class="small text-muted">@${VeloraAPI.escapeHtml(c.username)}</span></td>
            <td>${VeloraAPI.escapeHtml(c.email)}</td>
            <td>${c.order_count}</td>
            <td>${VeloraAPI.formatINR(c.total_spent)}</td>
            <td><span class="badge ${c.is_active ? "text-bg-success" : "text-bg-danger"}">${c.is_active ? "Active" : "Deactivated"}</span></td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-outline-dark btn-sm js-cust-orders" data-id="${c.id}" data-name="${VeloraAPI.escapeHtml(c.first_name)}">Orders</button>
              <button type="button" class="btn btn-outline-secondary btn-sm js-cust-toggle" data-id="${c.id}" data-active="${c.is_active}">${c.is_active ? "Deactivate" : "Activate"}</button>
            </td>
          </tr>
        `
        )
        .join("");
    }

    tbody.addEventListener("click", async (e) => {
      const ordBtn = e.target.closest(".js-cust-orders");
      const togBtn = e.target.closest(".js-cust-toggle");

      if (ordBtn) {
        const orders = await VeloraAPI.get(`/api/admin/customers/${ordBtn.dataset.id}/orders`);
        document.getElementById("aco-title").textContent = `${ordBtn.dataset.name}'s Orders`;
        document.getElementById("aco-body").innerHTML = orders.length
          ? orders
              .map(
                (o) => `<div class="border p-2 mb-2 d-flex justify-content-between small">
                <span><strong>${VeloraAPI.escapeHtml(o.order_number)}</strong> &middot; ${VeloraAPI.escapeHtml(o.status)}</span>
                <span>${VeloraAPI.formatINR(o.total_amount)}</span>
              </div>`
              )
              .join("")
          : `<p class="small text-muted mb-0">This customer has not placed any orders yet.</p>`;
        ordersModal.show();
      }

      if (togBtn) {
        const currentActive = togBtn.dataset.active === "true";
        try {
          await VeloraAPI.patch(`/api/admin/customers/${togBtn.dataset.id}/status`, { is_active: !currentActive });
          VeloraAPI.showToast("Customer account status updated.");
          loadCustomers();
        } catch (err) {
          VeloraAPI.showToast(err.message, "error");
        }
      }
    });

    loadCustomers();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("admin-logout-btn")?.addEventListener("click", async () => {
      await VeloraAPI.post("/api/auth/logout");
      window.location.href = "/login";
    });

    initDashboard();
    initProductsPage();
    initTaxonomiesPage();
    initOrdersPage();
    initCustomersPage();
  });
})();
