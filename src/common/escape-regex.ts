/** Qidiruv matni regex emas, oddiy matn sifatida ishlashi uchun. */
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
