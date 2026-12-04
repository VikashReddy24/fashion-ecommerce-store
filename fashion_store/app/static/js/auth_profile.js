(function () {
  "use strict";

  function sanitizeNextUrl(raw) {
    if (!raw || typeof raw !== "string") return "/";
    const candidate = raw.trim();
    if (!candidate || candidate.includes("\\")) return "/";
    if (!candidate.startsWith("/") || candidate.startsWith("//")) return "/";
    return candidate;
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Login Form
    const loginForm = document.getElementById("login-form");
    loginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("login-error");
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      const initialText = submitBtn ? submitBtn.textContent : "Sign In";
      errBox?.classList.add("d-none");

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Signing In...";
      }

      try {
        const res = await VeloraAPI.post("/api/auth/login", {
          email: document.getElementById("login-email").value.trim(),
          password: document.getElementById("login-password").value,
        });
        const nextUrl = sanitizeNextUrl(loginForm.dataset.next);
        window.location.href = res.role === "admin" && nextUrl === "/" ? "/admin" : nextUrl;
      } catch (err) {
        if (errBox) {
          errBox.textContent = err.message;
          errBox.classList.remove("d-none");
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = initialText;
        }
      }
    });

    // Register Form
    const regForm = document.getElementById("register-form");
    regForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("register-error");
      const submitBtn = regForm.querySelector('button[type="submit"]');
      const initialText = submitBtn ? submitBtn.textContent : "Create Account";
      errBox?.classList.add("d-none");

      const password = document.getElementById("reg-password").value;
      const confirm = document.getElementById("reg-confirm").value;
      if (password !== confirm) {
        if (errBox) {
          errBox.textContent = "Passwords do not match.";
          errBox.classList.remove("d-none");
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Creating Account...";
      }

      try {
        await VeloraAPI.post("/api/auth/register", {
          first_name: document.getElementById("reg-first").value.trim(),
          last_name: document.getElementById("reg-last").value.trim(),
          username: document.getElementById("reg-username").value.trim(),
          email: document.getElementById("reg-email").value.trim(),
          password,
          confirm_password: confirm,
        });
        const nextUrl = sanitizeNextUrl(regForm.dataset.next);
        window.location.href = nextUrl;
      } catch (err) {
        if (errBox) {
          errBox.textContent = err.message;
          errBox.classList.remove("d-none");
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = initialText;
        }
      }
    });

    // Profile Update Form
    const profileForm = document.getElementById("profile-update-form");
    profileForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.patch("/api/users/profile", {
          first_name: document.getElementById("prof-first").value.trim(),
          last_name: document.getElementById("prof-last").value.trim(),
          phone: document.getElementById("prof-phone").value.trim() || null,
          address_line: document.getElementById("prof-address").value.trim() || null,
          city: document.getElementById("prof-city").value.trim() || null,
          state: document.getElementById("prof-state").value.trim() || null,
          postal_code: document.getElementById("prof-postal").value.trim() || null,
          country: document.getElementById("prof-country").value.trim() || "India",
        });
        VeloraAPI.showToast("Profile updated successfully.");
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });

    // Change Password Form
    const pwdForm = document.getElementById("change-password-form");
    pwdForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.post("/api/users/change-password", {
          current_password: document.getElementById("pwd-current").value,
          new_password: document.getElementById("pwd-new").value,
          confirm_new_password: document.getElementById("pwd-confirm").value,
        });
        VeloraAPI.showToast("Password updated successfully.");
        pwdForm.reset();
      } catch (err) {
        VeloraAPI.showToast(err.message, "error");
      }
    });
  });
})();
