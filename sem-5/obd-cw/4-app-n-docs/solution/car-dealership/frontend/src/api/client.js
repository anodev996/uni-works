import axios from "axios";

const api = axios.create({
  baseURL: "",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const KNOWN_ERROR_TRANSLATIONS = {
  "Email already registered": "Пользователь с таким email уже зарегистрирован",
  "Incorrect email or password": "Неверный email или пароль",
  "Could not validate credentials": "Не удалось подтвердить учетные данные",
  "Operation allowed only for managers": "Операция доступна только менеджерам",
  "Car not found": "Автомобиль не найден",
  "Time slot for this car is already booked":
    "Выбранное время для этого автомобиля уже забронировано",
  "Payment receipt not found": "Чек об оплате не найден",
  "Contract not found": "Договор не найден",
  "Access denied": "Доступ запрещен",
  "Not authenticated": "Требуется авторизация",
  "Not Found": "Запрашиваемый ресурс не найден",
  "Method Not Allowed": "Метод запроса не поддерживается",
  "Internal Server Error": "Внутренняя ошибка сервера",
  "Network Error": "Ошибка сети: не удалось подключиться к серверу",
};

const HTTP_STATUS_FALLBACKS = {
  400: "Некорректный запрос. Проверьте введенные данные.",
  401: "Требуется авторизация.",
  403: "Недостаточно прав для выполнения операции.",
  404: "Запрашиваемые данные не найдены.",
  405: "Метод запроса не поддерживается.",
  409: "Конфликт данных: такая запись уже существует.",
  422: "Проверьте правильность заполнения полей формы.",
  500: "Внутренняя ошибка сервера. Попробуйте позже.",
  502: "Сервер временно недоступен (502). Проверьте, запущен ли бэкенд.",
  503: "Сервис временно недоступен (503).",
  504: "Превышено время ожидания ответа от сервера (504).",
};

function translateMessage(msg) {
  if (!msg) return "";
  const trimmed = String(msg).trim();
  if (KNOWN_ERROR_TRANSLATIONS[trimmed]) {
    return KNOWN_ERROR_TRANSLATIONS[trimmed];
  }
  if (/^Request failed with status code (\d+)$/i.test(trimmed)) {
    const code = Number(trimmed.match(/(\d+)$/)[1]);
    return HTTP_STATUS_FALLBACKS[code] || `Ошибка запроса (код ${code}).`;
  }
  if (/timeout of \d+ms exceeded/i.test(trimmed)) {
    return "Превышено время ожидания ответа от сервера.";
  }
  if (trimmed === "Field required") {
    return "обязательное поле не заполнено";
  }
  if (/valid email address/i.test(trimmed)) {
    return "некорректный адрес электронной почты";
  }
  return trimmed;
}

export function extractErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") {
    return translateMessage(detail);
  }
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return translateMessage(item);
        return translateMessage(item?.msg || "Некорректное значение поля");
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join("; ");
    }
  }

  const status = error?.response?.status;
  if (error?.code === "ECONNABORTED") {
    return "Превышено время ожидания ответа от сервера.";
  }
  if (error?.message === "Network Error") {
    return KNOWN_ERROR_TRANSLATIONS["Network Error"];
  }
  if (status && HTTP_STATUS_FALLBACKS[status]) {
    return HTTP_STATUS_FALLBACKS[status];
  }
  if (error?.message) {
    return translateMessage(error.message);
  }
  return "Произошла ошибка при выполнении запроса.";
}

async function extractBlobErrorMessage(error) {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.detail) {
        return extractErrorMessage({
          response: { status: error.response.status, data: parsed },
        });
      }
    } catch {
      // не JSON — используем стандартное сообщение по HTTP-статусу
    }
  }
  return extractErrorMessage(error);
}

export async function downloadPdfFile(url, fallbackFilename) {
  let response;
  try {
    response = await api.get(url, { responseType: "blob" });
  } catch (error) {
    throw new Error(await extractBlobErrorMessage(error));
  }
  const blob = new Blob([response.data], { type: "application/pdf" });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.setAttribute("download", fallbackFilename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

export default api;
