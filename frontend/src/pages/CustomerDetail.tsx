import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { Toast } from "../components/Toast";

export function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<any>(null);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" as "success" | "error" });

  async function load() {
    const res = await api.get(`/customers/${id}`);
    setCustomer(res.data);
  }

  useEffect(() => { load(); }, [id]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    try {
      await api.post(`/customers/${id}/notes`, { note });
      setNote("");
      load();
    } catch (err) {
      setToast({ message: apiErrorMessage(err), type: "error" });
      setTimeout(() => setToast({ message: "", type: "success" }), 3000);
    }
  }

  if (!customer) return <p>Loading...</p>;

  return (
    <div>
      <Toast {...toast} />
      <h2>{customer.name}</h2>
      <div className="card">
        <div className="form-grid">
          <div><strong>Mobile:</strong> {customer.mobile}</div>
          <div><strong>Email:</strong> {customer.email || "-"}</div>
          <div><strong>Business:</strong> {customer.businessName || "-"}</div>
          <div><strong>GST:</strong> {customer.gstNumber || "-"}</div>
          <div><strong>Type:</strong> {customer.type}</div>
          <div><strong>Status:</strong> <span className={`badge ${customer.status.toLowerCase()}`}>{customer.status}</span></div>
          <div><strong>Address:</strong> {customer.address || "-"}</div>
        </div>
      </div>

      <div className="card">
        <h3>Follow-up Notes</h3>
        <form onSubmit={addNote} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input style={{ flex: 1, padding: 8, border: "1px solid #d3d8e2", borderRadius: 6 }} placeholder="Add a note..." value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn" type="submit">Add</button>
        </form>
        {customer.notes.length === 0 && <p style={{ color: "#6b7280" }}>No notes yet.</p>}
        {customer.notes.map((n: any) => (
          <div key={n.id} style={{ borderBottom: "1px solid #eef0f4", padding: "10px 0" }}>
            <div>{n.note}</div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>{n.author?.name} · {new Date(n.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
