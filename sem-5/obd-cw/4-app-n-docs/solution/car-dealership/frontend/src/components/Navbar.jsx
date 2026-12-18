import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          АвтоСалон ИС
        </Link>

        <nav className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Каталог автомобилей
          </NavLink>

          {user && (
            <NavLink
              to="/cabinet"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Личный кабинет
            </NavLink>
          )}

          {user?.role === "MANAGER" && (
            <NavLink
              to="/manager"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Панель менеджера
            </NavLink>
          )}
        </nav>

        <div className="nav-links">
          {user ? (
            <>
              <span className="user-badge">
                {user.last_name} {user.first_name} (
                {user.role === "MANAGER" ? "Менеджер" : "Клиент"})
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLogout}
              >
                Выйти
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary">
              Войти / Регистрация
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
