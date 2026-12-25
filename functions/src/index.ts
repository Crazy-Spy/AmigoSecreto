import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { generateSecretSantaDraw, type DrawExclusion } from './drawAlgorithm';

admin.initializeApp();
const db = admin.firestore();

const REGION = 'southamerica-east1';

interface ParticipantDoc {
  email: string;
  name: string;
  isAdmin?: boolean;
  photoURL?: string;
}

interface EditionDoc {
  title?: string;
  year?: number;
  eventDate?: string;
  budgetMin?: number;
  budgetMax?: number;
  location?: string;
  adminEmails?: string[];
  status?: 'open' | 'drawn';
}

function getCallerEmail(auth: { token?: { email?: string } } | undefined): string {
  const email = auth?.token?.email?.trim().toLowerCase();
  if (!email) {
    throw new HttpsError('unauthenticated', 'Você precisa estar autenticado com sua conta Google.');
  }
  return email;
}

async function assertIsAdmin(editionId: string, callerEmail: string): Promise<EditionDoc> {
  const editionSnap = await db.doc(`editions/${editionId}`).get();
  const editionData = (editionSnap.data() as EditionDoc | undefined) || {};
  const adminEmails = (editionData.adminEmails || []).map((e) => e.toLowerCase());

  const participantSnap = await db
    .doc(`editions/${editionId}/participants/${callerEmail}`)
    .get();
  const participantData = participantSnap.data() as ParticipantDoc | undefined;

  const isAdmin =
    adminEmails.includes(callerEmail) ||
    Boolean(participantData?.isAdmin) ||
    adminEmails.length === 0;

  if (!isAdmin) {
    throw new HttpsError('permission-denied', 'Apenas administradores podem executar esta ação.');
  }
  return editionData;
}

function buildDrawEmailHtml(params: {
  giverName: string;
  receiverName: string;
  editionTitle: string;
  year: number;
  eventDate?: string;
  budgetMin?: number;
  budgetMax?: number;
  location?: string;
  siteUrl?: string;
}): string {
  const budgetText =
    params.budgetMin && params.budgetMax
      ? `R$ ${params.budgetMin} a R$ ${params.budgetMax}`
      : params.budgetMax
        ? `até R$ ${params.budgetMax}`
        : 'A combinar';

  return `
  <div style="font-family: 'Segoe UI', Roboto, Arial, sans-serif; background-color: #FBF8F3; padding: 32px 16px; color: #1E2421;">
    <div style="max-width: 540px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; overflow: hidden; border: 1px solid #E8DFC8; box-shadow: 0 12px 30px rgba(18,53,36,0.08);">
      <div style="background: linear-gradient(135deg, #123524 0%, #1A4B33 100%); padding: 32px 24px; text-align: center; color: #FFFFFF;">
        <div style="font-size: 40px; margin-bottom: 8px;">🎁🎄</div>
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #FBF4DF;">${params.editionTitle} ${params.year}</h1>
        <p style="margin: 8px 0 0; font-size: 14px; color: #D7E6DD;">O sorteio da família foi realizado!</p>
      </div>

      <div style="padding: 32px 24px; text-align: center;">
        <p style="font-size: 16px; margin: 0 0 16px;">Olá, <strong>${params.giverName}</strong>!</p>
        <p style="font-size: 15px; color: #4A5550; margin: 0 0 24px;">
          Guarde este segredo com carinho! A pessoa que você tirou no Amigo Secreto é:
        </p>

        <div style="background: #FFF5F7; border: 2px dashed #9E1B32; border-radius: 16px; padding: 24px 16px; margin: 0 auto 24px;">
          <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #9E1B32; font-weight: 700;">Seu Amigo Secreto é</div>
          <div style="font-size: 28px; font-weight: 800; color: #123524; margin-top: 8px;">✨ ${params.receiverName} ✨</div>
        </div>

        <div style="background: #FBF8F3; border-radius: 12px; padding: 16px; text-align: left; font-size: 14px; color: #3A4540; margin-bottom: 24px;">
          ${params.eventDate ? `<p style="margin: 4px 0;">📅 <strong>Data:</strong> ${params.eventDate}</p>` : ''}
          <p style="margin: 4px 0;">💰 <strong>Sugestão de valor:</strong> ${budgetText}</p>
          ${params.location ? `<p style="margin: 4px 0;">📍 <strong>Local:</strong> ${params.location}</p>` : ''}
        </div>

        <p style="font-size: 14px; color: #4A5550; margin: 0 0 20px;">
          Acesse o site do Amigo Secreto para ver a <strong>lista de presentes</strong> de ${params.receiverName}, conferir tamanhos e enviar recados anônimos!
        </p>

        ${
          params.siteUrl
            ? `<a href="${params.siteUrl}" style="display: inline-block; background: #9E1B32; color: #FFFFFF; text-decoration: none; font-weight: 700; padding: 14px 28px; border-radius: 12px; font-size: 15px;">Abrir Site do Amigo Secreto</a>`
            : ''
        }
      </div>

      <div style="background: #F3ECE1; padding: 16px; text-align: center; font-size: 12px; color: #6B7570;">
        E-mail automático enviado com sigilo total — nem o organizador vê quem tirou quem. 🤫
      </div>
    </div>
  </div>
  `;
}

