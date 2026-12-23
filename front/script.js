const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Открыть меню" : "Закрыть меню");
  mainNav.classList.toggle("is-open", !isExpanded);
});

mainNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Открыть меню");
    mainNav.classList.remove("is-open");
  });
});

const cards = [...document.querySelectorAll(".car-card")];
const filterTabs = [...document.querySelectorAll(".filter-tab")];
const emptyState = document.querySelector("#empty-state");
let selectedCategory = "all";
let searchTerm = "";

function updateCars() {
  let visibleCount = 0;
  const currentCards = [...document.querySelectorAll(".car-card")];
  cards.splice(0, cards.length, ...currentCards);

  cards.forEach((card) => {
    const matchesCategory = selectedCategory === "all" || card.dataset.category === selectedCategory;
    const matchesSearch = card.dataset.name.includes(searchTerm);
    const isVisible = matchesCategory && matchesSearch;
    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  emptyState.hidden = visibleCount > 0;
}

filterTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    selectedCategory = tab.dataset.filter;
    document.querySelector("#category-select").value = selectedCategory;
    filterTabs.forEach((item) => item.classList.toggle("active", item === tab));
    updateCars();
  });
});

document.querySelector("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  searchTerm = document.querySelector("#model-search").value.trim().toLocaleLowerCase("ru");
  selectedCategory = document.querySelector("#category-select").value;
  filterTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.filter === selectedCategory));
  updateCars();
  document.querySelector("#cars").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".favorite").forEach((button) => {
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    const isFavorite = button.classList.toggle("is-favorite");
    button.setAttribute("aria-pressed", String(isFavorite));
  });
});

document.querySelectorAll(".card-arrow").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector("#search-form").scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelector("#location").focus({ preventScroll: true });
  });
});

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".section-heading, .car-card, .step, .benefit-item").forEach((element) => {
  element.classList.add("reveal");
  revealObserver.observe(element);
});

const carGrid = document.querySelector("#car-grid");
const categoryTabs = document.querySelector(".filter-tabs");
const categorySelect = document.querySelector("#category-select");
const apiSearchForm = document.querySelector("#search-form");
const catalogLoading = document.querySelector("#catalog-loading");
const catalogError = document.querySelector("#catalog-error");
const catalogCount = document.querySelector("#catalog-count");
const authModal = document.querySelector("#auth-modal");
const authForm = document.querySelector("#auth-form");
const authMessage = document.querySelector("#auth-message");
const authTitle = document.querySelector("#auth-title");
const authSubmit = document.querySelector("#auth-submit");
const authTrigger = document.querySelector("#auth-trigger");
const logoutButton = document.querySelector("#logout-button");
const toast = document.querySelector("#toast");

let apiCars = [];
let apiToken = localStorage.getItem("rentoToken");
let apiUsername = localStorage.getItem("rentoUsername") || "";
let apiAuthMode = "login";
let pendingPurchaseId = null;
let toastTimeout;

function updateAuthControls() {
  authTrigger.textContent = apiToken ? apiUsername || "Аккаунт" : "Войти";
  logoutButton.hidden = !apiToken;
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.hidden = true;
  }, 4500);
}

function getApiError(data) {
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    if (typeof data.error === "string") return data.error;
    return Object.values(data)
      .flatMap((value) => Array.isArray(value) ? value : [value])
      .filter((value) => typeof value === "string")
      .join(" ");
  }
  return "Не удалось выполнить запрос. Попробуйте ещё раз.";
}

