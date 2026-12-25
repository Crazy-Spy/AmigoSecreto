import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Calendar,
  Check,
  Eye,
  EyeOff,
  Gift,
  Heart,
  MailQuestion,
  MapPin,
  Shirt,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { TabId } from './Layout';

interface DashboardTabProps {
  onNavigate: (tab: TabId, filterEmail?: string) => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ onNavigate }) => {
  const {
    config,
    participants,
    currentParticipant,
    myAssignment,
    wishlists,
    markAssignmentRevealed,
    updateMyProfile,
  } = useApp();

  const [revealedOnScreen, setRevealedOnScreen] = useState(false);

  // Profile form
  const [shirt, setShirt] = useState(currentParticipant?.sizes?.shirt || '');
  const [pants, setPants] = useState(currentParticipant?.sizes?.pants || '');
  const [shoe, setShoe] = useState(currentParticipant?.sizes?.shoe || '');
  const [preferences, setPreferences] = useState(currentParticipant?.preferences || '');
  const [dislikes, setDislikes] = useState(currentParticipant?.dislikes || '');
  const [savedProfile, setSavedProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Sync profile inputs when switching demo user
  React.useEffect(() => {
    setShirt(currentParticipant?.sizes?.shirt || '');
    setPants(currentParticipant?.sizes?.pants || '');
    setShoe(currentParticipant?.sizes?.shoe || '');
    setPreferences(currentParticipant?.preferences || '');
    setDislikes(currentParticipant?.dislikes || '');
    setRevealedOnScreen(false);
  }, [currentParticipant?.email]);

  const daysUntilEvent = useMemo(() => {
    if (!config.eventDate) return null;
    const target = new Date(`${config.eventDate}T20:00:00`);
    const diff = target.getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [config.eventDate]);

  const formattedDate = useMemo(() => {
    if (!config.eventDate) return 'A definir';
    const [y, m, d] = config.eventDate.split('-');
    if (!y || !m || !d) return config.eventDate;
    return `${d}/${m}/${y}`;
  }, [config.eventDate]);

  const budgetLabel = useMemo(() => {
    if (config.budgetMin && config.budgetMax) {
      return `R$ ${config.budgetMin} a R$ ${config.budgetMax}`;
    }
    if (config.budgetMax) return `Até R$ ${config.budgetMax}`;
    if (config.budgetMin) return `A partir de R$ ${config.budgetMin}`;
    return 'Livre';
  }, [config.budgetMin, config.budgetMax]);

  const gifteeParticipant = useMemo(() => {
    if (!myAssignment) return null;
    return (
      participants.find((p) => p.email.toLowerCase() === myAssignment.receiverEmail.toLowerCase()) ||
      null
    );
  }, [myAssignment, participants]);

  const gifteeWishlistCount = useMemo(() => {
    if (!myAssignment) return 0;
    return wishlists.filter(
      (w) => w.ownerEmail.toLowerCase() === myAssignment.receiverEmail.toLowerCase()
    ).length;
  }, [myAssignment, wishlists]);

  const handleReveal = async () => {
    if (!revealedOnScreen) {
      setRevealedOnScreen(true);
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#9E1B32', '#123524', '#DFBC52', '#FFFFFF'],
      });
      await markAssignmentRevealed();
    } else {
      setRevealedOnScreen(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateMyProfile({
        sizes: { shirt: shirt.trim(), pants: pants.trim(), shoe: shoe.trim() },
        preferences: preferences.trim(),
        dislikes: dislikes.trim(),
      });
      setSavedProfile(true);
      setTimeout(() => setSavedProfile(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#123524] via-[#17422D] to-[#0E2B1D] text-white p-6 md:p-8 shadow-xl border border-[#DFBC52]/25 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#DFBC52]/15 blur-2xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DFBC52]/20 border border-[#DFBC52]/40 px-3 py-1 text-xs font-semibold text-[#FBF4DF]">
              <Sparkles className="w-3.5 h-3.5" />
              {config.status === 'drawn' ? 'Sorteio Realizado!' : 'Inscrições & Listas Abertas'}
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold mt-3 text-[#FBF4DF]">
              Olá, {currentParticipant?.nickname || currentParticipant?.name?.split(' ')[0] || 'Família'}! 🎄
            </h1>
            {config.description && (
              <p className="mt-2 text-sm md:text-base text-[#D4E4DA] leading-relaxed">
                {config.description}
              </p>
            )}
          </div>

          {daysUntilEvent !== null && (
            <div className="shrink-0 rounded-2xl bg-black/20 border border-[#DFBC52]/30 px-6 py-4 text-center backdrop-blur-sm">
              <div className="text-3xl md:text-4xl font-display font-bold text-[#FBF4DF]">
                {daysUntilEvent}
              </div>
              <div className="text-xs uppercase tracking-wider text-[#C7DBD0] mt-0.5">
                {daysUntilEvent === 1 ? 'dia para a troca' : 'dias para a troca'}
              </div>
            </div>
          )}
        </div>

        {/* Info pills */}
        <div className="relative z-10 mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-3">
            <Calendar className="w-5 h-5 text-[#DFBC52] shrink-0" />
            <div>
              <div className="text-[11px] text-[#B9CFC3]">Data</div>
              <div className="text-sm font-semibold">{formattedDate}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-3">
            <Wallet className="w-5 h-5 text-[#DFBC52] shrink-0" />
            <div>
              <div className="text-[11px] text-[#B9CFC3]">Sugestão</div>
              <div className="text-sm font-semibold">{budgetLabel}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[#DFBC52] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#B9CFC3]">Local</div>
              <div className="text-sm font-semibold truncate">{config.location || 'A combinar'}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-3">
            <Users className="w-5 h-5 text-[#DFBC52] shrink-0" />
            <div>
              <div className="text-[11px] text-[#B9CFC3]">Participantes</div>
              <div className="text-sm font-semibold">{participants.length} pessoas</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Secret Santa Reveal Card */}
        <div className="lg:col-span-7 space-y-6">
          <div className="snow-card rounded-3xl p-6 md:p-7">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FCE8EC] text-[#9E1B32] flex items-center justify-center">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#123524]">
                    Meu Amigo Secreto
                  </h2>
                  <p className="text-xs text-[#64726A]">
                    Somente você consegue ver quem tirou.
                  </p>
                </div>
              </div>
              {config.status === 'drawn' && myAssignment && (
                <button
                  type="button"
                  onClick={handleReveal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3ECE1] hover:bg-[#E7DEC9] text-[#123524] px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                >
                  {revealedOnScreen ? (
                    <>
                      <EyeOff className="w-4 h-4" /> Ocultar
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" /> Revelar
                    </>
                  )}
                </button>
              )}
            </div>

            {config.status !== 'drawn' || !myAssignment ? (
              <div className="rounded-2xl border-2 border-dashed border-[#DFBC52]/50 bg-[#FDFBF2] p-8 text-center">
                <div className="text-4xl mb-3">🎅🎁</div>
                <h3 className="font-display text-lg font-bold text-[#123524]">
                  O sorteio ainda não foi realizado
                </h3>
                <p className="text-sm text-[#58665E] mt-1.5 max-w-md mx-auto">
                  Enquanto o organizador finaliza a lista de participantes, aproveite para cadastrar
                  seus presentes desejados e seus tamanhos!
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('wishlists')}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white px-5 py-2.5 text-sm font-semibold shadow-sm transition cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  Montar minha lista de presentes
                </button>
              </div>
            ) : !revealedOnScreen ? (
              <div className="rounded-2xl bg-gradient-to-br from-[#9E1B32] to-[#7D1225] text-white p-8 text-center shadow-lg relative overflow-hidden">
                <div className="text-5xl mb-3 animate-float">✉️✨</div>
                <h3 className="font-display text-2xl font-bold text-[#FBF4DF]">
                  Seu envelope secreto está pronto!
                </h3>
                <p className="text-sm text-[#FADAE0] mt-1.5">
                  Certifique-se de que ninguém está olhando para sua tela antes de abrir.
                </p>
                <button
                  type="button"
                  onClick={handleReveal}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FBF4DF] hover:bg-white text-[#7D1225] px-6 py-3 text-sm font-bold shadow-md transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Abrir Envelope Secreto
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#FFF5F7] border-2 border-[#9E1B32]/30 p-6 text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-[#9E1B32]">
                  Você tirou
                </div>
                <div className="font-display text-3xl md:text-4xl font-bold text-[#123524] mt-2">
                  ✨ {myAssignment.receiverName} ✨
                </div>

                {gifteeParticipant && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                    {gifteeParticipant.sizes?.shirt && (
                      <span className="rounded-full bg-white border border-[#E4DAC7] px-3 py-1 text-[#394740]">
                        👕 Camisa: <strong>{gifteeParticipant.sizes.shirt}</strong>
                      </span>
                    )}
                    {gifteeParticipant.sizes?.pants && (
                      <span className="rounded-full bg-white border border-[#E4DAC7] px-3 py-1 text-[#394740]">
                        👖 Calça: <strong>{gifteeParticipant.sizes.pants}</strong>
                      </span>
                    )}
                    {gifteeParticipant.sizes?.shoe && (
                      <span className="rounded-full bg-white border border-[#E4DAC7] px-3 py-1 text-[#394740]">
                        👟 Calçado: <strong>{gifteeParticipant.sizes.shoe}</strong>
                      </span>
                    )}
                  </div>
                )}

                {gifteeParticipant?.preferences && (
                  <p className="mt-3 text-xs text-[#4C5B53] bg-white/80 rounded-xl px-4 py-2.5 inline-block">
                    <strong>Gosta de:</strong> {gifteeParticipant.preferences}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('wishlists', myAssignment.receiverEmail)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white px-4 py-2.5 text-sm font-semibold transition cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    Ver lista de presentes ({gifteeWishlistCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('secret')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white px-4 py-2.5 text-sm font-semibold transition cursor-pointer"
                  >
                    <MailQuestion className="w-4 h-4" />
                    Mandar mensagem anônima
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Family list preview */}
          <div className="snow-card rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-[#123524] mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#9E1B32]" />
              Participantes Confirmados ({participants.length})
            </h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {participants.map((p) => {
                const count = wishlists.filter((w) => w.ownerEmail === p.email).length;
                return (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => onNavigate('wishlists', p.email)}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#FBF8F3] hover:bg-[#F3ECE1] border border-[#EAE0CC] px-3.5 py-2.5 text-left transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#123524] truncate">{p.name}</div>
                      <div className="text-[11px] text-[#6A7870]">
                        {count === 0
                          ? 'Sem itens ainda'
                          : count === 1
                            ? '1 item na lista'
                            : `${count} itens na lista`}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#9E1B32]">Ver lista →</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: My sizes & preferences card */}
        <div className="lg:col-span-5">
          <form onSubmit={handleSaveProfile} className="snow-card rounded-3xl p-6 md:p-7 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#E5F0EA] text-[#123524] flex items-center justify-center">
                <Shirt className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#123524]">
                  Minhas Dicas & Tamanhos
                </h2>
                <p className="text-xs text-[#64726A]">
                  Ajude quem tirou você a acertar em cheio!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Camisa</label>
                <input
                  type="text"
                  value={shirt}
                  onChange={(e) => setShirt(e.target.value)}
                  placeholder="Ex: M, G"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Calça</label>
                <input
                  type="text"
                  value={pants}
                  onChange={(e) => setPants(e.target.value)}
                  placeholder="Ex: 40"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Calçado</label>
                <input
                  type="text"
                  value={shoe}
                  onChange={(e) => setShoe(e.target.value)}
                  placeholder="Ex: 39"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                Coisas que eu gosto (cores, estilos, hobbies)
              </label>
              <textarea
                rows={3}
                value={preferences}
                onChange={(e) => setPreferences(e.target.value)}
                placeholder="Ex: Gosto de tons neutros, café especial, livros de suspense..."
                className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                Prefiro evitar / alergias
              </label>
              <input
                type="text"
                value={dislikes}
                onChange={(e) => setDislikes(e.target.value)}
                placeholder="Ex: Perfumes muito doces, roupas neon..."
                className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white py-3 text-sm font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {savedProfile ? (
                <>
                  <Check className="w-4 h-4 text-[#DFBC52]" />
                  Dicas salvas!
                </>
              ) : (
                <>
                  <Heart className="w-4 h-4" />
                  {savingProfile ? 'Salvando...' : 'Salvar minhas dicas'}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
