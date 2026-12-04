(function () {
  "use strict";

  function submitCleanFilterForm(form) {
    const url = new URL(form.action || window.location.pathname, window.location.origin);
    const data = new FormData(form);
    for (const [key, value] of data.entries()) {
      const cleaned = typeof value === "string" ? value.trim() : value;
      if (cleaned !== "") {
        url.searchParams.set(key, cleaned);
      }
    }
    url.searchParams.set("page", "1");
    window.location.href = url.toString();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const filterForm = document.getElementById("desktop-filter-form");
    const mobileFilterForm = document.getElementById("mobile-filter-form");
    const inlineSearchForm = document.getElementById("catalog-inline-search-form");
    const sortSelect = document.getElementById("catalog-sort-select");

    if (filterForm) {
      filterForm.addEventListener("submit", (e) => {
        e.preventDefault();
        submitCleanFilterForm(filterForm);
      });
      filterForm.querySelectorAll(".js-auto-submit").forEach((el) => {
        el.addEventListener("change", () => submitCleanFilterForm(filterForm));
      });
    }

    if (mobileFilterForm) {
      mobileFilterForm.addEventListener("submit", (e) => {
        e.preventDefault();
        submitCleanFilterForm(mobileFilterForm);
      });
    }

    if (inlineSearchForm) {
      inlineSearchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        submitCleanFilterForm(inlineSearchForm);
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        const url = new URL(window.location.href);
        url.searchParams.set("sort", sortSelect.value);
        url.searchParams.set("page", "1");
        window.location.href = url.toString();
      });
    }
  });
})();
