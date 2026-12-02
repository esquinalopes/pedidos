"use client";

import { FormEvent, useState } from "react";
import { AlertCircle, Eye, EyeOff, Lock, LogIn, User, UserCheck } from "lucide-react";
import { saveSession, validateCredentials, WAITER_PRESETS } from "@/lib/auth";
import { SessionUser } from "@/types/pos";
import { InstallAppBanner } from "./InstallAppBanner";

interface LoginScreenProps {
  onLoginSuccess: (session: SessionUser) => void;
  pwa: {
    canNativeInstall: boolean;
    isInstalled: boolean;
    isIos: boolean;
    showIosGuide: boolean;
    setShowIosGuide: (open: boolean) => void;
    installFeedback: string | null;
    triggerInstall: () => void;
  };
}

export function LoginScreen({ onLoginSuccess, pwa }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [waiterName, setWaiterName] = useState("Elivando");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateCredentials(username, password)) {
      setError("Login ou senha incorretos. Verifique os dados da equipe.");
      return;
    }
    setError(null);
    const session = saveSession(waiterName || "Elivando");
    onLoginSuccess(session);
  };

  return (
    <main className="min-h-[100dvh] w-full bg-[#071713] px-4 py-5 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-4">
        {/* PRIMEIRA COISA AO ABRIR O LINK: Instalar App no celular */}
        <InstallAppBanner
          canNativeInstall={pwa.canNativeInstall}
          isInstalled={pwa.isInstalled}
          isIos={pwa.isIos}
          showIosGuide={pwa.showIosGuide}
          setShowIosGuide={pwa.setShowIosGuide}
          installFeedback={pwa.installFeedback}
          onInstallClick={pwa.triggerInstall}
          variant="hero"
        />

        {/* Cartão de Login */}
        <section className="rounded-xl border border-[#D8A24A]/25 bg-[#0C221D] p-6 shadow-2xl shadow-black/45">
          <div className="flex flex-col items-center text-center">
            <img
              src="/logo-esquina-lopes.png"
              alt="Esquina Lopes Petiscaria"
              className="h-28 w-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
            />
            <h1 className="mt-3 font-display text-lg font-bold tracking-wider text-[#F6EFE0]">
              SISTEMA DE PEDIDOS
            </h1>
            <p className="mt-0.5 text-xs text-[#B9B09A]">
              Mesas, comandas e cozinha sincronizados em tempo real
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-user" className="block text-xs font-semibold uppercase tracking-wider text-[#C8BFA9]">
                Login
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
                <input
                  id="login-user"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Digite o login"
                  required
                  className="w-full rounded-lg border border-white/15 bg-[#071713] py-3 pl-10 pr-3 text-sm text-[#F6EFE0] placeholder:text-[#6E6A5E] focus:border-[#D8A24A] focus:outline-none focus:ring-1 focus:ring-[#D8A24A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold uppercase tracking-wider text-[#C8BFA9]">
                Senha
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
                <input
                  id="login-pass"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite a senha"
                  required
                  className="w-full rounded-lg border border-white/15 bg-[#071713] py-3 pl-10 pr-11 text-sm text-[#F6EFE0] placeholder:text-[#6E6A5E] focus:border-[#D8A24A] focus:outline-none focus:ring-1 focus:ring-[#D8A24A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#9E9683] hover:text-[#F6EFE0] cursor-pointer"
                  aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="waiter-name" className="block text-xs font-semibold uppercase tracking-wider text-[#C8BFA9]">
                Quem está atendendo? (aparece nos pedidos)
              </label>
              <div className="relative mt-1.5">
                <UserCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
                <input
                  id="waiter-name"
                  type="text"
                  value={waiterName}
                  onChange={(e) => setWaiterName(e.target.value)}
                  placeholder="Ex.: Elivando, João, Maria..."
                  className="w-full rounded-lg border border-white/15 bg-[#071713] py-2.5 pl-10 pr-3 text-sm text-[#F6EFE0] placeholder:text-[#6E6A5E] focus:border-[#D8A24A] focus:outline-none focus:ring-1 focus:ring-[#D8A24A]"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WAITER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWaiterName(preset)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      waiterName === preset
                        ? "border-[#D8A24A] bg-[#D8A24A]/20 text-[#F2C97D]"
                        : "border-white/10 bg-[#081915] text-[#B9B09A] hover:border-white/25"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-2.5 text-xs text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D8A24A] py-3.5 text-sm font-bold text-[#071713] transition hover:bg-[#E7B866] active:scale-[0.99] cursor-pointer"
            >
              <LogIn className="h-4 w-4 stroke-[2.5]" />
              <span>Entrar no Sistema</span>
            </button>
          </form>
        </section>

        <p className="text-center text-[11px] text-[#7D7768]">
          Esquina Lopes Petiscaria • Comanda Digital em Tempo Real
        </p>
      </div>
    </main>
  );
}
