(function (global) {
  "use strict";

  function showToast(message, type = "dark") {
    const container = document.getElementById("velora-toast-container");
    if (!container) return;

    const bgMap = {
      success: "text-bg-dark",
      dark: "text-bg-dark",
      error: "text-bg-danger",
      warning: "text-bg-warning",
    };
    const bgClass = bgMap[type] || "text-bg-dark";

    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center ${bgClass} border-0 rounded-0`;
    toastEl.setAttribute("role", "alert");
    toastEl.setAttribute("aria-live", "assertive");
    toastEl.setAttribute("aria-atomic", "true");

    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body small">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
    container.appendChild(toastEl);

    const bsToast = new bootstrap.Toast(toastEl, { delay: 3400 });
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
    bsToast.show();
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatINR(amount) {
    const num = Number(amount || 0);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  }

  async function request(url, options = {}) {
    const config = {
      credentials: "same-origin",
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {}),
      },
      ...options,
    };

    const response = await fetch(url, config);
    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await response.json();
    }

    if (!response.ok) {
      let message = "An unexpected error occurred.";
      if (data && typeof data.detail === "string") {
        message = data.detail;
      } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail[0].msg || message;
      }
      const err = new Error(message);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  global.VeloraAPI = {
    request,
    showToast,
    formatINR,
    escapeHtml,
    get(url) {
      return request(url, { method: "GET" });
    },
    post(url, body) {
      return request(url, {
        method: "POST",
        body: body instanceof FormData ? body : JSON.stringify(body || {}),
      });
    },
    patch(url, body) {
      return request(url, {
        method: "PATCH",
        body: body instanceof FormData ? body : JSON.stringify(body || {}),
      });
    },
    del(url) {
      return request(url, { method: "DELETE" });
    },
  };
})(window);