async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (apiToken) headers.set("Authorization", `Token ${apiToken}`);
  if (options.body) headers.set("Content-Type", "application/json");

  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    const error = new Error(getApiError(data) || `Ошибка сервера (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function createCarCard(car) {
  const sold = car.buyer !== null && car.buyer !== undefined;
  const categoryName = car.category_name || `Категория ${car.category}`;
  const card = document.createElement("article");
  card.className = "car-card reveal";
  card.dataset.category = String(car.category);
  card.dataset.name = String(car.name).toLocaleLowerCase("ru");

  const imageWrap = document.createElement("div");
  imageWrap.className = "car-image";
  const image = document.createElement("img");
  image.src = car.photo;
  image.alt = car.name;
  image.loading = "lazy";
  image.addEventListener("error", () => image.remove(), { once: true });
  imageWrap.append(image);

  const badge = document.createElement("span");
  badge.className = `car-badge${sold ? " badge-dark" : ""}`;
  badge.textContent = sold ? "Продано" : "В продаже";
  imageWrap.append(badge);

  const favorite = document.createElement("button");
  favorite.className = "favorite";
  favorite.type = "button";
  favorite.setAttribute("aria-label", `Добавить ${car.name} в избранное`);
  favorite.setAttribute("aria-pressed", "false");
  favorite.innerHTML = '<svg aria-hidden="true"><use href="#i-heart"></use></svg>';
  favorite.addEventListener("click", () => {
    const isFavorite = favorite.classList.toggle("is-favorite");
    favorite.setAttribute("aria-pressed", String(isFavorite));
  });
  imageWrap.append(favorite);

  const info = document.createElement("div");
  info.className = "car-info";
  const titleRow = document.createElement("div");
  titleRow.className = "car-title-row";
  const titleGroup = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = car.name;
  const category = document.createElement("span");
  category.className = "car-class";
  category.textContent = categoryName;
  titleGroup.append(title, category);
  titleRow.append(titleGroup);

  const specs = document.createElement("div");
  specs.className = "car-specs";
  const availability = document.createElement("span");
  availability.className = sold ? "car-sold" : "car-available";
  availability.textContent = sold ? "Уже куплен" : "● В продаже";
  specs.append(availability);

  const bottom = document.createElement("div");
  bottom.className = "car-bottom";
  const price = document.createElement("div");
  price.className = "car-price";
  const amount = Number(car.price);
  const formattedPrice = Number.isFinite(amount)
    ? new Intl.NumberFormat("ru-RU").format(amount)
    : car.price;
  const priceText = document.createElement("strong");
  priceText.textContent = `${formattedPrice} ₽`;
  price.append(priceText);

  const buyButton = document.createElement("button");
  buyButton.className = "card-buy";
  buyButton.type = "button";
  buyButton.textContent = sold ? "Продано" : "Купить";
  buyButton.disabled = sold;
  buyButton.setAttribute("aria-label", `${sold ? "Автомобиль продан" : "Купить"}: ${car.name}`);
  if (!sold) buyButton.addEventListener("click", () => buyCar(car.id, buyButton));

  bottom.append(price, buyButton);
  info.append(titleRow, specs, bottom);
  card.append(imageWrap, info);
  revealObserver.observe(card);
  return card;
}

function renderApiCategories() {
  const categories = new Map();
  apiCars.forEach((car) => {
    categories.set(String(car.category), car.category_name || `Категория ${car.category}`);
  });

  categoryTabs.replaceChildren();
  categorySelect.replaceChildren();
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "Любая категория";
  categorySelect.append(allOption);

  const allTab = document.createElement("button");
  allTab.className = "filter-tab active";
  allTab.type = "button";
  allTab.dataset.filter = "all";
  allTab.textContent = "Все авто";
  categoryTabs.append(allTab);

  categories.forEach((name, id) => {
    const tab = document.createElement("button");
    tab.className = "filter-tab";
    tab.type = "button";
    tab.dataset.filter = id;
    tab.textContent = name;
    categoryTabs.append(tab);

    const option = document.createElement("option");
    option.value = id;
    option.textContent = name;
    categorySelect.append(option);
  });
}

function renderApiCars() {
  const visibleCars = apiCars.filter((car) => {
    const matchesCategory = selectedCategory === "all" || String(car.category) === selectedCategory;
    const matchesName = String(car.name).toLocaleLowerCase("ru").includes(searchTerm);
    return matchesCategory && matchesName;
  });
  carGrid.replaceChildren(...visibleCars.map(createCarCard));
  cards.splice(0, cards.length, ...carGrid.querySelectorAll(".car-card"));
  emptyState.hidden = visibleCars.length > 0;
  catalogCount.textContent = `Найдено автомобилей: ${visibleCars.length}`;
}

async function requestCars() {
  try {
    return await apiRequest("/cars/");
  } catch (error) {
    if (error.status !== 401 || !apiToken) throw error;
    apiToken = null;
    apiUsername = "";
    localStorage.removeItem("rentoToken");
    localStorage.removeItem("rentoUsername");
    updateAuthControls();
    return apiRequest("/cars/");
  }
}

async function loadApiCars() {
  catalogLoading.hidden = false;
  catalogError.hidden = true;
  try {
    const result = await requestCars();
    if (!Array.isArray(result)) throw new Error("Сервер вернул список автомобилей в неожиданном формате.");
    apiCars = result;
    cards.splice(0, cards.length, ...carGrid.querySelectorAll(".car-card"));
    renderApiCategories();
    renderApiCars();
  } catch (error) {
    carGrid.replaceChildren();
    emptyState.hidden = true;
    catalogError.textContent = `Не удалось загрузить каталог: ${error.message}`;
    catalogError.hidden = false;
    catalogCount.textContent = "";
  } finally {
    catalogLoading.hidden = true;
  }
}

function openAuthModal(carId = null) {
  pendingPurchaseId = carId;
  setAuthMode("login");
  authModal.hidden = false;
  document.body.classList.add("modal-open");
  document.querySelector("#auth-username").focus();
}

function closeAuthModal() {
  authModal.hidden = true;
  document.body.classList.remove("modal-open");
  pendingPurchaseId = null;
}

function setAuthMode(mode) {
  apiAuthMode = mode;
  authModal.querySelectorAll(".auth-tab").forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  authTitle.textContent = mode === "login" ? "С возвращением" : "Создай аккаунт";
  authSubmit.textContent = mode === "login" ? "Войти" : "Зарегистрироваться";
  document.querySelector("#auth-password").autocomplete = mode === "login" ? "current-password" : "new-password";
  authMessage.hidden = true;
  authMessage.textContent = "";
}

authTrigger.addEventListener("click", () => {
  if (apiToken) {
    showToast(`Ты вошёл как ${apiUsername || "пользователь"}.`);
    return;
  }
  openAuthModal();
});
document.querySelector("#auth-close").addEventListener("click", closeAuthModal);
authModal.addEventListener("click", (event) => {
  if (event.target === authModal) closeAuthModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !authModal.hidden) closeAuthModal();
});
authModal.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.mode));
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authSubmit.disabled = true;
  const formData = new FormData(authForm);
  const submittedUsername = String(formData.get("username")).trim();
  const password = String(formData.get("password"));
  const endpoint = apiAuthMode === "login" ? "/login/" : "/register/";
  authSubmit.textContent = apiAuthMode === "login" ? "Входим…" : "Создаём аккаунт…";
  try {
    const result = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify({ username: submittedUsername, password }),
    });
    if (apiAuthMode === "register") {
      setAuthMode("login");
      document.querySelector("#auth-username").value = submittedUsername;
      authMessage.textContent = result.message || "Аккаунт создан. Теперь войди.";
      authMessage.hidden = false;
      return;
    }

    apiToken = result.token;
    apiUsername = submittedUsername;
    localStorage.setItem("rentoToken", apiToken);
    localStorage.setItem("rentoUsername", apiUsername);
    const carId = pendingPurchaseId;
    closeAuthModal();
    updateAuthControls();
    showToast("Ты вошёл в аккаунт.");
    if (carId !== null) await buyCar(carId);
  } catch (error) {
    authMessage.textContent = error.message;
    authMessage.hidden = false;
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = apiAuthMode === "login" ? "Войти" : "Зарегистрироваться";
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await apiRequest("/logout/", { method: "POST" });
    apiToken = null;
    apiUsername = "";
    localStorage.removeItem("rentoToken");
    localStorage.removeItem("rentoUsername");
    updateAuthControls();
    showToast("Ты вышел из аккаунта.");
  } catch (error) {
    showToast(error.message);
  } finally {
    logoutButton.disabled = false;
  }
});

async function buyCar(carId, button = null) {
  if (!apiToken) {
    openAuthModal(carId);
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Покупаем…";
  }
  try {
    const result = await apiRequest(`/cars/${encodeURIComponent(carId)}/buy/`, { method: "POST" });
    showToast(result.message || "Покупка оформлена.");
    await loadApiCars();
  } catch (error) {
    if (error.status === 401) {
      apiToken = null;
      apiUsername = "";
      localStorage.removeItem("rentoToken");
      localStorage.removeItem("rentoUsername");
      updateAuthControls();
      openAuthModal(carId);
    } else {
      showToast(error.message);
    }
  } finally {
    if (button && button.isConnected) {
      button.disabled = false;
      button.textContent = "Купить";
    }
  }
}

categoryTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".filter-tab");
  if (!tab) return;
  selectedCategory = tab.dataset.filter;
  categorySelect.value = selectedCategory;
  categoryTabs.querySelectorAll(".filter-tab").forEach((item) => item.classList.toggle("active", item === tab));
  updateCars();
});

apiSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchTerm = document.querySelector("#model-search").value.trim().toLocaleLowerCase("ru");
  selectedCategory = categorySelect.value;
  categoryTabs.querySelectorAll(".filter-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.filter === selectedCategory);
  });
  updateCars();
  document.querySelector("#cars").scrollIntoView({ behavior: "smooth" });
});

updateAuthControls();
loadApiCars();
