import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { Toast } from "../components/Toast";

interface Customer {
  id: string;
  name: string;
  mobile: string;
  businessName?: string;
  type: string;
  status: string;
}

const emptyForm = { name: "", mobile: "", email: "", businessName: "", gstNumber: "", type: "RETAIL", address: "", status: "LEAD" };

export function Customers() {
  const [items, setItems] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });

  async function load() {
    const res = await api.get("/customers", { params: { search } });
    setItems(res.data.items);
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/customers", form);
      setToast({ message: "Customer created", type: "success" });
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
        <h2 style={{ margin: 0 }}>Customers</h2>
        <button className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : "+ Add Customer"}</button>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="form-field"><label>Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-field"><label>Mobile *</label><input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
            <div className="form-field"><label>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="form-field"><label>Business Name</label><input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></div>
            <div className="form-field"><label>GST Number</label><input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} /></div>
            <div className="form-field">
              <label>Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="RETAIL">Retail</option><option value="WHOLESALE">Wholesale</option><option value="DISTRIBUTOR">Distributor</option>
              </select>
            </div>
            <div className="form-field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="LEAD">Lead</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="form-field"><label>Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          </div>
          <button className="btn" type="submit" style={{ marginTop: 12 }}>Save Customer</button>
        </form>
      )}

      <div className="card">
        <input placeholder="Search by name, mobile, or business..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 14, width: "100%", padding: 8, border: "1px solid #d3d8e2", borderRadius: 6 }} />
        <table>
          <thead><tr><th>Name</th><th>Mobile</th><th>Business</th><th>Type</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.mobile}</td>
                <td>{c.businessName || "-"}</td>
                <td>{c.type}</td>
                <td><span className={`badge ${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td><Link className="btn secondary" to={`/customers/${c.id}`}>View</Link></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6}>No customers found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
