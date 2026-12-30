# ZAL · Toshkent

LibreYOLO26n, PyTorch, ByteTrack va FastAPI. Mac’da loyiha papkasidan `zsh Restoran.command`, Windows’da `Restoran.bat` orqali [panelni oching](http://127.0.0.1:8798/). Mac’da Finder orqali ochish uchun bir marta `chmod +x *.command` bajaring. Kamera faqat «Jonli kamera» tanlanganda ishga tushadi.

**Demo** — Mac’da Demo.command, Windows’da Demo.bat yoki bevosita web/index.html faylini oching. Brauzer videoni tarmoqdan oladi. Server mahalliy nusxa mavjud bo‘lsa uni ishlatadi. Video ochilmasa, saqlangan tahlil statik rasm ustida ishlaydi. 1.5× tezlikda 90 soniya 60 soniyada namoyish etiladi. 2× rejimida 1 real soniya 2 kamera soniyasiga teng. Taymerlar video vaqtidan foydalanadi, pauzada to‘xtaydi. Jonli kamera doim 1×.

**Qishki demo** — dastlab 1× tezlikda ovozsiz boshlanadi. Bo‘sh stol ko‘k. Band stolda navbatdagi xizmatgacha qolgan vaqt soniyama-soniya kamayadi. Vaqtning yarmi o‘tgach yashil rang asta-sekin sariqqa, so‘ng qizilga o‘tadi. «+» belgisi kechikishni bildiradi. Stolni bosib, qancha vaqt o‘tganini ham ko‘rish mumkin.

Demo uchun 5-stol mijozi yozuvdan 1 daqiqa 35 soniya oldin kelgan deb olindi. «Kechikishni ko‘rish» tugmasi 21-soniyaga o‘tkazadi. 25-soniyada buyurtma muddati tugaydi. 40-soniyada buyurtma 15 soniya kech olingach, choy taymeri boshlanadi. Demo vaqtlari LibreYOLO26 video tahliliga va jonli kameraga ta’sir qilmaydi.

**Jonli kamera** — Mac’da Restoran.command, Windows’da Restoran.bat. Server faqat 127.0.0.1:8798 da ishlaydi. Python 3.13 tavsiya etiladi. Birinchi ishga tushirishda paketlar yuklanadi. CUDA mavjud bo‘lsa GPU, aks holda CPU tanlanadi. Kamera indeksi sukut bo‘yicha 0. Boshqa kamera uchun ZAL_CAMERA muhit o‘zgaruvchisiga indeks yoki RTSP manzilini bering. Kamera kadrining nisbati 16:9 bo‘lishi kerak.

**Hududlar** — Akmal 1–4-stollarga, Nodir 5–8-stollarga mas’ul. “Hududlar” oynasida pol chegaralarini surib saqlang. Oltin rangdagi bar ikkisi uchun umumiy va ustuvor. Oyoq nuqtasi barga kirsa, boshqa hududdagi vaqt oshmaydi. 96 soniyadan sariq ogohlantirish, 120 soniyadan oshganda bir martalik qizil signal beriladi. Chiqib qaytganda yangi tashrif boshlanadi. Kuzatuv uzilsa uzluksiz tashrif tugaydi. Noma’lum vaqt alohida hisoblanadi. Boshqa rakursda vision.py ichidagi SEATS, SURFACES va web/core.js ichidagi centers ham moslanadi.

**Xizmat** — bandlik va ofitsiant yaqinlashuvi avtomatik baholanadi. Birinchi tashrif va buyurtma vaqti o‘tirishdan, choy va taom vaqti buyurtmadan sanaladi. Dastlab band stollarda kelish vaqti noma’lum. Buyurtmaga 120, choyga 180, taomga 600 soniya beriladi. Geometriya, turish vaqti va stol rangidagi o‘zgarish orqali taklif qilingan xizmatni stol kartasida tasdiqlang. Operator o‘zi ham belgi kiritishi mumkin. Tasdiqlashdan oldin xizmat qilgan xodimni tanlang. Bu dastur ovoz yoki kassa ma’lumotidan buyurtmani aniqlamaydi. CSV tugmasi joriy tahlilni chiqaradi. Jonli seans holati brauzerda, video belgilari va chegaralar localStorage’da turadi.

**Ssenariy** — vaqt sun’iy o‘tkaziladi, fondagi harakatga bog‘lanmagan. 4-stol taomi 25 s kechikadi. 6-stolda buyurtma 19 s va choy 24 s kechikadi. Video slayderini 61-soniyaga sursangiz, Akmal barda 129 s turgan va qizil signal chiqqan bo‘ladi. Bu 90 soniyalik videoda 2 daqiqalik qoidani tekshirishga imkon beradi.

## Model va tekshiruv

LibreYOLO26n odamlarni topadi. ByteTrack harakatni kuzatadi. Yashil forma, trek raqami va koordinatalardan ofitsiant roli taxmin qilinadi. Ismlar boshlang‘ich joyga qarab biriktiriladi. Boshqa kiyim, kamera yoki rakurs uchun `vision.py` dagi forma va joy sozlamalarini moslang. «Ismlarni almashtirish» tugmasi treklarni joriy vaqtdan boshlab almashtiradi.

90 soniyalik sintetik yozuvning har soniyasidan 4 kadr olindi. 360 nuqtaning 304 tasida ikkita ofitsiant treki avtomatik qaytdi. Bu ko‘rsatkich aniqlik bahosi emas. `web/tracks.js` model natijalarini saqlaydi. `web/review.js` faqat yozuvdagi ayrim pozitsiyalarni qo‘lda belgilangan nuqtalar yoki 1,5 soniyagacha bo‘lgan uzilishlarda interpolatsiya bilan to‘ldiradi. Bunday pozitsiyalar ≈ bilan belgilanadi. Jonli rejimda demo tuzatishlari qo‘llanmaydi.

- `node test.cjs` va `node tests/ui.cjs` hududlar, taymerlar, KPI va qayta ijroni tekshiradi.
- `zsh Analyze.command` namunaviy videoni yuklaydi, tahlilni yangilaydi va kamera ishlovchisini o‘sha yozuv bilan sinaydi. Windows’da virtual muhit ichida `python prepare_video.py` va `python test_stream.py` ishlating.
- `python label.py` orqali namunaviy ikki sinfli belgilarni tayyorlang. Ularni qo‘lda tekshirgach `python train.py` yordamida LibreYOLO26n modelini qo‘shimcha o‘qitish mumkin. Tekshirilgan guest va waiter sinfli vaznlar uchun serverni ishga tushirishdan oldin `ZAL_WEIGHTS` o‘zgaruvchisiga fayl manzilini kiriting. Standart model avtomatik almashtirilmaydi.
