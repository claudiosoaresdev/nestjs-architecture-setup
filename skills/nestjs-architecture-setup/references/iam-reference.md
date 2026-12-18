# Referência: padrões de identidade (fora do scaffold)

A skill entrega a base genérica (`UnitOfWork`, `prisma.client`, eventos depois do commit, envelope de erro, `TemplateRenderer`). Os padrões abaixo foram provados numa API real de identidade construída sobre essa base, mas são **domínio**: a skill não os gera. Use como ponteiros ao montar um contexto `iam` (usuários, sessões, links por e-mail). Só princípios; o código é do projeto.

## Token de uso único com consumo atômico

Guarde só o digest (SHA-256) do token, com propósito, prazo e `used_at`; o valor cru só existe no e-mail. Consumir é UM `UPDATE ... WHERE used_at IS NULL AND expires_at > now()` e conferir `count === 1`: sob concorrência o Postgres reavalia o `WHERE` na linha travada e só um request vence.
Contadores (tentativas de código) sobem no banco (`attempts = attempts + 1`), nunca gravando o valor lido em memória.

## Trava de linha + releitura (`lockById`) em fluxos que revogam sessões

Fluxo que define senha, abre sessão ou revoga sessões roda num `UnitOfWork` que começa com `SELECT ... FOR NO KEY UPDATE` na linha do usuário (o `NO KEY` não bloqueia inserts com FK, como sessões e tokens) e **relê** a conta depois da trava.
Assim um login, uma troca de senha ou uma reversão que correm juntos passam um de cada vez, e o segundo decide sobre o estado já gravado pelo primeiro (hash mudou, conta desativada, sessão revogada → recusa). Mais de uma conta: trave em ordem de id para não haver deadlock.

## Endereço lápide

Conta que precisa largar um e-mail sem ser apagada recebe um endereço `released-<uuid aleatório>@released.invalid`: o TLD `.invalid` é reservado (RFC 2606), nunca entrega e-mail e a validação de entrada o recusa.
O sufixo é aleatório, não o id da conta (id é público e um endereço previsível poderia ser pré-ocupado). Junto vão: desativar, remover a senha, revogar sessões e matar os links pendentes do endereço.

## Link "não fui eu" pareado

Todo e-mail que pede confirmação de posse (verificação, troca de e-mail) leva, além do botão principal, um link "não fui eu" com token próprio e prazo maior. O link de confirmação vem primeiro; rótulos distintos.
A ação do "não fui eu" é a mesma transação travada dos fluxos acima: qualquer recusa desfaz tudo e o link continua valendo. A página web pede um clique explícito antes de chamar a API (scanners de e-mail que executam JavaScript abririam o link).

## Aviso preso ao token

O token do aviso é preso à conta **e** ao endereço que recebeu o e-mail: se o endereço já saiu da conta, o link é recusado (`422`), e volta a valer se o endereço voltar. Emitir outro aviso não invalida os anteriores (cada um protege uma troca diferente).
O texto do e-mail diz o efeito real da ação (o que muda e o que fica); o spec do renderer prova a cópia com fixture tipada pelo contrato do contexto.

## Onde isso encosta na base

- Repositórios desses fluxos usam `prisma.client` (senão a trava e o consumo ficam fora da transação).
- E-mails saem por subscriber depois do commit (`dispatchEventsAfterCommit`), renderizados pelo `TemplateRenderer`; falha de envio só loga o id do agregado.
- Credencial errada, código expirado e token reusado respondem o mesmo `401 INVALID_CREDENTIALS` (sem oráculo); login de e-mail inexistente gasta um `HashComparer.dummyCompare` para o tempo não revelar a conta.
