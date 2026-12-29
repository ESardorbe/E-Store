import { NestExpressApplication } from "@nestjs/platform-express"
import { getConnectionToken } from "@nestjs/mongoose"
import { Test } from "@nestjs/testing"
import { rmSync } from "fs"
import { Connection } from "mongoose"
import { join } from "path"
import * as request from "supertest"
import { AppModule } from "../src/app.module"
import { MailService } from "../src/auth/mail.service"
import { createValidationPipe } from "../src/common/validation-pipe"

const USER = { firstName: "Ali", lastName: "Valiyev", email: "ali@example.com", password: "sinov12345" }
const ADMIN = { ...USER, firstName: "Admin", email: "admin@example.com" }

describe("Do'kon (e2e)", () => {
  let app: NestExpressApplication
  let db: Connection
  let userToken: string
  let adminToken: string
  let productId: string
  const codes = new Map<string, string>()
  const uploaded: string[] = []

  const http = () => request(app.getHttpServer())
  const as = (token: string) => ({ Authorization: `Bearer ${token}` })
  const product = (name: string, category_id: string) => ({
    name, category_id, imageUrl: "http://localhost/telefon.png", price: 120, newPrice: 100, colour: "Qora", details: "Sinov telefoni",
  })
  const order = (amount: number) => ({
    deliveryDetails: { address: "Amir Temur 1", city: "Toshkent", contactPhone: "+998900000000", deliveryMethod: "standard" },
    paymentDetails: { amount, paymentMethod: "paypal", paymentToken: "sinov" },
  })

  async function signUp(person: typeof USER) {
    await http().post("/auth/register").send(person).expect(201)
    await http().post("/auth/login").send({ email: person.email, password: person.password }).expect(400)
    await http().post("/auth/verify-email").send({ email: person.email, verifyCode: codes.get(person.email) }).expect(201)
  }
  const login = async ({ email, password }: typeof USER) =>
    (await http().post("/auth/login").send({ email, password }).expect(201)).body.accessToken as string

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({
        sendVerificationCode: async (email: string, code: string) => void codes.set(email, code),
        sendResetPasswordCode: async (email: string, code: string) => void codes.set(email, code),
      })
      .compile()
    app = module.createNestApplication<NestExpressApplication>()
    app.useGlobalPipes(createValidationPipe())
    await app.init()
    db = app.get<Connection>(getConnectionToken())
    await db.dropDatabase()
    await db.syncIndexes()
  })

  afterAll(async () => {
    for (const file of uploaded) rmSync(join(process.cwd(), "uploads", "profiles", file), { force: true })
    await db?.dropDatabase()
    await app?.close()
  })

  it("ro'yxatdan o'tish, emailni tasdiqlash va kirish", async () => {
    await signUp(USER)
    await signUp(ADMIN)
    await db.collection("users").updateOne({ email: ADMIN.email }, { $set: { role: "admin" } })
    userToken = await login(USER)
    adminToken = await login(ADMIN)
    await http().get("/auth/profile").expect(401)
  })

  it("parol, kod va tokenlar javobga chiqmaydi", async () => {
    const profile = await http().get("/auth/profile").set(as(userToken)).expect(200)
    const all = await http().get("/auth/all-users").set(as(adminToken)).expect(200)
    expect(all.body).toHaveLength(2)
    for (const user of [profile.body, ...all.body]) {
      expect(user.email).toBeDefined()
      for (const field of ["password", "verifyCode", "accessToken", "refreshToken"]) expect(user).not.toHaveProperty(field)
    }
  })

  it("mahsulotni faqat admin qo'shadi", async () => {
    const category = await http().post("/categories").set(as(adminToken)).send({ name: "Telefonlar", description: "Sinov" }).expect(201)
    const phone = product("Telefon (2026)", category.body._id)
    await http().post("/products").set(as(userToken)).send(phone).expect(401)
    productId = (await http().post("/products").set(as(adminToken)).send(phone).expect(201)).body._id
    await http().post("/products").set(as(adminToken)).send(phone).expect(409)

    const list = await http().get("/products").query({ category_id: category.body._id }).expect(200)
    expect(list.body.products.map((one: { _id: string }) => one._id)).toEqual([productId])
  })

  it("qidiruv maxsus belgilarni oddiy matn deb oladi", async () => {
    expect((await http().get("/products").query({ search: "(2026)" }).expect(200)).body.total).toBe(1)
    expect((await http().get("/search").query({ q: "(" }).expect(200)).body.products).toHaveLength(1)
  })

  it("savatni tozalash foydalanuvchini o'chirmaydi", async () => {
    await http().post("/products/newcart").set(as(userToken)).send({ productId, quantity: 1 }).expect(200)
    await http().delete("/products/cart").set(as(userToken)).expect(200)
    expect((await http().get("/products/cart/my").set(as(userToken)).expect(200)).body).toEqual([])
    await http().get("/auth/profile").set(as(userToken)).expect(200)
  })

  it("buyurtma: summa mos kelmasa rad etiladi, mos kelsa savat bo'shaydi, keyin bekor qilinadi", async () => {
    await http().post("/products/newcart").set(as(userToken)).send({ productId, quantity: 2 }).expect(200)
    await http().post("/orders").set(as(userToken)).send(order(1)).expect(409)
    const created = await http().post("/orders").set(as(userToken)).send(order(200)).expect(201)
    const id = created.body.order._id
    expect(created.body.order.totalAmount).toBe(200)
    expect((await http().get("/products/cart/my").set(as(userToken))).body).toEqual([])

    await http().get(`/orders/${id}`).set(as(adminToken)).expect(404)
    const cancelled = await http().delete(`/orders/${id}/cancel`).set(as(userToken)).expect(200)
    expect(cancelled.body.order).toMatchObject({ status: "cancelled", paymentDetails: { status: "refunded" } })
    await http().delete(`/orders/${id}/cancel`).set(as(userToken)).expect(400)
  })

  it("begona sharhni faqat admin o'chiradi", async () => {
    const review = await http().post(`/reviews/product/${productId}`).set(as(adminToken)).send({ rating: 4, comment: "Yaxshi" }).expect(201)
    await http().delete(`/reviews/admin/${review.body._id}`).set(as(userToken)).expect(401)
    expect((await http().get(`/reviews/rating/${productId}`).expect(200)).body).toEqual({ averageRating: 4, reviewCount: 1 })
    await http().delete(`/reviews/admin/${review.body._id}`).set(as(adminToken)).expect(200)
  })

  it("yuklangan fayl kengaytmasi nomidan emas, turidan olinadi", async () => {
    const send = (contentType: string) =>
      http().post("/upload/profile-image").set(as(userToken)).attach("file", Buffer.from("<h1>salom</h1>"), { filename: "rasm.html", contentType })
    const saved = await send("image/png").expect(201)
    const name = saved.body.imageUrl.split("/").pop()
    uploaded.push(name)
    expect(name).toMatch(/^[0-9a-f]{32}\.png$/)
    await send("text/html").expect(400)
  })

  it("o'chirilgan mahsulot savatni buzmaydi", async () => {
    await http().post("/products/newcart").set(as(userToken)).send({ productId, quantity: 1 }).expect(200)
    await http().delete(`/products/${productId}`).set(as(adminToken)).expect(200)
    expect((await http().get("/products/cart/my").set(as(userToken)).expect(200)).body).toEqual([])
  })

  it("parolni tiklash: muddati o'tgan kod 400, yangisi ishlaydi", async () => {
    const change = () => http().post("/auth/update-password").send({ email: USER.email, verifyCode: codes.get(USER.email), newPassword: "yangi12345" })
    await http().post("/auth/reset-password").send({ email: USER.email }).expect(201)
    await db.collection("users").updateOne({ email: USER.email }, { $set: { verifyCodeExpiresAt: new Date(0) } })
    await change().expect(400)
    await http().post("/auth/reset-password").send({ email: USER.email }).expect(201)
    await change().expect(201)
    await login({ ...USER, password: "yangi12345" })
  })

  it("chiqqandan keyin token ishlamaydi", async () => {
    await http().post("/auth/logout").set(as(userToken)).expect(201)
    await http().get("/auth/profile").set(as(userToken)).expect(401)
  })
})
