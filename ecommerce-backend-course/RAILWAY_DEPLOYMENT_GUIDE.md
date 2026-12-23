# Railway Deployment Guide

## Mục tiêu
Deploy backend NestJS lên Railway miễn phí (free tier).

---

## Bước 1: Setup Railway Project
1. Truy cập [railway.app](https://railway.app)
2. Đăng nhập với GitHub
3. Tạo "New Project" → "Deploy from GitHub"
4. Chọn repo `Ecommerce_SourceCode` (hoặc link GitHub của bạn)
5. Chọn trigger: "Deploy on GitHub push" (optional, để tự động deploy khi push)

---

## Bước 2: Thêm PostgreSQL Database

1. Trong project Railway → "Add" → "+ Add Service"
2. Chọn "Add from Marketplace" → tìm **PostgreSQL** → "Add"
3. Railway tự động tạo DB với credentials:
   - `DB_HOST`: (Railway sẽ cung cấp)
   - `DB_PORT`: 5432
   - `DB_USERNAME`: postgres
   - `DB_PASSWORD`: (auto-generate, copy lại)
   - `DB_NAME`: railway (hoặc tùy chọn)

**Lấy credentials:**
- Vào tab PostgreSQL → "Variables"
- Copy giá trị của: `DATABASE_URL` hoặc individual variables

---

## Bước 3: Deploy Backend Service

### 3.1 Thêm backend service
1. "Add" → "+ New Service" → "GitHub Repo"
2. Chọn branch để deploy (mặc định: `main`)
3. Chọn **"Dockerfile"** khi hỏi build method (Railway detect tự động)

### 3.2 Liên kết PostgreSQL
1. Vào tab backend service
2. "Variables" → "Reference" PostgreSQL variables
3. Thêm các env variables sau:

---

## Bước 4: Environment Variables cần set

**Copy-paste vào Railway Variables (Backend Service):**

```
# Database (auto-linked từ PostgreSQL)
DB_HOST=${PGHOST}
DB_PORT=${PGPORT}
DB_USERNAME=${PGUSER}
DB_PASSWORD=${PGPASSWORD}
DB_NAME=${PGDATABASE}
DB_SYNCHRONIZE=false

# Server
NODE_ENV=production
PORT=8080

# Throttle
THROTTLE_TTL_MS=1000
THROTTLE_LIMIT=60

# Auth & URLs
BETTER_AUTH_SECRET=18baced92fc0f44fd482d5aab122e9c5e07b660e9157b557246fc099d52a60f9
BETTER_AUTH_SAMESITE_NONE=true

# IMPORTANT: Thay đổi URLs theo domain thực tế của bạn
BETTER_AUTH_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
CLIENT_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
LANDING_PAGE_URL=https://yourdomain.com
ADMIN_PANEL_URL=https://yourdomain.com

# Email (giữ nguyên hoặc dùng email khác)
SMTP_USER=duckhuy207@gmail.com
SMTP_PASS=xupmjcmcmnquntez
SMTP_FROM=duckhuy207@gmail.com
ALLOW_PERSONAL_EMAIL_PROVIDER=true

# Redis (optional, để trống nếu không dùng)
REDIS_URL=
REDIS_HOST=
REDIS_PORT=
REDIS_PASSWORD=

# Elasticsearch (optional, để trống nếu không dùng)
ELASTICSEARCH_NODE=
ELASTICSEARCH_USERNAME=
ELASTICSEARCH_PASSWORD=

# Supabase (giữ nguyên)
SUPABASE_URL=https://jikdxgieicgthxfgvsft.supabase.co
SUPABASE_ANON_KEY=sb_publishable_Ncbvwky2uJKli52OvlxwTQ_U4UmEHtp
SUPABASE_SERVICE_ROLE_KEY=sb_secret_3fZILKofUtI2L2SCRJRUTg_10FpG6bh
SUPABASE_BUCKET_NAME=product-images
SUPABASE_STORAGE_PUBLIC_URL=https://jikdxgieicgthxfgvsft.supabase.co/storage/v1/object/public/product-images
SUPABASE_DEFAULT_IMAGE_PATH=default.png

# Payment (PayOS - giữ nguyên)
PAYOS_CLIENT_ID=36d2203c-a26e-48cb-8088-57a2d0f36135
PAYOS_API_KEY=eb36fd3d-a37c-4acc-a7b9-3f70754a7aee
PAYOS_CHECKSUM_KEY=2e79dc30fda0dfbd486fd80b50663be84cc8e5d5c96c5018a2c8f9a4187e19f8
PAYOS_RETURN_URL=https://yourdomain.com/product/order-status
PAYOS_CANCEL_URL=https://yourdomain.com/product/payment
```

---

## Bước 5: Chạy Database Migration

Sau khi backend deploy thành công:

1. **Option A (nhanh)**: Dùng Railway CLI
   ```bash
   # Cài Railway CLI
   npm i -g @railway/cli
   
   # Login
   railway login
   
   # Chọn project
   railway link
   
   # Chạy migration
   railway run npm run migration:run
   ```

2. **Option B (nếu không có CLI)**: Chạy trong Railway dashboard
   - Backend service → "Deployments" → chọn latest
   - Tìm logs để xem khi DB connected

---

## Bước 6: Cấu hình Domain

Sau khi backend chạy, Railway sẽ cấp URL: `xxx.railway.app`

**Setup Domain:**
1. Vào domain registrar (Godaddy, Namecheap, etc.)
2. Thêm CNAME record:
   ```
   api.yourdomain.com  CNAME  xxx.railway.app
   ```
3. Hoặc dùng Railway custom domain:
   - Backend service → "Settings" → "Custom Domains"
   - Thêm: `api.yourdomain.com`
   - Follow Railway hướng dẫn DNS setup

---

## Bước 7: Connect Frontend (Vercel)

Frontend (Vercel) đã deploy, cập nhật env variables:

**Vercel Dashboard → Settings → Environment Variables:**
```
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com
```

Hoặc nếu còn test:
```
NEXT_PUBLIC_API_BASE_URL=https://xxx.railway.app
```

---

## Troubleshooting

### ❌ Build fail
- Kiểm tra logs: Backend service → Deployments → xem error
- Thường do: missing env variables, dependency issue
- Fix: Thêm biến vào Railway Variables

### ❌ Database connection refused
- Kiểm m: `DB_HOST`, `DB_PASSWORD` đúng không?
- Railway PostgreSQL tab → check credentials
- Thực hiện migration: `railway run npm run migration:run`

### ❌ CORS error
- Cập nhật `BETTER_AUTH_TRUSTED_ORIGINS` với domain thực tế
- Frontend cần cấu hình API URL đúng

### ❌ 500 error trên API
- Kiểm tra logs: Backend service → Deployments → "View logs"
- Thường do: config sai, dependency missing, DB schema chưa tạo

---

## Tiếp theo

1. ✅ Deploy backend lên Railway
2. ✅ Setup database + migration
3. ✅ Cấu hình domain API
4. ✅ Update frontend env variables
5. ✅ Test API endpoints từ frontend
6. 🎉 Done!

---

## Free tier Railway limits
- **Compute**: $5/month credits (đủ cho dự án nhỏ)
- **Database**: PostgreSQL miễn phí, storage 10GB
- **Network**: Unlimited egress
- Khi vượt credits, có thể thêm payment card hoặc downgrade services

**Chi phí dự kiến**: $0-5/month (nếu không vượt free tier)

---

## Support
- Railway docs: https://docs.railway.app
- Telegram/Discord: Hỏi nếu có vấn đề
