# ZAL · Toshkent

**Demo** — Mac’da Demo.command, Windows’da Demo.bat yoki bevosita web/index.html faylini oching. Arxivdagi nusxa internet va Python talab qilmaydi. Lokal repozitoriydagi nusxa videoni tarmoqdan oladi. Video ochilmasa, saqlangan tahlil statik rasm ustida ishlaydi. 1.5× tezlikda 90 soniya 60 soniyada namoyish etiladi. 2× rejimida 1 real soniya 2 kamera soniyasiga teng. Taymerlar video vaqtidan foydalanadi, pauzada to‘xtaydi. Jonli kamera doim 1×.

**Qishki demo** — dastlab 1× tezlikda ovozsiz boshlanadi. Bo‘sh stol ko‘k. Band stolda navbatdagi xizmatgacha qolgan vaqt soniyama-soniya kamayadi. Vaqtning yarmi o‘tgach yashil rang asta-sekin sariqqa, so‘ng qizilga o‘tadi. «+» belgisi kechikishni bildiradi. Stolni bosib, qancha vaqt o‘tganini ham ko‘rish mumkin.

Demo uchun 5-stol mijozi yozuvdan 1 daqiqa 35 soniya oldin kelgan deb olindi. «Kechikishni ko‘rish» tugmasi 21-soniyaga o‘tkazadi. 25-soniyada buyurtma muddati tugaydi. 40-soniyada buyurtma 15 soniya kech olingach, choy taymeri boshlanadi. Demo vaqtlari Muse tahliliga va jonli kameraga ta’sir qilmaydi.

**Jonli kamera** — Mac’da Restoran.command, Windows’da Restoran.bat. Server faqat 127.0.0.1:8798 da ishlaydi. Python 3.12 tavsiya etiladi. Birinchi ishga tushirishda paketlar yuklanadi. CUDA mavjud bo‘lsa GPU, aks holda CPU tanlanadi. Kamera indeksi sukut bo‘yicha 0. Boshqa kamera uchun ZAL_CAMERA muhit o‘zgaruvchisiga indeks yoki RTSP manzilini bering. Kamera kadrining nisbati 16:9 bo‘lishi kerak.

**Hududlar** — Akmal 1–4-stollarga, Nodir 5–8-stollarga mas’ul. “Hududlar” oynasida pol chegaralarini surib saqlang. Oltin rangdagi bar ikkisi uchun umumiy va ustuvor. Oyoq nuqtasi barga kirsa, boshqa hududdagi vaqt oshmaydi. 96 soniyadan sariq ogohlantirish, 120 soniyadan oshganda bir martalik qizil signal beriladi. Chiqib qaytganda yangi tashrif boshlanadi. Kuzatuv uzilsa uzluksiz tashrif tugaydi. Noma’lum vaqt alohida hisoblanadi. Boshqa rakursda vision.py ichidagi SEATS, SURFACES va web/core.js ichidagi centers ham moslanadi.

**Xizmat** — bandlik va ofitsiant yaqinlashuvi avtomatik baholanadi. Birinchi tashrif va buyurtma vaqti o‘tirishdan, choy va taom vaqti buyurtmadan sanaladi. Dastlab band stollarda kelish vaqti noma’lum. Buyurtmaga 120, choyga 180, taomga 600 soniya beriladi. Geometriya, turish vaqti va stol rangidagi o‘zgarish orqali taklif qilingan xizmatni stol kartasida tasdiqlang. Operator o‘zi ham belgi kiritishi mumkin. Tasdiqlashdan oldin xizmat qilgan xodimni tanlang. Bu dastur ovoz yoki kassa ma’lumotidan buyurtmani aniqlamaydi. CSV tugmasi joriy tahlilni chiqaradi. Jonli seans holati brauzerda, video belgilari va chegaralar localStorage’da turadi.

**Ssenariy** — vaqt sun’iy o‘tkaziladi, fondagi harakatga bog‘lanmagan. 4-stol taomi 25 s kechikadi. 6-stolda buyurtma 19 s va choy 24 s kechikadi. Video slayderini 61-soniyaga sursangiz, Akmal barda 129 s turgan va qizil signal chiqqan bo‘ladi. Bu 90 soniyalik videoda 2 daqiqalik qoidani tekshirishga imkon beradi.

**Model** — hall26.pt, YOLO26n, 10 epoch, 93 ta mashq va 13 ta boshqa lavhadagi tekshiruv kadri. Ikki sinf guest va waiter. Psevdobelgilar YOLO26m va yashil forma rangidan olingan. Kichik sintetik tekshiruvda mAP50 0.898, ofitsiant recall 0.616. Natijalar haqiqiy restoran aniqligini bildirishi uchun alohida qo‘lda belgilangan yozuv zarur. Ismlar boshlang‘ich joy va trekka qarab biriktiriladi, xodimlar kesishganda almashib ketishi mumkin. “Ismlarni almashtirish” joriy vaqtdan boshlab tuzatadi. Muse yozuvida YOLO26m, hall26.pt hamda 2-stol uchun qo‘shimcha YOLO26n tekshiruvi ishlatilgan. Videoning 360 ta vaqt nuqtasidan 314 tasida ikkala trek ham avtomatik qaytdi. Yetishmagan va ayrim noto‘g‘ri koordinatalar qo‘lda baholangan. Ular web/review.js da alohida saqlanadi va ≈ bilan belgilanadi. Bu tuzatishlar jonli kameraga tatbiq etilmaydi. YOLO ramkalari xom aniqlashlarni ko‘rsatadi. Harakatlar orasida generativ video va montaj nuqsonlari saqlangan. Kamera rejimi yengil hall26.pt va rangdan foydalanadi.

**Sinov** — node test.cjs va node tests/ui.cjs. Arxivda test_server.py haqiqiy kamera o‘rniga web/camera.mp4 dan foydalanadi. Serverni sinash uchun avval 8798 portini bo‘shating.

**Qayta o‘qitish** — arxivdagi hall/ va dataset.yaml bilan python train.py ishlaydi. Dastlabki yolo26n.pt vaznlari kerak. Sinovdan o‘tgan hall26.pt faylini trening avtomatik almashtirmaydi.

[Zal_YOLO26_v2.zip](https://d2ol7oe51mr4n9.cloudfront.net/user_3MVSb02Vd9ER08XQLSZpkQ0vc0Y/0e708a27-c103-4439-8ef5-b95055567105.zip) · video, oflayn panel, tayyor model va ma’lumotlar to‘plami.
