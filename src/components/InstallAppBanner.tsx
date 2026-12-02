"use client";

import { CheckCircle2, Download, Share, Smartphone, X } from "lucide-react";

interface InstallAppBannerProps {
  canNativeInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  showIosGuide: boolean;
  setShowIosGuide: (open: boolean) => void;
  installFeedback: string | null;
  onInstallClick: () => void;
  variant?: "hero" | "compact";
}

export function InstallAppBanner({
  canNativeInstall,
  isInstalled,
  isIos,
  showIosGuide,
  setShowIosGuide,
  installFeedback,
  onInstallClick,
  variant = "hero",
}: InstallAppBannerProps) {
  if (isInstalled && !installFeedback) return null;

  return (
    <>
      {installFeedback ? (
        <div className="w-full rounded-lg border border-emerald-500/40 bg-emerald-950/70 px-4 py-3 text-sm text-emerald-100 flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span className="font-medium">{installFeedback}</span>
        </div>
      ) : variant === "hero" ? (
        <div className="w-full rounded-xl border border-[#D8A24A]/50 bg-[#102C26] p-4 shadow-lg shadow-black/35">
          <div className="flex items-start gap-3.5">
            <img
              src="/icons/icon-192.png"
              alt="Ícone do App Esquina Lopes"
              className="h-14 w-14 shrink-0 rounded-xl border border-[#D8A24A]/40 shadow-md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E7B866]">
                <Smartphone className="h-3.5 w-3.5" />
                <span>App Oficial para Celular</span>
              </div>
              <h2 className="mt-0.5 text-base font-bold text-[#F6EFE0] leading-snug">
                Instale o App Esquina Lopes agora
              </h2>
              <p className="mt-0.5 text-xs text-[#C8BFA9] leading-relaxed">
                Fica na tela inicial do celular, abre em tela cheia e sincroniza pedidos entre todos os garçons.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onInstallClick}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#D8A24A] px-4 py-3 text-sm font-bold text-[#081915] transition duration-150 hover:bg-[#E7B866] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7B866] focus-visible:ring-offset-2 focus-visible:ring-offset-[#102C26] cursor-pointer"
          >
            <Download className="h-4 w-4 stroke-[2.5]" />
            <span>
              {canNativeInstall
                ? "Instalar App no Celular (1 Toque)"
                : isIos
                  ? "Instalar no iPhone (Ver Passo Rápido)"
                  : "Instalar App no Celular"}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onInstallClick}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8A24A]/45 bg-[#D8A24A]/15 px-3 py-1.5 text-xs font-bold text-[#F2C97D] transition hover:bg-[#D8A24A]/25 active:scale-[0.98] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Instalar App</span>
        </button>
      )}

      {/* Modal passo a passo (iPhone Safari ou quando o Chrome ainda não exibiu o banner automático) */}
      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#D8A24A]/40 bg-[#0D241F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/icon-192.png"
                  alt="Esquina Lopes"
                  className="h-11 w-11 rounded-lg border border-[#D8A24A]/40"
                />
                <div>
                  <h3 className="text-base font-bold text-[#F6EFE0]">Instalar na Tela Inicial</h3>
                  <p className="text-xs text-[#C8BFA9]">Leva menos de 5 segundos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-lg p-1.5 text-[#C8BFA9] hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIos ? (
              <ol className="mt-4 space-y-3 text-sm text-[#EFE7D5]">
                <li className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#081915] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8A24A] text-xs font-bold text-[#081915]">
                    1
                  </span>
                  <span>
                    No Safari, toque no botão{" "}
                    <strong className="inline-flex items-center gap-1 text-[#E7B866]">
                      Compartilhar <Share className="h-3.5 w-3.5" />
                    </strong>{" "}
                    na barra inferior.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#081915] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8A24A] text-xs font-bold text-[#081915]">
                    2
                  </span>
                  <span>
                    Role e toque em <strong className="text-[#E7B866]">Adicionar à Tela de Início</strong> e confirme em{" "}
                    <strong>Adicionar</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm text-[#EFE7D5]">
                <li className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#081915] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8A24A] text-xs font-bold text-[#081915]">
                    1
                  </span>
                  <span>
                    No Chrome do celular, toque no menu <strong className="text-[#E7B866]">⋮ (três pontinhos)</strong>{" "}
                    no canto superior direito.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#081915] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8A24A] text-xs font-bold text-[#081915]">
                    2
                  </span>
                  <span>
                    Toque em <strong className="text-[#E7B866]">Instalar aplicativo</strong> ou{" "}
                    <strong className="text-[#E7B866]">Adicionar à tela inicial</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-4 w-full rounded-lg bg-[#D8A24A] py-2.5 text-sm font-bold text-[#081915] hover:bg-[#E7B866] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
