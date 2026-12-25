import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, MailQuestion, Send, ShieldCheck, VenetianMask } from 'lucide-react';
import { useApp } from '../context/AppContext';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SecretMessagesTab: React.FC = () => {
  const {
    config,
    myAssignment,
    sentToSanta,
    inboxFromSanta,
    sentToGiftee,
    inboxFromGiftee,
    sendMessageToMySanta,
    sendMessageToMyGiftee,
  } = useApp();

  const [msgToSanta, setMsgToSanta] = useState('');
  const [sendingSanta, setSendingSanta] = useState(false);

  const [msgToGiftee, setMsgToGiftee] = useState('');
  const [sendingGiftee, setSendingGiftee] = useState(false);

  const [showGifteeName, setShowGifteeName] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Thread 1: Entre EU (identificado) e QUEM ME TIROU (anônimo)
  const threadWithMySanta = useMemo(() => {
    const sent = sentToSanta.map((m) => ({
      ...m,
      side: 'outgoing' as const,
      senderLabel: 'Você (identificado)',
    }));
    const received = inboxFromSanta.map((m) => ({
      ...m,
      side: 'incoming' as const,
      senderLabel: m.fromName || 'Seu Amigo Secreto (anônimo)',
    }));
    return [...sent, ...received].sort((a, b) => a.createdAt - b.createdAt);
  }, [sentToSanta, inboxFromSanta]);

  // Thread 2: Entre EU (anônimo) e QUEM EU TIREI (identificado)
  const threadWithMyGiftee = useMemo(() => {
    const sent = sentToGiftee.map((m) => ({
      ...m,
      side: 'outgoing' as const,
      senderLabel: 'Você (enviado como anônimo)',
    }));
    const received = inboxFromGiftee.map((m) => ({
      ...m,
      side: 'incoming' as const,
      senderLabel: showGifteeName ? m.fromName || 'Quem você tirou' : 'Quem você tirou',
    }));
    return [...sent, ...received].sort((a, b) => a.createdAt - b.createdAt);
  }, [sentToGiftee, inboxFromGiftee, showGifteeName]);

  const handleSendToSanta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgToSanta.trim()) return;
    setError(null);
    setSendingSanta(true);
    try {
      await sendMessageToMySanta(msgToSanta);
      setMsgToSanta('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar recado.');
    } finally {
      setSendingSanta(false);
    }
  };

  const handleSendToGiftee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgToGiftee.trim()) return;
    setError(null);
    setSendingGiftee(true);
    try {
      await sendMessageToMyGiftee(msgToGiftee);
      setMsgToGiftee('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar mensagem.');
    } finally {
      setSendingGiftee(false);
    }
  };

  if (config.status !== 'drawn' || !myAssignment) {
    return (
      <div className="max-w-2xl mx-auto snow-card rounded-3xl p-10 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FCE8EC] text-[#9E1B32] flex items-center justify-center mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#123524]">
          Recados Secretos aguardando o sorteio
        </h1>
        <p className="text-sm text-[#5A6860] mt-2 leading-relaxed">
          Assim que o sorteio for realizado, você poderá mandar dicas para{' '}
          <strong>quem te tirou</strong> e tirar dúvidas anonimamente com{' '}
          <strong>quem você tirou</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#123524] flex items-center gap-2.5">
          <MailQuestion className="w-7 h-7 text-[#9E1B32]" />
          Recados Secretos
        </h1>
        <p className="text-sm text-[#5A6860] mt-1">
          Duas conversas separadas e protegidas para manter o mistério até a hora da revelação.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#FCE8EC] border border-[#9E1B32]/30 px-4 py-3 text-sm text-[#7D1225]">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Canal 1: Para QUEM ME TIROU */}
        <section className="snow-card rounded-3xl overflow-hidden flex flex-col min-h-[480px]">
          <div className="bg-[#123524] text-white p-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#DFBC52]/20 text-[#FBF4DF] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#FBF4DF]">
                  Para quem me tirou
                </h2>
                <p className="text-xs text-[#C4DACD]">
                  Você aparece com seu <strong>nome real</strong> • Destinatário é{' '}
                  <strong>anônimo</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px] bg-[#FBF8F3]/60">
            {threadWithMySanta.length === 0 ? (
              <div className="h-full py-12 text-center text-xs text-[#6B7871]">
                <p className="text-2xl mb-2">💌</p>
                Nenhuma mensagem ainda. Mande uma dica de presente ou responda às perguntas de quem
                tirou você!
              </div>
            ) : (
              threadWithMySanta.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.side === 'outgoing' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                      m.side === 'outgoing'
                        ? 'bg-[#123524] text-white rounded-br-sm'
                        : 'bg-white border border-[#E4DAC7] text-[#1E2421] rounded-bl-sm'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wide mb-1 ${
                        m.side === 'outgoing' ? 'text-[#DFBC52]' : 'text-[#9E1B32]'
                      }`}
                    >
                      {m.senderLabel}
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    <div
                      className={`text-[10px] mt-1.5 ${
                        m.side === 'outgoing' ? 'text-[#B5CCBE]' : 'text-[#86928B]'
                      }`}
                    >
                      {formatTime(m.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSendToSanta}
            className="p-4 bg-white border-t border-[#EAE0CC] flex gap-2"
          >
            <input
              type="text"
              value={msgToSanta}
              onChange={(e) => setMsgToSanta(e.target.value)}
              placeholder="Mandar recado para quem me tirou..."
              className="flex-1 rounded-xl border border-[#DDD3BE] bg-[#FBF8F3] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
            />
            <button
              type="submit"
              disabled={sendingSanta || !msgToSanta.trim()}
              className="inline-flex items-center justify-center rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white px-4 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Canal 2: Para QUEM EU TIREI */}
        <section className="snow-card rounded-3xl overflow-hidden flex flex-col min-h-[480px]">
          <div className="bg-[#9E1B32] text-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 text-[#FBF4DF] flex items-center justify-center">
                  <VenetianMask className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#FBF4DF]">
                    Para quem eu tirei
                    {showGifteeName ? ` (${myAssignment.receiverName})` : ''}
                  </h2>
                  <p className="text-xs text-[#FAD6DC]">
                    Você aparece como <strong>anônimo</strong> • Destinatário é{' '}
                    <strong>identificado</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGifteeName((v) => !v)}
                title={showGifteeName ? 'Ocultar nome' : 'Mostrar nome de quem eu tirei'}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-black/20 hover:bg-black/30 px-2.5 py-1.5 text-[11px] font-semibold text-[#FBF4DF] transition cursor-pointer"
              >
                {showGifteeName ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showGifteeName ? 'Ocultar' : 'Ver nome'}
              </button>
            </div>
          </div>

          <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px] bg-[#FFF5F7]/50">
            {threadWithMyGiftee.length === 0 ? (
              <div className="h-full py-12 text-center text-xs text-[#6B7871]">
                <p className="text-2xl mb-2">🎭</p>
                Pergunte tamanho, cor preferida ou faça suspense sem revelar sua identidade!
              </div>
            ) : (
              threadWithMyGiftee.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.side === 'outgoing' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                      m.side === 'outgoing'
                        ? 'bg-[#9E1B32] text-white rounded-br-sm'
                        : 'bg-white border border-[#E4DAC7] text-[#1E2421] rounded-bl-sm'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wide mb-1 ${
                        m.side === 'outgoing' ? 'text-[#FBF4DF]' : 'text-[#123524]'
                      }`}
                    >
                      {m.senderLabel}
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    <div
                      className={`text-[10px] mt-1.5 ${
                        m.side === 'outgoing' ? 'text-[#F7C6CF]' : 'text-[#86928B]'
                      }`}
                    >
                      {formatTime(m.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSendToGiftee}
            className="p-4 bg-white border-t border-[#EAE0CC] flex gap-2"
          >
            <input
              type="text"
              value={msgToGiftee}
              onChange={(e) => setMsgToGiftee(e.target.value)}
              placeholder="Perguntar anonimamente para quem eu tirei..."
              className="flex-1 rounded-xl border border-[#DDD3BE] bg-[#FBF8F3] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9E1B32]"
            />
            <button
              type="submit"
              disabled={sendingGiftee || !msgToGiftee.trim()}
              className="inline-flex items-center justify-center rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white px-4 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
