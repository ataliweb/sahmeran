# Şahmeran

Tarayıcıda oynanan, Göbeklitepe ve Şahmeran temalı bir mağara FPS denemesi. three.js ile yazıldı, oyun motoru kullanılmadı. Tek bölümlük bir prototip ve geliştirilmesi bırakıldı: alıp devam ettirmek serbest.

*A browser cave-shooter prototype built with three.js, no game engine. One level, no longer developed by its author. Fork it and take it anywhere. Code and comments are in Turkish.*

![Tapınak odasında Meran](gorseller/ana.jpg)

| | |
|---|---|
| ![Yeraltı gölü](gorseller/gol.jpg) | ![Nöbetçi](gorseller/asker.jpg) |

## Çalıştırma

Node.js 20.11 ya da üstü gerekir.

```
npm install
npm run indir
npm run derle
```

`indir` asker modelini getirir (2 MB). `derle` iki dosya üretir; çift tıklayıp Chrome ya da Edge'de açılır, sunucu gerekmez:

- `magara.html`: asıl oyun (yaklaşık 48 MB, her şey içinde)
- `sahmeran.html`: dalga dalga yılan gelen ilk arena denemesi

Geliştirirken `npm run sun` ile `http://localhost:5188` açılır; sayfa her yenilendiğinde yeniden derlenir.

*Quick start: `npm install`, `npm run indir` (downloads the soldier model), `npm run derle` (builds), then open `magara.html`.*

## Kontroller

| Tuş | İş |
|---|---|
| W A S D | Yürü |
| Shift | Koş |
| Boşluk | Zıpla |
| Sol tuş / sağ tuş | Ateş / nişan |
| 1 2 3 ya da tekerlek | Tüfek, pompalı, tabanca |
| R | Doldur |
| F | Fener |
| Esc | Durdur |

## İçinde ne var

- Tek bir uzaklık fonksiyonundan (SDF) üretilen mağara: görüntü, çarpışma, mermi ve görüş hattı aynı kaynağı kullanır
- Yedi bölüm, yeraltı gölü, fener ışığı, gizli Göbeklitepe odası
- Devriye gezen, fark eden, ateş eden ve peşe düşen askerler
- Kodla modellenmiş yılanlar ve son düşman Meran
- WebAudio ile kodda üretilen bütün sesler, ses dosyası yok

## Kod haritası (`src/magara/`)

| Dosya | İş |
|---|---|
| `sekil.js` | Mağaranın biçimi, odalar, çarpışma, ışın testi |
| `sahne.js` | Işık, taş, su, sütun, fener, toplananlar, efektler |
| `silahlar.js` | Silah modelleri, değerleri (`TANIM`), tepme, eller |
| `asker.js` | Asker davranışı ve yerleri |
| `yilan.js` | Yılan modeli ve davranışı |
| `iskelet.js` | Kol ve parmak kinematiği |
| `ses.js` | Sesler |
| `oyun.js` | Oyuncu, arayüz, kayıt noktaları, ana döngü |

Adresin sonuna `#test` eklenince `window.test` açılır; oyun kare kare elle ilerletilebilir.

## Bilinen eksikler

- Tek bölüm ve kısa; hikâye yok
- Bütün askerler aynı model
- Sol el tüfeği ve pompalıyı tam kavramıyor
- Telefon ve oyun kolu desteği yok

## Lisans

Kod [MIT](LICENSE) lisanslı. Hazır modellerin koşulları ayrı:

- `varliklar/` içindeki modeller ve dokular: [Poly Haven](https://polyhaven.com), CC0
- `Soldier.glb`: Mixamo kökenli olduğu için depoda yok; `npm run indir` onu [three.js deposundan](https://github.com/mrdoob/three.js/tree/r188/examples/models/gltf) indirir. MIT kapsamında değildir. Oyunu ya da derlenmiş `magara.html` dosyasını yayınlamadan önce Adobe Mixamo koşullarını kontrol edin ya da modeli değiştirin.
