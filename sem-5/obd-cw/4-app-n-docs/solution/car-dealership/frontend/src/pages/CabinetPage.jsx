import { useEffect, useState } from "react";
import api, { downloadPdfFile, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import {
  formatDateRu,
  formatDateTimeRu,
  formatTimeRu,
  getPaymentStatusLabel,
  getPaymentTypeLabel,
  getServiceStatusLabel,
  getStatusPillClass,
  getTestDriveStatusLabel,
} from "../utils/localization";

export default function CabinetPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("test-drives");
  const [testDrives, setTestDrives] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [serviceOrders, setServiceOrders] = useState([]);
  const [savedPayments, setSavedPayments] = useState([]);
  const [manualPaymentId, setManualPaymentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCabinetData = async () => {
      setLoading(true);
      setError("");
      try {
        const [tdRes, salesRes, serviceRes] = await Promise.all([
          api.get("/api/bookings/test-drive/my"),
          api.get("/api/sales/my"),
          api.get("/api/service/my"),
        ]);
        setTestDrives(tdRes.data);
        setContracts(salesRes.data);
        setServiceOrders(serviceRes.data);

        if (user) {
          const stored = JSON.parse(
            localStorage.getItem(`payments_user_${user.id}`) || "[]",
          );
          setSavedPayments(stored);
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadCabinetData();
  }, [user]);

  const handleDownloadContract = async (contractId) => {
    setError("");
    try {
      await downloadPdfFile(
        `/api/sales/${contractId}/pdf`,
        `договор-купли-продажи-${contractId}.pdf`,
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDownloadReceipt = async (paymentId) => {
    setError("");
    try {
      await downloadPdfFile(
        `/api/bookings/payment/${paymentId}/pdf`,
        `чек-бронирования-${paymentId}.pdf`,
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ marginBottom: "20px" }}>
        <h2>Личный кабинет</h2>
        <p className="car-meta" style={{ marginTop: "6px" }}>
          {user.last_name} {user.first_name} {user.patronymic || ""} •{" "}
          {user.email} • {user.phone}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "test-drives" ? "active" : ""}`}
          onClick={() => setActiveTab("test-drives")}
        >
          Мои тест-драйвы ({testDrives.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "contracts" ? "active" : ""}`}
          onClick={() => setActiveTab("contracts")}
        >
          Договоры покупки ({contracts.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "payments" ? "active" : ""}`}
          onClick={() => setActiveTab("payments")}
        >
          Чеки бронирования ({savedPayments.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "service" ? "active" : ""}`}
          onClick={() => setActiveTab("service")}
        >
          Заказ-наряды ТО ({serviceOrders.length})
        </button>
      </div>

      {loading ? (
        <p>Загрузка данных...</p>
      ) : (
        <div className="card table-wrap">
          {activeTab === "test-drives" && (
            <table>
              <thead>
                <tr>
                  <th>№ заявки</th>
                  <th>ID авто</th>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Статус</th>
                  <th>Комментарий</th>
                </tr>
              </thead>
              <tbody>
                {testDrives.length === 0 ? (
                  <tr>
                    <td colSpan="6">Заявок на тест-драйв пока нет.</td>
                  </tr>
                ) : (
                  testDrives.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.car_id}</td>
                      <td>{formatDateRu(item.booking_date)}</td>
                      <td>{formatTimeRu(item.booking_time)}</td>
                      <td>
                        <span
                          className={`status-pill ${getStatusPillClass(item.status)}`}
                        >
                          {getTestDriveStatusLabel(item.status)}
                        </span>
                      </td>
                      <td>{item.comment || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "contracts" && (
            <table>
              <thead>
                <tr>
                  <th>№ договора</th>
                  <th>ID авто</th>
                  <th>Дата оформления</th>
                  <th>Тип оплаты</th>
                  <th>Сумма</th>
                  <th>Документ</th>
                </tr>
              </thead>
              <tbody>
                {contracts.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      Оформленных договоров купли-продажи пока нет.
                    </td>
                  </tr>
                ) : (
                  contracts.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.car_id}</td>
                      <td>{formatDateTimeRu(c.contract_timestamp)}</td>
                      <td>{getPaymentTypeLabel(c.payment_type)}</td>
                      <td>
                        {Number(c.total_amount).toLocaleString("ru-RU")} ₽
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleDownloadContract(c.id)}
                        >
                          Скачать PDF
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "payments" && (
            <div>
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  marginBottom: "16px",
                  maxWidth: "420px",
                }}
              >
                <input
                  type="number"
                  className="input"
                  placeholder="Введите № платежа для скачивания чека"
                  value={manualPaymentId}
                  onChange={(e) => setManualPaymentId(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!manualPaymentId}
                  onClick={() => handleDownloadReceipt(manualPaymentId)}
                >
                  Скачать
                </button>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>№ платежа</th>
                    <th>ID авто</th>
                    <th>Дата</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                    <th>Чек</th>
                  </tr>
                </thead>
                <tbody>
                  {savedPayments.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        История платежей в текущей сессии пуста.
                      </td>
                    </tr>
                  ) : (
                    savedPayments.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{p.car_id}</td>
                        <td>{formatDateTimeRu(p.payment_timestamp)}</td>
                        <td>{Number(p.amount).toLocaleString("ru-RU")} ₽</td>
                        <td>
                          <span
                            className={`status-pill ${getStatusPillClass(p.status)}`}
                          >
                            {getPaymentStatusLabel(p.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-success"
                            onClick={() => handleDownloadReceipt(p.id)}
                          >
                            Скачать чек PDF
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "service" && (
            <table>
              <thead>
                <tr>
                  <th>№ заказ-наряда</th>
                  <th>VIN автомобиля</th>
                  <th>Дата приема</th>
                  <th>Плановая выдача</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {serviceOrders.length === 0 ? (
                  <tr>
                    <td colSpan="5">Заказ-нарядов на обслуживание пока нет.</td>
                  </tr>
                ) : (
                  serviceOrders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.id}</td>
                      <td>{order.car_vin}</td>
                      <td>{formatDateRu(order.entry_date)}</td>
                      <td>
                        {order.planned_issue_date
                          ? formatDateRu(order.planned_issue_date)
                          : "—"}
                      </td>
                      <td>
                        <span
                          className={`status-pill ${getStatusPillClass(order.status)}`}
                        >
                          {getServiceStatusLabel(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
