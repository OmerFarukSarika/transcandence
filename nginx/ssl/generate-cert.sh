#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CERT_PATH="$SCRIPT_DIR/cert.pem"
KEY_PATH="$SCRIPT_DIR/key.pem"

# Sertifika zaten mevcutsa yeniden üretme, mevcut olanı koru
if [ -f "$CERT_PATH" ] && [ -f "$KEY_PATH" ]; then
  echo "✓ SSL sertifikası zaten mevcut, atlanıyor:"
  echo "  Sertifika: $CERT_PATH"
  echo "  Anahtar:   $KEY_PATH"
  echo "  (Yeniden üretmek için önce dosyaları silin)"
  exit 0
fi

echo "► SSL sertifikası üretiliyor (localhost + LAN IP desteği)..."

# Makinenin tüm IP adreslerini algıla ve SAN listesine ekle
SAN="DNS:localhost,IP:127.0.0.1"

# macOS ve Linux uyumlu IP algılama
if command -v ifconfig &>/dev/null; then
  LOCAL_IPS=$(ifconfig | grep 'inet ' | awk '{print $2}' | grep -v '127.0.0.1' || true)
elif command -v ip &>/dev/null; then
  LOCAL_IPS=$(ip -4 addr show | grep 'inet ' | awk '{print $2}' | cut -d/ -f1 | grep -v '127.0.0.1' || true)
fi

for ip in $LOCAL_IPS; do
  SAN="$SAN,IP:$ip"
done

echo "  SAN: $SAN"

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout "$KEY_PATH" \
  -out "$CERT_PATH" \
  -subj "/C=TR/ST=Kocaeli/L=Gebze/O=42Kocaeli/CN=localhost" \
  -addext "subjectAltName=$SAN"

chmod 600 "$KEY_PATH"

echo "✓ SSL sertifikası başarıyla oluşturuldu (localhost + LAN IP):"
echo "  Sertifika: $CERT_PATH"
echo "  Anahtar:   $KEY_PATH"
