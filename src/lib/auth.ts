import { SessionUser } from "@/types/pos";

const SESSION_KEY = "esquina_lopes_session_v1";

// Credenciais configuradas pelo proprietário da Esquina Lopes Petiscaria
const VALID_LOGIN = "elivando";
const VALID_PASS = "elisa2026";

export const WAITER_PRESETS = ["Elivando", "Garçom 1", "Garçom 2", "Balcão", "Caixa"];

export function validateCredentials(username: string, password: string): boolean {
  return (
    username.trim().toLowerCase() === VALID_LOGIN &&
    password.trim() === VALID_PASS
  );
}

export function loadSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (parsed?.username === VALID_LOGIN && parsed?.waiterName) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(waiterName: string): SessionUser {
  const session: SessionUser = {
    username: VALID_LOGIN,
    waiterName: waiterName.trim() || "Elivando",
    loggedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

export function clearSession(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_KEY);
  }
}
