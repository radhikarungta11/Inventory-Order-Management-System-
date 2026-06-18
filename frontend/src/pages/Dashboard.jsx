import { useEffect, useState } from "react";
import { getDashboard, getProducts, extractError } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";

function StatCard({ label, value, accent }) {
  return (
    <div className="stat-card" style={{ borderTopColor: accent }}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const notify = useToast();

  useEffect(() => {
    (async () => {
      try {
        const [statsRes, productsRes] = await Promise.all([getDashboard(), getProducts()]);
        setStats(statsRes.data);
        const threshold = statsRes.data.low_stock_threshold;
        setLowStock(productsRes.data.filter((p) => p.quantity <= threshold));
      } catch (err) {
        notify(extractError(err), "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [notify]);

  if (loading) return <p className="muted">Loading dashboard…</p>;
  if (!stats) return <p className="muted">No data available.</p>;

  return (
    <div>
      <h1>Dashboard</h1>
      <div className="stat-grid">
        <StatCard label="Total Products" value={stats.total_products} accent="#4f46e5" />
        <StatCard label="Total Customers" value={stats.total_customers} accent="#0891b2" />
        <StatCard label="Total Orders" value={stats.total_orders} accent="#16a34a" />
        <StatCard label="Low Stock Products" value={stats.low_stock_products} accent="#dc2626" />
      </div>

      <div className="card">
        <h2>Low Stock Alerts</h2>
        <p className="muted">
          Products at or below {stats.low_stock_threshold} units in stock.
        </p>
        {lowStock.length === 0 ? (
          <p className="muted">All products are well stocked. 🎉</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.sku}</td>
                    <td>
                      <span className="badge badge-danger">{p.quantity}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
