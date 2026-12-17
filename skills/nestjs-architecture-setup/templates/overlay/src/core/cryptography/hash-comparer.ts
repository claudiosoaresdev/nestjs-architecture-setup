/** Port de comparação de hash de senha. */
export abstract class HashComparer {
  abstract compare(plain: string, hash: string): Promise<boolean>;
}
