-- =============================================
-- SEED DATA - Ecommerce Database
-- =============================================

-- 1. CATEGORIES (Danh mục)
INSERT INTO categories (name, slug, description, is_active, display_order) VALUES
('Laptop', 'laptop', 'Máy tính xách tay các loại', true, 1),
('Điện thoại', 'dien-thoai', 'Điện thoại thông minh', true, 2),
('Tai nghe', 'tai-nghe', 'Tai nghe các loại', true, 3),
('Màn hình', 'man-hinh', 'Màn hình máy tính', true, 4),
('Bàn phím', 'ban-phim', 'Bàn phím cơ và membrane', true, 5),
('Chuột', 'chuot', 'Chuột gaming và văn phòng', true, 6),
('Phụ kiện', 'phu-kien', 'Phụ kiện điện tử đa dạng', true, 7)
ON CONFLICT (slug) DO NOTHING;

-- 2. PRODUCTS (Sản phẩm) - 20 sản phẩm mẫu
INSERT INTO products (category_id, name, slug, short_description, description, price, compare_at_price, stock_quantity, sku, is_active, is_featured, has_variants, weight) VALUES

-- LAPTOP (category_id = 1)
(1, 'MacBook Air M3 13 inch', 'macbook-air-m3-13', 
 'Siêu mỏng nhẹ, hiệu năng mạnh mẽ với chip M3',
 'MacBook Air M3 với chip Apple M3 mang lại hiệu suất vượt trội. Màn hình Liquid Retina 13.6 inch, pin 18 giờ, trọng lượng chỉ 1.24kg. Bộ nhớ RAM 8GB, SSD 256GB.',
 28990000, 32990000, 50, 'MBA-M3-13-001', true, true, false, 1.24),

(1, 'Dell XPS 15 9530', 'dell-xps-15-9530',
 'Laptop cao cấp màn hình OLED 15.6 inch',
 'Dell XPS 15 trang bị Intel Core i7 13th Gen, RAM 16GB DDR5, SSD 512GB, màn hình OLED 3.5K cảm ứng. Card đồ họa NVIDIA RTX 4060.',
 42990000, 47990000, 30, 'DELL-XPS15-001', true, true, false, 1.86),

(1, 'ASUS ROG Zephyrus G14', 'asus-rog-zephyrus-g14',
 'Laptop gaming mỏng nhẹ, AMD Ryzen 9',
 'ROG Zephyrus G14 với AMD Ryzen 9 7940HS, RTX 4060, RAM 16GB, SSD 1TB. Màn hình QHD 165Hz. Thiết kế nhỏ gọn 14 inch.',
 35990000, 39990000, 25, 'ASUS-ROG-G14-001', true, true, false, 1.65),

(1, 'Lenovo ThinkPad X1 Carbon', 'lenovo-thinkpad-x1-carbon',
 'Laptop doanh nhân siêu bền, nhẹ nhất phân khúc',
 'ThinkPad X1 Carbon Gen 11 với Intel Core i7-1365U, RAM 16GB LPDDR5, SSD 512GB. Trọng lượng chỉ 1.12kg. Chứng nhận MIL-SPEC.',
 38990000, 43990000, 20, 'LNVO-X1C-G11-001', true, false, false, 1.12),

(1, 'HP Pavilion 15', 'hp-pavilion-15',
 'Laptop phổ thông giá tốt cho sinh viên',
 'HP Pavilion 15 Intel Core i5-1235U, RAM 8GB, SSD 256GB, màn hình FHD IPS 15.6 inch. Phù hợp học tập và làm việc văn phòng.',
 14990000, 17990000, 100, 'HP-PAV15-001', true, false, false, 1.75),

-- ĐIỆN THOẠI (category_id = 2)
(2, 'iPhone 15 Pro Max', 'iphone-15-pro-max',
 'Flagship Apple với chip A17 Pro titanium',
 'iPhone 15 Pro Max với chip A17 Pro, camera 48MP, màn hình Super Retina XDR 6.7 inch, titanium frame. USB-C, Action Button.',
 34990000, 37990000, 80, 'IPHONE15PM-001', true, true, true, 0.221),

(2, 'Samsung Galaxy S24 Ultra', 'samsung-galaxy-s24-ultra',
 'Android flagship với S Pen và AI tích hợp',
 'Galaxy S24 Ultra Snapdragon 8 Gen 3, camera 200MP, màn hình Dynamic AMOLED 6.8 inch, bút S Pen. Galaxy AI cho năng suất vượt trội.',
 33990000, 36990000, 60, 'SAM-S24U-001', true, true, true, 0.232),

