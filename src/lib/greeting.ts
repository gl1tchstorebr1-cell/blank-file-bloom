// Time-based greeting (deterministic) + random welcome variation.

export function timeGreeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

const WELCOMES = [
  (n: string) => `Seja bem-vindo, ${n}! 👋`,
  (n: string) => `Olá, ${n}! Que bom te ver por aqui.`,
  (n: string) => `Que ótimo te ver de novo, ${n}!`,
  (n: string) => `Bora jogar, ${n}? 🎮`,
  (n: string) => `Pronto pra mais uma sessão, ${n}?`,
  (n: string) => `${n}, sua conta está em ordem ✨`,
  (n: string) => `E aí, ${n}! Tudo certo por aqui.`,
  (n: string) => `${n}, vamos lá! 🚀`,
  (n: string) => `Boas vibrações, ${n}!`,
  (n: string) => `${n}, sua loja Gl1tch te espera.`,
  (n: string) => `${n}, que tal explorar novas keys hoje?`,
  (n: string) => `Bem-vindo de volta, ${n}!`,
];

export function randomWelcome(name: string): string {
  const safe = name?.trim() || "Cliente";
  const first = safe.split(/\s+/)[0];
  return WELCOMES[Math.floor(Math.random() * WELCOMES.length)](first);
}

export function firstName(full: string): string {
  return (full?.trim() || "Cliente").split(/\s+/)[0];
}
