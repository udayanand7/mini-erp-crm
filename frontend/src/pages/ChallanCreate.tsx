import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { Toast } from "../components/Toast";

interface LineItem { productId: string; quantity: number; }

export function ChallanCreate() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<LineItem[]>([{ productId: "", quantity: 1 }]);
  const [toast, setToast] = useState({ message: "", type: "success" as "success" | "error" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/customers", { params: { pageSize: 100 } }).then((r) => setCustomers(r.data.items));
    api.get("/products", { params: { pageSize: 200 } }).then((r) => setProducts(r.data.items));
  }, []);

  function updateLine(i: number, field: keyof LineItem, value: string | number) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: value } : l)));
  }

  function addLine() { setLines((prev) => [...prev, { productId: "", quantity: 1 }]); }
  function removeLine(i: number) { setLines((prev) => prev.filter((_, idx) => idx !== i)); }

  function productStock(id: string) { return products.find((p) => p.id === id)?.currentStock; }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post("/challans", {
        customerId,
        items: lines.filter((l) => l.productId).map((l) => ({ productId: l.productId, quantity: Number(l.quantity) })),
      });
      setToast({ message: `Draft challan ${res.data.challanNumber} created`, type: "success" });
      setTimeout(() => navigate("/challans"), 800);
    } catch (err) {
      setToast({ message: apiErrorMessage(err), type: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Toast {...toast} />
      <h2>New Sales Challan</h2>
      <form className="card" onSubmit={handleSubmit}>
        <div className="form-field" style={{ marginBottom: 16 }}>
          <label>Customer *</label>
          <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select a customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
          </select>
        </div>

        <label style={{ fontWeight: 600, fontSize: 13 }}>Products</label>
        {lines.map((line, i) => (
          <div className="line-items-row" key={i}>
            <select required value={line.productId} onChange={(e) => updateLine(i, "productId", e.target.value)}>
              <option value="">Select product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>)}
            </select>
            <input type="number" min={1} required value={line.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} placeholder="Qty" />
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              {line.productId && productStock(line.productId) !== undefined
                ? `Available: ${productStock(line.productId)}`
                : ""}
            </div>
            <button type="button" className="btn secondary" onClick={() => removeLine(i)} disabled={lines.length === 1}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn secondary" onClick={addLine} style={{ marginTop: 8 }}>+ Add product line</button>

        <div style={{ marginTop: 20 }}>
          <button className="btn" type="submit" disabled={submitting}>{submitting ? "Saving..." : "Save as Draft"}</button>
        </div>
        <p style={{ color: "#6b7280", fontSize: 13, marginTop: 8 }}>
          Stock is not deducted until the challan is confirmed from the challans list. If stock is insufficient at confirm time, the system will reject it and tell you which product is short.
        </p>
      </form>
    </div>
  );
}
