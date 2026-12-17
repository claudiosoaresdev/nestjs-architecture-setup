/**
 * UseCaseError — marcador do erro esperado que um use case devolve no `Left`.
 *
 * Interface pura: o mapeamento erro → status HTTP mora na borda
 * (`infrastructure/http`), nunca aqui.
 */
export interface UseCaseError {
  message: string;
}
