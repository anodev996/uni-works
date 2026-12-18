export const TEST_DRIVE_STATUS_LABELS = {
  PENDING: "Ожидает подтверждения",
  CONFIRMED: "Подтвержден",
  CANCELLED: "Отменен",
  COMPLETED: "Завершен",
};

export const PAYMENT_STATUS_LABELS = {
  PAID: "Оплачено",
  PENDING: "Ожидает оплаты",
  CANCELLED: "Отменено",
  REFUNDED: "Возврат средств",
  FAILED: "Ошибка оплаты",
};

export const SERVICE_ORDER_STATUS_LABELS = {
  PENDING: "Ожидает",
  IN_PROGRESS: "В работе",
  READY: "Готов к выдаче",
  COMPLETED: "Завершен",
  CANCELLED: "Отменен",
};

export const PAYMENT_TYPE_LABELS = {
  BANK_TRANSFER: "Безналичный расчет",
  CASH: "Наличный расчет",
  CREDIT: "Автокредит",
  AUTO_CREDIT: "Автокредит",
  CARD: "Банковская карта",
};

function mapLabel(value, dictionary, fallback = "Не указан") {
  if (!value) return fallback;
  const trimmed = String(value).trim();
  return dictionary[trimmed.toUpperCase()] || trimmed;
}

export function getTestDriveStatusLabel(status) {
  return mapLabel(status, TEST_DRIVE_STATUS_LABELS);
}

export function getPaymentStatusLabel(status) {
  return mapLabel(status, PAYMENT_STATUS_LABELS);
}

export function getServiceStatusLabel(status) {
  return mapLabel(status, SERVICE_ORDER_STATUS_LABELS);
}

export function getPaymentTypeLabel(paymentType) {
  return mapLabel(paymentType, PAYMENT_TYPE_LABELS);
}

export function getStatusPillClass(status) {
  const code = String(status || "")
    .trim()
    .toUpperCase();
  if (["CONFIRMED", "PAID", "COMPLETED", "READY"].includes(code)) {
    return "available";
  }
  if (["CANCELLED", "FAILED", "REFUNDED"].includes(code)) {
    return "sold";
  }
  if (["PENDING", "IN_PROGRESS"].includes(code)) {
    return "pending";
  }
  return "";
}

export function getCarStatusPillClass(statusName) {
  const lower = String(statusName || "").toLowerCase();
  if (lower.includes("продан")) return "sold";
  if (lower.includes("заброн")) return "pending";
  if (lower.includes("пути")) return "info";
  return "available";
}

export function formatDateRu(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}.${match[2]}.${match[1]}`;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("ru-RU");
}

export function formatTimeRu(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{2}:\d{2})/);
  return match ? match[1] : String(value);
}

export function formatDateTimeRu(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("ru-RU");
}

export function formatUserFio(user) {
  if (!user) return "—";
  const parts = [user.last_name, user.first_name, user.patronymic]
    .map((p) => (p ? String(p).trim() : ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "—";
}

export function formatCarLabel(car) {
  if (!car) return "Автомобиль не указан";
  const brand = car.model_ref?.brand || "";
  const model = car.model_ref?.model || "";
  const name = [brand, model].filter(Boolean).join(" ").trim() || "Автомобиль";
  return car.year ? `${name} (${car.year})` : name;
}
