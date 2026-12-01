// Практическая работа 4. Список для чтения
// Данные хранятся в массиве records, DOM строится по массиву.

// Создаем переменные ключи хранилищ
const LIST_KEY   = "lab4.records"; // ключ для массива записей в localStorage
const FILTER_KEY = "lab4.filter";  // ключ для выбранного фильтра в localStorage
const DRAFT_KEY  = "lab4.draft";   // ключ для черновика ввода в sessionStorage

// Создаем и получаем элементы страницы
const form         = document.getElementById("addForm");
const input        = document.getElementById("titleInput");
const list         = document.getElementById("list");
const filtersBox   = document.getElementById("filters");
const emptyMessage = document.getElementById("emptyMessage");
const errorBox     = document.getElementById("error");
const statusBox    = document.getElementById("status");

// Создаем переменные для состояние приложения
let records = [];          // переменная для массива всех записей
let currentFilter = "all"; // переменная для текущего фильтра: all | unread | read

// Функция для проверка одной записи (для проверки данных из localStorage)
function isValidRecord(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" && item.id !== "" &&
    typeof item.title === "string" && item.title.trim() !== "" &&
    typeof item.read === "boolean"
  );
}

// Функция для уникального идентификатора записи
function makeId() {
  // В безопасном контексте (localhost) доступен crypto.randomUUID()
  if (window.crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Простой запасной вариант
  return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

// Функция для чтение списка из localStorage (с try/catch и проверкой)
function loadRecords() {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (raw === null) return []; // если сохранений нет, то пустой список

    const data = JSON.parse(raw); // может выбросить ошибку

    // Проверяем: это массив и каждая запись корректна
    if (!Array.isArray(data) || !data.every(isValidRecord)) {
      throw new Error("Неверная структура списка");
    }
    return data;
  } catch (error) {
    // Данные повреждены, тогда предупреждаем и работаем с пустым списком
    console.warn("Не удалось восстановить список:", error.message);
    statusBox.textContent =
      "Внимание: сохранённый список повреждён. Показан пустой список. " +
      "Новое изменение заменит запись.";
    return [];
  }
}

// Запись списка в localStorage (с try/catch)
function saveRecords() {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(records));
    statusBox.textContent = "Изменения сохранены.";
  } catch (error) {
    // Ошибка записи, тогда предупреждаем, но продолжаем работу в памяти
    console.error("Ошибка записи в localStorage:", error);
    statusBox.textContent =
      "Не удалось сохранить. Изменения доступны только до перезагрузки.";
  }
}

// Чтение выбранного фильтра
function loadFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved === "all" || saved === "unread" || saved === "read") {
      return saved;
    }
  } catch (error) {
    console.warn("Не удалось прочитать фильтр:", error.message);
  }
  return "all"; // по умолчанию — «Все»
}

// Сохранение выбранного фильтра под отдельным ключом
function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, currentFilter);
  } catch (error) {
    console.warn("Не удалось сохранить фильтр:", error.message);
  }
}

// Отображение списка по данным массива
function render() {
  list.textContent = ""; // очищаем DOM

  // Отбираем записи под текущий фильтр.
  // Сам массив records при этом не меняется.
  const visible = records.filter((item) => {
    if (currentFilter === "read")   return item.read === true;
    if (currentFilter === "unread") return item.read === false;
    return true; // "all"
  });

  // Сообщение, если в текущем режиме записей нет
  emptyMessage.hidden = visible.length !== 0;

  // Строим элементы списка через textContent (безопасно)
  visible.forEach((item) => {
    const li = document.createElement("li");
    li.className = "item";

    const title = document.createElement("span");
    title.className = "title" + (item.read ? " read" : "");
    title.textContent = item.title; // текст выводится через textContent

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn small";
    toggleBtn.textContent = item.read ? "Вернуть" : "Прочитано";
    toggleBtn.addEventListener("click", () => toggleStatus(item.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn small danger";
    deleteBtn.textContent = "Удалить";
    deleteBtn.addEventListener("click", () => deleteRecord(item.id));

    li.append(title, toggleBtn, deleteBtn);
    list.appendChild(li);
  });

  // Выделяем активный фильтр (CSS-класс .active)
  const buttons = filtersBox.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === currentFilter);
  });
}

// Добавление записи
function addRecord(value) {
  const cleanTitle = value.trim(); // убираем пробелы по краям

  if (!cleanTitle) {
    errorBox.textContent = "Введите название записи.";
    return;
  }
  errorBox.textContent = "";

  records.push({
    id: makeId(),
    title: cleanTitle,
    read: false
  });

  saveRecords();
  render();

  // После добавления очищаем поле и удаляем черновик
  input.value = "";
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    console.warn("Не удалось удалить черновик:", error.message);
  }
}

// Переключение статуса «прочитано / к прочтению»
function toggleStatus(id) {
  const record = records.find((item) => item.id === id);
  if (!record) return;

  record.read = !record.read;
  saveRecords();
  render();
}

// Удаление записи по id
function deleteRecord(id) {
  records = records.filter((item) => item.id !== id);
  saveRecords();
  render();
}

// Обработчики событий
// Отправка формы — добавление записи
form.addEventListener("submit", (event) => {
  event.preventDefault();
  addRecord(input.value);
});

// Клик по кнопкам фильтров (делегирование)
filtersBox.addEventListener("click", (event) => {
  const btn = event.target.closest(".filter-btn");
  if (!btn) return;

  currentFilter = btn.dataset.filter;
  saveFilter(); // фильтр хранится под своим ключом
  render();
});

// Ввод текста — сохраняем черновик в sessionStorage
input.addEventListener("input", () => {
  try {
    sessionStorage.setItem(DRAFT_KEY, input.value);
  } catch (error) {
    console.warn("Не удалось сохранить черновик:", error.message);
  }
});

// Запуск приложения

// Восстанавливаем список и фильтр из localStorage
records = loadRecords();
currentFilter = loadFilter();

// Восстанавливаем черновик из sessionStorage
try {
  const draft = sessionStorage.getItem(DRAFT_KEY);
  if (draft !== null) input.value = draft;
} catch (error) {
  console.warn("Не удалось восстановить черновик:", error.message);
}

// Первая отрисовка
render();