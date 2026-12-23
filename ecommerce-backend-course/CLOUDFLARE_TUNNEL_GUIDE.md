# Cloudflare Tunnel Setup - Demo Quick Guide

## Mục tiêu
Expose backend NestJS local lên internet miễn phí dùng Cloudflare Tunnel (chỉ cần demo tạm thời).

---

## Bước 1: Cài Cloudflared CLI

**Windows (PowerShell):**
```powershell
# Dùng Scoop
scoop install cloudflare-warp

# Hoặc tải trực tiếp từ
# https://github.com/cloudflare/cloudflared/releases
# Tải: cloudflared-windows-amd64.exe
```

**Hoặc dùng NPM (nếu có Node.js):**
```bash
npm install -g @cloudflare/wrangler
```

**Verify cài thành công:**
```bash
cloudflared --version
```

---

## Bước 2: Login vào Cloudflare

```bash
cloudflared login
```

- Trình duyệt sẽ mở ra Cloudflare website
- Chọn domain của bạn (yourdomain.com)
- Authorize → Xong!

---

## Bước 3: Chạy Backend Local

**Terminal 1 (Backend):**
```bash
cd ecommerce-backend-course

# Dev mode (nhanh hơn)
npm run start:dev

# Hoặc production mode
npm run start:prod
```

Backend sẽ chạy ở: `http://localhost:8080`

---

## Bước 4: Setup Cloudflare Tunnel

**Terminal 2 (Tunnel):**
```bash
# Tạo tunnel (lần đầu)
cloudflared tunnel create ecommerce-backend

# Kết quả sẽ in ra:
# Tunnel ID: xxx-xxx-xxx
# Account tag: xxx
```

---

## Bước 5: Tạo Config File

Tạo file `~/.cloudflared/config.yml` (hoặc `C:\Users\YourUsername\.cloudflared\config.yml` trên Windows):

```yaml
tunnel: ecommerce-backend
credentials-file: C:\Users\YourUsername\.cloudflared\ecommerce-backend.json

ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:8080
  - service: http_status:404
```

**Thay `yourdomain.com` với domain thực tế của bạn**

---

## Bước 6: Thêm DNS Record trên Cloudflare

1. Truy cập Cloudflare Dashboard → Domain của bạn
2. "DNS" → "Records"
3. Thêm CNAME record:
   ```
   Name: api
   Type: CNAME
   Content: ecommerce-backend.cfargotunnel.com
   TTL: Auto
   Proxy status: Proxied (màu cam)
   ```

---

## Bước 7: Chạy Tunnel

**Terminal 2 (tiếp tục):**
```bash
cloudflared tunnel run ecommerce-backend
```

Output sẽ hiển thị:
```
2024-XX-XX INFO +--xxx--+
                 |   Your quick Tunnel has been created! Visit it:   |
                 | https://api.yourdomain.com |
                 +--xxx--+
```

🎉 **Backend giờ có thể truy cập từ internet!**

---

## Bước 8: Update Frontend (Vercel)

Vercel Dashboard → Settings → Environment Variables:

```
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com
```

Deploy lại hoặc nó tự update.

---

## Bước 9: Test API

```bash
# Terminal 3 (test)
curl https://api.yourdomain.com/health

# Hoặc dùng Postman/Insomnia
# GET https://api.yourdomain.com/health
```

---

## 🚀 To run after restart

Lần sau chỉ cần chạy 2 terminal:

**Terminal 1:**
```bash
npm run start:dev
```

**Terminal 2:**
```bash
cloudflared tunnel run ecommerce-backend
```

Bạn không cần login lại, Cloudflare tự nhớ config.

---

## ⚠️ Lưu ý

- **Backend phải chạy liên tục** khi demo (2 terminal bật)
- **Domain phải chạy trên Cloudflare nameservers** (không dùng được nếu dùng DNS khác)
- **Miễn phí 100%** nhưng chỉ dùng demo tạm thời
- Khi tắt app → tunnel mất, website down (bình thường cho demo)

---

## Troubleshooting

### ❌ "Error: Failed to authenticate"
```bash
# Logout + login lại
cloudflared tunnel login
```

### ❌ "CNAME record not found"
- Kiểm tra Cloudflare DNS settings
- Có thể cần chờ vài phút để DNS propagate

### ❌ "Connection refused" khi truy cập API
- Kiểm tra backend đang chạy: `npm run start:dev`
- Port `8080` có đúng không trong `config.yml`

### ❌ "Cannot GET /api/..."
- Backend chạy thành công chưa?
- API route có được định nghĩa không?

---

## Dọn dẹp sau demo

```bash
# Stop tunnel
Ctrl + C

# (Optional) Xóa tunnel
cloudflared tunnel delete ecommerce-backend

# (Optional) Xóa DNS record trên Cloudflare
```

---

## Tóm tắt setup time
- ⏱️ **5-10 phút** setup lần đầu
- ⏱️ **30 seconds** để start mỗi lần sau

**Let's go! 🚀**
