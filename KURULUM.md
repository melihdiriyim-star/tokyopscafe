# Kurulum rehberi: panelli site (Cloudflare Pages)

Bu depo, şifreli yönetim paneli olan bir işletme sitesidir.

- **Site:** `alanadi.com`
- **Menü sayfası:** `alanadi.com/menu`
- **Yönetim paneli:** `alanadi.com/admin`

Müşteri panelden fiyat, menü, fotoğraf, yorum, oyun listesi ve iletişim bilgilerini değiştirir. GitHub'a veya koda hiç girmez.

Kurulum her müşteri için bir kere yapılır ve 20–30 dakika sürer. Cloudflare'in ücretsiz planı yeterlidir.

---

## 1. Cloudflare hesabı

1. **dash.cloudflare.com/sign-up** adresinden hesap açın. Hesabı müşterinin e-postasıyla açarsanız site baştan müşterinin olur.
2. E-postanıza gelen doğrulama bağlantısına tıklayın.

## 2. Siteyi GitHub'dan bağlama

1. Cloudflare panelinde soldan **Workers & Pages**'e girin, ardından **Create** butonuna basın. **Pages** sekmesinde **Connect to Git**'i seçin.
2. GitHub hesabınızı bağlayın ve listeden bu depoyu seçin.
3. Ayarları şöyle girin:
   - **Production branch:** `main` (Tokyo için test aşamasında `admin-panel`)
   - **Framework preset:** None
   - **Build command:** boş bırakın
   - **Build output directory:** `public`
4. **Save and Deploy**'a basın. Birkaç dakika içinde site `projeadi.pages.dev` adresinde açılır.

## 3. Depolama (KV) oluşturma ve bağlama

Panelde yapılan değişiklikler ve yüklenen fotoğraflar burada saklanır.

1. Soldan **Storage & Databases › KV**'ye girin ve **Create** ile yeni bir alan oluşturun. Adı örneğin `tokyo-icerik` olabilir.
2. **Workers & Pages** bölümünde projenize girin, sonra **Settings › Bindings › Add › KV namespace**'e tıklayın.
   - **Variable name:** `CONTENT`. Tam olarak böyle, büyük harfle yazın.
   - **KV namespace:** 1. adımda oluşturduğunuz alan.
3. Kaydedin. Ayar sayfasında Production ve Preview diye iki ortam varsa ikisine de ekleyin.

## 4. Panel kullanıcı adı ve şifresi

Projede **Settings › Variables and Secrets › Add** bölümüne gidin ve şu üç değişkeni ekleyin:

| Ad | Tür | Değer |
|---|---|---|
| `ADMIN_USER` | Text | Panel kullanıcı adı (örn. `tokyo`) |
| `ADMIN_PASSWORD` | **Secret** | En az 12 karakterlik güçlü bir şifre |
| `SESSION_SECRET` | **Secret** | 40+ karakterlik rastgele bir metin (bir şifre üreticiden alın) |

Kaydettikten sonra **Deployments** sekmesinde son yayının yanındaki **⋯ › Retry deployment** ile siteyi yeniden yayınlayın. Değişkenler ancak böyle devreye girer.

> Şifreyi değiştirmek için `ADMIN_PASSWORD` değerini değiştirip siteyi yeniden yayınlamanız yeterli. Eski oturumlar kendiliğinden kapanır.

## 5. Deneme

1. `projeadi.pages.dev/admin` adresine girin ve kullanıcı adı ile şifreyle giriş yapın.
2. Bir fiyatı değiştirip **Kaydet**'e basın.
3. `projeadi.pages.dev` adresini yenileyin. Değişiklik en geç 30 saniye içinde görünür.

## 6. Alan adı bağlama

1. Projede **Custom domains › Set up a domain** bölümüne gidip alan adını yazın (örn. `tokyopscafe.com`).
2. Cloudflare iki yol gösterir:
   - **Önerilen:** Alan adını aldığınız firmanın panelinde "nameserver" (ad sunucusu) adreslerini Cloudflare'in verdiği iki adresle değiştirin. Gerisini Cloudflare otomatik yapar.
   - **Alternatif:** Firmanın DNS panelinde Cloudflare'in gösterdiği CNAME kaydını ekleyin.
3. SSL (https ve kilit simgesi) Cloudflare tarafından ücretsiz ve otomatik verilir. Ayrıca sertifika almayın.
4. Daha önce GitHub Pages için A kayıtları eklediyseniz onları silin.

---

## Yeni müşteri için kısa yol

1. Bu depoyu kopyalayın: GitHub'da **Use this template** butonunu kullanın ya da depoyu çatallayın.
2. `public/content.json` dosyasındaki bilgileri müşterinin bilgileriyle değiştirin. Bunu panelden de yapabilirsiniz.
3. Logoyu ve fotoğrafları `public/images/` klasörüne koyun ya da panelden yükleyin.
4. Yukarıdaki 1–6. adımları uygulayın.
5. Müşteriye sadece `alanadi.com/admin` adresini, kullanıcı adını ve şifreyi verin.
6. Hesap bilgilerini (GitHub, Cloudflare, alan adı) müşteriye teslim edin. Böylece kimseye bağlı kalmaz.

## Panelde neler düzenlenir

| Bölüm | İçerik |
|---|---|
| İşletme bilgileri | Ad, logo, telefon, WhatsApp, Instagram, adres, saatler, Google başlığı ve açıklaması |
| Ana ekran | Başlık satırları, açıklama, öne çıkan bilgiler |
| Fiyatlar | Fiyat kartları, ek ücret kutusu |
| PS5 kiralama | Fiyat ve gerekli belgeler |
| Alanlar | Masa, VIP ve simülasyon sekmeleri, fotoğrafları, bilgi kutuları |
| Oyunlar | Dönen oyun kartları, isteğe bağlı kapak görseli |
| Galeri | Fotoğraflar: yükle, sırala, boyut seç |
| Yorumlar | Google puanı ve yorum kartları |
| Menü | Kategoriler, ürünler, fiyatlar, çizim veya ürün fotoğrafı |
| Bölümleri göster/gizle | İstenmeyen bölümü kapatma |
| Yedekler | Her kayıtta önceki hâl 60 gün saklanır, tek tıkla geri dönülür |

## Güvenlik notları

- Şifre sayfada değil, Cloudflare sunucusunda kontrol edilir.
- Oturum imzalı ve tarayıcı kodunun okuyamadığı bir çerezle tutulur, 12 saat sonra kapanır.
- Aynı yerden 15 dakikada 8 hatalı denemeden sonra giriş geçici olarak durur.
- Panel sayfaları Google'da çıkmaz.
- Yüklenen dosyalar sadece JPG, PNG, WEBP veya GIF olabilir ve en fazla 6 MB olur. Panel, büyük fotoğrafları yüklemeden önce kendiliğinden küçültür.
