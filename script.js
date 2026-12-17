const BASE_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies";

const fromSelect = document.getElementById("fromSelect");
const toSelect = document.getElementById("toSelect");
const fromFlag = document.getElementById("fromFlag");
const toFlag = document.getElementById("toFlag");
const fromSearch = document.getElementById("fromSearch");
const toSearch = document.getElementById("toSearch");
const fromPicker = document.getElementById("fromPicker");
const toPicker = document.getElementById("toPicker");
const msg = document.querySelector(".msg");
const button = document.querySelector("#convertBtn");
let resetBtn = document.querySelector("#resetBtn");
const themeToggle = document.getElementById("themeToggle");

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  const icon = themeToggle.querySelector("i");
  icon.className = `fa-solid ${isDark ? "fa-sun" : "fa-moon"}`;
  themeToggle.querySelector("span").textContent = isDark ? "Light" : "Dark";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeToggle.title = `Switch to ${isDark ? "light" : "dark"} theme`;
  try { localStorage.setItem("currency-converter-theme-v2", isDark ? "dark" : "light"); }
  catch { /* Keep theme switching available when storage is disabled. */ }
}

let savedTheme = "dark";
try { savedTheme = localStorage.getItem("currency-converter-theme-v2") || "dark"; }
catch { /* Use the dark theme when storage is disabled. */ }
setTheme(savedTheme);
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

// we can use our countryList object keys as the currency list
const currencies = Object.keys(countryList); // this gives ["AED", "AFN", "XCD", ... , "ZWD"]
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(currency) {
  const region = countryList[currency];
  try { return region ? regionNames.of(region) : currency; }
  catch { return currency; }
}

// Populate dropdowns
function populateDropdowns() {
  // Loop through currencies and add them as options
  currencies.forEach(curr => {
    [fromSelect, toSelect].forEach(select => {
      const option = document.createElement("option");
      option.value = curr;
      option.textContent = `${countryName(curr)} (${curr})`;
      option.dataset.search = `${countryName(curr)} ${curr}`.toLowerCase();
      select.appendChild(option);
    });
  });

  fromSelect.value = "USD"; //default
  toSelect.value = "PKR";   //default
  setupPicker(fromPicker, fromSelect, fromSearch);
  setupPicker(toPicker, toSelect, toSearch);
}

function filterCurrencies(select, query) {
  const term = query.trim().toLowerCase();
  Array.from(select.options).forEach(option => {
    option.hidden = Boolean(term) && !option.dataset.search.includes(term);
  });
  const picker = select === fromSelect ? fromPicker : toPicker;
  renderPickerOptions(picker, select);
}

function renderPickerOptions(picker, select) {
  const list = picker.querySelector(".country-options");
  list.replaceChildren();
  Array.from(select.options).filter(option => !option.hidden).forEach(option => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "country-option";
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(option.value === select.value));
    item.textContent = option.textContent;
    item.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      picker.querySelector(".picker-trigger").textContent = option.textContent;
      closePicker(picker);
    });
    list.appendChild(item);
  });
  if (!list.childElementCount) {
    const empty = document.createElement("div");
    empty.className = "no-country-results";
    empty.textContent = "No countries found";
    list.appendChild(empty);
  }
}

function positionPicker(picker) {
  if (!picker.classList.contains("is-open")) return;
  const list = picker.querySelector(".country-options");
  const rect = picker.querySelector(".country-search").getBoundingClientRect();
  const gap = 6;
  const roomBelow = window.innerHeight - rect.bottom - gap - 12;
  const roomAbove = rect.top - gap - 12;
  const opensUp = roomBelow < 110 && roomAbove > roomBelow;
  const available = Math.max(110, opensUp ? roomAbove : roomBelow);
  picker.classList.toggle("opens-up", opensUp);
  list.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - rect.width - 12))}px`;
  list.style.width = `${Math.min(rect.width, window.innerWidth - 24)}px`;
  list.style.maxHeight = `${Math.min(190, available)}px`;
  list.style.top = opensUp ? "auto" : `${rect.bottom + gap}px`;
  list.style.bottom = opensUp ? `${window.innerHeight - rect.top + gap}px` : "auto";
}

function closePicker(picker) {
  picker.classList.remove("is-open", "opens-up");
  picker.querySelector(".picker-trigger").setAttribute("aria-expanded", "false");
}

function setupPicker(picker, select, search) {
  const trigger = picker.querySelector(".picker-trigger");
  const open = () => {
    [fromPicker, toPicker].forEach(closePicker);
    picker.classList.add("is-open");
    trigger.setAttribute("aria-expanded", "true");
    positionPicker(picker);
  };
  trigger.textContent = select.selectedOptions[0].textContent;
  renderPickerOptions(picker, select);
  trigger.addEventListener("click", () => {
    const opening = !picker.classList.contains("is-open");
    if (opening) {
      picker.querySelector(".country-options").scrollTop = 0;
      open();
    } else closePicker(picker);
  });
  search.addEventListener("focus", open);
  search.addEventListener("input", () => {
    filterCurrencies(select, search.value);
    open();
    picker.querySelector(".country-options").scrollTop = 0;
  });
  select.addEventListener("change", () => {
    trigger.textContent = select.selectedOptions[0].textContent;
    updateFlags();
  });
}

window.addEventListener("resize", () => [fromPicker, toPicker].forEach(positionPicker));
window.addEventListener("scroll", () => [fromPicker, toPicker].forEach(positionPicker), true);

document.addEventListener("click", event => {
  [fromPicker, toPicker].forEach(picker => {
    if (!picker.contains(event.target)) closePicker(picker);
  });
});

// Update flag images 
function updateFlags() {
  fromFlag.src = `https://flagsapi.com/${countryList[fromSelect.value]}/flat/64.png`;
  toFlag.src = `https://flagsapi.com/${countryList[toSelect.value]}/flat/64.png`;
}

// Fetch rates
async function fetchRates(base) {
  try {
    const res = await fetch(`${BASE_URL}/${base.toLowerCase()}.json`);
    const data = await res.json();
    return data;
  } catch {
    throw new Error("Failed to fetch rates");
  }
}

// Convert
async function convertCurrency() {
  let amount = document.querySelector(".amount input").value;
  if (amount === "" || amount <= 0) amount = 1;
  msg.innerText = "Converting...";
  const from = fromSelect.value;
  const to = toSelect.value;

  try {
    const data = await fetchRates(from);
    const rate = data[from.toLowerCase()][to.toLowerCase()];
    const finalAmount = (amount * rate).toFixed(2);
    msg.innerText = `${amount} ${from} = ${finalAmount} ${to}`;
  } catch {
    msg.innerText = "Error fetching rates!";
  }
}

// Events
button.addEventListener("click", e => {
  e.preventDefault();
  convertCurrency();
});

// Initialize
populateDropdowns();
updateFlags();
convertCurrency();

//reset btn
function resetConverter() {
  document.querySelector(".amount input").value = 1;
  fromSearch.value = "";
  toSearch.value = "";
  filterCurrencies(fromSelect, "");
  filterCurrencies(toSelect, "");
  fromSelect.value = "USD";
  toSelect.value = "PKR";
  fromSelect.dispatchEvent(new Event("change", { bubbles: true }));
  toSelect.dispatchEvent(new Event("change", { bubbles: true }));
  updateFlags();
  convertCurrency();
}
resetBtn.addEventListener("click",
  e => {
    e.preventDefault();
    resetConverter()
  });
