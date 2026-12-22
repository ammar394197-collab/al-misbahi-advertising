/* ==========================================================================
   Al Misbahi Advertising — Quote Request Form Validation & Submission
   ========================================================================== */

(function () {
  "use strict";

  let selectedFile = null;
  let lastSubmission = null;

  function getLang() {
    return (window.ALM_APP && window.ALM_APP.getLang()) || "ar";
  }

  function t(path) {
    return window.ALM_APP ? window.ALM_APP.t(path) : path;
  }

  /* ------------------------------------------------------------------------
     Service Chips Rendering (synchronized with language & ?service= param)
     ------------------------------------------------------------------------ */
  function renderServiceChips(preselectedIds) {
    const container = document.getElementById("serviceChips");
    if (!container) return;

    const services = window.ALM_SERVICES_DATA || [];
    const currentChecked =
      preselectedIds ||
      Array.from(container.querySelectorAll('input[name="services"]:checked')).map((i) => i.value);

    const lang = getLang();
    container.innerHTML = services
      .map((svc) => {
        const checked = currentChecked.includes(svc.id) ? "checked" : "";
        return `
          <label class="chip-option">
            <input type="checkbox" name="services" value="${svc.id}" ${checked} />
            <span>${svc.title[lang]}</span>
          </label>
        `;
      })
      .join("");

    container.querySelectorAll('input[name="services"]').forEach((input) => {
      input.addEventListener("change", () => {
        const field = container.closest(".field");
        if (field && field.classList.contains("has-error")) {
          validateField("services");
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Validation Rules
     ------------------------------------------------------------------------ */
  function setFieldError(fieldId, errorKey) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    const errEl = field.querySelector(".field-error");
    const controls = field.querySelectorAll("input, select, textarea");
    const errId = errEl ? (errEl.id || (errEl.id = `${fieldId}-error`)) : "";

    if (errorKey) {
      field.classList.add("has-error");
      field.dataset.errorKey = errorKey;
      if (errEl) errEl.textContent = t(errorKey);
      controls.forEach((ctrl) => {
        ctrl.setAttribute("aria-invalid", "true");
        if (errId) ctrl.setAttribute("aria-describedby", errId);
      });
    } else {
      field.classList.remove("has-error");
      delete field.dataset.errorKey;
      if (errEl) errEl.textContent = "";
      controls.forEach((ctrl) => {
        ctrl.setAttribute("aria-invalid", "false");
        if (errId) ctrl.removeAttribute("aria-describedby");
      });
    }
  }

  function isValidPhone(raw) {
    const cleaned = raw.replace(/[\s\-().]/g, "");
    // Accept Saudi/Gulf or international phone formats (9 to 15 digits, optional leading +)
    return /^\+?\d{9,15}$/.test(cleaned);
  }

  function isValidEmail(raw) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
  }

  function validateField(name) {
    switch (name) {
      case "fullName": {
        const val = (document.getElementById("fullName")?.value || "").trim();
        if (val.length < 2) {
          setFieldError("fieldFullName", "quotePage.errors.nameRequired");
          return false;
        }
        setFieldError("fieldFullName", null);
        return true;
      }
      case "phone": {
        const val = (document.getElementById("phone")?.value || "").trim();
        if (!isValidPhone(val)) {
          setFieldError("fieldPhone", "quotePage.errors.phoneRequired");
          return false;
        }
        setFieldError("fieldPhone", null);
        return true;
      }
      case "email": {
        const val = (document.getElementById("email")?.value || "").trim();
        if (!isValidEmail(val)) {
          setFieldError("fieldEmail", "quotePage.errors.emailRequired");
          return false;
        }
        setFieldError("fieldEmail", null);
        return true;
      }
      case "services": {
        const checked = document.querySelectorAll('input[name="services"]:checked');
        if (checked.length === 0) {
          setFieldError("fieldServices", "quotePage.errors.serviceRequired");
          return false;
        }
        setFieldError("fieldServices", null);
        return true;
      }
      case "details": {
        const val = (document.getElementById("details")?.value || "").trim();
        if (val.length < 15) {
          setFieldError("fieldDetails", "quotePage.errors.detailsRequired");
          return false;
        }
        setFieldError("fieldDetails", null);
        return true;
      }
      default:
        return true;
    }
  }

  function refreshActiveErrorMessages() {
    document.querySelectorAll(".field.has-error[data-error-key]").forEach((field) => {
      const errEl = field.querySelector(".field-error");
      if (errEl) errEl.textContent = t(field.dataset.errorKey);
    });
  }

  /* ------------------------------------------------------------------------
     Optional File Attachment Handling
     ------------------------------------------------------------------------ */
  function initDropzone() {
    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("attachment");
    const preview = document.getElementById("fileSelected");
    const nameEl = document.getElementById("fileName");
    const removeBtn = document.getElementById("fileRemove");
    if (!dropzone || !fileInput) return;

    const ALLOWED = ["application/pdf", "image/png", "image/jpeg"];
    const MAX_BYTES = 10 * 1024 * 1024;

    function handleFile(file) {
      if (!file) return;
      if (!ALLOWED.includes(file.type)) {
        setFieldError("fieldFile", "quotePage.errors.fileType");
        fileInput.value = "";
        return;
      }
      if (file.size > MAX_BYTES) {
        setFieldError("fieldFile", "quotePage.errors.fileSize");
        fileInput.value = "";
        return;
      }
      setFieldError("fieldFile", null);
      selectedFile = file;
      if (nameEl) {
        const sizeKb = Math.max(1, Math.round(file.size / 1024));
        const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
        nameEl.textContent = `${file.name} (${sizeLabel})`;
      }
      if (preview) preview.classList.add("is-visible");
    }

    fileInput.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) {
        handleFile(fileInput.files[0]);
      }
    });

    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) handleFile(files[0]);
    });

    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        selectedFile = null;
        fileInput.value = "";
        if (preview) preview.classList.remove("is-visible");
        setFieldError("fieldFile", null);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Confirmation Summary Rendering
     ------------------------------------------------------------------------ */
  function renderConfirmation(data) {
    const lang = getLang();
    const servicesMap = new Map(
      (window.ALM_SERVICES_DATA || []).map((s) => [s.id, s.title[lang]])
    );
    const serviceNames = data.services.map((id) => servicesMap.get(id) || id).join("، ");
    const serviceNamesEn = data.services.map((id) => servicesMap.get(id) || id).join(", ");
    const displayServices = lang === "ar" ? serviceNames : serviceNamesEn;

    const budgetEl = document.getElementById("budget");
    const timelineEl = document.getElementById("timeline");
    const budgetText = data.budgetKey && budgetEl
      ? t(data.budgetKey)
      : t("quotePage.success.notSpecified");
    const timelineText = data.timelineKey && timelineEl
      ? t(data.timelineKey)
      : t("quotePage.success.notSpecified");

    const refEl = document.getElementById("successRef");
    const nameEl = document.getElementById("successName");
    const svcEl = document.getElementById("successServices");
    const budEl = document.getElementById("successBudget");
    const timeEl = document.getElementById("successTimeline");
    const waEl = document.getElementById("successWhatsApp");

    if (refEl) refEl.textContent = data.refId;
    if (nameEl) nameEl.textContent = data.fullName;
    if (svcEl) svcEl.textContent = displayServices;
    if (budEl) budEl.textContent = budgetText;
    if (timeEl) timeEl.textContent = timelineText;

    if (waEl && window.ALM_APP) {
      const msg =
        lang === "ar"
          ? `السلام عليكم، قمت بإرسال طلب عرض سعر عبر الموقع:\nرقم الطلب: ${data.refId}\nالاسم: ${data.fullName}\nالخدمات: ${displayServices}\nالميزانية: ${budgetText}\nالمدة: ${timelineText}\nالتفاصيل: ${data.details}`
          : `Hello, I submitted a quote request on the website:\nRef ID: ${data.refId}\nName: ${data.fullName}\nServices: ${displayServices}\nBudget: ${budgetText}\nTimeline: ${timelineText}\nDetails: ${data.details}`;
      waEl.setAttribute("href", window.ALM_APP.buildWhatsAppUrl(msg));
    }
  }

  /* ------------------------------------------------------------------------
     Form Initialization
     ------------------------------------------------------------------------ */
  function initQuoteForm() {
    const form = document.getElementById("quoteForm");
    const successPanel = document.getElementById("quoteSuccess");
    const submitBtn = document.getElementById("quoteSubmitBtn");
    const newReqBtn = document.getElementById("newRequestBtn");
    const copyRefBtn = document.getElementById("copyRefBtn");
    if (!form) return;

    // Preselect service from URL ?service=identity
    const params = new URLSearchParams(window.location.search);
    const paramService = params.get("service");
    const validIds = (window.ALM_SERVICES_DATA || []).map((s) => s.id);
    const initialServices = paramService && validIds.includes(paramService) ? [paramService] : [];

    renderServiceChips(initialServices);
    initDropzone();

    // Live validation on blur / input after error
    ["fullName", "phone", "email", "details"].forEach((name) => {
      const input = document.getElementById(name);
      if (!input) return;
      input.addEventListener("blur", () => {
        if (input.value.trim().length > 0) validateField(name);
      });
      input.addEventListener("input", () => {
        const field = input.closest(".field");
        if (field && field.classList.contains("has-error")) {
          validateField(name);
        }
      });
    });

    // Submit handler
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const results = [
        { name: "fullName", ok: validateField("fullName"), el: document.getElementById("fullName") },
        { name: "phone", ok: validateField("phone"), el: document.getElementById("phone") },
        { name: "email", ok: validateField("email"), el: document.getElementById("email") },
        { name: "services", ok: validateField("services"), el: document.querySelector('input[name="services"]') },
        { name: "details", ok: validateField("details"), el: document.getElementById("details") }
      ];

      const firstInvalid = results.find((r) => !r.ok);
      if (firstInvalid) {
        if (firstInvalid.el) {
          firstInvalid.el.scrollIntoView({ behavior: "smooth", block: "center" });
          firstInvalid.el.focus({ preventScroll: true });
        }
        return;
      }

      // Simulate brief submission processing for authentic UX
      const originalLabel = submitBtn.querySelector("span").textContent;
      submitBtn.disabled = true;
      submitBtn.querySelector("span").textContent = t("quotePage.form.submitting");

      const budgetSelect = document.getElementById("budget");
      const timelineSelect = document.getElementById("timeline");
      const budgetOpt = budgetSelect?.options[budgetSelect.selectedIndex];
      const timelineOpt = timelineSelect?.options[timelineSelect.selectedIndex];

      const randomCode = Math.floor(1000 + Math.random() * 9000);
      lastSubmission = {
        refId: `ALM-2026-${randomCode}`,
        fullName: document.getElementById("fullName").value.trim(),
        company: (document.getElementById("company")?.value || "").trim(),
        phone: document.getElementById("phone").value.trim(),
        email: document.getElementById("email").value.trim(),
        services: Array.from(document.querySelectorAll('input[name="services"]:checked')).map((i) => i.value),
        budgetKey: budgetOpt && budgetOpt.value ? budgetOpt.getAttribute("data-i18n") : null,
        timelineKey: timelineOpt && timelineOpt.value ? timelineOpt.getAttribute("data-i18n") : null,
        details: document.getElementById("details").value.trim(),
        fileName: selectedFile ? selectedFile.name : null
      };

      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.querySelector("span").textContent = originalLabel;
        form.style.display = "none";
        if (successPanel) {
          renderConfirmation(lastSubmission);
          successPanel.classList.add("is-visible");
          successPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 480);
    });

    // Reset to new request
    if (newReqBtn) {
      newReqBtn.addEventListener("click", () => {
        form.reset();
        selectedFile = null;
        lastSubmission = null;
        const preview = document.getElementById("fileSelected");
        if (preview) preview.classList.remove("is-visible");
        renderServiceChips([]);
        if (successPanel) successPanel.classList.remove("is-visible");
        form.style.display = "";
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Copy reference ID
    if (copyRefBtn) {
      copyRefBtn.addEventListener("click", async () => {
        if (!lastSubmission) return;
        try {
          await navigator.clipboard.writeText(lastSubmission.refId);
        } catch {
          // Fallback ignored gracefully
        }
        const label = copyRefBtn.querySelector("span");
        if (label) {
          label.textContent = t("quotePage.success.copiedRef");
          setTimeout(() => {
            label.textContent = t("quotePage.success.copyRef");
          }, 1800);
        }
      });
    }

    // Re-sync localized UI on language change
    document.addEventListener("alm:langchange", () => {
      renderServiceChips();
      refreshActiveErrorMessages();
      if (lastSubmission && successPanel && successPanel.classList.contains("is-visible")) {
        renderConfirmation(lastSubmission);
      }
      if (copyRefBtn) {
        const label = copyRefBtn.querySelector("span");
        if (label) label.textContent = t("quotePage.success.copyRef");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initQuoteForm);
})();
