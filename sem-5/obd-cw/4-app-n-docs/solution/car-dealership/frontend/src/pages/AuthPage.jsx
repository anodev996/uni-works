import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [regData, setRegData] = useState({
    email: "",
    phone: "",
    password: "",
    first_name: "",
    last_name: "",
    patronymic: "",
    role: "CLIENT",
    position_title: "",
  });

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(loginData.email, loginData.password);
      navigate("/");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        ...regData,
        patronymic: regData.patronymic.trim() || null,
        position_title:
          regData.role === "MANAGER"
            ? regData.position_title.trim() || "Менеджер продаж"
            : null,
      };
      await register(payload);
      navigate("/");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "500px" }}>
      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Вход в систему
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Регистрация
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                className="input"
                required
                value={loginData.email}
                onChange={(e) =>
                  setLoginData({ ...loginData, email: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input
                type="password"
                className="input"
                required
                value={loginData.password}
                onChange={(e) =>
                  setLoginData({ ...loginData, password: e.target.value })
                }
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {submitting ? "Выполняется вход..." : "Войти"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit}>
            <div className="form-group">
              <label>Фамилия *</label>
              <input
                type="text"
                className="input"
                required
                value={regData.last_name}
                onChange={(e) =>
                  setRegData({ ...regData, last_name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Имя *</label>
              <input
                type="text"
                className="input"
                required
                value={regData.first_name}
                onChange={(e) =>
                  setRegData({ ...regData, first_name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Отчество</label>
              <input
                type="text"
                className="input"
                value={regData.patronymic}
                onChange={(e) =>
                  setRegData({ ...regData, patronymic: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                className="input"
                required
                value={regData.email}
                onChange={(e) =>
                  setRegData({ ...regData, email: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Телефон *</label>
              <input
                type="tel"
                className="input"
                required
                placeholder="+79991234567"
                value={regData.phone}
                onChange={(e) =>
                  setRegData({ ...regData, phone: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Пароль *</label>
              <input
                type="password"
                className="input"
                required
                value={regData.password}
                onChange={(e) =>
                  setRegData({ ...regData, password: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Роль учетной записи</label>
              <select
                className="select"
                value={regData.role}
                onChange={(e) =>
                  setRegData({ ...regData, role: e.target.value })
                }
              >
                <option value="CLIENT">Клиент</option>
                <option value="MANAGER">Менеджер автосалона</option>
              </select>
            </div>
            {regData.role === "MANAGER" && (
              <div className="form-group">
                <label>Должность</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Старший менеджер продаж"
                  value={regData.position_title}
                  onChange={(e) =>
                    setRegData({ ...regData, position_title: e.target.value })
                  }
                />
              </div>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {submitting ? "Регистрация..." : "Зарегистрироваться"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
