import { randomInt } from "node:crypto";

// Sin letras ni números que se confunden al dictarlos (0/o, 1/l/i).
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function randomCode(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

// Link del líder para simpatizantes: corto, pero imposible de adivinar a mano.
export const newReferralCode = () => randomCode(10);
// Invitación de líder: más largo, porque permite crear un líder.
export const newInvitationCode = () => randomCode(16);
