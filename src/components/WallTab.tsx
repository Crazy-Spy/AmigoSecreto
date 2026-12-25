import React, { useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

const QUICK_EMOJIS = ['🎄', '❤️', '😂', '🎁', '🎅'];

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const WallTab: React.FC = () => {
  const { user, isAdmin, wallMessages, postWallMessage, deleteWallMessage, toggleWallReaction } =
    useApp();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const myEmail = user?.email.toLowerCase() || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await postWallMessage(text);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#123524] flex items-center gap-2.5">
          <MessageSquare className="w-7 h-7 text-[#9E1B32]" />
          Mural da Família
        </h1>
        <p className="text-sm text-[#5A6860] mt-1">
          Espaço aberto para todos conversarem, combinarem a ceia e darem pistas públicas!
        </p>
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="snow-card rounded-3xl p-5">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreva uma mensagem para toda a família..."
          className="w-full rounded-2xl border border-[#DDD3BE] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#123524] resize-none"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[#738079]">
            Visível para todos os participantes com seu nome.
          </span>
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white px-5 py-2.5 text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Publicando...' : 'Publicar no Mural'}
          </button>
        </div>
      </form>

      {/* Messages feed */}
      {wallMessages.length === 0 ? (
        <div className="snow-card rounded-3xl p-10 text-center">
          <div className="text-4xl mb-2">💬🎄</div>
          <h3 className="font-display text-lg font-bold text-[#123524]">
            O mural ainda está quietinho
          </h3>
          <p className="text-sm text-[#617068] mt-1">
            Seja o primeiro a mandar um recado para a família!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...wallMessages].reverse().map((msg) => {
            const isMine = msg.authorEmail.toLowerCase() === myEmail;
            const canDelete = isMine || isAdmin;
            const initials = msg.authorName
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase())
              .join('');

            return (
              <article key={msg.id} className="snow-card rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {msg.authorPhoto ? (
                      <img
                        src={msg.authorPhoto}
                        alt={msg.authorName}
                        className="w-9 h-9 rounded-full object-cover border border-[#DFBC52]/50"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#123524] text-[#FBF4DF] text-xs font-bold flex items-center justify-center">
                        {initials || '🎄'}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-bold text-[#123524]">
                        {msg.authorName}
                        {isMine && (
                          <span className="ml-2 text-[10px] font-semibold uppercase bg-[#E5F0EA] text-[#123524] px-2 py-0.5 rounded-full">
                            Você
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#7A8780]">{formatTime(msg.createdAt)}</div>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => deleteWallMessage(msg.id)}
                      title="Apagar mensagem"
                      className="p-1.5 rounded-lg text-[#8A948E] hover:text-[#9E1B32] hover:bg-[#FCE8EC] transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm text-[#24302A] whitespace-pre-wrap leading-relaxed">
                  {msg.text}
                </p>

                {/* Emoji reactions */}
                <div className="mt-4 pt-3 border-t border-[#EFE7D7] flex flex-wrap items-center gap-1.5">
                  {QUICK_EMOJIS.map((emoji) => {
                    const users = msg.reactions?.[emoji] || [];
                    const reacted = users.includes(myEmail);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => toggleWallReaction(msg.id, emoji)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition cursor-pointer ${
                          reacted
                            ? 'bg-[#FCE8EC] border border-[#9E1B32]/40 text-[#7D1225] font-semibold'
                            : 'bg-[#FBF8F3] border border-[#E6DDC8] text-[#5B6861] hover:bg-[#F3ECE1]'
                        }`}
                      >
                        <span>{emoji}</span>
                        {users.length > 0 && <span>{users.length}</span>}
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
