/**
 * Optional — torna opcionais as chaves `K` de `T`, mantendo o resto
 * obrigatório. Uso típico no `create()` da entidade:
 *
 *   static create(props: Optional<UserProps, 'createdAt'>, id?: UniqueEntityID)
 */
export type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>;
