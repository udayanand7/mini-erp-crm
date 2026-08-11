import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>Mini ERP+CRM</h1>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/customers">Customers</NavLink>
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/challans">Sales Challans</NavLink>
        </nav>
        <div className="role-badge">{user?.name} · {user?.role}</div>
      </aside>
      <main className="main-content">
        <div className="topbar">
          <div />
          <button className="logout-btn" onClick={logout}>Log out</button>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
