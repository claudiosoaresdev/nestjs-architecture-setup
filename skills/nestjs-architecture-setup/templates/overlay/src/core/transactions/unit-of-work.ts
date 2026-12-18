/**
 * Port de transação: tudo o que os repositórios fazem dentro de `run` grava
 * junto ou nada grava. Qualquer exceção desfaz a unidade inteira e é
 * relançada; para desfazer com um resultado de negócio, o chamador lança e
 * captura fora. Sem tipos de ORM aqui: o adapter decide como propagar a
 * transação até os repositórios.
 */
export abstract class UnitOfWork {
  abstract run<T>(work: () => Promise<T>): Promise<T>;
}
