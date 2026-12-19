# Havai Fişekçi: Oyun Tasarım ve Geliştirme Dokümanı

> **Bu doküman bir yapay zekâ kodlama asistanı için hazırlanmıştır.** Aşağıdaki tasarımı, belirtilen teknik kısıtlarla ve **Geliştirme Aşamaları** bölümündeki sırayla uygula. Her aşamanın sonunda oyun çalışır durumda olmalı. Tasarımda belirtilmeyen küçük kararları kendin ver, ama **kapsamı büyütme**. "Kapsam dışı" listesindekileri ekleme.

---

## 1. Özet

| | |
|---|---|
| **Tür** | Top-down, arena tabanlı aksiyon rogue-lite |
| **Tema** | Yeni yıl gecesi, havai fişek |
| **Kanca** | Silahını bulmuyorsun, **4 yuvalı bir tezgâhta kendin üretiyorsun.** |
| **Bir koşu süresi** | 8-12 dakika (oyuncunun bir oyunu baştan sona oynama süresi) |
| **Platform** | Masaüstü tarayıcı |
| **Geliştirme süresi** | ~3 saat (oyunu yapmak için ayrılan toplam süre; bkz. Bölüm 18) |

**Hikâye (tek paragraf, giriş ekranında gösterilebilir):** Yeni yıl gecesi gökyüzünü "Ebedi Gece" adlı bir karanlık kaplamış. Gece yarısı geldiğinde gökyüzü aydınlanmazsa yeni yıl hiç başlamayacak. Sen bir havai fişek ustasısın: kendi fişeklerini tasarla, karanlığın yaratıklarını püskürt ve saat 00:00'da gökyüzünü aydınlat.

---

## 2. Teknik Kısıtlar