(2, 'OPPO Find X7 Pro', 'oppo-find-x7-pro',
 'Camera Hasselblad chuyên nghiệp, sạc siêu nhanh',
 'Find X7 Pro với Dimensity 9300, camera Hasselblad 50MP, sạc 100W siêu nhanh, màn hình AMOLED 6.82 inch 120Hz.',
 22990000, 26990000, 40, 'OPPO-FX7P-001', true, false, true, 0.221),

(2, 'Xiaomi 14', 'xiaomi-14',
 'Snapdragon 8 Gen 3, camera Leica compact',
 'Xiaomi 14 với Snapdragon 8 Gen 3, camera Leica Summilux 50mm, màn hình AMOLED 6.36 inch 120Hz, sạc 90W HyperCharge.',
 18990000, 21990000, 55, 'XIAO-14-001', true, false, true, 0.193),

-- TAI NGHE (category_id = 3)
(3, 'Sony WH-1000XM5', 'sony-wh-1000xm5',
 'Chống ồn hàng đầu thế giới, pin 30 giờ',
 'WH-1000XM5 với công nghệ chống ồn HD Noise Cancelling Processor QN1, pin 30 giờ, kết nối Multipoint. Âm thanh Hi-Res Audio.',
 8490000, 9990000, 70, 'SONY-WH1000XM5-001', true, true, false, 0.25),

(3, 'Apple AirPods Pro 2', 'apple-airpods-pro-2',
 'True Wireless với ANC và Transparency mode',
 'AirPods Pro 2 với chip H2, chống ồn ANC thế hệ 2, Transparency mode nâng cao, loa Adaptive Audio. Hỗ trợ Lossless Audio.',
 6490000, 7490000, 90, 'APPLE-APP2-001', true, true, false, 0.061),

(3, 'Jabra Evolve2 85', 'jabra-evolve2-85',
 'Tai nghe chuyên nghiệp cho cuộc gọi doanh nghiệp',
 'Evolve2 85 với 6 mic beamforming, chống ồn 40dB, pin 37 giờ. Chứng nhận Microsoft Teams, Zoom. Kết nối đa điểm.',
 9990000, 11990000, 35, 'JABRA-E285-001', true, false, false, 0.34),

-- MÀN HÌNH (category_id = 4)
(4, 'LG UltraGear 27GP950-B', 'lg-ultragear-27gp950',
 '4K IPS Nano, 160Hz, G-Sync Compatible',
 'Màn hình gaming 27 inch 4K Nano IPS, 160Hz, thời gian phản hồi 1ms, HDR600. HDMI 2.1, DisplayPort 1.4. G-Sync Compatible.',
 16990000, 19990000, 25, 'LG-27GP950-001', true, true, false, 6.1),

(4, 'Samsung Odyssey G9 49"', 'samsung-odyssey-g9-49',
 'Màn hình cong siêu rộng 49 inch OLED',
 'Odyssey OLED G9 49 inch Dual QHD 5120x1440, 240Hz, 0.03ms. Cong 1800R immersive. DisplayHDR True Black 400.',
 42990000, 49990000, 10, 'SAM-ODY-G9-001', true, true, false, 12.8),

-- BÀN PHÍM (category_id = 5)
(5, 'Keychron Q3 Pro', 'keychron-q3-pro',
 'Bàn phím cơ không dây 80%, gasket mount',
 'Q3 Pro TKL với switch Keychron K Pro Red/Brown/Blue, gasket mount, nhôm nguyên khối. Bluetooth 5.1 + USB-C, pin 4000mAh.',
 3290000, 3990000, 60, 'KEYCH-Q3P-001', true, true, true, 1.1),

(5, 'Logitech MX Keys S', 'logitech-mx-keys-s',
 'Bàn phím không dây cao cấp cho năng suất',
 'MX Keys S với phím thấp profile, đèn nền thông minh SmartBacklit, kết nối Bolt USB hoặc Bluetooth. Pin 10 ngày có đèn nền.',
 2990000, 3490000, 80, 'LOGI-MXKS-001', true, false, false, 0.81),

