import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { Toast } from "../components/Toast";

export function Challans() {
  const [items, setItems] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" as "success" | "error" });

  async function load() {
    const res = await api.get("/challans", { params: { status: statusFilter || undefined } });
    setItems(res.data.items);
  }

  useEffect(() => { load(); }, [statusFilter]);

  async function confirm(id: string) {
    try {
      await api.patch(`/challans/${id}/confirm`);
      setToast({ message: "Challan confirmed. Stock deducted.", type: "success" });
      load();
    } catch (err) {
      setToast({ message: apiErrorMessage(err), type: "error" });
    }
    setTimeout(() => setToast({ message: "", type: "success" }), 4000);
  }

  async function cancel(id: string) {
    try {
      await api.patch(`/challans/${id}/cancel`);
      setToast({ message: "Challan cancelled", type: "success" });
      load();
    } catch (err) {
      setToast({ message: apiErrorMessage(err), type: "error" });
    }
    setTimeout(() => setToast({ message: "", type: "success" }), 4000);
  }

  return (
    <div>
      <Toast {...toast} />
      <div className="topbar">
        <h2 style={{ margin: 0 }}>Sales Challans</h2>
        <Link className="btn" to="/challans/new">+ New Challan</Link>
      </div>

      <div className="card">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ marginBottom: 14, padding: 8, border: "1px solid #d3d8e2", borderRadius: 6 }}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <table>
          <thead><tr><th>Challan #</th><th>Customer</th><th>Qty</th><th>Status</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.challanNumber}</td>
                <td>{c.customer?.name}</td>
                <td>{c.totalQuantity}</td>
                <td><span className={`badge ${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                <td style={{ display: "flex", gap: 6 }}>
                  {c.status === "DRAFT" && (
                    <>
                      <button className="btn" onClick={() => confirm(c.id)}>Confirm</button>
                      <button className="btn secondary" onClick={() => cancel(c.id)}>Cancel</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6}>No challans found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
