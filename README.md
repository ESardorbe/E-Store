# E-Store

Telefon do'koni uchun REST API: NestJS 11, MongoDB (Mongoose), JWT. O'quv loyihasi.

## Nimalar bor

- **Kirish:** ro'yxatdan o'tish, email kodi bilan tasdiqlash, parolni tiklash, chiqish. Rollar: `user` va `admin`.
- **Mahsulot va kategoriyalar:** qo'shish va o'zgartirish faqat adminga. Qidiruv, filtr, saralash, sahifalash.
- **Savat, yoqtirganlar, sharhlar va baholar.**
- **Buyurtma:** savat summasi to'lov summasi bilan solishtiriladi, buyurtmani bekor qilsa bo'ladi.
- **Rasm yuklash:** JPG, PNG, GIF, WebP, 5 MB gacha.

To'lov haqiqiy emas: `PaymentService` uni taqlid qiladi, pul yechilmaydi va qaytarilmaydi.

## Ishga tushirish

Node.js 20.19 yoki undan yangi versiya va MongoDB kerak.

```bash
docker run -d --name e-store-mongo -p 27017:27017 mongo:7
npm install
cp .env.example .env   # qiymatlarni to'ldiring
npm run start:dev
```

Hamma yo'llar Swagger'da: http://localhost:3000/api

Tasdiqlash kodlari Gmail orqali ketadi, shuning uchun `MAIL_USER` va `MAIL_PASS` (Gmail ilova paroli) haqiqiy bo'lishi kerak.

Birinchi adminni bazada belgilang, keyin u qaytadan kirsin:

```bash
docker exec e-store-mongo mongosh e-store --eval 'db.users.updateOne({email: "siz@example.com"}, {$set: {role: "admin"}})'
```

## Test

```bash
npm test           # unit testlar, baza kerak emas
npm run test:e2e   # MongoDB kerak: E2E_MONGO_URI, odatda mongodb://127.0.0.1:27017/e-store-e2e
```

E2e testlar `e-store-e2e` bazasini har safar tozalaydi va xat yubormaydi.

## Serverga chiqarish

`Deploy to VPS` faqat qo'lda ishga tushadi: GitHub'da Actions → Deploy to VPS → Run workflow. Undan oldin serverdagi `/ci_cd/.env` to'ldirilgan bo'lishi kerak.
