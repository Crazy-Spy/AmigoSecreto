import type { DrawExclusion } from '../types';

export interface DrawResult {
  assignments: Record<string, string>; // giverEmail -> receiverEmail
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Gera um sorteio válido de Amigo Secreto respeitando:
 * 1. Ninguém tira a si mesmo (a != b)
 * 2. Sem ciclos de tamanho 2 (se A tira B, B NÃO pode tirar A)
 * 3. Restrições opcionais (ex: casais que não podem se tirar)
 */
export function generateSecretSantaDraw(
  participantEmails: string[],
  exclusions: DrawExclusion[] = []
): DrawResult {
  const emails = Array.from(
    new Set(participantEmails.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );

  if (emails.length < 3) {
    throw new Error(
      'São necessários pelo menos 3 participantes para evitar que dois participantes se tirem mutuamente (A <-> B).'
    );
  }

  const forbidden = new Map<string, Set<string>>();
  for (const email of emails) {
    forbidden.set(email, new Set([email])); // never draw self
  }

  for (const ex of exclusions) {
    const a = ex.emailA.trim().toLowerCase();
    const b = ex.emailB.trim().toLowerCase();
    if (forbidden.has(a) && forbidden.has(b)) {
      forbidden.get(a)!.add(b);
      if (ex.bidirectional) {
        forbidden.get(b)!.add(a);
      }
    }
  }

  const assigned = new Map<string, string>();
  const usedReceivers = new Set<string>();

  // Backtracking com ordenação MRV (quem tem menos opções primeiro) e embaralhamento aleatório
  const getCandidates = (giver: string): string[] => {
    const blocked = forbidden.get(giver)!;
    const candidates: string[] = [];
    for (const candidate of emails) {
      if (usedReceivers.has(candidate)) continue;
      if (blocked.has(candidate)) continue;
      // Regra anti-ciclo de 2: se candidate já tirou giver, giver não pode tirar candidate
      if (assigned.get(candidate) === giver) continue;
      candidates.push(candidate);
    }
    return shuffle(candidates);
  };

  let steps = 0;
  const MAX_STEPS = 50000;

  const backtrack = (): boolean => {
    if (assigned.size === emails.length) {
      return true;
    }
    if (++steps > MAX_STEPS) {
      return false;
    }

    // Escolhe o próximo participante ainda sem par com o menor número de candidatos válidos (MRV)
    let bestGiver: string | null = null;
    let bestCandidates: string[] = [];

    for (const giver of emails) {
      if (assigned.has(giver)) continue;
      const candidates = getCandidates(giver);
      if (candidates.length === 0) return false; // poda imediata
      if (bestGiver === null || candidates.length < bestCandidates.length) {
        bestGiver = giver;
        bestCandidates = candidates;
        if (bestCandidates.length === 1) break;
      }
    }

    if (!bestGiver) return false;

    for (const receiver of bestCandidates) {
      assigned.set(bestGiver, receiver);
      usedReceivers.add(receiver);

      if (backtrack()) {
        return true;
      }

      assigned.delete(bestGiver);
      usedReceivers.delete(receiver);
    }

    return false;
  };

  const success = backtrack();
  if (!success) {
    throw new Error(
      'Não foi possível encontrar um sorteio válido com as restrições atuais. Tente remover alguma restrição.'
    );
  }

  const assignments: Record<string, string> = {};
  for (const [giver, receiver] of assigned.entries()) {
    assignments[giver] = receiver;
  }

  // Validação final de segurança
  validateSecretSantaDraw(emails, assignments, exclusions);

  return { assignments };
}

export function validateSecretSantaDraw(
  emails: string[],
  assignments: Record<string, string>,
  exclusions: DrawExclusion[] = []
): void {
  const receivers = new Set<string>();
  for (const giver of emails) {
    const receiver = assignments[giver];
    if (!receiver) {
      throw new Error(`Participante ${giver} ficou sem amigo secreto.`);
    }
    if (receiver === giver) {
      throw new Error(`Erro de validação: ${giver} tirou a si mesmo.`);
    }
    if (assignments[receiver] === giver) {
      throw new Error(`Erro de validação: ciclo de 2 detectado entre ${giver} e ${receiver}.`);
    }
    if (receivers.has(receiver)) {
      throw new Error(`Erro de validação: ${receiver} foi sorteado mais de uma vez.`);
    }
    receivers.add(receiver);
  }

  for (const ex of exclusions) {
    const a = ex.emailA.trim().toLowerCase();
    const b = ex.emailB.trim().toLowerCase();
    if (assignments[a] === b) {
      throw new Error(`Restrição violada: ${a} tirou ${b}.`);
    }
    if (ex.bidirectional && assignments[b] === a) {
      throw new Error(`Restrição violada: ${b} tirou ${a}.`);
    }
  }
}
