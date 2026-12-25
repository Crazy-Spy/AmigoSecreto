import React, { useState } from 'react';
import { Gift, Lock, MessageCircleHeart, Sparkles, Trees, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle, enterDemoMode, isFirebaseConfigured, config } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível entrar com o Google. Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen festive-pattern bg-gradient-to-b from-[#0E2B1D] via-[#123524] to-[#1A4B33] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* Decorative soft glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#C89F2B]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#9E1B32]/20 blur-3xl" />

      <div className="w-full max-w-4xl grid md:grid-cols-12 gap-6 items-stretch relative z-10">
        {/* Left festive welcome */}
        <div className="md:col-span-7 rounded-3xl bg-white/10 backdrop-blur-md border border-[#DFBC52]/25 p-8 md:p-10 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#DFBC52]/20 border border-[#DFBC52]/40 px-3.5 py-1 text-xs font-semibold text-[#FBF4DF] tracking-wide uppercase mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Edição {config.year}
            </div>

            <h1 className="font-display text-4xl md:text-5xl font-bold leading-tight text-[#FBF4DF]">
              {config.title}
            </h1>
            <p className="mt-4 text-[#D9E7DF] text-base leading-relaxed">
              Organize o sorteio da família com sigilo total, monte sua lista de presentes sem
              limites e troque recados anônimos até a noite de Natal.
            </p>
          </div>

          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-black/15 border border-white/10 p-4">
              <Lock className="w-5 h-5 text-[#DFBC52] mb-2" />
              <h3 className="font-sans font-semibold text-sm text-[#FBF4DF]">
                Sigilo Total no Sorteio
              </h3>
              <p className="text-xs text-[#C8DBD0] mt-1">
                Sem auto-sorteio, sem pares A ↔ B e nem o organizador vê quem tirou quem.
              </p>
            </div>
            <div className="rounded-2xl bg-black/15 border border-white/10 p-4">
              <Gift className="w-5 h-5 text-[#DFBC52] mb-2" />
              <h3 className="font-sans font-semibold text-sm text-[#FBF4DF]">
                Lista de Presentes Livre
              </h3>
              <p className="text-xs text-[#C8DBD0] mt-1">
                Adicione quantos presentes e links quiser — visível para toda a família.
              </p>
            </div>
            <div className="rounded-2xl bg-black/15 border border-white/10 p-4">
              <MessageCircleHeart className="w-5 h-5 text-[#DFBC52] mb-2" />
              <h3 className="font-sans font-semibold text-sm text-[#FBF4DF]">
                Recados Secretos
              </h3>
              <p className="text-xs text-[#C8DBD0] mt-1">
                Mande dicas para quem te tirou e tire dúvidas anonimamente com quem você tirou.
              </p>
            </div>
            <div className="rounded-2xl bg-black/15 border border-white/10 p-4">
              <Users className="w-5 h-5 text-[#DFBC52] mb-2" />
              <h3 className="font-sans font-semibold text-sm text-[#FBF4DF]">
                Mural da Família
              </h3>
              <p className="text-xs text-[#C8DBD0] mt-1">
                Espaço aberto para conversar, reagir e entrar no clima da festa.
              </p>
            </div>
          </div>
        </div>

        {/* Right login card */}
        <div className="md:col-span-5 rounded-3xl bg-[#FBF8F3] p-8 md:p-9 shadow-2xl border border-[#DFBC52]/30 flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#9E1B32] text-white flex items-center justify-center shadow-lg shadow-[#9E1B32]/25 mb-5 animate-float">
              <Trees className="w-7 h-7" />
            </div>

            <h2 className="font-display text-2xl font-bold text-[#123524]">
              Entrar na Festa
            </h2>
            <p className="text-sm text-[#526058] mt-2">
              Use a conta Google cadastrada pelo organizador para acessar o sorteio e sua lista.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-[#FCE8EC] border border-[#9E1B32]/30 px-4 py-3 text-xs text-[#7D1225]">
                {error}
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={busy || !isFirebaseConfigured}
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 rounded-xl bg-white border border-slate-300 px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 hover:border-slate-400 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                {busy ? 'Conectando...' : 'Entrar com Google'}
              </button>

              {!isFirebaseConfigured && (
                <p className="text-[11px] text-[#7D5E13] bg-[#FBF4DF] border border-[#DFBC52]/40 rounded-lg px-3 py-2">
                  Firebase ainda não configurado neste ambiente (`.env`). Você pode testar tudo agora
                  mesmo no <strong>Modo Demonstração</strong> abaixo!
                </p>
              )}

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E4DAC7]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#FBF8F3] px-2 text-[#7A847E]">ou</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => enterDemoMode()}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white px-4 py-3.5 text-sm font-semibold shadow-md shadow-[#9E1B32]/20 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Explorar Modo Demonstração
              </button>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-[#7A847E]">
            Feito com carinho para o Natal da família 🎄
          </p>
        </div>
      </div>
    </div>
  );
};
