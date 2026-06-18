import { useEffect, useState } from "react";
import {
  getOrders,
  getOrder,
  createOrder,
  deleteOrder,
  getCustomers,
  getProducts,
  extractError,
} from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import Modal from "../components/Modal.jsx";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ product_id: "", quantity: 1 }]);
  const [formError, setFormError] = useState("");

  const load = async () => {
    try {
      const res = await getOrders();
      setOrders(res.data);
    } catch (err) {
      notify(extractError(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = async () => {
    setCustomerId("");
    setLines([{ product_id: "", quantity: 1 }]);
    setFormError("");
    setShowCreate(true);
    try {
      const [cRes, pRes] = await Promise.all([getCustomers(), getProducts()]);
      setCustomers(cRes.data);
      setProducts(pRes.data);
    } catch (err) {
      notify(extractError(err), "error");
    }
  };

  const productById = (id) => products.find((p) => p.id === Number(id));

  const estimatedTotal = lines.reduce((sum, l) => {
    const p = productById(l.product_id);
    return p ? sum + Number(p.price) * Number(l.quantity || 0) : sum;
  }, 0);

  const updateLine = (idx, field, value) => {
    setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  };

  const addLine = () => setLines((ls) => [...ls, { product_id: "", quantity: 1 }]);
  const removeLine = (idx) => setLines((ls) => ls.filter((_, i) => i !== idx));

  const submit = async (ev) => {
    ev.preventDefault();
    setFormError("");
    if (!customerId) {
      setFormError("Please select a customer.");
      return;
    }
    const items = lines
      .filter((l) => l.product_id)
      .map((l) => ({ product_id: Number(l.product_id), quantity: Number(l.quantity) }));
    if (items.length === 0) {
      setFormError("Add at least one product.");
      return;
    }
    if (items.some((i) => !i.quantity || i.quantity < 1)) {
      setFormError("Each line must have a quantity of at least 1.");
      return;
    }
    setSaving(true);
    try {
      await createOrder({ customer_id: Number(customerId), items });
      notify("Order created and stock updated.");
      setShowCreate(false);
      load();
    } catch (err) {
      notify(extractError(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id) => {
    try {
      const res = await getOrder(id);
      setDetail(res.data);
    } catch (err) {
      notify(extractError(err), "error");
    }
  };

  const remove = async (o) => {
    if (!window.confirm(`Cancel order #${o.id}? Stock will be restored.`)) return;
    try {
      await deleteOrder(o.id);
      notify("Order cancelled.");
      load();
    } catch (err) {
      notify(extractError(err), "error");
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          + Create Order
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p className="muted">Loading…</p>
        ) : orders.length === 0 ? (
          <p className="muted">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{o.customer?.full_name}</td>
                    <td>{o.items.length}</td>
                    <td>${Number(o.total_amount).toFixed(2)}</td>
                    <td className="actions-col">
                      <button className="btn btn-sm" onClick={() => openDetail(o.id)}>
                        View
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(o)}>
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <Modal title="Create Order" onClose={() => setShowCreate(false)}>
          <form onSubmit={submit} className="form">
            <label>
              Customer
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Select a customer…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.email})
                  </option>
                ))}
              </select>
            </label>

            <div className="lines">
              <div className="lines-label">Products</div>
              {lines.map((l, idx) => {
                const p = productById(l.product_id);
                return (
                  <div className="line-row" key={idx}>
                    <select
                      value={l.product_id}
                      onChange={(e) => updateLine(idx, "product_id", e.target.value)}
                    >
                      <option value="">Select product…</option>
                      {products.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name} — ${Number(prod.price).toFixed(2)} ({prod.quantity} in stock)
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={l.quantity}
                      onChange={(e) => updateLine(idx, "quantity", e.target.value)}
                    />
                    <span className="line-total">
                      {p ? `$${(Number(p.price) * Number(l.quantity || 0)).toFixed(2)}` : "—"}
                    </span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeLine(idx)}
                        aria-label="Remove line"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
              <button type="button" className="btn btn-sm" onClick={addLine}>
                + Add product
              </button>
            </div>

            <div className="order-total">
              Estimated Total: <strong>${estimatedTotal.toFixed(2)}</strong>
            </div>

            {formError && <div className="field-error">{formError}</div>}

            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Placing…" : "Place Order"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {detail && (
        <Modal title={`Order #${detail.id}`} onClose={() => setDetail(null)}>
          <div className="detail">
            <p>
              <strong>Customer:</strong> {detail.customer?.full_name} ({detail.customer?.email})
            </p>
            <p>
              <strong>Placed:</strong> {new Date(detail.created_at).toLocaleString()}
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.product?.name}</td>
                      <td>${Number(it.unit_price).toFixed(2)}</td>
                      <td>{it.quantity}</td>
                      <td>${(Number(it.unit_price) * it.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="order-total">
              Total: <strong>${Number(detail.total_amount).toFixed(2)}</strong>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
