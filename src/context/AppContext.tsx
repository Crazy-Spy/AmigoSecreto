import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  auth,
  db,
  functions,
  googleProvider,
  INITIAL_ADMIN_EMAIL,
  isFirebaseConfigured,
} from '../lib/firebase';
import { generateSecretSantaDraw } from '../lib/drawAlgorithm';
import { createInitialDemoState, type DemoState } from '../services/demoData';
import type {
  AppMode,
  AppUser,
  DrawExclusion,
  EventConfig,
  MyAssignment,
  Participant,
  SecretMessage,
  WallMessage,
  WishlistItem,
} from '../types';

const DEMO_STORAGE_KEY = 'amigo_secreto_demo_v1';
const EDITION_ID = 'current';

interface AppContextValue {
  mode: AppMode;
  isFirebaseConfigured: boolean;
  loading: boolean;
  user: AppUser | null;
  currentParticipant: Participant | null;
  isAdmin: boolean;
  isAllowedParticipant: boolean;
  config: EventConfig;
  participants: Participant[];
  exclusions: DrawExclusion[];
  wishlists: WishlistItem[];
  wallMessages: WallMessage[];
  myAssignment: MyAssignment | null;
  sentToSanta: SecretMessage[];
  inboxFromSanta: SecretMessage[];
  sentToGiftee: SecretMessage[];
  inboxFromGiftee: SecretMessage[];
  demoEmailLog: Array<{ to: string; sentAt: number; subject: string }>;

  // Auth
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: (email?: string) => void;
  switchDemoUser: (email: string) => void;
  resetDemoData: () => void;
  signOut: () => Promise<void>;

  // Event & Admin
  updateEventConfig: (partial: Partial<EventConfig>) => Promise<void>;
  addParticipant: (input: { name: string; email: string; isAdmin?: boolean }) => Promise<void>;
  removeParticipant: (email: string) => Promise<void>;
  toggleParticipantAdmin: (email: string) => Promise<void>;
  addExclusion: (input: Omit<DrawExclusion, 'id'>) => Promise<void>;
  removeExclusion: (id: string) => Promise<void>;
  performDraw: () => Promise<{ count: number; emailsQueued: number }>;
  resendDrawEmail: (email: string) => Promise<void>;
  resetDraw: () => Promise<void>;

  // Participant actions
  updateMyProfile: (partial: Partial<Participant>) => Promise<void>;
  markAssignmentRevealed: () => Promise<void>;

  // Wishlists
  addWishlistItem: (
    item: Omit<WishlistItem, 'id' | 'ownerEmail' | 'ownerName' | 'createdAt'>
  ) => Promise<void>;
  updateWishlistItem: (id: string, partial: Partial<WishlistItem>) => Promise<void>;
  deleteWishlistItem: (id: string) => Promise<void>;

  // Wall
  postWallMessage: (text: string) => Promise<void>;
  deleteWallMessage: (id: string) => Promise<void>;
  toggleWallReaction: (messageId: string, emoji: string) => Promise<void>;

  // Secret messages
  sendMessageToMySanta: (text: string) => Promise<void>;
  sendMessageToMyGiftee: (text: string) => Promise<void>;
}

const DEFAULT_CONFIG: EventConfig = {
  id: EDITION_ID,
  title: 'Amigo Secreto da Família',
  year: 2027,
  eventDate: '2027-12-24',
  budgetMin: 80,
  budgetMax: 150,
  location: 'Ceia de Natal em Família',
  description:
    'Bem-vindos ao nosso Amigo Secreto! Cadastre sua lista de presentes e converse no mural.',
  status: 'open',
  adminEmails: INITIAL_ADMIN_EMAIL ? [INITIAL_ADMIN_EMAIL] : [],
};

const AppContext = createContext<AppContextValue | null>(null);