- **Altyapı:** **Vite + TypeScript** (Vite'ın `vanilla-ts` şablonu). Node.js 20 veya üstü gerekir.
- **Bağımlılıklar:** Yalnızca geliştirme bağımlılıkları: `vite` ve `typescript`. **Çalışma zamanında hiçbir kütüphane yok:** oyun motoru, React/Vue, fizik kütüphanesi vb. kullanma. Harici görsel/ses/font dosyası da yok.
- **TypeScript:** `strict: true`. `any` kullanma; gerekiyorsa açık bir tip tanımla. Ortak tipler `src/types.ts` içinde.
- **Modüller:** Her dosya kendi işini `export` eder. Global değişken yok. Döngüsel import'tan kaçın: `data/` klasörü hiçbir sistemi import etmez, `systems/` `ui/`'yi import etmez.
- **Çizim:** HTML5 Canvas 2D. Tüm grafikler kodla çizilecek (daire, çizgi, poligon, partikül).
- **Çözünürlük:** Mantıksal alan **1280×720**. Canvas pencereye sığacak şekilde orantılı ölçeklensin (letterbox).
- **Oyun döngüsü:** `requestAnimationFrame` ile, **delta-time** tabanlı (FPS'ten bağımsız hareket). `dt` en fazla 0.05 sn ile sınırlansın.
- **Kalıcı veri:** Yalnızca `localStorage` (anahtar ön eki: `hf_`).
- **Ses (opsiyonel, son aşama):** Web Audio API ile kodla sentezlenen kısa efektler. Ses dosyası yok.
- **Performans:** Aynı anda ~800 partikül ve ~60 düşmanda akıcı çalışmalı. Partiküller için nesne havuzu (object pool) veya basit diziler yeterli; ölü partikülleri temizle.
- **Dosya boyutu:** Hiçbir dosya ~400 satırı geçmesin. Geçiyorsa mantıklı bir yerden böl. (Küçük dosyalar ajanların doğru yeri bulmasını ve yanlış yeri bozmamasını kolaylaştırır.)

### 2.1 Komutlar

| Komut | Ne yapar |
|---|---|
| `npm install` | Bağımlılıkları kurar (ilk seferde) |
| `npm run dev` | Geliştirme sunucusunu başlatır (`http://localhost:5173`); kaydedince tarayıcı anında yenilenir |
| `npm run build` | Tip kontrolü (`tsc --noEmit`) + `dist/` klasörüne derleme. **Her aşama sonunda hatasız geçmeli.** |
| `npm run preview` | Derlenmiş `dist/` sürümünü yerelde çalıştırır |

`vite.config.ts` içinde `base: './'` olsun; böylece `dist/` herhangi bir statik barındırmaya (itch.io, GitHub Pages, Netlify) olduğu gibi yüklenebilir.

### 2.2 Klasör yapısı

Vite projesi doğrudan bu dokümanın bulunduğu klasörde (proje kökünde) kurulur. Şablonun örnek dosyaları (`counter.ts`, örnek CSS, logo SVG'leri vb.) silinir.

```
/
├─ havai-fisekci-tasarim.md     ← bu doküman
├─ index.html                   ← sadece <canvas id="game"> ve src/main.ts
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
└─ src/
   ├─ main.ts                   ← giriş noktası: canvas, ölçekleme, oyun döngüsü
   ├─ config.ts                 ← CONFIG: TÜM sayısal denge değerleri burada
   ├─ types.ts                  ← ortak tipler (Part, Firework, Enemy, Projectile, GameState…)
   ├─ state.ts                  ← durum makinesi (MENU, KIT_SELECT, ROOM, …)
   ├─ storage.ts                ← localStorage (hf_ anahtarları), kilitler, istatistikler
   ├─ audio.ts                  ← Web Audio sentez (Aşama 7)
   ├─ style.css                 ← sadece sayfa/canvas yerleşimi
   ├─ data/                     ← SADECE veri tabloları, mantık yok
   │  ├─ parts.ts               ← 12 parça + seviye çarpanları
   │  ├─ recipes.ts             ← tarifler
   │  ├─ kits.ts                ← 3 başlangıç kiti
   │  ├─ enemies.ts             ← düşman istatistikleri
   │  ├─ rooms.ts               ← oda/dalga tabloları
   │  └─ tips.ts                ← ipucu metinleri ve tetikleyicileri
   ├─ systems/                  ← oyun mantığı
   │  ├─ input.ts               ← klavye/fare
   │  ├─ player.ts              ← hareket, dash, can
   │  ├─ firework.ts            ← 4 yuvadan istatistik hesaplama, ısı, kaza, fişek geçişi
   │  ├─ projectiles.ts         ← Roket/Mortar/Topaç davranışları
   │  ├─ combat.ts              ← patlama, hasar, element etkileri, zincir
   │  ├─ enemyAI.ts             ← düşman davranışları
   │  ├─ boss.ts                ← Ebedi Gece fazları
   │  ├─ spawner.ts             ← dalga ve doğma yönetimi
   │  ├─ particles.ts           ← partikül havuzu
   │  └─ camera.ts              ← ekran sarsıntısı, letterbox ölçekleme
   └─ ui/                       ← canvas üstüne çizilen ekranlar
      ├─ hud.ts
      ├─ menus.ts               ← ana menü, duraklatma, oyun bitti, zafer
      ├─ kitSelect.ts
      ├─ reward.ts
      ├─ workbench.ts
      └─ tips.ts
```

Tüm arayüz **canvas'a çizilir** (HTML/DOM menüsü yok). Bu, ölçeklemeyi ve görsel bütünlüğü basit tutar.

Bir aşamada henüz gerekmeyen dosyaları oluşturma; dosyalar ilgili aşamada eklenir.

---

## 3. Kontroller

| Girdi | Eylem |
|---|---|
| **W A S D** | Hareket (8 yön, çapraz normalize edilmiş) |
| **Fare** | Nişan (karakter fareye doğru bakar) |
| **Sol tık (basılı tut)** | Ateş (otomatik ateş, atış hızına göre) |
| **Boşluk** | Atılma / dash (kısa mesafe, 0.15 sn dokunulmazlık, 1 sn bekleme süresi) |
| **Q** veya **fare tekerleği** | Fişek değiştir (*yalnızca "İkinci Fişek" kilidi açıldıysa*, bkz. Bölüm 9) |
| **Esc** | Duraklat |

---

## 4. Çekirdek Döngü

```
Ana Menü → Kit Seçimi → Atölye (ilk tezgâh) → Oda 1 → Ödül → Tezgâh → Oda 2 → Ödül → Tezgâh
→ Oda 3 → Ödül → Tezgâh → Oda 4 → Ödül → Tezgâh → Oda 5 (Mini Boss) → Ödül → Tezgâh
→ BOSS: Ebedi Gece → Gece Yarısı Gösterisi (zafer) → Ana Menü
```

- Ölürsen: **Koşu Sonu ekranı** (ulaşılan oda, öldürülen düşman, keşfedilen tarifler) → Ana Menü.
- **Oyun saati:** Ekranın üstünde bir saat göstergesi var. Koşu 23:00'te başlar. Her oda temizlendiğinde saat 10 dakika ilerler (Oda 5 sonrası 23:50). Boss yenildiğinde 00:00 olur. Bu yalnızca atmosfer içindir, zaman baskısı yoktur.

### Durum makinesi
`MENU` → `KIT_SELECT` → `WORKBENCH` → `ROOM` → `REWARD` → `WORKBENCH` → ... → `BOSS` → `VICTORY` / `GAME_OVER`

Ayrıca her an girilebilen bir `PAUSED` durumu vardır (Bölüm 4.2).

`KIT_SELECT`, `WORKBENCH`, `REWARD` ve `PAUSED` ekranlarında oyun duraklatılmış durumdadır.

### 4.1 Başlangıç Kitleri

Her koşu, oyuncunun **3 kitten birini seçmesiyle** başlar. Kit, fişeğin ilk 4 parçasını belirler ve oyuncuya ilk andan bir "oyun tarzı" verir. Üç kit de baştan açıktır.

| Kit | Gövde | Barut | Fitil | Renk | Oyun tarzı |
|---|---|---|---|---|---|
| **Çırak** | Roket | Standart | Kısa | Kırmızı 🔥 | Dengeli, öğrenmesi kolay. Kart üstünde "Önerilen" etiketi olsun. |
| **Topçu** | Mortar | Ağır | Uzun | Mor ⚡ | Yavaş ama büyük alan hasarı. Mesafe ve pozisyon önemli. |
| **Topaççı** | Topaç | Hafif | Çift | Mavi ❄ | Düşmanı yavaşlatıp kontrol etme, yakın-orta mesafe. |

- Kit seçim ekranı: yan yana 3 büyük kart. Her kartta kitin adı, 4 parçası, 1 satırlık oyun tarzı açıklaması ve fişeğin döngüde oynayan küçük bir atış animasyonu (opsiyonel) bulunur.
- Kit parçaları seviye I olarak envantere girer. Diğer parçalar koşu sırasında kazanılır.
- Hiçbir kit başlangıçta bir **tarif** (Bölüm 5.8) oluşturmaz; tarifler keşfedilmek içindir.
- Son seçilen kit `localStorage`'a (`hf_last_kit`) kaydedilir ve bir sonraki koşuda önceden seçili gelir.

### 4.2 Duraklatma Menüsü

**Esc** ile açılır (oda içinde). Seçenekler: **Devam Et**, **Koşuyu Yeniden Başlat** (kit seçimine döner), **Ana Menü**, **Ses: Açık/Kapalı**. Duraklatma ekranında mevcut fişeğin/fişeklerin 4 parçası ve istatistikleri de gösterilir.

---

## 5. Fişek Sistemi: 4 Yuva

Oyuncunun fişeği 4 yuvadan oluşur. **Her yuvada tam olarak bir parça olmalı.** Bir yuva atışın bir boyutunu belirler.

### 5.1 Temel değerler (`CONFIG` içinde)

```
BASE_DAMAGE       = 20
BASE_FIRE_RATE    = 3      // atış / saniye
BASE_PROJ_SPEED   = 550    // px / sn
BASE_RADIUS       = 60     // patlama yarıçapı, px
BASE_RANGE        = 450    // px, mermi bu mesafede kendiliğinden patlar
HEAT_MAX          = 100
HEAT_COOL_RATE    = 35     // ateş edilmezken saniyede düşen ısı
HEAT_COOL_DELAY   = 0.4    // son atıştan sonra soğumanın başlama gecikmesi (sn)
```

### 5.2 Yuva 1: GÖVDE (mermi davranışı)

| Parça | Davranış |
|---|---|
| **Roket** | Fareye doğru düz gider. Düşmana çarpınca veya menzil sonunda patlar. |
| **Mortar** | Fare imlecinin bulunduğu noktaya **yay çizerek** gider (gölge yerde, mermi havada çizilir). Hedef noktaya inince patlar. Havadayken düşmanlara çarpmaz. Patlama yarıçapı ×1.4, atış hızı ×0.7. |
| **Topaç** | Yerde fareye doğru yuvarlanır, yavaşlar ve durur. Durduktan sonra **1.5 sn** dönerek çevresindeki düşmanlara saniyede 4 kez `hasar × 0.3` vurur, sonra patlar. Menzil ×0.6. |

### 5.3 Yuva 2: BARUT (güç / hız dengesi)

| Parça | Hasar | Atış hızı | Atış başına ısı |
|---|---|---|---|
| **Hafif** | ×0.65 | ×1.6 | +6 |
| **Standart** | ×1.0 | ×1.0 | +10 |
| **Ağır** | ×1.9 | ×0.55 | +22 |

### 5.4 Yuva 3: FİTİL (patlama zamanlaması)

| Parça | Davranış |
|---|---|
| **Kısa** | Normal: çarpınca/varınca patlar. |
| **Uzun** | Menzil ×1.5, patlama yarıçapı ×1.25, mermi hızı ×0.85. |
| **Çift** | Patladıktan **0.35 sn** sonra aynı yerde ikinci bir patlama (hasarın %60'ı, yarıçapın %80'i). |

### 5.5 Yuva 4: RENK TOZU (element)

| Parça | Renk | Sembol | Etki |
|---|---|---|---|
| **Kırmızı** | `#ff3b3b` | 🔥 alev | **Yanma:** 2 sn boyunca saniyede `hasar × 0.25`. Tekrar vurulursa süre yenilenir. |
| **Mavi** | `#3bc8ff` | ❄ kar tanesi | **Donma:** 1.5 sn boyunca düşman hızı ×0.45. |
| **Mor** | `#c23bff` | ⚡ şimşek | **Zincir:** Patlamanın vurduğu her düşmandan, 150 px içindeki en yakın 1 düşmana şimşek sekmesi (`hasar × 0.5`). |

Patlamanın partikül rengi, mermi izi ve parlaması renk tozuna göre belirlenir.

**Erişilebilirlik (renk körlüğü):** Element hiçbir yerde **yalnızca renkle** anlatılmamalı. Sembol, kodla çizilen basit bir şekil olabilir (emoji kullanılmak zorunda değil): alev = üçgen dil, kar tanesi = 6 kollu yıldız, şimşek = zikzak. Sembol şuralarda görünür: tezgâh ve ödül kartları, HUD'daki fişek kartı, yanan/donmuş düşmanın üstünde küçük ikon ve boss'un Faz 3 zayıflık halkası.

### 5.6 Parça seviyeleri
Her parçanın **seviye I, II, III**'ü vardır. Ödül ekranında aynı parçadan tekrar gelirse seviye artar. Her seviye o parçanın **olumlu** etkisini %30 artırır (ör. Kırmızı II yanma hasarı ×1.3, Ağır II hasar çarpanı 1.9 → 2.47). Olumsuz etkiler (ısı, yavaşlık) değişmez. Tezgâhta parçanın adının yanında `I / II / III` gösterilir.

### 5.7 Hasar hesaplama
```
hasar = BASE_DAMAGE × barut.hasarÇarpanı × (seviye bonusları)
```
Patlama, yarıçap içindeki **tüm** düşmanlara tam hasar verir (merkezden uzaklıkla azalmaz, basit tut).

### 5.8 Tarifler / Sinerjiler (Aşama 6, opsiyonel)
Belirli kombinasyonlar gizli bir bonus açar. Tezgâhta kombinasyon kurulduğunda tarifin adı parlayarak gösterilir ve ilk keşifte "YENİ TARİF!" bildirimi çıkar. Keşfedilen tarifler `localStorage`'a (`hf_recipes`) kaydedilir. Ana menüdeki **Tarif Defteri**'nde keşfedilenler açık, keşfedilmeyenler `???` olarak görünür.

| Tarif | Kombinasyon | Bonus |
|---|---|---|
| **Buz Yağmuru** | Mortar + Mavi | Patlama yerinde 2 sn kalan buz alanı (içindeki düşmanlar yavaşlar). |
| **Tesla Topacı** | Topaç + Mor | Topaç dönerken her vuruşta zincir şimşeği tetikler. |
| **Kaos Kıvılcımı** | Ağır + Çift | İkinci patlama yerine rastgele yönlere 5 küçük patlama (her biri hasarın %40'ı). |
| **Alev Halkası** | Hafif + Kırmızı + Kısa | Yanan bir düşman ölünce çevresine yanma yayar. |

### 5.9 Etkileşim Kuralları (belirsizlik kalmasın)

- **Element her hasar anında uygulanır:** Ana patlama, Çift fitilin ikinci patlaması, Topaç'ın her dönme vuruşu ve zincir şimşeği renk tozunun etkisini (yanma/donma) uygular.
- **Zincir zincir tetiklemez:** Mor'un şimşek sekmesi yeni bir şimşek sekmesi başlatmaz (sonsuz döngü olmasın). Yanma hasarı (zamanla verilen hasar) da zincir tetiklemez.
- **Mortar:** Hedef nokta fare imlecidir, ancak menzil dışındaysa menzil sınırına çekilir. Uçuş süresi mesafeden bağımsız olarak **0.7 sn**'dir. Havada çizilen mermi yükselip alçalır (sinüs yayı), yerde hedef noktada bir uyarı halkası görünür.
- **Topaç:** Yuvarlanırken bir düşmana çarparsa **o noktada hemen durur** ve dönme evresine geçer (içinden geçmez). Topaç dönerken yerinde sabittir.
- **Roket ve Topaç** arenanın kenarına çarparsa orada patlar / durur.
- **Patlamalar düşman mermilerini yok eder:** Oyuncunun patlama yarıçapına giren düşman mermileri küçük bir kıvılcımla söner. (Boss'un mermileri dahil; bu, oyuncuya savunma amaçlı ateş etme seçeneği sunar.)
- **Kaza patlaması** aktif fişeğin renk tozunu ve yarıçapını kullanır, hasarı ise sabittir: oyuncuya 10, düşmanlara `BASE_DAMAGE`.
- **Hasar yığılması:** Aynı düşmana aynı anda yanma ve donma uygulanabilir. Aynı etki tekrar uygulanırsa süre yenilenir, üst üste eklenmez.

---

## 6. Isı ve Risk

- Her atış, barutuna göre ısı ekler (Bölüm 5.3). Isı, karakterin altında veya HUD'da **dolan bir çubukla** gösterilir. Renk sarıdan kırmızıya geçer, %80 üstünde titrer.
- Ateş edilmediğinde, `HEAT_COOL_DELAY` sonrası `HEAT_COOL_RATE` hızında soğur.
- **Isı 100'e ulaşırsa → KAZA:** Fişek oyuncunun elinde patlar. Oyuncu **10 hasar** alır, kendi etrafında renkli bir patlama olur (düşmanlara da hasar verir), ekran sarsılır ve **1.5 sn ateş edemez**. Ardından ısı 40'a düşer.
- **Kendi patlamasından hasar:** Oyuncu kendi patlamasının yarıçapı içindeyse **5 hasar** alır (patlama başına en fazla bir kez). Bu özellikle Mortar ile yakına atışı cezalandırır.

---

## 7. Oyuncu

| Özellik | Değer |
|---|---|
| Can | 100 (HUD'da çubuk) |
| Hız | 260 px/sn |
| Hitbox | Daire, yarıçap 14 |
| Hasar sonrası dokunulmazlık | 0.6 sn (yanıp söner) |
| Dash | 220 px, 0.15 sn, bekleme 1 sn |

Görünüş: Ortada küçük sıcak renkli bir daire (usta), elinde fareye dönük kısa bir tüp (fişek atar). Tüpün rengi aktif fişeğin renk tozu rengi olur.

---

## 8. Düşmanlar

Tüm düşmanlar karanlık, su veya rüzgâr temalı ve **koyu renkli**dir; parlak fişeklerle kontrast oluştururlar.

| Düşman | Can | Hız | Davranış | Temas hasarı |
|---|---|---|---|---|
| **Gölgecik** | 30 | 140 | Oyuncuya doğru düz koşar. Sürüler hâlinde gelir. Koyu mor-siyah, titreyen kenarlı daire. | 8 |
| **Su Damlası** | 50 | 90 | Oyuncuya yaklaşır. 70 px içine girerse oyuncu **"Islak"** olur: 2 sn boyunca atış başına ısı ×2. Ölünce küçük su sıçrar. Mavi-gri damla şekli. | 6 |
| **Rüzgâr Ruhu** | 40 | 120 | Oyuncudan ~300 px uzakta durmaya çalışır, 2 sn'de bir oyuncuya doğru yavaş bir **rüzgâr topu** atar (hasar 8, isabet edince oyuncuyu 80 px iter). Soluk beyaz, kıvrımlı çizgilerden oluşan şekil. | 0 |
| **Kara Bulut** *(Mini Boss, Oda 5)* | 600 | 60 | Arenada yavaşça dolaşır. 4 sn'de bir oyuncunun altına **yağmur alanı** bırakır (r=110, 3 sn kalır). Alanın içindeyken oyuncu "Islak" olur. 30 sn'de bir 4 Gölgecik çağırır. | 12 |

**Düşman ortak kuralları:**
- Hasar alınca 0.08 sn beyaz parlarlar ve hafifçe geri itilirler.
- Ölünce kendi renklerinde küçük bir partikül patlaması yapar ve %15 ihtimalle **can kıvılcımı** bırakırlar (topla: +8 can).
- Düşmanlar arena kenarındaki rastgele noktalardan, belirmeden 0.7 sn önce gösterilen bir uyarı halkasıyla doğarlar.
- Düşmanlar birbirinin içine girmesin (basit itme/separation).

---

## 9. İkinci Fişek: Açılabilir Kilit

Bu özellik **ilk oyunda kapalıdır** ve sonradan açılan kalıcı bir ödüldür.

### 9.1 Açılma koşulu
Kilit, aşağıdakilerden **hangisi önce olursa** o an açılır:
- **3 koşu tamamlamak.** Ölümle veya zaferle biten her koşu sayılır. Duraklatma menüsünden "Yeniden Başlat" ile terk edilen koşu sayılmaz. Sayaç `hf_stats.runs`'tır.
- **Boss'a ilk kez ulaşmak**, yani Ebedi Gece arenasına girmek.

> **Neden:** İkinci fişeğin asıl değeri boss'a karşı ortaya çıkıyor (Faz 3'teki değişen element zayıflığı, iki ayrı ısı çubuğu). Kilit sadece boss yenilince açılsaydı, oyuncu bu özelliğe en çok ihtiyaç duyduğu anı zaten onsuz geçmiş olurdu. Bir koşu 8-12 dk sürdüğü için 3 koşu ≈ 30 dk oyun eder; oyuncunun temel sistemi öğrenmesine yeter. Güçlü oyuncu ise boss'a ulaştığı an ödülü alır.

- Kilit açılınca `localStorage`'a `hf_dual_unlocked = "1"` yazılır.
- **Bildirim zamanı:**
  - 3. koşu bittiyse: Koşu Sonu / Zafer ekranında gösterilir.
  - Boss'a ulaşıldıysa: Kilit hemen kaydedilir ama bildirim **koşu bitince** gösterilir; mevcut koşunun ortasında ikinci fişek **eklenmez**. Böylece boss savaşı bölünmez ve kural basit kalır.
- Bildirim ayrı ve belirgin olsun: **"🎆 YENİ KİLİT AÇILDI: İkinci Fişek!** Artık iki fişek taşıyabilirsin. Q ile aralarında geçiş yap."
- Ana menüde kilit açık değilse "İkinci Fişek" kilitli bir simgeyle ve **ilerlemeyle** birlikte gösterilir: `🔒 İkinci Fişek: 1/3 koşu ya da boss'a ulaş`.

### 9.2 Açıldıktan sonra nasıl çalışır
- Tezgâhta **iki fişek tasarımı** yan yana görünür: **Fişek A** ve **Fişek B**, her biri kendi 4 yuvasıyla.
- **Envanter paylaşımlıdır:** Sahip olunan her parça türü iki fişekte de kullanılabilir (aynı parça iki fişekte aynı anda olabilir). Basit tut.
- Koşu başında Fişek B, Fişek A'nın kopyası olarak başlar.
- **Her fişeğin kendi ısı çubuğu vardır.** Aktif olmayan fişek soğumaya devam eder. Bu, geçiş yapmanın asıl taktik değeridir: biri ısınınca diğerine geç.
- **Geçiş:** Q tuşu veya fare tekerleği. 0.25 sn geçiş süresi (bu sürede ateş edilemez). Geçişte kısa bir "klik" efekti ve tüp rengi değişir.
- HUD'da iki fişek küçük kartlar olarak gösterilir; aktif olan vurgulanır, her birinin altında kendi ısı çubuğu bulunur.

### 9.3 Test kolaylığı
Geliştirme sırasında test için: Ana menüde **Shift + U** kilidi açar/kapatır ve ekranda kısa bir bildirim gösterir. (Bu kısayolu kodda `DEBUG` yorumu ile işaretle.)

---

## 10. Odalar ve Dalgalar

Arena tek ekrandır (1280×720), kenarlarında görünmez duvar vardır. Her oda dalgalardan oluşur. Bir dalga bittiğinde (tüm düşmanlar öldüğünde) 1.5 sn sonra sıradaki başlar. Son dalga bitince oda temizlenir.

| Oda | Dalgalar |
|---|---|
| 1 | [6 Gölgecik] → [8 Gölgecik] |
| 2 | [8 Gölgecik] → [4 Gölgecik + 3 Su Damlası] → [6 Su Damlası] |
| 3 | [6 Gölgecik + 2 Rüzgâr Ruhu] → [4 Su Damlası + 3 Rüzgâr Ruhu] → [12 Gölgecik] |
| 4 | [10 Gölgecik + 4 Su Damlası] → [5 Rüzgâr Ruhu + 4 Su Damlası] → [14 Gölgecik + 3 Rüzgâr Ruhu] |
| 5 | [Kara Bulut + 4 Gölgecik] |
| BOSS | Ebedi Gece (Bölüm 11) |

Bir dalgadaki düşmanlar tek seferde değil, 0.3-0.5 sn arayla sırayla doğsun.

Oda temizlenince: ekranda "ODA TEMİZLENDİ" yazısı, saat göstergesi 10 dk ilerler, küçük bir havai fişek kutlaması olur.

**Garanti parça düşmesi:** Ardından arenanın ortasında parlayan bir **hediye kutusu** belirir. İçinde oyuncunun henüz sahip olmadığı rastgele 1 parça vardır (tüm parçalara sahipse rastgele bir parçanın yükseltmesi). Oyuncu kutuya yürüyüp dokununca parça adı ve sembolüyle kısa bir "YENİ PARÇA: Mortar!" bildirimi çıkar, ardından `REWARD` ekranına geçilir.

> **Neden:** Oyunun kancası fişeği tasarlamak. Kitle 4 parça + 5 garanti parça + ödül ekranlarından gelenlerle, oyuncu bir koşuda 12 parçanın neredeyse hepsini görür. Tezgâhta her zaman oynayacak malzeme olur.

---

## 11. Boss: Ebedi Gece

Arenanın üst ortasında duran, kenarları dalgalanan dev bir **karanlık küre** (r=90). İçinde soluk "yıldız" noktaları vardır. Can: **2000**. Ekranın üstünde büyük bir boss can çubuğu gösterilir.

**Faz 1 (%100–%60), "Gölge Yağmuru":**
- Yavaşça sağa-sola süzülür.
- 3 sn'de bir oyuncuya doğru **5'li yelpaze** şeklinde karanlık mermiler atar (her biri 10 hasar, hız 220).
- 8 sn'de bir 3 Gölgecik çağırır.

**Faz 2 (%60–%25), "Tutulma":**
- Arenanın genel aydınlığı azalır: ekrana koyu bir katman çizilir ve oyuncunun çevresinde r=220'lik bir görüş alanı açık kalır. **Patlamalar ve fişek izleri bu karanlığı geçici olarak aydınlatır** (yerel parlama).
- Saldırılar: 2.5 sn'de bir 8 yönlü dairesel mermi halkası, ayrıca Su Damlası çağırma.

**Faz 3 (%25–%0), "Son Dakika":**
- Saat göstergesi 23:59'da yanıp söner.
- Boss oyuncuya doğru yavaşça hareket eder (hız 50), temas hasarı 20.
- 2 sn'de bir dönen spiral mermi deseni (her 0.1 sn'de 1 mermi, 1.2 sn boyunca).
- **Element zayıflığı:** Bu fazda boss rastgele bir element alır (kırmızı/mavi/mor; halkası o renge boyanır **ve halkanın üstünde elementin sembolü büyük olarak döner**, bkz. Bölüm 5.5) ve 6 sn'de bir değiştirir. **O renkteki renk tozu ile vurulursa ×2 hasar** alır. Bu, oyuncuyu çeşitli fişekler kurmaya (ve ikinci fişeği kullanmaya) teşvik eder.

**Faz geçişleri:** 1 sn boyunca boss dokunulmaz olur, ekran sarsılır, ekranda faz adı belirir.

---

## 12. Ödül Ekranı

Her oda sonunda **3 kart** gösterilir, oyuncu **1** tanesini seçer:

- **Yeni parça:** Henüz sahip olunmayan bir parça (seviye I).
- **Parça yükseltme:** Sahip olunan bir parçanın seviyesini artırır (III'te olanlar gelmez).
- **Onarım:** +35 can.
- **Soğutucu:** Kalıcı olarak `HEAT_MAX` +20 (bu koşu için).

Kart havuzu ağırlıkları: Yeni parça %40, Yükseltme %40, Onarım %10, Soğutucu %10. (Garanti parça düşmesi zaten yeni parça verdiği için burada yükseltme ağırlığı daha yüksek.) Aynı ekranda aynı kart iki kez çıkmasın. Oyuncunun canı %50'nin altındaysa en az bir kart Onarım olsun.

Kart tasarımı: koyu zemin, parçanın yuvası (GÖVDE / BARUT / FİTİL / RENK) üstte küçük etiket, ortada parçanın basit çizimi veya ikonu, altta 1-2 satır açıklama. Fareyle üzerine gelince hafif büyür ve parlar.

**Karşılaştırma:** Parça kartının üzerine gelindiğinde, kartın altında **"Şu an takılı: Standart"** satırı ve bu parça takılırsa değişecek istatistikler gösterilir (ör. `Hasar 20 → 38 ▲`, `Atış/sn 3.0 → 1.65 ▼`). Artışlar yeşil ▲, azalışlar kırmızı ▼. Yükseltme kartında `I → II` ve değişen değer gösterilir.

---

## 13. Tezgâh Ekranı

Her oda arasında (ve koşunun en başında) açılır. **Oyuncu fişeğini serbestçe yeniden kurabilir**, hiçbir kısıtlama yoktur.

**Yerleşim:**
- **Sol:** 4 yuva dikey sıralı (GÖVDE, BARUT, FİTİL, RENK). Her yuvada takılı parça görünür.
- **Sağ:** Envanter: sahip olunan tüm parçalar, yuva türüne göre gruplanmış.
- **Alt:** Fişeğin özet istatistikleri: hasar, atış/sn, atış başına ısı, yarıçap, menzil ve varsa aktif **tarif** adı.
- **Önizleme (opsiyonel ama çok etkili):** Küçük bir kutuda mevcut fişeğin bir kez ateşlenip patlaması döngüde oynatılır.
- **"Gökyüzüne!"** butonu → sonraki odaya geçer.

**Etkileşim:** Envanterdeki bir parçaya tıklamak, onu ilgili yuvaya takar (önceki parça envantere döner). Sürükle-bırak **gerekmez**.

İkinci Fişek kilidi açıksa: üstte **Fişek A / Fişek B** sekmeleri veya yan yana iki yuva sütunu bulunur.

---

## 14. Görsel Stil

- **Arka plan:** Koyu lacivert-siyah gradyan (`#05060f` → `#0d1030`), üzerinde hafifçe yanıp sönen küçük yıldızlar. Arenanın zemininde çok soluk bir ızgara veya kar dokusu olabilir.
- **Parlama:** Fişekler, izler ve patlamalar `ctx.globalCompositeOperation = 'lighter'` ile çizilir (neon parlama). Düşmanlar normal modda çizilir.
- **Patlama:** Merkezde kısa süreli beyaz flaş + renk tozunun renginde 30-60 partikül dışa doğru saçılır, yerçekimiyle hafifçe düşer ve sönerek kaybolur. Birkaç partikül uzun ömürlü "kıvılcım" olsun.
- **Mermi izi:** Her mermi arkasında renkli, kısa ömürlü kıvılcım partikülleri bırakır.
- **Ekran sarsıntısı:** Patlamalarda küçük, kazada ve boss faz geçişinde büyük. Sarsıntı şiddeti zamanla sönümlensin.
- **Hasar sayıları:** Düşmanın üstünde yükselip kaybolan küçük sayılar (opsiyonel).
- **HUD:** Sol üst can çubuğu, altında ısı çubuğu; üst ortada oyun saati (`23:40`); sağ üst oda numarası (`Oda 3/5`). Font: sistem monospace, beyaz, hafif glow.

### 14.1 Öğretici İpuçları (Onboarding)

Ayrı bir öğretici bölüm yok. Bunun yerine ilk koşuda, ilgili an geldiğinde ekranın alt ortasında **kısa, kendiliğinden kaybolan ipuçları** (4 sn) gösterilir. Her ipucu bir kez gösterilir; gösterilenler `localStorage`'a (`hf_tips_seen`) kaydedilir ve sonraki koşularda tekrar çıkmaz.

| Tetikleyici | İpucu metni |
|---|---|
| Oda 1 başlangıcı | "WASD: hareket · Fare: nişan · Sol tık: ateş · Boşluk: atıl" |
| Isı ilk kez %60'ı geçince | "Fişeğin ısınıyor! Ateşi bırakırsan soğur, 100'de elinde patlar." |
| İlk kaza | "Kaza! Isı çubuğunu takip et." |
| İlk "Islak" durumu | "Islandın! Fişeklerin 2 kat hızlı ısınır. Su damlalarından uzak dur." |
| İlk garanti parça | "Yeni parça! Bir sonraki tezgâhta fişeğine takabilirsin." |
| İlk tezgâh ekranı (oda 1 sonrası) | "Envanterden bir parçaya tıklayarak fişeğini yeniden kur." |
| İlk tarif keşfi | "Tarif keşfettin! Bazı parçalar birlikte gizli güçler açar." |
| Boss Faz 3 başlangıcı | "Boss'un rengine uygun renk tozuyla vur: 2 kat hasar!" |

Ana menüde "İpuçlarını sıfırla" seçeneği bulunsun.

---

## 15. Ses (Opsiyonel, son aşama)

Web Audio API ile sentezle (dosya yok):
- Ateş: kısa yükselen "fşşş" (filtrelenmiş beyaz gürültü)
- Patlama: düşük frekanslı "bum" + gürültü patlaması
- Kaza: daha uzun ve distorsiyonlu patlama
- Ödül/tezgâh tıklaması: kısa sinüs "tık"
- Gece yarısı gösterisi: art arda patlamalar

Ana menüde sesi açıp kapatan bir düğme bulunsun (varsayılan açık, tercih `localStorage`'a kaydedilsin).

---

## 16. Zafer: Gece Yarısı Gösterisi

Boss ölünce:
1. Ekran kararır, saat **00:00** olur, büyük **"MUTLU YILLAR!"** yazısı belirir.
2. Gökyüzünde **8-10 sn** boyunca havai fişek gösterisi oynar. Gösteri, oyuncunun **koşu boyunca kullandığı renk tozlarını** ve gövde şekillerini kullanır (ör. Mortar kullandıysa yay çizen büyük fişekler, Mor kullandıysa şimşekli patlamalar).
3. Ardından istatistik ekranı: süre, öldürülen düşman, kullanılan fişekler, keşfedilen tarifler.
4. Bu koşuda İkinci Fişek kilidi açıldıysa: **kilit bildirimi** (Bölüm 9.1).
5. "Ana Menü" butonu.

---

## 17. Kalıcı Veri (`localStorage`)

| Anahtar | İçerik |
|---|---|
| `hf_dual_unlocked` | `"1"` ise İkinci Fişek açık |
| `hf_recipes` | Keşfedilen tarif ID'lerinin JSON dizisi |
| `hf_stats` | `{ runs, wins, bestRoom }` |
| `hf_sound` | `"1"` / `"0"` |
| `hf_last_kit` | Son seçilen kit ID'si |
| `hf_tips_seen` | Gösterilmiş ipucu ID'lerinin JSON dizisi |

`localStorage` erişilemezse oyun hata vermeden çalışmaya devam etsin (try/catch).

---

## 18. Geliştirme Aşamaları

Sırayla ilerle. **Her aşama sonunda oyun tarayıcıda açılıp oynanabilir olmalı.** Bir aşamayı bitirince **dur**, yapılanları özetle ve aşağıdaki test listesini kullanıcıya hatırlat. Kullanıcı onay vermeden sonraki aşamaya geçme.

Toplam süre ~3 saattir. Süreler hedeftir; bir aşama uzarsa **sonraki aşamalardan değil, en sondaki opsiyonel aşamalardan** kesilir. **Aşama 0-3 bittiğinde (≈1 sa 55 dk) elde oynanabilir, baştan sona bir oyun olmalı.**

**Her aşamanın bitiş şartı:** `npm run build` hatasız geçer, tarayıcı konsolunda hata yoktur ve aşamanın sonunda bir git commit'i atılır (mesaj: `Aşama N: <kısa özet>`). Bir sonraki aşama bir şeyi bozarsa bu commit'e geri dönülebilir. Gerisi bunu zenginleştirir.

| # | Aşama | Hedef süre | Kapsam |
|---|---|---|---|
| 0 | **Proje kurulumu** | 10 dk | Vite `vanilla-ts` şablonunu proje köküne kur, örnek dosyaları sil, `base: './'` ve `strict` ayarla, `npm run dev` ile boş siyah canvas'ın açıldığını ve `npm run build`'in geçtiğini doğrula. Git deposu başlat ve ilk commit'i at (`.gitignore` içinde `node_modules` ve `dist`). |
| 1 | **Çekirdek** | 30 dk | Canvas kurulumu, ölçekleme, `CONFIG`, oyun döngüsü, WASD, fareyle nişan, dash, Roket ile ateş + basit patlama, Gölgecik, çarpışma, can, ölüm → yeniden başlama. |
| 2 | **Fişek sistemi** | 40 dk | 4 yuva, 12 parçanın hepsi, hasar hesabı, element etkileri (5.9 kuralları), ısı ve kaza, kendi patlamasından hasar, düşman mermisi söndürme. Geçici olarak 1-4 tuşlarıyla parça değiştirme (test için, Aşama 3'te kaldırılır). |
| 3 | **Koşu yapısı** | 35 dk | Durum makinesi, kit seçimi, 5 oda + dalgalar (henüz sadece Gölgecik ile), garanti parça kutusu, ödül ekranı (karşılaştırmalı), tezgâh ekranı, oyun saati, duraklatma menüsü, oyun bitti ekranı. |
| 4 | **Düşmanlar ve boss** | 30 dk | Su Damlası, Rüzgâr Ruhu, Kara Bulut, Ebedi Gece (3 faz). Dalgalar tabloya göre tamamlanır. |
| 5 | **Cila** | 20 dk | Partiküller, parlama, ekran sarsıntısı, HUD, element sembolleri, ipuçları, zafer gösterisi, ana menü. |
| 6 | **Kilit ve meta** | 15 dk | İkinci Fişek kilidi (Bölüm 9), tarifler + Tarif Defteri, istatistikler. |
| 7 | **Opsiyonel** | kalan süre | Ses, tezgâh önizlemesi, hasar sayıları. |

### 18.1 Aşama sonu test listeleri (kullanıcı ~1 dk'da kontrol eder)

- **Aşama 0:** `npm run dev` ile sayfa açılıyor ve koyu bir canvas görünüyor mu? `npm run build` hatasız geçiyor mu? İlk git commit'i atılmış mı?
- **Aşama 1:** Karakter 8 yönde akıcı hareket ediyor mu? Fareye doğru ateş ediyor mu? Gölgecikler ölüyor mu ve oyuncuya hasar veriyor mu? Ölünce oyun yeniden başlıyor mu? Pencere boyutu değişince canvas düzgün ölçekleniyor mu?
- **Aşama 2:** 1-4 tuşlarıyla her parçayı dene: Mortar yay çiziyor mu, Topaç durup dönüyor mu, Çift fitil iki kez patlıyor mu? Ağır barutla 5-6 atışta kaza oluyor mu? Mor şimşek sekiyor mu, Mavi yavaşlatıyor mu?
- **Aşama 3:** Kit seçip 5 odayı baştan sona oynayabiliyor musun? Her oda sonunda hediye kutusu + ödül + tezgâh geliyor mu? Tezgâhta parça değiştirince istatistikler güncelleniyor mu? Esc menüsü çalışıyor mu?
- **Aşama 4:** Islak durumu ısıyı hızlandırıyor mu? Rüzgâr topu oyuncuyu itiyor mu? Kara Bulut yağmur alanı bırakıyor mu? Boss'un 3 fazı da sırayla geliyor mu, Faz 2'de ekran kararıyor mu?
- **Aşama 5:** Patlamalar parlıyor ve ekran sarsılıyor mu? İpuçları doğru anda bir kez çıkıyor mu? Boss ölünce gösteri oynuyor mu?
- **Aşama 6:** Shift + U ile kilidi aç: tezgâhta iki fişek var mı, Q ile geçiş ve ayrı ısı çubukları çalışıyor mu? Sayfayı yenileyince kilit açık kalıyor mu?

### 18.2 Denge hedefleri

Sayıları bu hedeflere göre ayarla (`CONFIG` üzerinden):
- Her üç kitle de, hiç parça değiştirmeden **Oda 3'e kadar** rahatça gelinebilmeli.
- Başlangıç kitiyle boss'u yenmek **zor ama imkânsız değil** olmalı; parça yükseltmeleri ve iyi bir tezgâh kurulumu boss'u belirgin şekilde kolaylaştırmalı.
- Hiçbir kit diğerlerinden açıkça üstün olmamalı.
- Sürekli ateş eden bir oyuncu her kitte ara sıra kazaya girmeli; ısıyı yöneten oyuncu hiç girmemeli.
- Bir oda ortalama 60-90 sn, boss 2-3 dk sürmeli.

### 18.3 Ajan için prompt şablonu (Antigravity veya benzeri ajan tabanlı IDE)

Proje klasörü: bu dokümanın bulunduğu klasör. Vite projesi bu klasörün kökünde kurulur (Bölüm 2.2).

```
Bu klasördeki havai-fisekci-tasarim.md dosyasını baştan sona oku.
Şimdi SADECE Aşama {N}'yi uygula (Bölüm 18). Bölüm 2'deki teknik kısıtlara ve
klasör yapısına uy, önceki aşamaların kodunu koru.
Bitince: (1) npm run build'in hatasız geçtiğini doğrula, (2) npm run dev ile oyunu
tarayıcıda aç, Bölüm 18.1'deki Aşama {N} test listesini kendin kontrol et ve konsolda
hata olmadığını doğrula, (3) git commit at, (4) ne eklediğini ve testlerin sonucunu
5 maddede özetle. Sonraki aşamaya geçme.
```

Bir hata bulunduğunda: *"Aşama {N} testinde şu sorun var: … Sadece bunu düzelt, başka bir şeyi değiştirme, sonra build'i ve tarayıcıyı tekrar kontrol et."*

Denge ayarı için (küçük model): *"Sadece `src/config.ts` içindeki değerleri değiştir: …"*

---

## 19. Kapsam Dışı (EKLEME)

- Dükkân/para sistemi
- Birden fazla karakter
- Prosedürel harita veya kaydırılan (scroll) dünya; arena tek ekrandır
- Ek yuva açma (ikinci renk yuvası vb.)
- Mobil/dokunmatik kontroller
- Çoklu oyuncu
- Harici görsel, ses, font veya çalışma zamanı kütüphanesi (yalnızca `vite` ve `typescript` geliştirme bağımlılığı olarak var)
- HTML/DOM tabanlı arayüz (tüm arayüz canvas'a çizilir)

---

## 20. Kabul Kriterleri

- [ ] `npm install && npm run dev` ile oyun internetsiz çalışıyor; `npm run build` hatasız geçiyor ve `npm run preview` ile derlenmiş sürüm oynanabiliyor.
- [ ] TypeScript `strict` modda; kodda `any` yok, hiçbir dosya ~400 satırı aşmıyor.
- [ ] Koşu, 3 kitten biri seçilerek başlıyor; her kit farklı bir oyun tarzı hissettiriyor.
- [ ] Her oda sonunda garanti parça kutusu çıkıyor; bir koşuda parçaların çoğu görülebiliyor.
- [ ] 12 parçanın her biri belirgin ve tarif edildiği gibi farklı davranıyor.
- [ ] Elementler yalnızca renkle değil, sembolle de ayırt edilebiliyor.
- [ ] İlk koşuda ipuçları doğru anlarda birer kez gösteriliyor.
- [ ] Tezgâhta her oda arasında fişek serbestçe değiştirilebiliyor ve istatistikler anında güncelleniyor.
- [ ] Isı göstergesi çalışıyor; aşırı ısınma kazaya yol açıyor.
- [ ] 5 oda + boss baştan sona oynanabiliyor; zafer ve ölüm ekranları çalışıyor.
- [ ] İlk oyunda İkinci Fişek **kapalı**; 3 koşu tamamlanınca ya da boss'a ilk ulaşılınca (hangisi önce olursa) açılıyor, bildirim koşu sonunda çıkıyor, ana menüde ilerleme görünüyor, sayfa yenilense bile açık kalıyor; açıkken iki fişek ve ayrı ısı çubukları çalışıyor.
- [ ] Shift + U ile kilit test amaçlı açılıp kapanabiliyor.
- [ ] Ekranda ~60 düşman ve yoğun partikül varken akıcı (≈60 FPS).
- [ ] Tüm ayar değerleri `src/config.ts` içindeki `CONFIG` nesnesinde toplanmış, kolayca dengelenebiliyor.
