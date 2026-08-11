import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../api/client";
import { Toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

interface Product {
  id: string; name: string; sku: string; category?: string;
  unitPrice: string; currentStock: number; minStockAlert: number; location?: string;
}

const emptyForm = { name: "", sku: "", category: "", unitPrice: "0", currentStock: "0", minStockAlert: "0", location: "" };

export function Products() {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "WAREHOUSE";
  const [items, setItems] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState({ message: "", type: "success" as "success" | "error" });

  async function load() {
    const res = await api.get("/products", { params: { search, lowStock: lowStockOnly || undefined } });
    setItems(res.data.items);
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, lowStockOnly]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/products", {
        ...form,
        unitPrice: parseFloat(form.unitPrice),
        currentStock: parseInt(form.currentStock, 10),
        minStockAlert: parseInt(form.minStockAlert, 10),
      });
      setToast({ message: "Product created", type: "success" });
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      setToast({ message: apiErrorMessage(err), type: "error" });
    }
    setTimeout(() => setToast({ message: "", type: "success" }), 3000);
  }

  return (
    <div>
      <Toast {...toast} />
      <div className="topbar">
        <h2 style={{ margin: 0 }}>Products & Inventory</h2>
        {canEdit && <button className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : "+ Add Product"}</button>}
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="form-field"><label>Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-field"><label>SKU *</label><input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            <div className="form-field"><label>Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div className="form-field"><label>Unit Price *</label><input type="number" step="0.01" required value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} /></div>
            <div className="form-field"><label>Current Stock</label><input type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} /></div>
            <div className="form-field"><label>Min Stock Alert</label><input type="number" value={form.minStockAlert} onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })} /></div>
            <div className="form-field"><label>Location</label><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          </div>
          <button className="btn" type="submit" style={{ marginTop: 12 }}>Save Product</button>
        </form>
      )}

      <div className="card">
        <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
          <input placeholder="Search by name, SKU, category..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, padding: 8, border: "1px solid #d3d8e2", borderRadius: 6 }} />
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
            <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} /> Low stock only
          </label>
        </div>
        <table>
          <thead><tr><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Location</th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.sku}</td>
                <td>{p.category || "-"}</td>
                <td>₹{p.unitPrice}</td>
                <td>
                  {p.currentStock}
                  {p.currentStock <= p.minStockAlert && <span className="badge lowstock" style={{ marginLeft: 8 }}>Low</span>}
                </td>
                <td>{p.location || "-"}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6}>No products found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
