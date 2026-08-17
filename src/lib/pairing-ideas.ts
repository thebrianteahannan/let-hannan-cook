export function pairingHelps(togetherMissing: number, soloMissing: number[]): boolean {
  if (soloMissing.length < 2) return true;
  return soloMissing.every((n) => n > togetherMissing);
}
