export interface Participant {
  email: string; // normalized lowercase
  name: string;
  nickname?: string;
  photoURL?: string;
  isAdmin?: boolean;
  sizes?: {
    shirt?: string;
    pants?: string;
    shoe?: string;
  };
  preferences?: string;
  dislikes?: string;
  addedAt: number;
  emailSentAt?: number;
  hasRevealed?: boolean;
}

export interface DrawExclusion {
  id: string;
  emailA: string;
  emailB: string;
  bidirectional: boolean;
  reason?: string;
}

export interface EventConfig {
  id: string;
  title: string;
  year: number;
  eventDate: string; // YYYY-MM-DD
  budgetMin?: number;
  budgetMax?: number;
  location?: string;
  description?: string;
  status: 'open' | 'drawn';
  drawnAt?: number;
  adminEmails: string[];
  totalEmailsQueued?: number;
}

export interface WishlistItem {
  id: string;
  ownerEmail: string;
  ownerName: string;
  title: string;
  url?: string;
  notes?: string;
  priceEstimate?: string;
  priority?: 'alta' | 'media' | 'baixa';
  createdAt: number;
}

export interface WallMessage {
  id: string;
  authorEmail: string;
  authorName: string;
  authorPhoto?: string;
  text: string;
  createdAt: number;
  reactions?: Record<string, string[]>; // emoji -> array of emails
}

export interface MyAssignment {
  receiverEmail: string;
  receiverName: string;
  receiverPhoto?: string;
  drawnAt: number;
  revealedAt?: number;
}

export interface SecretMessage {
  id: string;
  text: string;
  createdAt: number;
  // Depending on the mailbox:
  // - sent_to_santa: fromName (me), toLabel ("Quem me tirou")
  // - inbox_from_giftee: fromName (giftee), fromEmail (giftee)
  // - sent_to_giftee: toName (giftee)
  // - inbox_from_santa: fromName ("Seu Amigo Secreto")
  fromName?: string;
  fromEmail?: string;
  toName?: string;
  toLabel?: string;
}

export interface AppUser {
  email: string;
  name: string;
  photoURL?: string;
  isDemo?: boolean;
}

export type AppMode = 'firebase' | 'demo';
