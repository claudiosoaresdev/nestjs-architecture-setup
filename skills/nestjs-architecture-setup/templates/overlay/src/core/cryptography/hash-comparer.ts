/** Port de comparação de hash de senha. */
export abstract class HashComparer {
  abstract compare(plain: string, hash: string): Promise<boolean>;

  /**
   * Gasta o mesmo custo de um `compare` real sem resultado útil. Usado quando
   * o e-mail não existe, para o tempo de resposta não revelar a conta.
   */
  abstract dummyCompare(plain: string): Promise<void>;
}