-- CHUỘT (category_id = 6)
(6, 'Logitech MX Master 3S', 'logitech-mx-master-3s',
 'Chuột văn phòng không dây tốt nhất 2024',
 'MX Master 3S với cảm biến 8000 DPI, scroll MagSpeed, kết nối Bolt + Bluetooth. Pin 70 ngày. Silent clicks.',
 2690000, 2990000, 100, 'LOGI-MXM3S-001', true, true, false, 0.141),

(6, 'Razer DeathAdder V3 HyperSpeed', 'razer-deathadder-v3-hyperspeed',
 'Chuột gaming không dây nhẹ nhất Razer',
 'DeathAdder V3 HyperSpeed với Focus X 26K DPI sensor, trọng lượng 64g siêu nhẹ, pin 300 giờ. HyperSpeed wireless.',
 2190000, 2690000, 75, 'RAZER-DAV3H-001', true, false, false, 0.064),

-- PHỤ KIỆN (category_id = 7)
(7, 'Anker 735 Charger 65W', 'anker-735-charger-65w',
 'Củ sạc GaN 65W 3 cổng nhỏ gọn',
 'Anker 735 GaN Prime 65W với 2x USB-C + 1x USB-A. Sạc MacBook, iPad, iPhone cùng lúc.',
 890000, 1190000, 150, 'ANKER-735-65W-001', true, true, false, 0.086),

(7, 'Ugreen Nexode 100W Hub', 'ugreen-nexode-100w-hub',
 'Hub USB-C đa năng 100W pass-through',
 'Nexode 100W với 4K HDMI, 3x USB-A, 2x USB-C, SD/TF card reader. 100W PD pass-through.',
 1290000, 1690000, 120, 'UGREEN-NEX100-001', true, false, false, 0.15),

-- SẢN PHẨM MỚI BỔ SUNG ĐỂ TEST
-- LAPTOP MỚI
(1, 'MacBook Pro 16 M3 Max', 'macbook-pro-16-m3-max',
 'Hiệu năng đỉnh cao đồ họa chuyên nghiệp và dựng phim 8K',
 'MacBook Pro 16 inch Apple M3 Max 16-core CPU, 40-core GPU, RAM 48GB Unified, SSD 1TB. Màn hình Liquid Retina XDR 120Hz ProMotion đỉnh cao.',
 99990000, 105990000, 15, 'MBP-16-M3MAX-001', true, true, false, 2.16),

(1, 'ASUS Zenbook 14 OLED', 'asus-zenbook-14-oled',
 'Laptop văn phòng mỏng nhẹ cao cấp màn hình Lumina OLED',
 'Zenbook 14 OLED UX3405 trang bị Intel Core Ultra 7 155H tích hợp NPU AI, RAM 16GB LPDDR5X, SSD 1TB, màn hình 3K OLED 120Hz, trọng lượng 1.2kg.',
 29990000, 32990000, 40, 'ASUS-ZEN14-001', true, false, false, 1.2),

-- ĐIỆN THOẠI MỚI
(2, 'Google Pixel 8 Pro', 'google-pixel-8-pro',
 'Đỉnh cao nhiếp ảnh điện toán AI với chip Google Tensor G3',
 'Pixel 8 Pro trang bị màn hình Super Actua OLED 6.7 inch 120Hz, camera zoom quang 5x, tính năng chỉnh ảnh AI Magic Editor, Best Take.',
 21490000, 24990000, 35, 'PIXEL-8PRO-001', true, true, false, 0.213),

(2, 'iPhone 15 Plus 128GB', 'iphone-15-plus-128gb',
 'Màn hình lớn 6.7 inch, thời lượng pin trâu nhất dòng iPhone 15',
 'iPhone 15 Plus với Dynamic Island, camera 48MP sắc nét, chip A16 Bionic, cổng sạc USB-C và thời lượng xem video liên tục lên đến 26 giờ.',
 22490000, 25990000, 50, 'IP15PLUS-128-001', true, false, false, 0.201),

-- TAI NGHE MỚI
(3, 'Sony WF-1000XM5', 'sony-wf-1000xm5',
 'Tai nghe True Wireless chống ồn đỉnh cao nhỏ gọn nhất',
 'WF-1000XM5 tích hợp 2 chip xử lý chống ồn V2 và QN2e, driver Dynamic X 8.4mm, hỗ trợ LDAC Hi-Res Audio, micro thu âm đàm thoại AI chống gió.',
 5990000, 6990000, 80, 'SONY-WF1000XM5-001', true, true, false, 0.059),