/**
 * Executa o sorteio com sigilo total no servidor e enfileira os e-mails
 * na coleção `mail` (compatível com a extensão oficial Firebase Trigger Email).
 */
export const performDraw = onCall({ region: REGION }, async (request) => {
  const callerEmail = getCallerEmail(request.auth);
  const editionId = String(request.data?.editionId || 'current');
  const siteUrl = typeof request.data?.siteUrl === 'string' ? request.data.siteUrl : undefined;

  const editionData = await assertIsAdmin(editionId, callerEmail);

  const [participantsSnap, exclusionsSnap] = await Promise.all([
    db.collection(`editions/${editionId}/participants`).get(),
    db.collection(`editions/${editionId}/exclusions`).get(),
  ]);

  const participants: ParticipantDoc[] = participantsSnap.docs.map((d) => ({
    ...(d.data() as ParticipantDoc),
    email: d.id.toLowerCase(),
  }));

  if (participants.length < 3) {
    throw new HttpsError(
      'failed-precondition',
      'Cadastre pelo menos 3 participantes antes de realizar o sorteio.'
    );
  }

  const exclusions: DrawExclusion[] = exclusionsSnap.docs.map((d) => d.data() as DrawExclusion);

  let assignments: Record<string, string>;
  try {
    assignments = generateSecretSantaDraw(
      participants.map((p) => p.email),
      exclusions
    );
  } catch (err: unknown) {
    throw new HttpsError(
      'failed-precondition',
      err instanceof Error ? err.message : 'Erro ao gerar sorteio.'
    );
  }

  const byEmail = new Map(participants.map((p) => [p.email, p]));
  const drawnAt = Date.now();
  const title = editionData.title || 'Amigo Secreto da Família';
  const year = editionData.year || new Date().getFullYear() + 1;

  const batch = db.batch();

  // Salva o mapa privado (inacessível por clientes via Firestore Rules)
  batch.set(db.doc(`editions/${editionId}/private_draw/map`), {
    assignments,
    drawnAt,
    drawnBy: callerEmail,
  });

  // Atualiza status da edição
  batch.set(
    db.doc(`editions/${editionId}`),
    {
      status: 'drawn',
      drawnAt,
      totalEmailsQueued: participants.length,
    },
    { merge: true }
  );

  // Grava a atribuição individual na mailbox privada de cada pessoa + enfileira o e-mail
  for (const giver of participants) {
    const receiverEmail = assignments[giver.email];
    const receiver = byEmail.get(receiverEmail)!;

    batch.set(db.doc(`editions/${editionId}/mailboxes/${giver.email}/assignment/me`), {
      receiverEmail: receiver.email,
      receiverName: receiver.name,
      receiverPhoto: receiver.photoURL || null,
      drawnAt,
    });

    batch.set(
      db.doc(`editions/${editionId}/participants/${giver.email}`),
      {
        emailSentAt: drawnAt,
        hasRevealed: false,
      },
      { merge: true }
    );

    const mailRef = db.collection('mail').doc();
    batch.set(mailRef, {
      to: [giver.email],
      message: {
        subject: `🎁 ${title} ${year} — Veja quem você tirou!`,
        text: `Olá ${giver.name}! Você tirou ${receiver.name} no ${title} ${year}. Guarde segredo e acesse o site para ver a lista de presentes!`,
        html: buildDrawEmailHtml({
          giverName: giver.name,
          receiverName: receiver.name,
          editionTitle: title,
          year,
          eventDate: editionData.eventDate,
          budgetMin: editionData.budgetMin,
          budgetMax: editionData.budgetMax,
          location: editionData.location,
          siteUrl,
        }),
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();

  return {
    count: participants.length,
    emailsQueued: participants.length,
  };
});

/**
 * Reenvia o e-mail do sorteio para um participante específico SEM revelar o nome para o admin.
 */
export const resendDrawEmail = onCall({ region: REGION }, async (request) => {
  const callerEmail = getCallerEmail(request.auth);
  const editionId = String(request.data?.editionId || 'current');
  const targetEmail = String(request.data?.email || '').trim().toLowerCase();

  if (!targetEmail) {
    throw new HttpsError('invalid-argument', 'Informe o e-mail do participante.');
  }

  const editionData = await assertIsAdmin(editionId, callerEmail);
  const drawSnap = await db.doc(`editions/${editionId}/private_draw/map`).get();
  if (!drawSnap.exists) {
    throw new HttpsError('failed-precondition', 'O sorteio ainda não foi realizado.');
  }

  const assignments = (drawSnap.data()?.assignments || {}) as Record<string, string>;
  const receiverEmail = assignments[targetEmail];
  if (!receiverEmail) {
    throw new HttpsError('not-found', 'Participante não encontrado neste sorteio.');
  }

  const [giverSnap, receiverSnap] = await Promise.all([
    db.doc(`editions/${editionId}/participants/${targetEmail}`).get(),
    db.doc(`editions/${editionId}/participants/${receiverEmail}`).get(),
  ]);

  const giver = giverSnap.data() as ParticipantDoc | undefined;
  const receiver = receiverSnap.data() as ParticipantDoc | undefined;
  if (!giver || !receiver) {
    throw new HttpsError('not-found', 'Dados do participante não encontrados.');
  }

  const title = editionData.title || 'Amigo Secreto da Família';
  const year = editionData.year || new Date().getFullYear() + 1;

  await db.collection('mail').add({
    to: [targetEmail],
    message: {
      subject: `🎁 [Reenvio] ${title} ${year} — Seu Amigo Secreto`,
      text: `Olá ${giver.name}! Reenviando seu sorteio: você tirou ${receiver.name} no ${title} ${year}.`,
      html: buildDrawEmailHtml({
        giverName: giver.name,
        receiverName: receiver.name,
        editionTitle: title,
        year,
        eventDate: editionData.eventDate,
        budgetMin: editionData.budgetMin,
        budgetMax: editionData.budgetMax,
        location: editionData.location,
      }),
    },
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await db.doc(`editions/${editionId}/participants/${targetEmail}`).set(
    { emailSentAt: Date.now() },
    { merge: true }
  );

  return { ok: true };
});

/**
 * Reseta o sorteio (limpa atribuições e caixas de recados secretos).
 */
export const resetDraw = onCall({ region: REGION }, async (request) => {
  const callerEmail = getCallerEmail(request.auth);
  const editionId = String(request.data?.editionId || 'current');

  await assertIsAdmin(editionId, callerEmail);

  const participantsSnap = await db.collection(`editions/${editionId}/participants`).get();

  // Remove private_draw/map
  await db.doc(`editions/${editionId}/private_draw/map`).delete();

  // Limpa mailboxes de cada participante
  const subcollections = [
    'assignment',
    'sent_to_santa',
    'inbox_from_santa',
    'sent_to_giftee',
    'inbox_from_giftee',
  ];

  for (const pDoc of participantsSnap.docs) {
    const email = pDoc.id.toLowerCase();
    for (const sub of subcollections) {
      const snap = await db.collection(`editions/${editionId}/mailboxes/${email}/${sub}`).get();
      if (!snap.empty) {
        const b = db.batch();
        snap.docs.forEach((d) => b.delete(d.ref));
        await b.commit();
      }
    }
    await pDoc.ref.set(
      {
        emailSentAt: admin.firestore.FieldValue.delete(),
        hasRevealed: false,
      },
      { merge: true }
    );
  }

  await db.doc(`editions/${editionId}`).set(
    {
      status: 'open',
      drawnAt: admin.firestore.FieldValue.delete(),
      totalEmailsQueued: 0,
    },
    { merge: true }
  );

  return { ok: true };
});

/**
 * Envia recado secreto preservando o anonimato correto em cada direção:
 * - direction === 'to_santa':
 *     Remetente NÃO é anônimo (mostra nome do remetente)
 *     Destinatário É anônimo (quem tirou o remetente)
 * - direction === 'to_giftee':
 *     Destinatário NÃO é anônimo (quem o remetente tirou)
 *     Remetente É anônimo ("Seu Amigo Secreto")
 */
export const sendSecretMessage = onCall({ region: REGION }, async (request) => {
  const callerEmail = getCallerEmail(request.auth);
  const editionId = String(request.data?.editionId || 'current');
  const direction = request.data?.direction as 'to_santa' | 'to_giftee';
  const text = String(request.data?.text || '').trim();

  if (!text || text.length > 1000) {
    throw new HttpsError('invalid-argument', 'A mensagem precisa ter entre 1 e 1000 caracteres.');
  }
  if (direction !== 'to_santa' && direction !== 'to_giftee') {
    throw new HttpsError('invalid-argument', 'Direção da mensagem inválida.');
  }

  const drawSnap = await db.doc(`editions/${editionId}/private_draw/map`).get();
  if (!drawSnap.exists) {
    throw new HttpsError('failed-precondition', 'O sorteio ainda não foi realizado.');
  }

  const assignments = (drawSnap.data()?.assignments || {}) as Record<string, string>;
  const now = Date.now();

  const callerSnap = await db.doc(`editions/${editionId}/participants/${callerEmail}`).get();
  if (!callerSnap.exists) {
    throw new HttpsError('permission-denied', 'Você não faz parte desta edição do sorteio.');
  }
  const callerData = callerSnap.data() as ParticipantDoc;

  if (direction === 'to_santa') {
    // Encontra quem tirou o callerEmail
    const santaEmail = Object.entries(assignments).find(([, recv]) => recv === callerEmail)?.[0];
    if (!santaEmail) {
      throw new HttpsError('not-found', 'Não foi possível localizar quem tirou você.');
    }

    const batch = db.batch();
    const msgId = db.collection('_').doc().id;

    // Cópia do remetente: ZERO informação sobre quem é o santaEmail
    batch.set(db.doc(`editions/${editionId}/mailboxes/${callerEmail}/sent_to_santa/${msgId}`), {
      text,
      createdAt: now,
      fromName: callerData.name,
      toLabel: 'Quem me tirou',
    });

    // Caixa de entrada de quem tirou: mostra claramente quem mandou (não é anônimo)
    batch.set(db.doc(`editions/${editionId}/mailboxes/${santaEmail}/inbox_from_giftee/${msgId}`), {
      text,
      createdAt: now,
      fromName: callerData.name,
      fromEmail: callerEmail,
    });

    await batch.commit();
    return { ok: true };
  } else {
    // direction === 'to_giftee'
    const gifteeEmail = assignments[callerEmail];
    if (!gifteeEmail) {
      throw new HttpsError('not-found', 'Não foi possível localizar quem você tirou.');
    }

    const gifteeSnap = await db.doc(`editions/${editionId}/participants/${gifteeEmail}`).get();
    const gifteeData = gifteeSnap.data() as ParticipantDoc | undefined;

    const batch = db.batch();
    const msgId = db.collection('_').doc().id;

    // Cópia do remetente: mostra para quem ele mandou
    batch.set(db.doc(`editions/${editionId}/mailboxes/${callerEmail}/sent_to_giftee/${msgId}`), {
      text,
      createdAt: now,
      toName: gifteeData?.name || gifteeEmail,
    });

    // Caixa de entrada do destinatário: remetente 100% anônimo!
    batch.set(db.doc(`editions/${editionId}/mailboxes/${gifteeEmail}/inbox_from_santa/${msgId}`), {
      text,
      createdAt: now,
      fromName: 'Seu Amigo Secreto',
    });

    await batch.commit();
    return { ok: true };
  }
});
