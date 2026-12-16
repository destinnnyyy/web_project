"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".navigation");
const dropdown = document.querySelector(".dropdown");
const dropdownButton = dropdown.querySelector("button");
function closeMenu() {
  navigation.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Открыть меню");
  dropdown.classList.remove("open");
  dropdownButton.setAttribute("aria-expanded", "false");
}
menuToggle.addEventListener("click", () => {
  const opening = !navigation.classList.contains("open");
  if (opening) {
    navigation.classList.add("open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Закрыть меню");
  } else closeMenu();
});
dropdownButton.addEventListener("click", () => {
  const open = dropdown.classList.toggle("open");
  dropdownButton.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".nav")) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});
navigation.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));

const filters = [...document.querySelectorAll(".filter")];
const cards = [...document.querySelectorAll(".car-card")];
function filterCars(type) {
  cards.forEach((card) => { card.hidden = type !== "all" && card.dataset.type !== type; });
  filters.forEach((button) => {
    const active = button.dataset.filter === type;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
filters.forEach((button) => button.addEventListener("click", () => filterCars(button.dataset.filter)));
document.querySelectorAll("[data-nav-filter]").forEach((link) => {
  link.addEventListener("click", () => filterCars(link.dataset.navFilter));
});
document.querySelector('a[href="#astra"]').addEventListener("click", () => filterCars("all"));

const reviews = [...document.querySelectorAll(".review")];
const counter = document.querySelector("#review-counter");
let reviewIndex = 0;
function showReview(index) {
  reviewIndex = (index + reviews.length) % reviews.length;
  reviews.forEach((review, i) => { review.hidden = i !== reviewIndex; });
  counter.textContent = String(reviewIndex + 1).padStart(2, "0") + " / " + String(reviews.length).padStart(2, "0");
}
document.querySelector("#review-prev").addEventListener("click", () => showReview(reviewIndex - 1));
document.querySelector("#review-next").addEventListener("click", () => showReview(reviewIndex + 1));

const dialog = document.querySelector("#contact-dialog");
const modalForm = dialog.querySelector("form");
const forms = [...document.querySelectorAll(".contact-form")];
let previousFocus = null;
let animationId = 0;
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
function animateDialog(opening, onFinish) {
  cancelAnimationFrame(animationId);
  if (prefersReduced.matches) {
    dialog.style.opacity = "";
    dialog.style.transform = "";
    onFinish();
    return;
  }
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - start) / 190);
    const eased = 1 - Math.pow(1 - progress, 3);
    const visible = opening ? eased : 1 - eased;
    dialog.style.opacity = String(visible);
    dialog.style.transform = "translateY(" + (1 - visible) * 15 + "px) scale(" + (0.97 + 0.03 * visible) + ")";
    if (progress < 1) animationId = requestAnimationFrame(frame);
    else {
      dialog.style.opacity = "";
      dialog.style.transform = "";
      onFinish();
    }
  }
  animationId = requestAnimationFrame(frame);
}
function openDialog(model = "", updateHistory = true) {
  if (dialog.open) return;
  previousFocus = document.activeElement;
  if (model) {
    modalForm.elements.model.value = model;
    validateField(modalForm.elements.model);
  }
  dialog.showModal();
  animateDialog(true, () => {});
  if (updateHistory) history.pushState({opelDialog: true}, "", "#application");
}
function closeDialog(updateHistory = true) {
  if (!dialog.open) return;
  if (updateHistory && history.state?.opelDialog) {
    history.back();
    return;
  }
  animateDialog(false, () => {
    if (dialog.open) dialog.close();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  });
}
document.querySelectorAll("[data-contact]").forEach((button) => {
  button.addEventListener("click", () => openDialog(button.dataset.model));
});
dialog.querySelector(".close-dialog").addEventListener("click", () => closeDialog());
dialog.addEventListener("cancel", (event) => { event.preventDefault(); closeDialog(); });
dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
window.addEventListener("popstate", () => {
  if (location.hash === "#application") openDialog("", false);
  else closeDialog(false);
});
if (location.hash === "#application") openDialog("", false);

// Empty by default: a self-contained offline demonstration. For a real endpoint,
// supply the URL of a form service you own and change the consent wording.
const FORM_ENDPOINT = "https://formcarry.com/s/EAIyrmhZri2";
const STORAGE_KEY = "opel-garage-demo-applications";
// Inline validation: every required field is checked, including the model.
function getFieldError(field) {
  const value = field.value.trim();
  switch (field.name) {
    case "name":
      if (!value) return "Заполните поле «Имя».";
      if (!/^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u.test(value)) {
        return "Имя должно содержать только буквы, без цифр.";
      }
      break;
    case "phone":
      if (!value) return "Заполните поле «Номер телефона».";
      if (!/^[0-9]+$/.test(field.value)) return "Номер телефона должен содержать только цифры.";
      break;
    case "email":
      if (!value) return "Заполните поле «Электронная почта».";
      if (field.validity.typeMismatch) return "Введите корректный адрес электронной почты.";
      break;
    case "model":
      if (!value) return "Выберите модель автомобиля.";
      break;
    case "consent":
      if (!field.checked) return "Подтвердите согласие на сохранение заявки.";
      break;
    default:
      break;
  }
  return "";
}

function validateField(field) {
  const error = getFieldError(field);
  const target = document.getElementById(field.getAttribute("aria-describedby"));
  if (target) target.textContent = error;
  if (error) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  return error === "";
}

forms.forEach((form) => {
  form.noValidate = true;
  const requiredFields = [...form.querySelectorAll("[required]")];
  const status = form.querySelector(".form-status");
  requiredFields.forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      if (field.hasAttribute("aria-invalid")) validateField(field);
    });
    field.addEventListener("change", () => validateField(field));
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    let firstInvalid = null;
    requiredFields.forEach((field) => {
      if (!validateField(field) && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      status.textContent = "Проверьте выделенные поля.";
      status.classList.add("error");
      firstInvalid.focus();
      return;
    }
    const submit = form.querySelector('button[type="submit"]');
    const oldText = submit.textContent;
    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.textContent = "Сохранение…";
    status.classList.remove("error");
    status.textContent = "";
    try {
      if (FORM_ENDPOINT) {
        const response = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Ошибка сервера");
        status.textContent = "Заявка отправлена!";
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        stored.push({...data, savedAt: new Date().toISOString()});
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored.slice(-10)));
        status.textContent = "Демо-заявка сохранена в браузере. На сервер данные не отправлены.";
      }
      form.reset();
      requiredFields.forEach((field) => {
        field.removeAttribute("aria-invalid");
        const target = document.getElementById(field.getAttribute("aria-describedby"));
        if (target) target.textContent = "";
      });
    } catch (error) {
      status.classList.add("error");
      status.textContent = "Не удалось сохранить заявку. Попробуйте ещё раз.";
    } finally {
      submit.disabled = false;
      submit.textContent = oldText;
    }
  });
});
document.querySelectorAll(".faq-list details").forEach((item) => {
  item.addEventListener("toggle", () => {
    if (item.open) document.querySelectorAll(".faq-list details").forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});
