# Inventory & Order Management System

A full-stack application for managing products, customers, orders, and inventory tracking.

- **Backend:** Python · FastAPI · SQLAlchemy
- **Frontend:** React (Vite) · React Router · Axios
- **Database:** PostgreSQL
- **Infrastructure:** Docker · Docker Compose

---

## Features

- **Products** – create, list, view, update, delete. SKUs are unique and stock can never go negative.
- **Customers** – create, list, view, delete. Emails are unique.
- **Orders** – create multi-product orders, view, view details, cancel.
  - Stock is validated before an order is placed and **insufficient stock is rejected**.
  - Stock is **automatically reduced** when an order is created and **restored** when cancelled.
  - The **total amount is calculated by the backend**, not trusted from the client.
- **Dashboard** – totals for products, customers, orders, and a low-stock list.
- Responsive UI, form validation, and clear success/error notifications.

---

## Project structure

```
.
├── backend/                # FastAPI application
│   ├── app/
│   │   ├── main.py         # App entry point + CORS + router registration
│   │   ├── config.py       # Env-based settings
│   │   ├── database.py     # SQLAlchemy engine/session
│   │   ├── models.py       # ORM models + constraints
│   │   ├── schemas.py      # Pydantic request/response models
│   │   └── routers/        # products, customers, orders, dashboard
│   ├── Dockerfile
│   ├── .dockerignore
│   └── requirements.txt
├── frontend/               # React (Vite) application
│   ├── src/
│   │   ├── api/client.js   # Axios API wrapper
│   │   ├── components/     # Layout, Modal, Toast
│   │   └── pages/          # Dashboard, Products, Customers, Orders
│   ├── Dockerfile          # Multi-stage build, served by nginx
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Running locally with Docker Compose (recommended)

1. Make sure Docker Desktop is running.
2. Copy the environment template and adjust if you like:

   ```bash
   cp .env.example .env
   ```

3. Build and start all three services:

   ```bash
   docker compose up --build
   ```

4. Open the app:

   - Frontend: <http://localhost:5173>
   - Backend API + docs: <http://localhost:8000/docs>

To stop and remove containers (data is preserved in the named volume):

```bash
docker compose down
```

To also wipe the database volume:

```bash
docker compose down -v
```

---

## Running without Docker (manual dev)

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory
uvicorn app.main:app --reload
```

**Frontend**

```bash
cd frontend
npm install
echo "VITE_API_URL=http://localhost:8000" > .env
npm run dev
```

---

## API reference

| Method | Endpoint           | Description                       |
| ------ | ------------------ | --------------------------------- |
| POST   | `/products`        | Create a product                  |
| GET    | `/products`        | List products                     |
| GET    | `/products/{id}`   | Get a product                     |
| PUT    | `/products/{id}`   | Update a product                  |
| DELETE | `/products/{id}`   | Delete a product                  |
| POST   | `/customers`       | Create a customer                 |
| GET    | `/customers`       | List customers                    |
| GET    | `/customers/{id}`  | Get a customer                    |
| DELETE | `/customers/{id}`  | Delete a customer                 |
| POST   | `/orders`          | Create an order (reduces stock)   |
| GET    | `/orders`          | List orders                       |
| GET    | `/orders/{id}`     | Get order details                 |
| DELETE | `/orders/{id}`     | Cancel an order (restores stock)  |
| GET    | `/dashboard`       | Summary statistics                |

Interactive docs are available at `/docs` (Swagger) and `/redoc`.

### Example: create an order

```json
POST /orders
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 3, "quantity": 1 }
  ]
}
```

If any product has insufficient stock the API responds with `400` and a clear message, and **no** stock is changed.

---

## Business rules enforced

| Rule                                        | Where |
| ------------------------------------------- | ----- |
| Unique product SKU                          | DB unique index + API check (`409`) |
| Unique customer email                       | DB unique index + API check (`409`) |
| Product quantity cannot be negative         | Pydantic validation + DB `CHECK` constraint |
| Orders rejected on insufficient stock       | `POST /orders` (`400`) |
| Order placement reduces stock automatically | `POST /orders` |
| Total amount calculated by backend          | `POST /orders` |
| Proper status codes + validation everywhere | All routers |

---

## Deployment guide

The backend and database go on **Render** (free tier), and the frontend goes on **Vercel** (free tier). Railway / Fly.io and Netlify work the same way.

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Inventory & Order Management System"
git branch -M main
git remote add origin https://github.com/<you>/inventory-oms.git
git push -u origin main
```

### 2. Deploy the database + backend on Render

1. Go to <https://render.com> → **New** → **PostgreSQL**. Create a free database and copy its **Internal Database URL**.
2. **New** → **Web Service** → connect your GitHub repo.
   - **Root Directory:** `backend`
   - **Runtime:** Docker (Render auto-detects the `backend/Dockerfile`).
   - **Environment variables:**
     - `DATABASE_URL` = the Render Postgres URL (use the *external* URL if the DB is in a different region; internal is preferred when both are on Render).
     - `CORS_ORIGINS` = your future frontend URL, e.g. `https://inventory-oms.vercel.app` (you can set `*` temporarily, then tighten it).
     - `LOW_STOCK_THRESHOLD` = `10`
3. Deploy. Your API will be live at `https://<your-backend>.onrender.com`. Verify `https://<your-backend>.onrender.com/docs`.

> Note: Render's free Postgres URL sometimes uses the `postgres://` scheme. SQLAlchemy needs `postgresql://`. If you hit a dialect error, change the scheme to `postgresql://` in the env var.

### 3. Deploy the frontend on Vercel

1. Go to <https://vercel.com> → **Add New** → **Project** → import the repo.
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
   - **Environment variable:** `VITE_API_URL` = `https://<your-backend>.onrender.com`
2. Deploy. You get a public URL like `https://inventory-oms.vercel.app`.
3. Go back to Render and set `CORS_ORIGINS` to that exact Vercel URL, then redeploy the backend.

### 4. Publish the backend image to Docker Hub

```bash
# from the repo root
docker build -t <dockerhub-username>/inventory-backend:latest ./backend
docker login
docker push <dockerhub-username>/inventory-backend:latest
```

Your image link will be: `https://hub.docker.com/r/<dockerhub-username>/inventory-backend`

---

## Deliverables checklist

- [ ] GitHub repository link
- [ ] Docker Hub image link for the backend
- [ ] Live frontend URL (Vercel/Netlify)
- [ ] Live backend API URL (Render/Railway/Fly.io)
