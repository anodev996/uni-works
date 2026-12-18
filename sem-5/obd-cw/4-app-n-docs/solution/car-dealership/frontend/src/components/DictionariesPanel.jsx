import { useCallback, useEffect, useMemo, useState } from "react";
import api, { extractErrorMessage } from "../api/client";

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

const DICTIONARIES = [
  {
    key: "models",
    title: "Марки и модели",
    endpoint: "/api/dictionaries/models",
    affectsCars: true,
    emptyForm: { brand: "", model: "" },
    fields: [
      {
        name: "brand",
        label: "Марка",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Toyota",
      },
      {
        name: "model",
        label: "Модель",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Camry",
      },
    ],
    searchFields: ["brand", "model"],
  },
  {
    key: "countries",
    title: "Страны производства",
    endpoint: "/api/dictionaries/countries",
    affectsCars: true,
    emptyForm: { name: "" },
    fields: [
      {
        name: "name",
        label: "Наименование страны",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Япония",
      },
    ],
    searchFields: ["name"],
  },
  {
    key: "body-types",
    title: "Типы кузовов",
    endpoint: "/api/dictionaries/body-types",
    affectsCars: true,
    emptyForm: { name: "" },
    fields: [
      {
        name: "name",
        label: "Наименование типа кузова",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Седан",
      },
    ],
    searchFields: ["name"],
  },
  {
    key: "drive-types",
    title: "Типы привода",
    endpoint: "/api/dictionaries/drive-types",
    affectsCars: true,
    emptyForm: { name: "" },
    fields: [
      {
        name: "name",
        label: "Наименование типа привода",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Полный",
      },
    ],
    searchFields: ["name"],
  },
  {
    key: "transmission-types",
    title: "Типы КПП",
    endpoint: "/api/dictionaries/transmission-types",
    affectsCars: true,
    emptyForm: { name: "" },
    fields: [
      {
        name: "name",
        label: "Наименование типа КПП",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Автомат",
      },
    ],
    searchFields: ["name"],
  },
  {
    key: "colors",
    title: "Цвета",
    endpoint: "/api/dictionaries/colors",
    affectsCars: true,
    emptyForm: { name: "", hex_code: "#1D4ED8" },
    fields: [
      {
        name: "name",
        label: "Наименование цвета",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Чёрный металлик",
      },
      {
        name: "hex_code",
        label: "HEX-код цвета",
        type: "color",
        required: false,
        placeholder: "#111827",
      },
    ],
    searchFields: ["name", "hex_code"],
  },
  {
    key: "positions",
    title: "Должности",
    endpoint: "/api/dictionaries/positions",
    affectsCars: false,
    hint: "При переименовании должности её новое название автоматически применяется к сотрудникам с этой должностью.",
    emptyForm: { name: "" },
    fields: [
      {
        name: "name",
        label: "Наименование должности",
        type: "text",
        maxLength: 100,
        required: true,
        placeholder: "Например, Старший менеджер продаж",
      },
    ],
    searchFields: ["name"],
  },
  {
    key: "service-types",
    title: "Типы услуг",
    endpoint: "/api/dictionaries/service-types",
    affectsCars: false,
    emptyForm: { name: "", base_price: "" },
    fields: [
      {
        name: "name",
        label: "Наименование услуги",
        type: "text",
        maxLength: 150,
        required: true,
        placeholder: "Например, Плановое ТО",
      },
      {
        name: "base_price",
        label: "Базовая стоимость (₽)",
        type: "price",
        required: true,
        placeholder: "14500",
      },
    ],
    searchFields: ["name"],
  },
];

