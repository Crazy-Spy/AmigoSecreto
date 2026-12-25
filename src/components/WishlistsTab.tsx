import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Gift,
  Link as LinkIcon,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface WishlistsTabProps {
  initialFilterEmail?: string;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const WishlistsTab: React.FC<WishlistsTabProps> = ({ initialFilterEmail }) => {
  const {
    user,
    participants,
    wishlists,
    myAssignment,
    addWishlistItem,
    deleteWishlistItem,
    isAdmin,
  } = useApp();

  const myEmail = user?.email.toLowerCase() || '';
  const [selectedEmail, setSelectedEmail] = useState<string>(initialFilterEmail || 'all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [priceEstimate, setPriceEstimate] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'alta' | 'media' | 'baixa'>('media');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialFilterEmail) {
      setSelectedEmail(initialFilterEmail.toLowerCase());
    }
  }, [initialFilterEmail]);

  const selectedParticipant = useMemo(
    () => participants.find((p) => p.email === selectedEmail) || null,
    [participants, selectedEmail]
  );

  const filteredItems = useMemo(() => {
    return wishlists.filter((item) => {
      if (selectedEmail !== 'all' && item.ownerEmail.toLowerCase() !== selectedEmail) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.ownerName.toLowerCase().includes(q) ||
          (item.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [wishlists, selectedEmail, searchTerm]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await addWishlistItem({
        title: title.trim(),
        url: normalizeUrl(url) || undefined,
        priceEstimate: priceEstimate.trim() || undefined,
        notes: notes.trim() || undefined,
        priority,
      });
      setTitle('');
      setUrl('');
      setPriceEstimate('');
      setNotes('');
      setPriority('media');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#123524] flex items-center gap-2.5">
            <Gift className="w-7 h-7 text-[#9E1B32]" />
            Listas de Presentes
          </h1>
          <p className="text-sm text-[#5A6860] mt-1">
            Todas as listas ficam visíveis para a família inteira — adicione quantos itens quiser!
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#7A8780] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar presente ou pessoa..."
            className="w-full rounded-xl border border-[#DDD3BE] bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
          />
        </div>
      </div>

      {/* Add to my wishlist form */}
      <form onSubmit={handleAdd} className="snow-card rounded-3xl p-5 md:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-lg font-bold text-[#123524] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#9E1B32]" />
            Adicionar presente na minha lista
          </h2>
          <span className="text-xs text-[#6B7871] bg-[#F3ECE1] px-2.5 py-1 rounded-full">
            Sem limite de itens ✨
          </span>
        </div>

        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
              Nome do presente *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Camisa polo azul, Bola de futebol, Livro..."
              className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
              Link do produto (opcional)
            </label>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-[#7A8780] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://loja.com.br/produto..."
                className="w-full rounded-xl border border-[#DDD3BE] bg-white pl-9 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
              Preço aprox.
            </label>
            <input
              type="text"
              value={priceEstimate}
              onChange={(e) => setPriceEstimate(e.target.value)}
              placeholder="R$ 120"
              className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
            />
          </div>

          <div className="md:col-span-7">
            <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
              Observação (cor, tamanho, modelo)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Tamanho M, cor azul marinho ou preta..."
              className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#3B4A42] mb-1">Prioridade</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'alta' | 'media' | 'baixa')}
              className="w-full rounded-xl border border-[#DDD3BE] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#123524]"
            >
              <option value="alta">⭐ Quero muito</option>
              <option value="media">👍 Legal</option>
              <option value="baixa">💡 Ideia</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="w-full rounded-xl bg-[#9E1B32] hover:bg-[#7D1225] text-white py-2.5 px-4 text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Adicionando...' : 'Adicionar'}
            </button>
          </div>
        </div>
      </form>

      {/* Participant filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedEmail('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            selectedEmail === 'all'
              ? 'bg-[#123524] text-[#FBF4DF] shadow-sm'
              : 'bg-white border border-[#DDD3BE] text-[#394740] hover:bg-[#F3ECE1]'
          }`}
        >
          Todos ({wishlists.length})
        </button>

        <button
          type="button"
          onClick={() => setSelectedEmail(myEmail)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            selectedEmail === myEmail
              ? 'bg-[#9E1B32] text-white shadow-sm'
              : 'bg-white border border-[#DDD3BE] text-[#394740] hover:bg-[#F3ECE1]'
          }`}
        >
          Minha lista ({wishlists.filter((w) => w.ownerEmail === myEmail).length})
        </button>

        {myAssignment && (
          <button
            type="button"
            onClick={() => setSelectedEmail(myAssignment.receiverEmail.toLowerCase())}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
              selectedEmail === myAssignment.receiverEmail.toLowerCase()
                ? 'bg-[#C89F2B] text-[#1A1607] shadow-sm'
                : 'bg-[#FBF4DF] border border-[#DFBC52] text-[#7A5B0F] hover:bg-[#F6E8BE]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Quem eu tirei
          </button>
        )}

        <div className="h-4 w-px bg-[#DDD3BE] mx-1 hidden sm:block" />

        {participants
          .filter((p) => p.email !== myEmail)
          .map((p) => {
            const count = wishlists.filter((w) => w.ownerEmail === p.email).length;
            const active = selectedEmail === p.email;
            return (
              <button
                key={p.email}
                type="button"
                onClick={() => setSelectedEmail(p.email)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#123524] text-[#FBF4DF] font-semibold shadow-sm'
                    : 'bg-white border border-[#DDD3BE] text-[#394740] hover:bg-[#F3ECE1]'
                }`}
              >
                {p.name.split(' ')[0]} ({count})
              </button>
            );
          })}
      </div>

      {/* Selected participant profile tips banner */}
      {selectedParticipant && (
        <div className="rounded-2xl bg-[#E5F0EA] border border-[#123524]/15 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-display font-bold text-[#123524] text-base">
              Dicas de {selectedParticipant.name}
            </div>
            {selectedParticipant.preferences ? (
              <p className="text-xs text-[#2E463A] mt-0.5">
                <strong>Gosta de:</strong> {selectedParticipant.preferences}
              </p>
            ) : (
              <p className="text-xs text-[#52695D] mt-0.5">
                Ainda não preencheu preferências no perfil.
              </p>
            )}
            {selectedParticipant.dislikes && (
              <p className="text-xs text-[#7D1225] mt-0.5">
                <strong>Prefere evitar:</strong> {selectedParticipant.dislikes}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs shrink-0">
            {selectedParticipant.sizes?.shirt && (
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-[#123524]">
                👕 {selectedParticipant.sizes.shirt}
              </span>
            )}
            {selectedParticipant.sizes?.pants && (
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-[#123524]">
                👖 {selectedParticipant.sizes.pants}
              </span>
            )}
            {selectedParticipant.sizes?.shoe && (
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-[#123524]">
                👟 {selectedParticipant.sizes.shoe}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Items grid */}
      {filteredItems.length === 0 ? (
        <div className="snow-card rounded-3xl p-10 text-center">
          <div className="text-4xl mb-2">🎁</div>
          <h3 className="font-display text-lg font-bold text-[#123524]">
            Nenhum presente encontrado
          </h3>
          <p className="text-sm text-[#617068] mt-1">
            Adicione itens acima ou selecione outro participante para ver as sugestões.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const canDelete = item.ownerEmail === myEmail || isAdmin;
            return (
              <article
                key={item.id}
                className="snow-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3ECE1] px-2.5 py-0.5 text-[11px] font-semibold text-[#123524]">
                      {item.ownerName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.priority === 'alta' && (
                        <span className="rounded-full bg-[#FBF4DF] border border-[#DFBC52]/60 px-2 py-0.5 text-[10px] font-bold text-[#7A5B0F]">
                          ⭐ Destaque
                        </span>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteWishlistItem(item.id)}
                          title="Remover presente"
                          className="p-1.5 rounded-lg text-[#8A948E] hover:text-[#9E1B32] hover:bg-[#FCE8EC] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg text-[#123524] mt-3 leading-snug">
                    {item.title}
                  </h3>

                  {item.notes && (
                    <p className="text-xs text-[#55635B] mt-2 leading-relaxed">{item.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFE7D7] flex items-center justify-between gap-2">
                  {item.priceEstimate ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5E44]">
                      <Tag className="w-3.5 h-3.5" />
                      {item.priceEstimate}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#8A968F]">Sem preço informado</span>
                  )}

                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#123524] hover:bg-[#1A4B33] text-white px-3 py-1.5 text-xs font-semibold transition"
                    >
                      Ver produto
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#8A968F] italic">Sem link</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
