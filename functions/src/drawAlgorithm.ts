export interface DrawExclusion {
  emailA: string;
  emailB: string;
  bidirectional: boolean;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateSecretSantaDraw(
  participantEmails: string[],
  exclusions: DrawExclusion[] = []
): Record<string, string> {
  const emails = Array.from(
    new Set(participantEmails.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );

  if (emails.length < 3) {
    throw new Error(
      'São necessários pelo menos 3 participantes para garantir que ninguém se tire e evitar ciclos A <-> B.'
    );
  }

  const forbidden = new Map<string, Set<string>>();
  for (const email of emails) {
    forbidden.set(email, new Set([email]));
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

  const getCandidates = (giver: string): string[] => {
    const blocked = forbidden.get(giver)!;
    const candidates: string[] = [];
    for (const candidate of emails) {
      if (usedReceivers.has(candidate)) continue;
      if (blocked.has(candidate)) continue;
      if (assigned.get(candidate) === giver) continue; // proíbe ciclo de 2 (A <-> B)
      candidates.push(candidate);
    }
    return shuffle(candidates);
  };

  let steps = 0;
  const MAX_STEPS = 50000;

  const backtrack = (): boolean => {
    if (assigned.size === emails.length) return true;
    if (++steps > MAX_STEPS) return false;

    let bestGiver: string | null = null;
    let bestCandidates: string[] = [];

    for (const giver of emails) {
      if (assigned.has(giver)) continue;
      const candidates = getCandidates(giver);
      if (candidates.length === 0) return false;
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
      if (backtrack()) return true;
      assigned.delete(bestGiver);
      usedReceivers.delete(receiver);
    }

    return false;
  };

  if (!backtrack()) {
    throw new Error(
      'Não foi possível gerar um sorteio válido com as restrições configuradas. Remova alguma restrição e tente novamente.'
    );
  }

  const result: Record<string, string> = {};
  for (const [giver, receiver] of assigned.entries()) {
    result[giver] = receiver;
  }

  // Validação dupla
  const seenReceivers = new Set<string>();
  for (const giver of emails) {
    const receiver = result[giver];
    if (!receiver || receiver === giver || result[receiver] === giver || seenReceivers.has(receiver)) {
      throw new Error('Falha na validação de integridade do sorteio.');
    }
    seenReceivers.add(receiver);
  }

  return result;
}
