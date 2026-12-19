<p align="center">
  <img src="public/logo.svg" alt="Havai Fişekçi Logo" width="128" height="128" />
</p>

# 🎆 Havai Fişekçi (Firework Alchemist)

> **Code Night** (4 saatlik geliştirme maratonu) kapsamında **Yeni Yıl** temasıyla geliştirilmiş, sıfır harici kütüphaneli 2.5D top-down aksiyon **rogue-like** tarayıcı oyunu (Masaüstü 16:9 + Mobil 9:16 destekli).

### 🎮 Canlı Oyna
👉 **[https://dqarter.github.io/firework-alchemist/](https://dqarter.github.io/firework-alchemist/)**

---

## ✨ Hikâye
Yeni yıl gecesi **Grinch** gökyüzünü karanlığa boğup hediyeleri çalmış ve saati **23:59**'da dondurmuş. Gece yarısı geldiğinde gökyüzü aydınlanmazsa yeni yıl hiç başlamayacak. Bir havai fişek ustası olarak kendi fişeklerini 4 yuvalı atölye tezgâhında tasarla, kış yaratıklarını püskürt, Grinch'i yen ve saat **00:00**'da gökyüzünü aydınlat!

---

## 🔥 Öne Çıkan Özellikler

* **4 Yuvalı Fişek Üretim Tezgâhı (14 Parça + Canlı Önizleme):**
  * **Gövde (5):** Roket, Mortar (yaylı alan atışı), Topaç (dönen çoklu vuruş), Yıldız Saçıcı (3'lü yelpaze), Bumerang Yıldız (gidip dönen delici yıldız).
  * **Barut (3):** Hafif, Standart, Ağır (hasar / hız / ısı dengesi).
  * **Fitil (3):** Kısa, Uzun, Çift (ikinci patlama).
  * **Renk Tozu (3):** Kırmızı (Yanma), Mavi (Donma), Mor (Zincir Şimşek) — erişilebilir element sembolleriyle.
* **4 Gizli Tarif / Sinerji:** *Buz Yağmuru*, *Tesla Topacı*, *Kaos Kıvılcımı*, *Alev Halkası* (+ kalıcı Tarif Defteri).
* **Yeni Yıl Pasif Tılsımları:** *Hızlı Kızak*, *Altın Kıvılcım*, *Yün Eldiven*.
* **2.5D Hades Perspektifi & Etkileşimli Karlı Zemin:**
  * 1920×1200 geniş kamera takipli arenalar, Y-sıralamalı derinlik, zemin gölgeleri ve Mini Radar.
  * Karda kalan **gerçek adım izleri** ve fişek patlamalarıyla **eriyip taş parkeyi ortaya çıkaran kar örtüsü**.
  * 6 benzersiz Yeni Yıl alt-teması (*Karlı Meydan, Donmuş Buz Pisti, Karlı Çatı Katları, Süs Işıklı Cadde, Saat Kulesi Terası, Gece Yarısı Zirvesi*) ve rastgele konumlu Hades çıkış kapıları.
* **7 Çeşit Yeni Yıl Düşmanı & 3 Fazlı Grinch Boss:** Kömür Cini, Buzlu Kardan Cin, Kuzey Tipisi, Tuzak Hediye, Şeker Muhafızı, Çan Hayaleti, Kış Fırtınası (Mini Boss) ve **Grinch: Yeni Yıl Hırsızı**.
* **Tamamen Kodla Sentezlenen Ses & Müzik (Web Audio API):**
  * 122 BPM **Daft Punk / French-House** esintili dinamik tema müziği (Menü, Savaş ve Boss arpej modları).
  * Silah gövdesine ve elemente özel doğal SFX'ler + `00:00` Gece Yarısı Saat Kulesi çanı.
* **Usta Özelleştirme & Kalıcı Skor Tablosu:** Palto rengi, şapka stili ve atkı özelleştirmesi + En İyi 8 Koşu kaydı (`localStorage`).

---

## 🕹️ Kontroller

| Tuş | Eylem |
|---|---|
| **W A S D** | Hareket (8 yön) |
| **Fare** | Nişan |
| **Sol Tık (basılı tut)** | Otomatik Ateş |
| **Boşluk (Space)** | Atılma / Dash (kısa dokunulmazlık) |
| **Esc** | Duraklatma Menüsü |

---

## 🛠️ Teknik Altyapı & Yerel Çalıştırma

Sıfır çalışma zamanı kütüphanesi, sıfır harici görsel/ses dosyası — yalnızca **Vite + TypeScript (`strict: true`) + HTML5 Canvas 2D + Web Audio API**.

```bash
npm install
npm run dev      # Yerel geliştirme sunucusu (http://localhost:5173)
npm run build    # Tip kontrolü + dist/ üretim derlemesi
npm run preview  # Derlenmiş sürümü yerelde önizle
```