(3, 'Marshall Major IV', 'marshall-major-iv',
 'Tai nghe chụp tai phong cách rock cổ điển, pin trâu 80 giờ',
 'Major IV mang chất âm Marshall bùng nổ, thời lượng pin lên đến 80 giờ chơi nhạc liên tục, sạc nhanh không dây, thiết kế gập gọn tiện lợi.',
 3690000, 4290000, 65, 'MARSHALL-M4-001', true, false, false, 0.165),

-- BÀN PHÍM & CHUỘT MỚI
(5, 'Keychron V1 Max', 'keychron-v1-max',
 'Bàn phím cơ Custom không dây 75% núm xoay đa năng',
 'Keychron V1 Max hỗ trợ 3 chế độ kết nối (2.4GHz / Bluetooth 5.1 / Type-C), gasket mount êm ái, switch Gateron Jupiter, tương thích Mac & Windows.',
 2390000, 2790000, 45, 'KEYCH-V1M-001', true, true, false, 0.95),

(6, 'Razer Viper V3 Pro', 'razer-viper-v3-pro',
 'Chuột gaming Esports siêu nhẹ 54g cảm biến Focus Pro 35K Gen-2',
 'Viper V3 Pro polling rate thực 8000Hz không dây, switch quang học Gen-3 không double click, thời lượng pin 95 giờ liên tục cho game thủ chuyên nghiệp.',
 3990000, 4490000, 30, 'RAZER-V3PRO-001', true, true, false, 0.054)

ON CONFLICT (slug) DO NOTHING;

-- 3. VARIANTS cho iPhone 15 Pro Max
INSERT INTO product_variants (product_id, sku, price, compare_at_price, stock_quantity, is_active)
SELECT p.id, v.sku, v.price, v.compare_at_price, v.stock, true
FROM products p
CROSS JOIN (VALUES
    ('IPHONE15PM-256-NT', 34990000::numeric, 37990000::numeric, 20),
    ('IPHONE15PM-512-NT', 39990000::numeric, 43990000::numeric, 15),
    ('IPHONE15PM-1T-NT',  47990000::numeric, 52990000::numeric, 10),
    ('IPHONE15PM-256-TI', 34990000::numeric, 37990000::numeric, 15),
    ('IPHONE15PM-512-TI', 39990000::numeric, 43990000::numeric, 10)
) AS v(sku, price, compare_at_price, stock)
WHERE p.slug = 'iphone-15-pro-max'
ON CONFLICT (sku) DO NOTHING;

-- 4. VARIANTS cho Samsung S24 Ultra
INSERT INTO product_variants (product_id, sku, price, compare_at_price, stock_quantity, is_active)
SELECT p.id, v.sku, v.price, v.compare_at_price, v.stock, true
FROM products p
CROSS JOIN (VALUES
    ('SAM-S24U-256-BLK', 33990000::numeric, 36990000::numeric, 20),
    ('SAM-S24U-512-BLK', 38990000::numeric, 41990000::numeric, 15),
    ('SAM-S24U-256-TIT', 33990000::numeric, 36990000::numeric, 10),
    ('SAM-S24U-1T-TIT',  44990000::numeric, 48990000::numeric,  5)
) AS v(sku, price, compare_at_price, stock)
WHERE p.slug = 'samsung-galaxy-s24-ultra'
ON CONFLICT (sku) DO NOTHING;

-- 5. VARIANTS cho Keychron Q3 Pro
INSERT INTO product_variants (product_id, sku, price, compare_at_price, stock_quantity, is_active)
SELECT p.id, v.sku, v.price, v.compare_at_price, v.stock, true
FROM products p
CROSS JOIN (VALUES
    ('KEYCH-Q3P-RED',   3290000::numeric, 3990000::numeric, 20),
    ('KEYCH-Q3P-BROWN', 3290000::numeric, 3990000::numeric, 20),
    ('KEYCH-Q3P-BLUE',  3290000::numeric, 3990000::numeric, 10)
) AS v(sku, price, compare_at_price, stock)
WHERE p.slug = 'keychron-q3-pro'
ON CONFLICT (sku) DO NOTHING;

