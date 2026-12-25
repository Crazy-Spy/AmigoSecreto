import type {
  DrawExclusion,
  EventConfig,
  Participant,
  SecretMessage,
  WallMessage,
  WishlistItem,
} from '../types';

export interface DemoMailbox {
  assignment?: {
    receiverEmail: string;
    receiverName: string;
    drawnAt: number;
    revealedAt?: number;
  };
  sent_to_santa: SecretMessage[];
  inbox_from_santa: SecretMessage[];
  sent_to_giftee: SecretMessage[];
  inbox_from_giftee: SecretMessage[];
}

export interface DemoState {
  config: EventConfig;
  participants: Participant[];
  exclusions: DrawExclusion[];
  wishlists: WishlistItem[];
  wallMessages: WallMessage[];
  // Stored internally in demo only; never shown to admin UI
  _internalAssignments: Record<string, string>;
  mailboxes: Record<string, DemoMailbox>;
  emailLog: Array<{ to: string; sentAt: number; subject: string }>;
}

const now = Date.now();

export function createInitialDemoState(): DemoState {
  const participants: Participant[] = [
    {
      email: 'organizador@familia.com',
      name: 'Rafael (Você - Admin)',
      nickname: 'Rafa',
      isAdmin: true,
      sizes: { shirt: 'G', pants: '42', shoe: '42' },
      preferences: 'Café especial, livros de ficção, itens de churrasco',
      dislikes: 'Perfume muito doce',
      addedAt: now - 86400000 * 5,
    },
    {
      email: 'ana@familia.com',
      name: 'Ana Paula',
      nickname: 'Aninha',
      sizes: { shirt: 'M', pants: '38', shoe: '36' },
      preferences: 'Velas aromáticas, decoração, chocolates amargos',
      dislikes: 'Roupas estampadas demais',
      addedAt: now - 86400000 * 4,
    },
    {
      email: 'carlos@familia.com',
      name: 'Carlos Eduardo',
      nickname: 'Cadu',
      sizes: { shirt: 'GG', pants: '44', shoe: '43' },
      preferences: 'Camisas de time, fones de ouvido, jogos de tabuleiro',
      dislikes: 'Meias sociais',
      addedAt: now - 86400000 * 4,
    },
    {
      email: 'beatriz@familia.com',
      name: 'Beatriz Mendes',
      nickname: 'Bia',
      sizes: { shirt: 'P', pants: '36', shoe: '35' },
      preferences: 'Skincare, canecas bonitas, livros de romance',
      dislikes: 'Cores neon',
      addedAt: now - 86400000 * 3,
    },
    {
      email: 'pedro@familia.com',
      name: 'Pedro Henrique',
      nickname: 'Pedrinho',
      sizes: { shirt: 'M', pants: '40', shoe: '41' },
      preferences: 'Bola de futebol, acessórios de PC, camisetas básicas',
      dislikes: 'Calça jeans apertada',
      addedAt: now - 86400000 * 2,
    },
  ];

  const wishlists: WishlistItem[] = [
    {
      id: 'w1',
      ownerEmail: 'ana@familia.com',
      ownerName: 'Ana Paula',
      title: 'Kit Velas Aromáticas Lavanda e Baunilha',
      url: 'https://www.amazon.com.br/s?k=kit+velas+aromaticas',
      notes: 'Adoro aromas suaves para deixar na sala!',
      priceEstimate: 'R$ 90 - R$ 130',
      priority: 'alta',
      createdAt: now - 7200000 * 5,
    },
    {
      id: 'w2',
      ownerEmail: 'ana@familia.com',
      ownerName: 'Ana Paula',
      title: 'Manta de Sofá em Tricô Bege',
      url: 'https://www.mercadolivre.com.br/jm/search?as_word=manta+sofa+trico+bege',
      notes: 'Cor bege, off-white ou cinza claro.',
      priceEstimate: 'R$ 120',
      priority: 'media',
      createdAt: now - 7200000 * 4,
    },
    {
      id: 'w3',
      ownerEmail: 'carlos@familia.com',
      ownerName: 'Carlos Eduardo',
      title: 'Camisa Polo Algodão Azul Marinho (Tamanho GG)',
      url: 'https://www.netshoes.com.br/busca?nsCat=Natural&q=camisa+polo+azul+marinho',
      notes: 'Gosto de tecido bem leve.',
      priceEstimate: 'R$ 110',
      priority: 'alta',
      createdAt: now - 7200000 * 3,
    },
    {
      id: 'w4',
      ownerEmail: 'pedro@familia.com',
      ownerName: 'Pedro Henrique',
      title: 'Bola de Futebol de Campo Costurada',
      url: 'https://www.centauro.com.br/busca?q=bola+futebol+campo',
      notes: 'Pode ser Nike, Adidas ou Penalty.',
      priceEstimate: 'R$ 130',
      priority: 'alta',
      createdAt: now - 7200000 * 2,
    },
    {
      id: 'w5',
      ownerEmail: 'organizador@familia.com',
      ownerName: 'Rafael (Você - Admin)',
      title: 'Cafeteira Prensa Francesa 600ml',
      url: 'https://www.amazon.com.br/s?k=prensa+francesa+600ml',
      notes: 'Com corpo de vidro e aço inox.',
      priceEstimate: 'R$ 100',
      priority: 'alta',
      createdAt: now - 7200000,
    },
  ];

  const wallMessages: WallMessage[] = [
    {
      id: 'm1',
      authorEmail: 'organizador@familia.com',
      authorName: 'Rafael (Você - Admin)',
      text: 'Sejam bem-vindos ao nosso Amigo Secreto de Natal 2027! 🎄✨ Já podem ir cadastrando a lista de presentes de vocês sem limite de itens!',
      createdAt: now - 3600000 * 8,
      reactions: {
        '🎄': ['ana@familia.com', 'carlos@familia.com', 'beatriz@familia.com'],
        '❤️': ['pedro@familia.com', 'ana@familia.com'],
      },
    },
    {
      id: 'm2',
      authorEmail: 'ana@familia.com',
      authorName: 'Ana Paula',
      text: 'Amei o site!! Já coloquei minhas ideias de presente lá na lista. Ansiosa pelo sorteio! 🎁',
      createdAt: now - 3600000 * 4,
      reactions: {
        '🎁': ['organizador@familia.com', 'beatriz@familia.com'],
      },
    },
    {
      id: 'm3',
      authorEmail: 'carlos@familia.com',
      authorName: 'Carlos Eduardo',
      text: 'Pessoal, não esqueçam de preencher o tamanho de roupa e calçado no perfil, facilita muito! 😂',
      createdAt: now - 3600000 * 2,
      reactions: {
        '😂': ['pedro@familia.com', 'organizador@familia.com'],
      },
    },
  ];

  return {
    config: {
      id: 'current',
      title: 'Amigo Secreto da Família',
      year: 2027,
      eventDate: '2027-12-24',
      budgetMin: 80,
      budgetMax: 150,
      location: 'Casa da Vovó — Ceia de Natal',
      description:
        'Nosso tradicional Amigo Secreto de Natal! Caprichem na lista de presentes e usem os recados anônimos para tirar dúvidas sem estragar a surpresa.',
      status: 'open',
      adminEmails: ['organizador@familia.com'],
    },
    participants,
    exclusions: [
      {
        id: 'ex1',
        emailA: 'ana@familia.com',
        emailB: 'carlos@familia.com',
        bidirectional: true,
        reason: 'Casal',
      },
    ],
    wishlists,
    wallMessages,
    _internalAssignments: {},
    mailboxes: {},
    emailLog: [],
  };
}
