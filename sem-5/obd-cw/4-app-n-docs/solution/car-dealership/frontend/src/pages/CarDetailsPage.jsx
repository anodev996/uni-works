import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { downloadPdfFile, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import {
  getCarStatusPillClass,
  getPaymentStatusLabel,
} from "../utils/localization";

const FALLBACK_IMAGE =
  "https://placehold.co/800x500/e2e8f0/475569?text=Автомобиль";

export default function CarDetailsPage() {
  const { carId } = useParams();
  const { user } = useAuth();
  const [car, setCar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tdForm, setTdForm] = useState({
    booking_date: "",
    booking_time: "10:00",
    comment: "",
  });
  const [tdMessage, setTdMessage] = useState({ type: "", text: "" });
  const [tdSubmitting, setTdSubmitting] = useState(false);

  const [depositAmount, setDepositAmount] = useState(50000);
  const [paymentResult, setPaymentResult] = useState(null);
  const [payError, setPayError] = useState("");
  const [paySubmitting, setPaySubmitting] = useState(false);

  useEffect(() => {
    const fetchCar = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/api/cars/${carId}`);
        setCar(response.data);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchCar();
  }, [carId]);

  const handleTestDriveSubmit = async (e) => {
    e.preventDefault();
    setTdMessage({ type: "", text: "" });
    setTdSubmitting(true);
    try {
      const normalizedTime =
        tdForm.booking_time.length === 5
          ? `${tdForm.booking_time}:00`
          : tdForm.booking_time;
      await api.post("/api/bookings/test-drive", {
        car_id: Number(carId),
        booking_date: tdForm.booking_date,
        booking_time: normalizedTime,
        comment: tdForm.comment.trim() || null,
      });
      setTdMessage({
        type: "success",
        text: "Заявка на тест-драйв успешно оформлена. Статус доступен в личном кабинете.",
      });
      setTdForm({ booking_date: "", booking_time: "10:00", comment: "" });
    } catch (err) {
      setTdMessage({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setTdSubmitting(false);
    }
  };

  const handleBookingPayment = async (e) => {
    e.preventDefault();
    setPayError("");
    setPaySubmitting(true);
    try {
      const response = await api.post("/api/bookings/payment", {
        car_id: Number(carId),
        amount: Number(depositAmount),
      });
      const payment = response.data;
      setPaymentResult(payment);
    } catch (err) {
      setPayError(extractErrorMessage(err));
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleDownloadReceipt = async () => {
    if (!paymentResult) return;
    setPayError("");
    try {
      await downloadPdfFile(
        `/api/bookings/payment/${paymentResult.id}/pdf`,
        `чек-бронирования-${paymentResult.id}.pdf`,
      );
    } catch (err) {
      setPayError(extractErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="container">Загрузка информации об автомобиле...</div>
    );
  }

  if (error || !car) {
    return (
      <div className="container">
        <div className="alert alert-error">
          {error || "Автомобиль не найден"}
        </div>
        <Link to="/" className="btn btn-secondary">
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  const isSold = car.status?.name?.toLowerCase().includes("продан");

  return (
    <div className="container">
      <div style={{ marginBottom: "16px" }}>
        <Link to="/" className="btn btn-secondary">
          ← Назад в каталог
        </Link>
      </div>

      <div className="two-col">
        <div className="card">
          <img
            src={car.image_url || FALLBACK_IMAGE}
            alt={`${car.model_ref.brand} ${car.model_ref.model}`}
            style={{
              width: "100%",
              borderRadius: "8px",
              maxHeight: "380px",
              objectFit: "cover",
            }}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
          <div
            style={{
              marginTop: "16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h1>
              {car.model_ref.brand} {car.model_ref.model} ({car.year})
            </h1>
            <span
              className={`status-pill ${getCarStatusPillClass(car.status?.name)}`}
            >
              {car.status?.name}
            </span>
          </div>
          <div className="car-price" style={{ margin: "12px 0" }}>
            {Number(car.price).toLocaleString("ru-RU")} ₽
          </div>

          <table>
            <tbody>
              <tr>
                <th>VIN-номер</th>
                <td>{car.vin}</td>
              </tr>
              <tr>
                <th>Год выпуска</th>
                <td>{car.year}</td>
              </tr>
              <tr>
                <th>Пробег</th>
                <td>{Number(car.mileage).toLocaleString("ru-RU")} км</td>
              </tr>
              <tr>
                <th>Тип кузова</th>
                <td>{car.body_type?.name}</td>
              </tr>
              <tr>
                <th>Привод</th>
                <td>{car.drive_type?.name}</td>
              </tr>
              <tr>
                <th>Коробка передач</th>
                <td>{car.transmission_type?.name}</td>
              </tr>
              <tr>
                <th>Цвет</th>
                <td>
                  <span className="color-cell">
                    {car.color?.hex_code && (
                      <span
                        className="color-swatch"
                        style={{ backgroundColor: car.color.hex_code }}
                      />
                    )}
                    <span>{car.color?.name}</span>
                  </span>
                </td>
              </tr>
              <tr>
                <th>Страна сборки</th>
                <td>{car.country?.name}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {!user ? (
            <div className="card">
              <h3>Онлайн-сервисы для клиентов</h3>
              <p className="car-meta" style={{ margin: "10px 0 16px" }}>
                Для записи на тест-драйв и онлайн-бронирования автомобиля
                необходимо войти в систему.
              </p>
              <Link to="/auth" className="btn btn-primary">
                Войти или зарегистрироваться
              </Link>
            </div>
          ) : isSold ? (
            <div className="card">
              <h3>Автомобиль продан</h3>
              <p className="car-meta" style={{ marginTop: "8px" }}>
                Запись на тест-драйв и бронирование для данного автомобиля
                недоступны.
              </p>
            </div>
          ) : (
            <>
              <div className="card">
                <h3 style={{ marginBottom: "12px" }}>Запись на тест-драйв</h3>
                {tdMessage.text && (
                  <div
                    className={`alert ${tdMessage.type === "success" ? "alert-success" : "alert-error"}`}
                  >
                    {tdMessage.text}
                  </div>
                )}
                <form onSubmit={handleTestDriveSubmit}>
                  <div className="form-group">
                    <label>Дата тест-драйва</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={tdForm.booking_date}
                      onChange={(e) =>
                        setTdForm({ ...tdForm, booking_date: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Время</label>
                    <select
                      className="select"
                      value={tdForm.booking_time}
                      onChange={(e) =>
                        setTdForm({ ...tdForm, booking_time: e.target.value })
                      }
                    >
                      <option value="10:00">10:00</option>
                      <option value="12:00">12:00</option>
                      <option value="14:00">14:00</option>
                      <option value="16:00">16:00</option>
                      <option value="18:00">18:00</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Комментарий</label>
                    <textarea
                      className="textarea"
                      rows="2"
                      placeholder="Пожелания по маршруту или времени"
                      value={tdForm.comment}
                      onChange={(e) =>
                        setTdForm({ ...tdForm, comment: e.target.value })
                      }
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ width: "100%" }}
                    disabled={tdSubmitting}
                  >
                    {tdSubmitting ? "Отправка..." : "Записаться на тест-драйв"}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: "8px" }}>
                  Онлайн-бронирование автомобиля
                </h3>
                <p className="car-meta" style={{ marginBottom: "12px" }}>
                  Внесение обеспечительного платежа резервирует автомобиль за
                  вами в системе.
                </p>
                {payError && (
                  <div className="alert alert-error">{payError}</div>
                )}

                {paymentResult ? (
                  <div className="alert alert-success">
                    <p>
                      <strong>Бронирование подтверждено!</strong> Платеж №
                      {paymentResult.id} на сумму{" "}
                      {Number(paymentResult.amount).toLocaleString("ru-RU")} ₽ (
                      {getPaymentStatusLabel(paymentResult.status)}).
                    </p>
                    <button
                      type="button"
                      className="btn btn-success"
                      style={{ marginTop: "10px" }}
                      onClick={handleDownloadReceipt}
                    >
                      Скачать чек бронирования (PDF)
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBookingPayment}>
                    <div className="form-group">
                      <label>Сумма обеспечительного платежа (₽)</label>
                      <input
                        type="number"
                        className="input"
                        min="1000"
                        step="1000"
                        required
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-success"
                      style={{ width: "100%" }}
                      disabled={paySubmitting}
                    >
                      {paySubmitting
                        ? "Обработка платежа..."
                        : "Оплатить бронь"}
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