-- 6. ADMIN USER (password: Admin@123456)
INSERT INTO "user" (id, name, email, "emailVerified", role, "createdAt", "updatedAt")
VALUES ('admin-001', 'Admin', 'admin@ecommerce.local', true, 'admin', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
VALUES (
    'admin-account-001',
    'admin@ecommerce.local',
    'credential',
    'admin-001',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LPZJxtfnJXi',
    NOW(), NOW()
) ON CONFLICT (id) DO NOTHING;

-- 7. CATEGORY TRANSLATIONS (English)
INSERT INTO category_translations (category_id, locale_id, name, description)
SELECT c.id, l.id, t.en_name, t.en_desc
FROM categories c
JOIN (VALUES
    ('laptop',     'Laptop',       'Laptop computers of all kinds'),
    ('dien-thoai', 'Smartphone',   'Smart phones and mobile devices'),
    ('tai-nghe',   'Headphones',   'Headphones and earbuds'),
    ('man-hinh',   'Monitor',      'Computer monitors and displays'),
    ('ban-phim',   'Keyboard',     'Mechanical and membrane keyboards'),
    ('chuot',      'Mouse',        'Gaming and office mice'),
    ('phu-kien',   'Accessories',  'Various electronic accessories')
) AS t(slug, en_name, en_desc) ON c.slug = t.slug
CROSS JOIN locales l
WHERE l.code = 'en'
ON CONFLICT (category_id, locale_id) DO NOTHING;

-- 8. REVIEWS (Đánh giá sản phẩm mẫu)
-- Lưu ý: user_id tham chiếu đến user.uuid (uuid), order_id tham chiếu đến orders.id
-- Seed reviews giả định đã có user và order. Chạy sau khi seed users và orders.
INSERT INTO reviews (product_id, user_id, order_id, rating, comment, is_verified_purchase, is_approved)
SELECT
    p.id,
    u.uuid,
    NULL,
    v.rating,
    v.comment,
    true,
    true
FROM (VALUES
    ('macbook-air-m3-13',     5, 'Máy chạy rất mượt, pin trâu, màn hình đẹp. Rất xứng đáng với giá tiền!'),
    ('macbook-air-m3-13',     4, 'Hiệu năng tốt nhưng giá hơi cao. Tản nhiệt thụ động đôi khi nóng khi làm nặng.'),
    ('iphone-15-pro-max',     5, 'Camera chụp ảnh cực đẹp, chip A17 Pro mạnh mẽ. Hài lòng với sản phẩm này.'),
    ('iphone-15-pro-max',     4, 'Điện thoại đẹp, nhưng pin hơi yếu hơn mong đợi. Nhìn chung vẫn rất tốt.'),
    ('sony-wh-1000xm5',       5, 'Chống ồn ANC tốt nhất phân khúc. Âm thanh trầm ấm, đeo thoải mái cả ngày.'),
    ('asus-rog-zephyrus-g14', 4, 'Máy gaming nhỏ gọn, chơi game mượt. Tản nhiệt hơi ồn khi full load.'),
    ('google-pixel-8-pro',    5, 'Chụp ảnh ban đêm và tính năng AI xóa vật thể cực đỉnh. Trải nghiệm Android gốc mượt mà.'),
    ('marshall-major-iv',     5, 'Pin dùng cả tháng mới phải sạc lại. Âm bass lực, nghe rock acoustic rất đã tai.'),
    ('keychron-v1-max',       5, 'Gõ phím rất êm, switch đầm tay không cần mod lại. Kết nối không dây rất nhạy.')
) AS v(product_slug, rating, comment)
JOIN products p ON p.slug = v.product_slug
CROSS JOIN (SELECT uuid FROM "user" LIMIT 1) u
ON CONFLICT DO NOTHING;

-- 9. WISHLISTS (Danh sách yêu thích mẫu)
INSERT INTO wishlists (product_id, user_id)
SELECT p.id, u.id
FROM products p
CROSS JOIN (SELECT id FROM "user" LIMIT 1) u
WHERE p.is_featured = true
ON CONFLICT DO NOTHING;

-- SUMMARY
SELECT 'categories' as tbl, COUNT(*)::text as rows FROM categories
UNION ALL SELECT 'products', COUNT(*)::text FROM products
UNION ALL SELECT 'product_variants', COUNT(*)::text FROM product_variants
UNION ALL SELECT 'users', COUNT(*)::text FROM "user"
UNION ALL SELECT 'coupons', COUNT(*)::text FROM coupons
UNION ALL SELECT 'reviews', COUNT(*)::text FROM reviews
UNION ALL SELECT 'wishlists', COUNT(*)::text FROM wishlists;