export default function DictionariesPanel({ onDictionaryChanged }) {
  const [selectedKey, setSelectedKey] = useState(DICTIONARIES[0].key);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(DICTIONARIES[0].emptyForm);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const activeDict = useMemo(
    () => DICTIONARIES.find((d) => d.key === selectedKey) || DICTIONARIES[0],
    [selectedKey],
  );

  const loadItems = useCallback(async (dict) => {
    const response = await api.get(dict.endpoint);
    return response.data;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFeedback({ type: "", text: "" });
    setEditingId(null);
    setSearch("");
    setForm(activeDict.emptyForm);

    loadItems(activeDict)
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setItems([]);
          setFeedback({ type: "error", text: extractErrorMessage(err) });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeDict, loadItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) =>
      activeDict.searchFields.some((field) =>
        String(item[field] ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }, [items, search, activeDict]);

  const handleEdit = (item) => {
    setEditingId(item.id);
    const nextForm = {};
    activeDict.fields.forEach((field) => {
      const value = item[field.name];
      nextForm[field.name] =
        value === null || value === undefined ? "" : String(value);
    });
    setForm(nextForm);
    setFeedback({ type: "", text: "" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(activeDict.emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    const payload = {};
    for (const field of activeDict.fields) {
      const raw = String(form[field.name] ?? "").trim();

      if (field.type === "text") {
        if (field.required && !raw) {
          setFeedback({
            type: "error",
            text: `Поле «${field.label}» не может быть пустым.`,
          });
          return;
        }
        payload[field.name] = raw;
      } else if (field.type === "color") {
        if (!raw) {
          payload[field.name] = null;
        } else if (!HEX_REGEX.test(raw)) {
          setFeedback({
            type: "error",
            text: "Укажите корректный HEX-код цвета в формате #RRGGBB (например, #1E3A8A) или очистите поле.",
          });
          return;
        } else {
          payload[field.name] = raw.toUpperCase();
        }
      } else if (field.type === "price") {
        const normalized = raw.replace(",", ".");
        const numeric = Number(normalized);
        if (!raw || !Number.isFinite(numeric) || numeric < 0) {
          setFeedback({
            type: "error",
            text: "Укажите корректную базовую стоимость (неотрицательное число).",
          });
          return;
        }
        if (numeric > 99999999.99) {
          setFeedback({
            type: "error",
            text: "Базовая стоимость не может превышать 99 999 999,99 ₽.",
          });
          return;
        }
        if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
          setFeedback({
            type: "error",
            text: "В базовой стоимости допускается не более 2 знаков после запятой.",
          });
          return;
        }
        payload[field.name] = numeric;
      }
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await api.put(`${activeDict.endpoint}/${editingId}`, payload);
        setFeedback({
          type: "success",
          text: `Запись в справочнике «${activeDict.title}» успешно обновлена.`,
        });
      } else {
        await api.post(activeDict.endpoint, payload);
        setFeedback({
          type: "success",
          text: `Новая запись добавлена в справочник «${activeDict.title}».`,
        });
      }

      setEditingId(null);
      setForm(activeDict.emptyForm);
      const refreshed = await loadItems(activeDict);
      setItems(refreshed);

      onDictionaryChanged?.(activeDict.key);
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="dict-pills">
        {DICTIONARIES.map((dict) => (
          <button
            key={dict.key}
            type="button"
            className={`dict-pill ${dict.key === selectedKey ? "active" : ""}`}
            onClick={() => setSelectedKey(dict.key)}
          >
            {dict.title}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div
          className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
        >
          {feedback.text}
        </div>
      )}

      <div className="two-col">
        <div className="card">
          <h3 style={{ marginBottom: "14px" }}>
            {editingId !== null
              ? `Редактирование записи — ${activeDict.title}`
              : `Новая запись — ${activeDict.title}`}
          </h3>

          {activeDict.hint && (
            <p className="car-meta" style={{ marginBottom: "14px" }}>
              {activeDict.hint}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            {activeDict.fields.map((field) => {
              if (field.type === "color") {
                const currentHex = form[field.name] ?? "";
                const pickerValue = HEX_REGEX.test(currentHex)
                  ? currentHex
                  : "#1D4ED8";

                return (
                  <div className="form-group" key={field.name}>
                    <label>{field.label}</label>
                    <div className="color-input-row">
                      <input
                        type="color"
                        className="color-picker"
                        value={pickerValue}
                        title="Выбрать цвет"
                        onChange={(e) =>
                          setForm({
                            ...form,
                            [field.name]: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input"
                        maxLength={7}
                        placeholder={field.placeholder}
                        value={currentHex}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            [field.name]: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      {currentHex && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setForm({ ...form, [field.name]: "" })}
                        >
                          Очистить
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (field.type === "price") {
                return (
                  <div className="form-group" key={field.name}>
                    <label>
                      {field.label}
                      {field.required ? " *" : ""}
                    </label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      max="99999999.99"
                      step="0.01"
                      required={field.required}
                      placeholder={field.placeholder}
                      value={form[field.name] ?? ""}
                      onChange={(e) =>
                        setForm({ ...form, [field.name]: e.target.value })
                      }
                    />
                  </div>
                );
              }

              return (
                <div className="form-group" key={field.name}>
                  <label>
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>
                  <input
                    type="text"
                    className="input"
                    maxLength={field.maxLength}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={form[field.name] ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, [field.name]: e.target.value })
                    }
                  />
                </div>
              );
            })}

            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting
                  ? "Сохранение..."
                  : editingId !== null
                    ? "Сохранить изменения"
                    : "Добавить запись"}
              </button>
              {editingId !== null && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancelEdit}
                >
                  Отмена
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card table-wrap">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "14px",
            }}
          >
            <h3>
              {activeDict.title} ({items.length})
            </h3>
            <input
              type="text"
              className="input"
              style={{ maxWidth: "240px" }}
              placeholder="Поиск по списку..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Загрузка справочника...</p>
          ) : (
            <table>
              <thead>
                <tr>
                  {activeDict.fields.map((field) => (
                    <th key={field.name}>{field.label}</th>
                  ))}
                  <th style={{ width: "130px" }}>Действие</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={activeDict.fields.length + 1}>
                      {items.length === 0
                        ? "Справочник пока пуст."
                        : "По запросу ничего не найдено."}
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className={editingId === item.id ? "row-editing" : ""}
                    >
                      {activeDict.fields.map((field) => {
                        if (field.type === "color") {
                          return (
                            <td key={field.name}>
                              {item.hex_code ? (
                                <span className="color-cell">
                                  <span
                                    className="color-swatch"
                                    style={{ backgroundColor: item.hex_code }}
                                  />
                                  <span>{item.hex_code}</span>
                                </span>
                              ) : (
                                "Не задан"
                              )}
                            </td>
                          );
                        }

                        if (field.type === "price") {
                          return (
                            <td key={field.name}>
                              {Number(item[field.name]).toLocaleString(
                                "ru-RU",
                                {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 2,
                                },
                              )}{" "}
                              ₽
                            </td>
                          );
                        }

                        return <td key={field.name}>{item[field.name]}</td>;
                      })}
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleEdit(item)}
                        >
                          Изменить
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
