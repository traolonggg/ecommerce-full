#!/usr/bin/env sh
# Xóa index products và buộc Logstash JDBC sync lại (sau khi bật i18n mapping).
# Chạy từ thư mục ecommerce-devops: sh scripts/reindex-products.sh

set -e
ES_URL="${ES_URL:-http://localhost:29920}"

echo "Deleting index products at ${ES_URL}..."
curl -sf -X DELETE "${ES_URL}/products" || true

echo "Resetting Logstash JDBC tracking (sql_last_value)..."
docker compose exec -T logstash rm -f /usr/share/logstash/data/plugins/inputs/jdbc/logstash_jdbc_products_last_run 2>/dev/null || true

echo "Restarting logstash..."
docker compose restart logstash

echo "Done. Logstash will re-import products with i18n fields on next JDBC run."
