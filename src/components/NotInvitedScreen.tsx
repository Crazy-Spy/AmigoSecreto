import React from 'react';
import { LogOut, MailWarning, Trees } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotInvitedScreen: React.FC = () => {
  const { user, signOut, config } = useApp();

  return (
    <div className="min-h-screen festive-pattern bg-[#FBF8F3] flex items-center justify-center p-4">
      <div className="max-w-md w-full snow-card rounded-3xl p-8 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCE8EC] text-[#9E1B32] flex items-center justify-center mb-4">
          <MailWarning className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#123524]">
          E-mail ainda não cadastrado
        </h1>
        <p className="text-sm text-[#4F5D55] mt-3 leading-relaxed">
          Você entrou como <strong className="text-[#123524]">{user?.email}</strong>, mas este
          endereço ainda não foi adicionado à lista de participantes do{' '}
          <strong>{config.title}</strong>.
        </p>
        <p className="text-xs text-[#6B7871] mt-3">
          Peça ao organizador da família para cadastrar exatamente este e-mail no painel
          administrativo e atualize a página.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white py-3 text-sm font-semibold transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Trees className="w-4 h-4" />
            Verificar novamente
          </button>
          <button
            type="button"
            onClick={signOut}
            className="w-full rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 py-3 text-sm font-semibold transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Trocar de conta Google
          </button>
        </div>
      </div>
    </div>
  );
};
