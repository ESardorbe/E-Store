const REQUIRED = ["MONGO_URI", "JWT_SECRET_KEY", "MAIL_USER", "MAIL_PASS", "MAIL_FROM"]

export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((key) => !env[key])
  if (missing.length) {
    throw new Error(`.env faylida yetishmayapti: ${missing.join(", ")}. Namuna: .env.example`)
  }
  return env
}
