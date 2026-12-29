// Testlar .env faylini emas, shu qiymatlarni ishlatadi: haqiqiy baza va pochtaga ulanib ketmasin.
process.env.MONGO_URI = process.env.E2E_MONGO_URI ?? "mongodb://127.0.0.1:27017/e-store-e2e"
process.env.JWT_SECRET_KEY = "e2e-sinov-kaliti"
process.env.MAIL_USER = "test@example.com"
process.env.MAIL_PASS = "test"
process.env.MAIL_FROM = "test@example.com"
process.env.BASE_URL = "http://localhost:3000"
