import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Crown,
  Mail,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AdminTab: React.FC = () => {
  const {
    mode,
    config,
    participants,
    exclusions,
    demoEmailLog,
    updateEventConfig,
    addParticipant,
    removeParticipant,
    toggleParticipantAdmin,
    addExclusion,
    removeExclusion,
    performDraw,
    resendDrawEmail,
    resetDraw,
  } = useApp();

  // Event config state
  const [title, setTitle] = useState(config.title);
  const [year, setYear] = useState(String(config.year));
  const [eventDate, setEventDate] = useState(config.eventDate);
  const [budgetMin, setBudgetMin] = useState(config.budgetMin ? String(config.budgetMin) : '');
  const [budgetMax, setBudgetMax] = useState(config.budgetMax ? String(config.budgetMax) : '');
  const [location, setLocation] = useState(config.location || '');
  const [description, setDescription] = useState(config.description || '');
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedConfig, setSavedConfig] = useState(false);

  // Add participant state
  const [pName, setPName] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pIsAdmin, setPIsAdmin] = useState(false);
  const [addingP, setAddingP] = useState(false);

  // Add exclusion state
  const [exA, setExA] = useState('');
  const [exB, setExB] = useState('');
  const [exReason, setExReason] = useState('');
  const [exBidir, setExBidir] = useState(true);

  // Draw state
  const [drawing, setDrawing] = useState(false);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedback(null);
    try {
      await updateEventConfig({
        title: title.trim() || 'Amigo Secreto da Família',
        year: Number(year) || new Date().getFullYear() + 1,
        eventDate,
        budgetMin: budgetMin ? Number(budgetMin) : undefined,
        budgetMax: budgetMax ? Number(budgetMax) : undefined,
        location: location.trim(),
        description: description.trim(),
      });
      setSavedConfig(true);
      setTimeout(() => setSavedConfig(false), 2500);
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar configurações.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setAddingP(true);
    try {
      await addParticipant({ name: pName, email: pEmail, isAdmin: pIsAdmin });
      setPName('');
      setPEmail('');
      setPIsAdmin(false);
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao adicionar participante.',
      });
    } finally {
      setAddingP(false);
    }
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await addExclusion({
        emailA: exA,
        emailB: exB,
        bidirectional: exBidir,
        reason: exReason.trim() || undefined,
      });
      setExA('');
      setExB('');
      setExReason('');
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao adicionar restrição.',
      });
    }
  };

  const handleDraw = async () => {
    setFeedback(null);
    if (participants.length < 3) {
      setFeedback({
        type: 'err',
        text: 'Cadastre pelo menos 3 participantes antes de realizar o sorteio.',
      });
      return;
    }
    const ok = window.confirm(
      `Confirmar o sorteio para ${participants.length} participantes?\n\nOs e-mails serão enviados automaticamente com sigilo total (nem você verá quem tirou quem).`
    );
    if (!ok) return;

    setDrawing(true);
    try {
      const res = await performDraw();
      confetti({
        particleCount: 110,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#9E1B32', '#123524', '#DFBC52', '#FFFFFF'],
      });
      setFeedback({
        type: 'ok',
        text: `Sorteio realizado com sucesso para ${res.count} participantes! ${res.emailsQueued} e-mails foram enfileirados com sigilo total.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível realizar o sorteio.',
      });
    } finally {
      setDrawing(false);
    }
  };

  const handleResend = async (email: string) => {
    setFeedback(null);
    setResendingEmail(email);
    try {
      await resendDrawEmail(email);
      setFeedback({
        type: 'ok',
        text: `E-mail reenviado para ${email} mantendo o sigilo do sorteio!`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao reenviar e-mail.',
      });
    } finally {
      setResendingEmail(null);
    }
  };

  const handleResetDraw = async () => {
    const ok = window.confirm(
      'Tem certeza que deseja cancelar/resetar o sorteio atual? Todos os recados secretos e atribuições serão apagados para um novo sorteio.'
    );
    if (!ok) return;
    setResetting(true);
    setFeedback(null);
    try {
      await resetDraw();
      setFeedback({
        type: 'ok',
        text: 'Sorteio resetado! Você já pode ajustar participantes e sortear novamente.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao resetar sorteio.',
      });
    } finally {
      setResetting(false);
    }
  };

  const getParticipantName = (email: string) =>
    participants.find((p) => p.email === email)?.name || email;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#123524] flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-[#9E1B32]" />
          Painel do Organizador
        </h1>
        <p className="text-sm text-[#5A6860] mt-1">
          Gerencie os participantes, restrições e realize o sorteio com sigilo total.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3.5 text-sm flex items-start gap-2.5 ${
            feedback.type === 'ok'
              ? 'bg-[#E5F0EA] border border-[#123524]/20 text-[#123524]'
              : 'bg-[#FCE8EC] border border-[#9E1B32]/30 text-[#7D1225]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Draw Control Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#123524] to-[#1A4B33] text-white p-6 md:p-7 shadow-xl border border-[#DFBC52]/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DFBC52]/20 border border-[#DFBC52]/40 px-3 py-1 text-xs font-semibold text-[#FBF4DF]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sigilo Total Ativado
            </div>
            <h2 className="font-display text-2xl font-bold text-[#FBF4DF]">
              {config.status === 'drawn' ? 'Sorteio Já Realizado!' : 'Pronto para o Sorteio?'}
            </h2>
            <p className="text-sm text-[#D2E4D9] leading-relaxed">
              Regras garantidas automaticamente: <strong>ninguém se tira</strong>,{' '}
              <strong>nenhum par A ↔ B se fecha entre si</strong> e todas as restrições abaixo são
              respeitadas. O sorteio roda no servidor e envia os e-mails sem mostrar os pares para
              você.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {config.status !== 'drawn' ? (
              <button
                type="button"
                disabled={drawing || participants.length < 3}
                onClick={handleDraw}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#9E1B32] hover:bg-[#B9253F] text-white px-6 py-3.5 text-sm font-bold shadow-lg transition cursor-pointer disabled:opacity-50"
              >
                <Shuffle className="w-4 h-4" />
                {drawing ? 'Sorteando e enviando...' : 'Realizar Sorteio e Enviar E-mails'}
              </button>
            ) : (
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetDraw}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-white px-5 py-3 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" />
                {resetting ? 'Resetando...' : 'Refazer / Resetar Sorteio'}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Participants Management */}
        <section className="lg:col-span-7 snow-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#123524] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#9E1B32]" />
              Participantes ({participants.length})
            </h2>
            {participants.length < 3 && (
              <span className="text-xs font-semibold text-[#9E1B32] bg-[#FCE8EC] px-2.5 py-1 rounded-full">
                Mínimo 3 pessoas
              </span>
            )}
          </div>

          {/* Add form */}
          <form onSubmit={handleAddParticipant} className="rounded-2xl bg-[#FBF8F3] border border-[#EAE0CC] p-4 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Ex: Tia Maria"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                  E-mail (conta Google) *
                </label>
                <input
                  type="email"
                  required
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  placeholder="tiamaria@gmail.com"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#4A5850] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pIsAdmin}
                  onChange={(e) => setPIsAdmin(e.target.checked)}
                  className="rounded border-slate-300 text-[#123524] focus:ring-[#123524]"
                />
                Também pode gerenciar o amigo secreto (Admin)
              </label>
              <button
                type="submit"
                disabled={addingP || config.status === 'drawn'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white px-4 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" />
                {addingP ? 'Adicionando...' : 'Adicionar Participante'}
              </button>
            </div>
            {config.status === 'drawn' && (
              <p className="text-[11px] text-[#7D5E13]">
                Para adicionar ou remover participantes, resete o sorteio primeiro.
              </p>
            )}
          </form>

          {/* List */}
          <div className="divide-y divide-[#EFE7D7]">
            {participants.map((p) => (
              <div
                key={p.email}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#123524] truncate">{p.name}</span>
                    {p.isAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4DF] border border-[#DFBC52]/60 px-2 py-0.5 text-[10px] font-bold text-[#7A5B0F]">
                        <Crown className="w-3 h-3" /> Admin
                      </span>
                    )}
                    {config.status === 'drawn' && p.hasRevealed && (
                      <span className="rounded-full bg-[#E5F0EA] px-2 py-0.5 text-[10px] font-semibold text-[#123524]">
                        Abriu envelope ✓
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#6B7871] truncate">{p.email}</div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {config.status === 'drawn' && (
                    <button
                      type="button"
                      disabled={resendingEmail === p.email}
                      onClick={() => handleResend(p.email)}
                      title="Reenviar e-mail do sorteio (com sigilo)"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F3ECE1] hover:bg-[#E7DEC9] text-[#123524] px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {resendingEmail === p.email ? 'Enviando...' : 'Reenviar e-mail'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleParticipantAdmin(p.email)}
                    title={p.isAdmin ? 'Remover permissão de admin' : 'Tornar admin'}
                    className="p-1.5 rounded-lg text-[#7A8780] hover:text-[#A8821D] hover:bg-[#FBF4DF] transition cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                  </button>
                  {config.status !== 'drawn' && (
                    <button
                      type="button"
                      onClick={() => removeParticipant(p.email)}
                      title="Remover participante"
                      className="p-1.5 rounded-lg text-[#7A8780] hover:text-[#9E1B32] hover:bg-[#FCE8EC] transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right column: Exclusions + Event Settings */}
        <div className="lg:col-span-5 space-y-6">
          {/* Exclusions */}
          <section className="snow-card rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#123524] flex items-center gap-2">
                <Ban className="w-5 h-5 text-[#9E1B32]" />
                Restrições Extras (Opcional)
              </h2>
              <p className="text-xs text-[#64726A] mt-0.5">
                Ex: impedir que casais ou irmãos se tirem no sorteio.
              </p>
            </div>

            <form onSubmit={handleAddExclusion} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={exA}
                  onChange={(e) => setExA(e.target.value)}
                  disabled={config.status === 'drawn'}
                  className="rounded-xl border border-[#DDD3BE] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#123524]"
                >
                  <option value="">Pessoa 1...</option>
                  {participants.map((p) => (
                    <option key={p.email} value={p.email}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={exB}
                  onChange={(e) => setExB(e.target.value)}
                  disabled={config.status === 'drawn'}
                  className="rounded-xl border border-[#DDD3BE] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#123524]"
                >
                  <option value="">Pessoa 2...</option>
                  {participants.map((p) => (
                    <option key={p.email} value={p.email}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={exReason}
                  onChange={(e) => setExReason(e.target.value)}
                  disabled={config.status === 'drawn'}
                  placeholder="Motivo (ex: Casal)"
                  className="flex-1 rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#123524]"
                />
                <button
                  type="submit"
                  disabled={!exA || !exB || exA === exB || config.status === 'drawn'}
                  className="rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white px-3.5 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  Adicionar
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#55635B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={exBidir}
                  onChange={(e) => setExBidir(e.target.checked)}
                  disabled={config.status === 'drawn'}
                />
                Mútuo (nenhum dos dois pode tirar o outro)
              </label>
            </form>

            {exclusions.length > 0 && (
              <ul className="space-y-2 pt-2 border-t border-[#EFE7D7]">
                {exclusions.map((ex) => (
                  <li
                    key={ex.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#FBF8F3] px-3 py-2 text-xs"
                  >
                    <span className="text-[#2E3C35]">
                      <strong>{getParticipantName(ex.emailA).split(' ')[0]}</strong>{' '}
                      {ex.bidirectional ? '↮' : '↛'}{' '}
                      <strong>{getParticipantName(ex.emailB).split(' ')[0]}</strong>
                      {ex.reason && <span className="text-[#7A8780]"> ({ex.reason})</span>}
                    </span>
                    {config.status !== 'drawn' && (
                      <button
                        type="button"
                        onClick={() => removeExclusion(ex.id)}
                        className="text-[#8A948E] hover:text-[#9E1B32] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Event Config */}
          <form onSubmit={handleSaveConfig} className="snow-card rounded-3xl p-6 space-y-3.5">
            <h2 className="font-display text-lg font-bold text-[#123524]">
              Detalhes do Evento
            </h2>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Título</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Ano</label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Data</label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Mín. (R$)</label>
                <input
                  type="number"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                  placeholder="80"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Máx. (R$)</label>
                <input
                  type="number"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  placeholder="150"
                  className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Local</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Casa da Vovó — Ceia de Natal"
                className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                Mensagem de boas-vindas / regras
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#123524]"
              />
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savedConfig ? 'Configurações salvas! ✓' : savingConfig ? 'Salvando...' : 'Salvar Detalhes'}
            </button>
          </form>

          {/* Demo Email Queue Log (never reveals receiver!) */}
          {mode === 'demo' && demoEmailLog.length > 0 && (
            <section className="snow-card rounded-3xl p-5 space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#123524] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#9E1B32]" />
                Log de E-mails Simulados (Sigiloso)
              </h3>
              <ul className="space-y-1.5 text-xs text-[#4C5B53] max-h-40 overflow-y-auto">
                {demoEmailLog.map((item, idx) => (
                  <li key={`${item.to}_${idx}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      ✉️ <strong>{item.to}</strong>
                    </span>
                    <span className="text-[10px] text-[#7A8780] shrink-0">
                      {new Date(item.sentAt).toLocaleTimeString('pt-BR')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
