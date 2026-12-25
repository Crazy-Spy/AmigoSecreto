import React from 'react';
import {
  Gift,
  Home,
  LogOut,
  MailQuestion,
  MessageSquare,
  RotateCcw,
  Settings,
  Sparkles,
  Trees,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export type TabId = 'home' | 'wishlists' | 'wall' | 'secret' | 'admin';

interface LayoutProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const {
    mode,
    user,
    currentParticipant,
    isAdmin,
    config,
    participants,
    inboxFromSanta,
    inboxFromGiftee,
    switchDemoUser,
    resetDemoData,
    signOut,
  } = useApp();

  const totalSecretInbox = inboxFromSanta.length + inboxFromGiftee.length;

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'home', label: 'Início', icon: <Home className="w-4 h-4" /> },
    { id: 'wishlists', label: 'Presentes', icon: <Gift className="w-4 h-4" /> },
    { id: 'wall', label: 'Mural', icon: <MessageSquare className="w-4 h-4" /> },
    {
      id: 'secret',
      label: 'Recados',
      icon: <MailQuestion className="w-4 h-4" />,
      badge: totalSecretInbox > 0 ? totalSecretInbox : undefined,
    },
    ...(isAdmin
      ? [{ id: 'admin' as TabId, label: 'Gerenciar', icon: <Settings className="w-4 h-4" /> }]
      : []),
  ];

  const displayName = currentParticipant?.name || user?.name || 'Participante';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F3] festive-pattern">
      {/* Demo Mode Top Bar */}
      {mode === 'demo' && (
        <div className="bg-[#C89F2B] text-[#1A1607] px-4 py-2 text-xs font-medium">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                <strong>Modo Demonstração Local</strong> — Troque de familiar para testar o sorteio
                e os recados anônimos:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={user?.email || ''}
                onChange={(e) => switchDemoUser(e.target.value)}
                aria-label="Selecionar usuário de demonstração"
                className="rounded-lg bg-white/90 border border-black/15 px-2.5 py-1 text-xs font-semibold text-[#123524] focus:outline-none"
              >
                {participants.map((p) => (
                  <option key={p.email} value={p.email}>
                    {p.name} {p.isAdmin ? '(Admin)' : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={resetDemoData}
                title="Resetar dados de demonstração"
                className="inline-flex items-center gap-1 rounded-lg bg-black/10 hover:bg-black/20 px-2.5 py-1 text-xs font-semibold transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Resetar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Header */}
      <header className="sticky top-0 z-30 bg-[#123524] text-white shadow-md border-b border-[#DFBC52]/25">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#9E1B32] flex items-center justify-center shadow-inner group-hover:scale-105 transition">
              <Trees className="w-5 h-5 text-[#FBF4DF]" />
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-base md:text-lg text-[#FBF4DF]">
                {config.title}
              </div>
              <div className="text-[11px] text-[#B7D1C2]">Natal {config.year}</div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#FBF4DF] text-[#123524] font-semibold shadow-sm'
                      : 'text-[#D6E6DC] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.badge && (
                    <span className="ml-0.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold bg-[#9E1B32] text-white">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User pill */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-xs font-semibold text-[#FBF4DF] max-w-[160px] truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-[#B7D1C2]">
                {isAdmin ? 'Organizador' : 'Participante'}
              </span>
            </div>
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                className="w-8 h-8 rounded-full border-2 border-[#DFBC52]/60 object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#1A4B33] border border-[#DFBC52]/50 text-[#FBF4DF] text-xs font-bold flex items-center justify-center">
                {initials || '🎄'}
              </div>
            )}
            <button
              type="button"
              onClick={signOut}
              title="Sair"
              className="p-2 rounded-xl text-[#D6E6DC] hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 pb-24 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6DDC8] px-2 py-1.5 flex items-center justify-around shadow-lg">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                active ? 'text-[#9E1B32] bg-[#FFF5F7] font-semibold' : 'text-[#5A6760]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="absolute top-0.5 right-1 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold bg-[#9E1B32] text-white flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
