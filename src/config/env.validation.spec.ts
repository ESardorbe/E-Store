import { validateEnv } from "./env.validation"

const full = {
  MONGO_URI: "mongodb://localhost:27017/e-store",
  JWT_SECRET_KEY: "test",
  MAIL_USER: "test@example.com",
  MAIL_PASS: "test",
  MAIL_FROM: "test@example.com",
}

describe("validateEnv", () => {
  it("hamma qiymat bo'lsa, o'zini qaytaradi", () => {
    expect(validateEnv(full)).toBe(full)
  })

  it("yetishmagan va bo'sh qiymatlarning nomini aytadi", () => {
    const { MONGO_URI, ...rest } = full
    expect(() => validateEnv({ ...rest, MAIL_PASS: "" })).toThrow("MONGO_URI, MAIL_PASS")
  })
})