function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoState;
    }
  } catch {
    // ignore corrupted storage
  }
  return createInitialDemoState();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<AppMode>(isFirebaseConfigured ? 'firebase' : 'demo');
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [user, setUser] = useState<AppUser | null>(null);

  // Firebase state
  const [fbConfig, setFbConfig] = useState<EventConfig>(DEFAULT_CONFIG);
  const [fbParticipants, setFbParticipants] = useState<Participant[]>([]);
  const [fbExclusions, setFbExclusions] = useState<DrawExclusion[]>([]);
  const [fbWishlists, setFbWishlists] = useState<WishlistItem[]>([]);
  const [fbWallMessages, setFbWallMessages] = useState<WallMessage[]>([]);
  const [fbMyAssignment, setFbMyAssignment] = useState<MyAssignment | null>(null);
  const [fbSentToSanta, setFbSentToSanta] = useState<SecretMessage[]>([]);
  const [fbInboxFromSanta, setFbInboxFromSanta] = useState<SecretMessage[]>([]);
  const [fbSentToGiftee, setFbSentToGiftee] = useState<SecretMessage[]>([]);
  const [fbInboxFromGiftee, setFbInboxFromGiftee] = useState<SecretMessage[]>([]);

  // Demo state
  const [demoState, setDemoState] = useState<DemoState>(loadDemoState);

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    } catch {
      // ignore quota errors
    }
  }, [demoState]);

  // Firebase Auth listener
  useEffect(() => {
    if (mode !== 'firebase' || !auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && fbUser.email) {
        setUser({
          email: fbUser.email.toLowerCase(),
          name: fbUser.displayName || fbUser.email.split('@')[0],
          photoURL: fbUser.photoURL || undefined,
          isDemo: false,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [mode]);

  // Firebase Firestore listeners
  useEffect(() => {
    if (mode !== 'firebase' || !db || !user) return;

    const editionRef = doc(db, 'editions', EDITION_ID);
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(editionRef, (snap) => {
        if (snap.exists()) {
          setFbConfig({ ...DEFAULT_CONFIG, ...(snap.data() as Partial<EventConfig>), id: EDITION_ID });
        } else {
          setFbConfig(DEFAULT_CONFIG);
        }
      })
    );

    unsubs.push(
      onSnapshot(collection(db, 'editions', EDITION_ID, 'participants'), (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Participant), email: d.id.toLowerCase() }))
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        setFbParticipants(list);
      })
    );

    unsubs.push(
      onSnapshot(collection(db, 'editions', EDITION_ID, 'exclusions'), (snap) => {
        setFbExclusions(
          snap.docs.map((d) => ({ ...(d.data() as Omit<DrawExclusion, 'id'>), id: d.id }))
        );
      })
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'editions', EDITION_ID, 'wishlists'), orderBy('createdAt', 'desc')),
        (snap) => {
          setFbWishlists(
            snap.docs.map((d) => ({ ...(d.data() as Omit<WishlistItem, 'id'>), id: d.id }))
          );
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'editions', EDITION_ID, 'wall_messages'), orderBy('createdAt', 'asc')),
        (snap) => {
          setFbWallMessages(
            snap.docs.map((d) => ({ ...(d.data() as Omit<WallMessage, 'id'>), id: d.id }))
          );
        }
      )
    );

    // Private mailbox listeners (protected by Firestore Rules so only this user can read)
    const myEmail = user.email.toLowerCase();
    const mailboxBase = `editions/${EDITION_ID}/mailboxes/${myEmail}`;

    unsubs.push(
      onSnapshot(doc(db, `${mailboxBase}/assignment/me`), (snap) => {
        setFbMyAssignment(snap.exists() ? (snap.data() as MyAssignment) : null);
      })
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, `${mailboxBase}/sent_to_santa`), orderBy('createdAt', 'asc')),
        (snap) => {
          setFbSentToSanta(
            snap.docs.map((d) => ({ ...(d.data() as Omit<SecretMessage, 'id'>), id: d.id }))
          );
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, `${mailboxBase}/inbox_from_santa`), orderBy('createdAt', 'asc')),
        (snap) => {
          setFbInboxFromSanta(
            snap.docs.map((d) => ({ ...(d.data() as Omit<SecretMessage, 'id'>), id: d.id }))
          );
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, `${mailboxBase}/sent_to_giftee`), orderBy('createdAt', 'asc')),
        (snap) => {
          setFbSentToGiftee(
            snap.docs.map((d) => ({ ...(d.data() as Omit<SecretMessage, 'id'>), id: d.id }))
          );
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, `${mailboxBase}/inbox_from_giftee`), orderBy('createdAt', 'asc')),
        (snap) => {
          setFbInboxFromGiftee(
            snap.docs.map((d) => ({ ...(d.data() as Omit<SecretMessage, 'id'>), id: d.id }))
          );
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [mode, user]);

  // Derived active state
  const config = mode === 'demo' ? demoState.config : fbConfig;
  const participants = mode === 'demo' ? demoState.participants : fbParticipants;
  const exclusions = mode === 'demo' ? demoState.exclusions : fbExclusions;
  const wishlists = mode === 'demo' ? demoState.wishlists : fbWishlists;
  const wallMessages = mode === 'demo' ? demoState.wallMessages : fbWallMessages;

  const myEmail = user?.email.toLowerCase() || '';

  const currentParticipant = useMemo(
    () => participants.find((p) => p.email.toLowerCase() === myEmail) || null,
    [participants, myEmail]
  );

  const isAdmin = useMemo(() => {
    if (!myEmail) return false;
    if (mode === 'demo') {
      return Boolean(
        config.adminEmails.includes(myEmail) || currentParticipant?.isAdmin
      );
    }
    // Bootstrap: if no admins exist yet and user matches INITIAL_ADMIN_EMAIL (or participants empty)
    if (INITIAL_ADMIN_EMAIL && myEmail === INITIAL_ADMIN_EMAIL) return true;
    if (config.adminEmails.includes(myEmail)) return true;
    if (currentParticipant?.isAdmin) return true;
    if (participants.length === 0 && config.adminEmails.length === 0) return true;
    return false;
  }, [myEmail, mode, config.adminEmails, currentParticipant, participants.length]);

  const isAllowedParticipant = useMemo(() => {
    if (!user) return false;
    return Boolean(currentParticipant || isAdmin);
  }, [user, currentParticipant, isAdmin]);

  const myMailbox = mode === 'demo' ? demoState.mailboxes[myEmail] : undefined;
  const myAssignment: MyAssignment | null =
    mode === 'demo' ? myMailbox?.assignment || null : fbMyAssignment;
  const sentToSanta = mode === 'demo' ? myMailbox?.sent_to_santa || [] : fbSentToSanta;
  const inboxFromSanta = mode === 'demo' ? myMailbox?.inbox_from_santa || [] : fbInboxFromSanta;
  const sentToGiftee = mode === 'demo' ? myMailbox?.sent_to_giftee || [] : fbSentToGiftee;
  const inboxFromGiftee = mode === 'demo' ? myMailbox?.inbox_from_giftee || [] : fbInboxFromGiftee;

  // --- AUTH ACTIONS ---
  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Firebase ainda não foi configurado neste ambiente.');
    }
    setMode('firebase');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, googleProvider);
      } else {
        throw err;
      }
    }
  };

  const enterDemoMode = (email?: string) => {
    setMode('demo');
    const targetEmail = (email || demoState.participants[0]?.email || 'organizador@familia.com').toLowerCase();
    const found = demoState.participants.find((p) => p.email === targetEmail) || demoState.participants[0];
    setUser({
      email: found.email,
      name: found.name,
      photoURL: found.photoURL,
      isDemo: true,
    });
  };

  const switchDemoUser = (email: string) => {
    if (mode !== 'demo') return;
    const found = demoState.participants.find((p) => p.email === email.toLowerCase());
    if (found) {
      setUser({
        email: found.email,
        name: found.name,
        photoURL: found.photoURL,
        isDemo: true,
      });
    }
  };

  const resetDemoData = () => {
    const fresh = createInitialDemoState();
    setDemoState(fresh);
    setUser({
      email: fresh.participants[0].email,
      name: fresh.participants[0].name,
      isDemo: true,
    });
  };

  const signOut = async () => {
    if (mode === 'firebase' && auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  // --- EVENT & ADMIN ACTIONS ---
  const updateEventConfig = async (partial: Partial<EventConfig>) => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        config: { ...prev.config, ...partial },
      }));
      return;
    }
    if (!db) return;
    const ref = doc(db, 'editions', EDITION_ID);
    const adminEmails =
      config.adminEmails.length > 0 ? config.adminEmails : myEmail ? [myEmail] : [];
    await setDoc(ref, { ...config, ...partial, adminEmails }, { merge: true });
  };

  const addParticipant = async (input: { name: string; email: string; isAdmin?: boolean }) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const cleanName = input.name.trim();
    if (!normalizedEmail || !cleanName) {
      throw new Error('Informe o nome e o e-mail do participante.');
    }

    if (mode === 'demo') {
      if (demoState.participants.some((p) => p.email === normalizedEmail)) {
        throw new Error('Este e-mail já está cadastrado na lista.');
      }
      setDemoState((prev) => ({
        ...prev,
        participants: [
          ...prev.participants,
          {
            email: normalizedEmail,
            name: cleanName,
            isAdmin: Boolean(input.isAdmin),
            addedAt: Date.now(),
          },
        ],
        config: input.isAdmin
          ? {
              ...prev.config,
              adminEmails: Array.from(new Set([...prev.config.adminEmails, normalizedEmail])),
            }
          : prev.config,
      }));
      return;
    }

    if (!db) return;
    const pRef = doc(db, 'editions', EDITION_ID, 'participants', normalizedEmail);
    await setDoc(
      pRef,
      {
        email: normalizedEmail,
        name: cleanName,
        isAdmin: Boolean(input.isAdmin),
        addedAt: Date.now(),
      },
      { merge: true }
    );
    if (input.isAdmin || config.adminEmails.length === 0) {
      const nextAdmins = Array.from(
        new Set([
          ...config.adminEmails,
          ...(myEmail ? [myEmail] : []),
          ...(input.isAdmin ? [normalizedEmail] : []),
        ])
      );
      await setDoc(
        doc(db, 'editions', EDITION_ID),
        { ...config, adminEmails: nextAdmins },
        { merge: true }
      );
    }
  };

  const removeParticipant = async (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        participants: prev.participants.filter((p) => p.email !== normalized),
        exclusions: prev.exclusions.filter(
          (ex) => ex.emailA !== normalized && ex.emailB !== normalized
        ),
      }));
      return;
    }
    if (!db) return;
    await deleteDoc(doc(db, 'editions', EDITION_ID, 'participants', normalized));
  };

  const toggleParticipantAdmin = async (email: string) => {
    const normalized = email.trim().toLowerCase();
    const target = participants.find((p) => p.email === normalized);
    if (!target) return;
    const nextAdmin = !target.isAdmin;

    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.email === normalized ? { ...p, isAdmin: nextAdmin } : p
        ),
        config: {
          ...prev.config,
          adminEmails: nextAdmin
            ? Array.from(new Set([...prev.config.adminEmails, normalized]))
            : prev.config.adminEmails.filter((e) => e !== normalized),
        },
      }));
      return;
    }

    if (!db) return;
    await updateDoc(doc(db, 'editions', EDITION_ID, 'participants', normalized), {
      isAdmin: nextAdmin,
    });
    const nextAdmins = nextAdmin
      ? Array.from(new Set([...config.adminEmails, normalized]))
      : config.adminEmails.filter((e) => e !== normalized);
    await setDoc(doc(db, 'editions', EDITION_ID), { adminEmails: nextAdmins }, { merge: true });
  };

  const addExclusion = async (input: Omit<DrawExclusion, 'id'>) => {
    const a = input.emailA.trim().toLowerCase();
    const b = input.emailB.trim().toLowerCase();
    if (!a || !b || a === b) {
      throw new Error('Escolha duas pessoas diferentes para a restrição.');
    }
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        exclusions: [
          ...prev.exclusions,
          { ...input, emailA: a, emailB: b, id: `ex_${Date.now()}` },
        ],
      }));
      return;
    }
    if (!db) return;
    await addDoc(collection(db, 'editions', EDITION_ID, 'exclusions'), {
      ...input,
      emailA: a,
      emailB: b,
    });
  };

  const removeExclusion = async (id: string) => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        exclusions: prev.exclusions.filter((ex) => ex.id !== id),
      }));
      return;
    }
    if (!db) return;
    await deleteDoc(doc(db, 'editions', EDITION_ID, 'exclusions', id));
  };

  const performDraw = async (): Promise<{ count: number; emailsQueued: number }> => {
    if (mode === 'demo') {
      const emails = demoState.participants.map((p) => p.email);
      const { assignments } = generateSecretSantaDraw(emails, demoState.exclusions);
      const drawnAt = Date.now();
      const mailboxes: DemoState['mailboxes'] = {};
      const emailLog: DemoState['emailLog'] = [];

      for (const p of demoState.participants) {
        const receiverEmail = assignments[p.email];
        const receiver = demoState.participants.find((x) => x.email === receiverEmail)!;
        mailboxes[p.email] = {
          assignment: {
            receiverEmail,
            receiverName: receiver.name,
            drawnAt,
          },
          sent_to_santa: [],
          inbox_from_santa: [],
          sent_to_giftee: [],
          inbox_from_giftee: [],
        };
        emailLog.push({
          to: p.email,
          sentAt: drawnAt,
          subject: `🎁 ${demoState.config.title} ${demoState.config.year} — Seu Amigo Secreto!`,
        });
      }

      setDemoState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          status: 'drawn',
          drawnAt,
          totalEmailsQueued: emailLog.length,
        },
        participants: prev.participants.map((p) => ({
          ...p,
          emailSentAt: drawnAt,
          hasRevealed: false,
        })),
        _internalAssignments: assignments,
        mailboxes,
        emailLog,
      }));

      return { count: emails.length, emailsQueued: emailLog.length };
    }

    if (!functions) throw new Error('Firebase Functions não inicializado.');
    const fn = httpsCallable<{ editionId: string }, { count: number; emailsQueued: number }>(
      functions,
      'performDraw'
    );
    const res = await fn({ editionId: EDITION_ID });
    return res.data;
  };

  const resendDrawEmail = async (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (mode === 'demo') {
      const nowTs = Date.now();
      setDemoState((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.email === normalized ? { ...p, emailSentAt: nowTs } : p
        ),
        emailLog: [
          ...prev.emailLog,
          {
            to: normalized,
            sentAt: nowTs,
            subject: `🎁 [Reenvio] ${prev.config.title} ${prev.config.year} — Seu Amigo Secreto!`,
          },
        ],
      }));
      return;
    }

    if (!functions) throw new Error('Firebase Functions não inicializado.');
    const fn = httpsCallable<{ editionId: string; email: string }, { ok: boolean }>(
      functions,
      'resendDrawEmail'
    );
    await fn({ editionId: EDITION_ID, email: normalized });
  };

  const resetDraw = async () => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        config: { ...prev.config, status: 'open', drawnAt: undefined, totalEmailsQueued: 0 },
        participants: prev.participants.map((p) => ({
          ...p,
          emailSentAt: undefined,
          hasRevealed: false,
        })),
        _internalAssignments: {},
        mailboxes: {},
        emailLog: [],
      }));
      return;
    }

    if (!functions) throw new Error('Firebase Functions não inicializado.');
    const fn = httpsCallable<{ editionId: string }, { ok: boolean }>(functions, 'resetDraw');
    await fn({ editionId: EDITION_ID });
  };

  // --- PARTICIPANT PROFILE ---
  const updateMyProfile = async (partial: Partial<Participant>) => {
    if (!myEmail) return;
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.email === myEmail ? { ...p, ...partial, email: p.email } : p
        ),
      }));
      return;
    }
    if (!db) return;
    await setDoc(
      doc(db, 'editions', EDITION_ID, 'participants', myEmail),
      { ...partial, email: myEmail },
      { merge: true }
    );
  };

  const markAssignmentRevealed = async () => {
    if (!myEmail) return;
    if (mode === 'demo') {
      const ts = Date.now();
      setDemoState((prev) => {
        const mb = prev.mailboxes[myEmail];
        if (!mb?.assignment) return prev;
        return {
          ...prev,
          participants: prev.participants.map((p) =>
            p.email === myEmail ? { ...p, hasRevealed: true } : p
          ),
          mailboxes: {
            ...prev.mailboxes,
            [myEmail]: {
              ...mb,
              assignment: { ...mb.assignment, revealedAt: mb.assignment.revealedAt || ts },
            },
          },
        };
      });
      return;
    }
    if (!db) return;
    await setDoc(
      doc(db, 'editions', EDITION_ID, 'participants', myEmail),
      { hasRevealed: true },
      { merge: true }
    );
  };

  // --- WISHLISTS ---
  const addWishlistItem = async (
    item: Omit<WishlistItem, 'id' | 'ownerEmail' | 'ownerName' | 'createdAt'>
  ) => {
    if (!user) return;
    const ownerName = currentParticipant?.name || user.name;
    const payload = {
      ...item,
      ownerEmail: myEmail,
      ownerName,
      createdAt: Date.now(),
    };
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wishlists: [{ ...payload, id: `w_${Date.now()}` }, ...prev.wishlists],
      }));
      return;
    }
    if (!db) return;
    await addDoc(collection(db, 'editions', EDITION_ID, 'wishlists'), payload);
  };

  const updateWishlistItem = async (id: string, partial: Partial<WishlistItem>) => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wishlists: prev.wishlists.map((w) => (w.id === id ? { ...w, ...partial } : w)),
      }));
      return;
    }
    if (!db) return;
    await updateDoc(doc(db, 'editions', EDITION_ID, 'wishlists', id), partial);
  };

  const deleteWishlistItem = async (id: string) => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wishlists: prev.wishlists.filter((w) => w.id !== id),
      }));
      return;
    }
    if (!db) return;
    await deleteDoc(doc(db, 'editions', EDITION_ID, 'wishlists', id));
  };

  // --- WALL ---
  const postWallMessage = async (text: string) => {
    if (!user || !text.trim()) return;
    const payload: Omit<WallMessage, 'id'> = {
      authorEmail: myEmail,
      authorName: currentParticipant?.name || user.name,
      authorPhoto: user.photoURL,
      text: text.trim(),
      createdAt: Date.now(),
      reactions: {},
    };
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wallMessages: [...prev.wallMessages, { ...payload, id: `m_${Date.now()}` }],
      }));
      return;
    }
    if (!db) return;
    await addDoc(collection(db, 'editions', EDITION_ID, 'wall_messages'), payload);
  };

  const deleteWallMessage = async (id: string) => {
    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wallMessages: prev.wallMessages.filter((m) => m.id !== id),
      }));
      return;
    }
    if (!db) return;
    await deleteDoc(doc(db, 'editions', EDITION_ID, 'wall_messages', id));
  };

  const toggleWallReaction = async (messageId: string, emoji: string) => {
    if (!myEmail) return;
    const msg = wallMessages.find((m) => m.id === messageId);
    if (!msg) return;
    const currentReactions = { ...(msg.reactions || {}) };
    const users = new Set(currentReactions[emoji] || []);
    if (users.has(myEmail)) {
      users.delete(myEmail);
    } else {
      users.add(myEmail);
    }
    if (users.size === 0) {
      delete currentReactions[emoji];
    } else {
      currentReactions[emoji] = Array.from(users);
    }

    if (mode === 'demo') {
      setDemoState((prev) => ({
        ...prev,
        wallMessages: prev.wallMessages.map((m) =>
          m.id === messageId ? { ...m, reactions: currentReactions } : m
        ),
      }));
      return;
    }
    if (!db) return;
    await updateDoc(doc(db, 'editions', EDITION_ID, 'wall_messages', messageId), {
      reactions: currentReactions,
    });
  };

  // --- SECRET MESSAGES ---
  const sendMessageToMySanta = async (text: string) => {
    const clean = text.trim();
    if (!clean || !myEmail) return;

    if (mode === 'demo') {
      const santaEmail = Object.entries(demoState._internalAssignments).find(
        ([, receiver]) => receiver === myEmail
      )?.[0];
      if (!santaEmail) {
        throw new Error('O sorteio ainda não foi realizado.');
      }
      const id = `sm_${Date.now()}`;
      const ts = Date.now();
      const myName = currentParticipant?.name || user?.name || myEmail;

      setDemoState((prev) => {
        const myMb = prev.mailboxes[myEmail];
        const santaMb = prev.mailboxes[santaEmail];
        if (!myMb || !santaMb) return prev;
        return {
          ...prev,
          mailboxes: {
            ...prev.mailboxes,
            [myEmail]: {
              ...myMb,
              sent_to_santa: [
                ...myMb.sent_to_santa,
                { id, text: clean, createdAt: ts, fromName: myName, toLabel: 'Quem me tirou' },
              ],
            },
            [santaEmail]: {
              ...santaMb,
              inbox_from_giftee: [
                ...santaMb.inbox_from_giftee,
                { id, text: clean, createdAt: ts, fromName: myName, fromEmail: myEmail },
              ],
            },
          },
        };
      });
      return;
    }

    if (!functions) throw new Error('Firebase Functions não inicializado.');
    const fn = httpsCallable<
      { editionId: string; direction: 'to_santa' | 'to_giftee'; text: string },
      { ok: boolean }
    >(functions, 'sendSecretMessage');
    await fn({ editionId: EDITION_ID, direction: 'to_santa', text: clean });
  };

  const sendMessageToMyGiftee = async (text: string) => {
    const clean = text.trim();
    if (!clean || !myEmail) return;

    if (mode === 'demo') {
      const gifteeEmail = demoState._internalAssignments[myEmail];
      if (!gifteeEmail) {
        throw new Error('O sorteio ainda não foi realizado.');
      }
      const giftee = demoState.participants.find((p) => p.email === gifteeEmail);
      const id = `gm_${Date.now()}`;
      const ts = Date.now();

      setDemoState((prev) => {
        const myMb = prev.mailboxes[myEmail];
        const gifteeMb = prev.mailboxes[gifteeEmail];
        if (!myMb || !gifteeMb) return prev;
        return {
          ...prev,
          mailboxes: {
            ...prev.mailboxes,
            [myEmail]: {
              ...myMb,
              sent_to_giftee: [
                ...myMb.sent_to_giftee,
                { id, text: clean, createdAt: ts, toName: giftee?.name || gifteeEmail },
              ],
            },
            [gifteeEmail]: {
              ...gifteeMb,
              inbox_from_santa: [
                ...gifteeMb.inbox_from_santa,
                { id, text: clean, createdAt: ts, fromName: 'Seu Amigo Secreto' },
              ],
            },
          },
        };
      });
      return;
    }

    if (!functions) throw new Error('Firebase Functions não inicializado.');
    const fn = httpsCallable<
      { editionId: string; direction: 'to_santa' | 'to_giftee'; text: string },
      { ok: boolean }
    >(functions, 'sendSecretMessage');
    await fn({ editionId: EDITION_ID, direction: 'to_giftee', text: clean });
  };

  return (
    <AppContext.Provider
      value={{
        mode,
        isFirebaseConfigured,
        loading,
        user,
        currentParticipant,
        isAdmin,
        isAllowedParticipant,
        config,
        participants,
        exclusions,
        wishlists,
        wallMessages,
        myAssignment,
        sentToSanta,
        inboxFromSanta,
        sentToGiftee,
        inboxFromGiftee,
        demoEmailLog: demoState.emailLog,
        signInWithGoogle,
        enterDemoMode,
        switchDemoUser,
        resetDemoData,
        signOut,
        updateEventConfig,
        addParticipant,
        removeParticipant,
        toggleParticipantAdmin,
        addExclusion,
        removeExclusion,
        performDraw,
        resendDrawEmail,
        resetDraw,
        updateMyProfile,
        markAssignmentRevealed,
        addWishlistItem,
        updateWishlistItem,
        deleteWishlistItem,
        postWallMessage,
        deleteWallMessage,
        toggleWallReaction,
        sendMessageToMySanta,
        sendMessageToMyGiftee,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
