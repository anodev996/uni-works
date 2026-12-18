import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";

const FALLBACK_IMAGE =
  "https://placehold.co/600x400/e2e8f0/475569?text=Автомобиль";

export default function CatalogPage() {
  const [cars, setCars] = useState([]);
  const [bodyTypes, setBodyTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    brand: "",
    min_price: "",
    max_price: "",
    year: "",
    body_type_id: "",
  });

  const loadCars = async (activeFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (activeFilters.brand.trim()) params.brand = activeFilters.brand.trim();
      if (activeFilters.min_price)
        params.min_price = Number(activeFilters.min_price);
      if (activeFilters.max_price)
        params.max_price = Number(activeFilters.max_price);
      if (activeFilters.year) params.year = Number(activeFilters.year);
      if (activeFilters.body_type_id)
        params.body_type_id = Number(activeFilters.body_type_id);

      const response = await api.get("/api/cars", { params });
      setCars(response.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCars();
    api
      .get("/api/dictionaries/body-types")
      .then((res) => setBodyTypes(res.data))
      .catch(() => {});
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadCars(filters);
  };

  const handleReset = () => {
    const empty = {
      brand: "",
      min_price: "",
      max_price: "",
      year: "",
      body_type_id: "",
    };
    setFilters(empty);
    loadCars(empty);
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: "16px" }}>Каталог автомобилей</h1>

      <form className="card filter-bar" onSubmit={handleFilterSubmit}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Марка</label>
          <input
            type="text"
            className="input"
            placeholder="Например, Toyota"
            value={filters.brand}
            onChange={(e) => setFilters({ ...filters, brand: e.target.value })}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Цена от (₽)</label>
          <input
            type="number"
            className="input"
            min="0"
            value={filters.min_price}
            onChange={(e) =>
              setFilters({ ...filters, min_price: e.target.value })
            }
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Цена до (₽)</label>
          <input
            type="number"
            className="input"
            min="0"
            value={filters.max_price}
            onChange={(e) =>
              setFilters({ ...filters, max_price: e.target.value })
            }
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Год выпуска</label>
          <input
            type="number"
            className="input"
            min="1990"
            max="2030"
            value={filters.year}
            onChange={(e) => setFilters({ ...filters, year: e.target.value })}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Тип кузова</label>
          <select
            className="select"
            value={filters.body_type_id}
            onChange={(e) =>
              setFilters({ ...filters, body_type_id: e.target.value })
            }
          >
            <option value="">Все типы</option>
            {bodyTypes.map((bt) => (
              <option key={bt.id} value={bt.id}>
                {bt.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="submit" className="btn btn-primary">
            Найти
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
          >
            Сбросить
          </button>
        </div>
      </form>

      {error && (
        <div className="alert alert-error" style={{ marginTop: "16px" }}>
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ marginTop: "20px" }}>Загрузка каталога...</p>
      ) : cars.length === 0 ? (
        <div className="card" style={{ marginTop: "20px" }}>
          Автомобили по заданным параметрам не найдены.
        </div>
      ) : (
        <div className="grid-cars">
          {cars.map((car) => {
            const isSold = car.status?.name?.toLowerCase().includes("продан");
            return (
              <div key={car.id} className="car-card">
                <img
                  src={car.image_url || FALLBACK_IMAGE}
                  alt={`${car.model_ref.brand} ${car.model_ref.model}`}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
                <div className="car-card-body">
                  <span
                    className={`status-pill ${isSold ? "sold" : "available"}`}
                  >
                    {car.status?.name || "В наличии"}
                  </span>
                  <h3>
                    {car.model_ref.brand} {car.model_ref.model}, {car.year}
                  </h3>
                  <div className="car-price">
                    {Number(car.price).toLocaleString("ru-RU")} ₽
                  </div>
                  <div className="car-meta">
                    {car.body_type?.name} • {car.transmission_type?.name} •{" "}
                    {car.drive_type?.name}
                  </div>
                  <div className="car-meta">
                    Пробег: {Number(car.mileage).toLocaleString("ru-RU")} км
                  </div>
                  <div style={{ marginTop: "auto", paddingTop: "10px" }}>
                    <Link
                      to={`/cars/${car.id}`}
                      className="btn btn-primary"
                      style={{ width: "100%" }}
                    >
                      Подробнее
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
