import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ customers: 0, products: 0, lowStock: 0, draftChallans: 0 });

  useEffect(() => {
    async function load() {
      const [customers, products, lowStock, challans] = await Promise.all([
        api.get("/customers?pageSize=1"),
        api.get("/products?pageSize=1"),
        api.get("/products?lowStock=true&pageSize=1"),
        api.get("/challans?status=DRAFT&pageSize=1"),
      ]);
      setStats({
        customers: customers.data.total,
        products: products.data.total,
        lowStock: lowStock.data.total,
        draftChallans: challans.data.total,
      });
    }
    load();
  }, []);

  return (
    <div>
      <h2>Welcome, {user?.name}</h2>
      <p style={{ color: "#6b7280", marginBottom: 20 }}>Role: {user?.role}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <div className="card"><div style={{ fontSize: 28, fontWeight: 700 }}>{stats.customers}</div><div>Total Customers</div></div>
        <div className="card"><div style={{ fontSize: 28, fontWeight: 700 }}>{stats.products}</div><div>Total Products</div></div>
        <div className="card"><div style={{ fontSize: 28, fontWeight: 700, color: "#e5484d" }}>{stats.lowStock}</div><div>Low Stock Alerts</div></div>
        <div className="card"><div style={{ fontSize: 28, fontWeight: 700 }}>{stats.draftChallans}</div><div>Draft Challans</div></div>
      </div>
    </div>
  );
}
