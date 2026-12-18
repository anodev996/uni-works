import { useCallback, useEffect, useMemo, useState } from "react";
import api, { downloadPdfFile, extractErrorMessage } from "../api/client";
import DictionariesPanel from "../components/DictionariesPanel";
import SearchableSelect from "../components/SearchableSelect";
import {
  formatUserFio,
  getCarStatusPillClass,
  getServiceStatusLabel,
} from "../utils/localization";

const EMPTY_CAR_FORM = {
  model_id: "",
  body_type_id: "",
  drive_type_id: "",
  transmission_type_id: "",
  color_id: "",
  country_id: "",
  status_id: "",
  vin: "",
  year: 2026,
  mileage: 0,
  price: 2500000,
  image_url: "",
};

const EMPTY_SERVICE_ROW = { service_type_id: "", quantity: 1, price: "" };

export default function ManagerPage() {
  const [activeTab, setActiveTab] = useState("cars");
  const [cars, setCars] = useState([]);
  const [editingCar, setEditingCar] = useState(null);
  const [carForm, setCarForm] = useState(EMPTY_CAR_FORM);

  const [dicts, setDicts] = useState({
    models: [],
    bodyTypes: [],
    driveTypes: [],
    transmissionTypes: [],
    colors: [],
    countries: [],
    carStatuses: [],
    serviceTypes: [],
    clients: [],
  });

  const [saleForm, setSaleForm] = useState({
    car_id: "",
    client_id: "",
    total_amount: "",
    payment_type: "BANK_TRANSFER",
  });
  const [createdContract, setCreatedContract] = useState(null);

  const [serviceForm, setServiceForm] = useState({
    client_id: "",
    car_vin: "",
    entry_date: new Date().toISOString().slice(0, 10),
    planned_issue_date: "",
    details: [{ ...EMPTY_SERVICE_ROW }],
  });

  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchCars = useCallback(async () => {
    try {
      const response = await api.get("/api/cars");
      setCars(response.data);
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    }
  }, []);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [
        modelsRes,
        bodyTypesRes,
        driveTypesRes,
        transRes,
        colorsRes,
        countriesRes,
        statusesRes,
        serviceTypesRes,
        clientsRes,
      ] = await Promise.all([
        api.get("/api/dictionaries/models"),
        api.get("/api/dictionaries/body-types"),
        api.get("/api/dictionaries/drive-types"),
        api.get("/api/dictionaries/transmission-types"),
        api.get("/api/dictionaries/colors"),
        api.get("/api/dictionaries/countries"),
        api.get("/api/dictionaries/car-statuses"),
        api.get("/api/dictionaries/service-types"),
        api.get("/api/auth/clients"),
      ]);
      setDicts({
        models: modelsRes.data,
        bodyTypes: bodyTypesRes.data,
        driveTypes: driveTypesRes.data,
        transmissionTypes: transRes.data,
        colors: colorsRes.data,
        countries: countriesRes.data,
        carStatuses: statusesRes.data,
        serviceTypes: serviceTypesRes.data,
        clients: clientsRes.data,
      });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    }
  }, []);

  useEffect(() => {
    fetchCars();
    fetchReferenceData();
  }, [fetchCars, fetchReferenceData]);

  const handleDictionaryChanged = useCallback(() => {
    fetchCars();
    fetchReferenceData();
  }, [fetchCars, fetchReferenceData]);

  const modelOptions = useMemo(
    () =>
      dicts.models.map((m) => ({
        value: m.id,
        label: `${m.brand} ${m.model}`,
      })),
    [dicts.models],
  );

  const bodyTypeOptions = useMemo(
    () => dicts.bodyTypes.map((x) => ({ value: x.id, label: x.name })),
    [dicts.bodyTypes],
  );

  const driveTypeOptions = useMemo(
    () => dicts.driveTypes.map((x) => ({ value: x.id, label: x.name })),
    [dicts.driveTypes],
  );

  const transmissionOptions = useMemo(
    () => dicts.transmissionTypes.map((x) => ({ value: x.id, label: x.name })),
    [dicts.transmissionTypes],
  );

  const colorOptions = useMemo(
    () =>
      dicts.colors.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.hex_code || undefined,
        swatch: c.hex_code || undefined,
      })),
    [dicts.colors],
  );

  const countryOptions = useMemo(
    () => dicts.countries.map((x) => ({ value: x.id, label: x.name })),
    [dicts.countries],
  );

  const statusOptions = useMemo(
    () => dicts.carStatuses.map((x) => ({ value: x.id, label: x.name })),
    [dicts.carStatuses],
  );

  const clientOptions = useMemo(
    () =>
      dicts.clients.map((cl) => ({
        value: cl.id,
        label: formatUserFio(cl),
        sublabel: `${cl.phone} • ${cl.email}`,
      })),
    [dicts.clients],
  );

  const serviceTypeOptions = useMemo(
    () =>
      dicts.serviceTypes.map((st) => ({
        value: st.id,
        label: st.name,
        sublabel: `Базовая стоимость: ${Number(st.base_price).toLocaleString("ru-RU")} ₽`,
        base_price: st.base_price,
      })),
    [dicts.serviceTypes],
  );

  const availableSaleCarOptions = useMemo(
    () =>
      cars
        .filter((c) => !c.status?.name?.toLowerCase().includes("продан"))
        .map((c) => ({
          value: c.id,
          label: `${c.model_ref.brand} ${c.model_ref.model} (${c.year})`,
          sublabel: `VIN: ${c.vin} • ${Number(c.price).toLocaleString("ru-RU")} ₽ • ${c.status?.name || ""}`,
          price: c.price,
        })),
    [cars],
  );

  const handleSelectCarForEdit = (car) => {
    setEditingCar(car);
    setCarForm({
      model_id: car.model_ref.id,
      body_type_id: car.body_type.id,
      drive_type_id: car.drive_type.id,
      transmission_type_id: car.transmission_type.id,
      color_id: car.color.id,
      country_id: car.country.id,
      status_id: car.status.id,
      vin: car.vin,
      year: car.year,
      mileage: car.mileage,
      price: car.price,
      image_url: car.image_url || "",
    });
    setFeedback({ type: "", text: "" });
  };

  const handleCarSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    const requiredDictFields = [
      ["model_id", "Марка и модель"],
      ["body_type_id", "Тип кузова"],
      ["drive_type_id", "Тип привода"],
      ["transmission_type_id", "Тип КПП"],
      ["color_id", "Цвет"],
      ["country_id", "Страна производства"],
      ["status_id", "Статус автомобиля"],
    ];

    for (const [field, label] of requiredDictFields) {
      if (!carForm[field]) {
        setFeedback({
          type: "error",
          text: `Выберите значение из списка в поле «${label}».`,
        });
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        model_id: Number(carForm.model_id),
        body_type_id: Number(carForm.body_type_id),
        drive_type_id: Number(carForm.drive_type_id),
        transmission_type_id: Number(carForm.transmission_type_id),
        color_id: Number(carForm.color_id),
        country_id: Number(carForm.country_id),
        status_id: Number(carForm.status_id),
        vin: carForm.vin.trim(),
        year: Number(carForm.year),
        mileage: Number(carForm.mileage),
        price: Number(carForm.price),
        image_url: carForm.image_url.trim() || null,
      };

      if (editingCar) {
        const res = await api.put(`/api/cars/${editingCar.id}`, payload);
        const updated = res.data;
        setFeedback({
          type: "success",
          text: `Автомобиль ${updated.model_ref.brand} ${updated.model_ref.model} (VIN: ${updated.vin}) успешно обновлен.`,
        });
      } else {
        const res = await api.post("/api/cars", payload);
        const created = res.data;
        setFeedback({
          type: "success",
          text: `Автомобиль ${created.model_ref.brand} ${created.model_ref.model} (VIN: ${created.vin}) добавлен в каталог.`,
        });
      }

      setEditingCar(null);
      setCarForm(EMPTY_CAR_FORM);
      await fetchCars();
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setCreatedContract(null);

    if (!saleForm.car_id) {
      setFeedback({ type: "error", text: "Выберите автомобиль для продажи." });
      return;
    }
    if (!saleForm.client_id) {
      setFeedback({ type: "error", text: "Выберите клиента (покупателя)." });
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/api/sales", {
        car_id: Number(saleForm.car_id),
        client_id: Number(saleForm.client_id),
        total_amount: Number(saleForm.total_amount),
        payment_type: saleForm.payment_type,
      });
      setCreatedContract(response.data);
      setFeedback({
        type: "success",
        text: `Договор купли-продажи №${response.data.id} оформлен. Статус автомобиля обновлен на «Продан».`,
      });
      setSaleForm({
        car_id: "",
        client_id: "",
        total_amount: "",
        payment_type: "BANK_TRANSFER",
      });
      await fetchCars();
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadContract = async (contractId) => {
    setFeedback({ type: "", text: "" });
    try {
      await downloadPdfFile(
        `/api/sales/${contractId}/pdf`,
        `договор-купли-продажи-${contractId}.pdf`,
      );
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    }
  };

  const handleAddServiceRow = () => {
    setServiceForm({
      ...serviceForm,
      details: [...serviceForm.details, { ...EMPTY_SERVICE_ROW }],
    });
  };

  const handleRemoveServiceRow = (index) => {
    const updated = serviceForm.details.filter((_, idx) => idx !== index);
    setServiceForm({ ...serviceForm, details: updated });
  };

  const handleServiceRowChange = (index, field, value, option = null) => {
    const updated = serviceForm.details.map((row, idx) => {
      if (idx !== index) return row;
      if (field === "service_type_id") {
        return {
          ...row,
          service_type_id: value,
          price:
            option && option.base_price !== undefined
              ? String(option.base_price)
              : row.price,
        };
      }
      return { ...row, [field]: value };
    });
    setServiceForm({ ...serviceForm, details: updated });
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    if (!serviceForm.client_id) {
      setFeedback({
        type: "error",
        text: "Выберите клиента для заказ-наряда.",
      });
      return;
    }

    const preparedDetails = [];
    for (const row of serviceForm.details) {
      if (!row.service_type_id) {
        setFeedback({
          type: "error",
          text: "Выберите тип услуги в каждой строке заказ-наряда.",
        });
        return;
      }
      const priceNum = Number(row.price);
      const qtyNum = Number(row.quantity);
      if (!Number.isFinite(qtyNum) || qtyNum < 1) {
        setFeedback({
          type: "error",
          text: "Количество по каждой услуге должно быть не меньше 1.",
        });
        return;
      }
      if (row.price === "" || !Number.isFinite(priceNum) || priceNum < 0) {
        setFeedback({
          type: "error",
          text: "Укажите корректную стоимость для каждой услуги.",
        });
        return;
      }
      preparedDetails.push({
        service_type_id: Number(row.service_type_id),
        quantity: qtyNum,
        price: priceNum,
      });
    }

    setSubmitting(true);
    try {
      const response = await api.post("/api/service", {
        client_id: Number(serviceForm.client_id),
        car_vin: serviceForm.car_vin.trim(),
        entry_date: serviceForm.entry_date,
        planned_issue_date: serviceForm.planned_issue_date || null,
        details: preparedDetails,
      });
      setFeedback({
        type: "success",
        text: `Заказ-наряд №${response.data.id} успешно создан (статус: ${getServiceStatusLabel(response.data.status)}).`,
      });
      setServiceForm({
        client_id: "",
        car_vin: "",
        entry_date: new Date().toISOString().slice(0, 10),
        planned_issue_date: "",
        details: [{ ...EMPTY_SERVICE_ROW }],
      });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: "16px" }}>Рабочее место менеджера</h1>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "cars" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("cars");
            setFeedback({ type: "", text: "" });
          }}
        >
          Управление каталогом
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "sales" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("sales");
            setFeedback({ type: "", text: "" });
          }}
        >
          Оформление продажи
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "service" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("service");
            setFeedback({ type: "", text: "" });
          }}
        >
          Сервисное обслуживание (ТО)
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "dictionaries" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("dictionaries");
            setFeedback({ type: "", text: "" });
          }}
        >
          Справочники
        </button>
      </div>

      {feedback.text && (
        <div
          className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
        >
          {feedback.text}
        </div>
      )}

      {activeTab === "cars" && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginBottom: "14px" }}>
              {editingCar
                ? `Редактирование: ${editingCar.model_ref.brand} ${editingCar.model_ref.model} (${editingCar.vin})`
                : "Добавление автомобиля"}
            </h3>
            <form onSubmit={handleCarSubmit}>
              <div className="form-group">
                <label>VIN-номер *</label>
                <input
                  type="text"
                  className="input"
                  maxLength={17}
                  required
                  value={carForm.vin}
                  onChange={(e) =>
                    setCarForm({ ...carForm, vin: e.target.value })
                  }
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div className="form-group">
                  <label>Марка и модель *</label>
                  <SearchableSelect
                    options={modelOptions}
                    value={carForm.model_id}
                    required
                    placeholder="Выберите марку и модель..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, model_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Тип кузова *</label>
                  <SearchableSelect
                    options={bodyTypeOptions}
                    value={carForm.body_type_id}
                    required
                    placeholder="Выберите тип кузова..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, body_type_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Тип привода *</label>
                  <SearchableSelect
                    options={driveTypeOptions}
                    value={carForm.drive_type_id}
                    required
                    placeholder="Выберите тип привода..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, drive_type_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Тип КПП *</label>
                  <SearchableSelect
                    options={transmissionOptions}
                    value={carForm.transmission_type_id}
                    required
                    placeholder="Выберите тип КПП..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, transmission_type_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Цвет *</label>
                  <SearchableSelect
                    options={colorOptions}
                    value={carForm.color_id}
                    required
                    placeholder="Выберите цвет..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, color_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Страна производства *</label>
                  <SearchableSelect
                    options={countryOptions}
                    value={carForm.country_id}
                    required
                    placeholder="Выберите страну..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, country_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Статус автомобиля *</label>
                  <SearchableSelect
                    options={statusOptions}
                    value={carForm.status_id}
                    required
                    placeholder="Выберите статус..."
                    onChange={(val) =>
                      setCarForm({ ...carForm, status_id: val })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Год выпуска *</label>
                  <input
                    type="number"
                    className="input"
                    min="1990"
                    max="2030"
                    required
                    value={carForm.year}
                    onChange={(e) =>
                      setCarForm({ ...carForm, year: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Пробег (км) *</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    required
                    value={carForm.mileage}
                    onChange={(e) =>
                      setCarForm({ ...carForm, mileage: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Цена (₽) *</label>
                  <input
                    type="number"
                    className="input"
                    min="1"
                    required
                    value={carForm.price}
                    onChange={(e) =>
                      setCarForm({ ...carForm, price: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label>URL или путь к фотографии</label>
                <input
                  type="text"
                  className="input"
                  placeholder="/static/cars/camry-2024.jpg"
                  value={carForm.image_url}
                  onChange={(e) =>
                    setCarForm({ ...carForm, image_url: e.target.value })
                  }
                />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {editingCar ? "Сохранить изменения" : "Добавить в каталог"}
                </button>
                {editingCar && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingCar(null);
                      setCarForm(EMPTY_CAR_FORM);
                    }}
                  >
                    Отмена
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card table-wrap">
            <h3 style={{ marginBottom: "14px" }}>
              Автомобили в каталоге ({cars.length})
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>VIN</th>
                  <th>Цвет</th>
                  <th>Цена</th>
                  <th>Статус</th>
                  <th>Действие</th>
                </tr>
              </thead>
              <tbody>
                {cars.length === 0 ? (
                  <tr>
                    <td colSpan="6">Каталог пока пуст.</td>
                  </tr>
                ) : (
                  cars.map((car) => (
                    <tr
                      key={car.id}
                      className={editingCar?.id === car.id ? "row-editing" : ""}
                    >
                      <td>
                        <div>
                          {car.model_ref.brand} {car.model_ref.model} (
                          {car.year})
                        </div>
                        <div className="cell-sub">
                          {car.body_type?.name} • {car.transmission_type?.name}
                        </div>
                      </td>
                      <td>{car.vin}</td>
                      <td>
                        <span className="color-cell">
                          {car.color?.hex_code && (
                            <span
                              className="color-swatch"
                              style={{ backgroundColor: car.color.hex_code }}
                            />
                          )}
                          <span>{car.color?.name || "—"}</span>
                        </span>
                      </td>
                      <td>{Number(car.price).toLocaleString("ru-RU")} ₽</td>
                      <td>
                        <span
                          className={`status-pill ${getCarStatusPillClass(car.status?.name)}`}
                        >
                          {car.status?.name}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleSelectCarForEdit(car)}
                        >
                          Изменить
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "sales" && (
        <div className="card" style={{ maxWidth: "600px" }}>
          <h3 style={{ marginBottom: "14px" }}>
            Оформление договора купли-продажи
          </h3>
          <form onSubmit={handleSaleSubmit}>
            <div className="form-group">
              <label>Автомобиль для продажи *</label>
              <SearchableSelect
                options={availableSaleCarOptions}
                value={saleForm.car_id}
                required
                placeholder="Выберите автомобиль или введите марку/VIN..."
                emptyMessage="Нет автомобилей, доступных для продажи"
                onChange={(val, opt) =>
                  setSaleForm({
                    ...saleForm,
                    car_id: val,
                    total_amount: opt ? opt.price : saleForm.total_amount,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>Клиент (покупатель) *</label>
              <SearchableSelect
                options={clientOptions}
                value={saleForm.client_id}
                required
                placeholder="Выберите клиента или начните ввод ФИО/телефона..."
                emptyMessage="Клиенты не найдены"
                onChange={(val) => setSaleForm({ ...saleForm, client_id: val })}
              />
            </div>

            <div className="form-group">
              <label>Итоговая сумма сделки (₽) *</label>
              <input
                type="number"
                className="input"
                min="1"
                required
                value={saleForm.total_amount}
                onChange={(e) =>
                  setSaleForm({ ...saleForm, total_amount: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Способ оплаты *</label>
              <select
                className="select"
                value={saleForm.payment_type}
                onChange={(e) =>
                  setSaleForm({ ...saleForm, payment_type: e.target.value })
                }
              >
                <option value="BANK_TRANSFER">Безналичный расчет</option>
                <option value="CASH">Наличный расчет</option>
                <option value="CREDIT">Автокредит</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "Оформление..."
                : "Провести сделку и сформировать договор"}
            </button>
          </form>

          {createdContract && (
            <div style={{ marginTop: "16px" }}>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => handleDownloadContract(createdContract.id)}
              >
                Скачать договор купли-продажи №{createdContract.id} (PDF)
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "service" && (
        <div className="card" style={{ maxWidth: "780px" }}>
          <h3 style={{ marginBottom: "14px" }}>Создание заказ-наряда на ТО</h3>
          <form onSubmit={handleServiceSubmit}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
              }}
            >
              <div className="form-group">
                <label>Клиент *</label>
                <SearchableSelect
                  options={clientOptions}
                  value={serviceForm.client_id}
                  required
                  placeholder="Выберите клиента или введите ФИО..."
                  emptyMessage="Клиенты не найдены"
                  onChange={(val) =>
                    setServiceForm({ ...serviceForm, client_id: val })
                  }
                />
              </div>
              <div className="form-group">
                <label>VIN автомобиля *</label>
                <input
                  type="text"
                  className="input"
                  maxLength={17}
                  required
                  placeholder="Например, XW7BF4FK00S100001"
                  value={serviceForm.car_vin}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, car_vin: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Дата приема *</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={serviceForm.entry_date}
                  onChange={(e) =>
                    setServiceForm({
                      ...serviceForm,
                      entry_date: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Плановая дата выдачи</label>
                <input
                  type="date"
                  className="input"
                  value={serviceForm.planned_issue_date}
                  onChange={(e) =>
                    setServiceForm({
                      ...serviceForm,
                      planned_issue_date: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <h4 style={{ margin: "12px 0 8px" }}>
              Перечень услуг по заказ-наряду
            </h4>
            {serviceForm.details.map((row, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.6fr 0.65fr 0.9fr auto",
                  gap: "10px",
                  alignItems: "end",
                  marginBottom: "10px",
                }}
              >
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Тип услуги *</label>
                  <SearchableSelect
                    options={serviceTypeOptions}
                    value={row.service_type_id}
                    required
                    placeholder="Выберите услугу..."
                    emptyMessage="Услуги не найдены"
                    onChange={(val, opt) =>
                      handleServiceRowChange(index, "service_type_id", val, opt)
                    }
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Кол-во</label>
                  <input
                    type="number"
                    className="input"
                    min="1"
                    required
                    value={row.quantity}
                    onChange={(e) =>
                      handleServiceRowChange(index, "quantity", e.target.value)
                    }
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Цена (₽)</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    step="0.01"
                    required
                    value={row.price}
                    onChange={(e) =>
                      handleServiceRowChange(index, "price", e.target.value)
                    }
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={serviceForm.details.length === 1}
                  onClick={() => handleRemoveServiceRow(index)}
                >
                  Удалить
                </button>
              </div>
            ))}

            <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddServiceRow}
              >
                + Добавить услугу
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Сохранение..." : "Создать заказ-наряд"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "dictionaries" && (
        <DictionariesPanel onDictionaryChanged={handleDictionaryChanged} />
      )}
    </div>
  );
}
