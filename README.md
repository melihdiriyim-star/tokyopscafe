# Tokyo PS Cafe — panelli site

- `public/` — site dosyaları (şablon sayfalar, görseller, varsayılan `content.json`, `/admin` paneli)
- `functions/` — Cloudflare Pages sunucu fonksiyonları (sayfa oluşturma, giriş, kaydetme, fotoğraf yükleme)

Kurulum ve yeni müşteri adımları: **KURULUM.md**

Yerelde denemek için:

```
npx wrangler pages dev public --kv CONTENT --binding ADMIN_USER=admin --binding ADMIN_PASSWORD=deneme123
```
