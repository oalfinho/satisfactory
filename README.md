# Forja

Planejador independente de siderúrgicas para Satisfactory, em português. Baixe o arquivo index.html e abra no navegador. Funciona offline, sem conta, servidor ou dependências.

## Primeiro projeto

Escolha **Duas linhas** para usar duas jazidas puras de ferro e duas normais de carvão com mineradoras Mk.2 e esteiras Mk.2. Cada linha recebe 120 de ferro e 120 de carvão por minuto. Três fundições por linha, a aproximadamente 88,889% cada, produzem juntas 120 lingotes por minuto. O total das duas linhas é 240.

Escolha lingotes, vigas ou canos e informe uma meta ou deixe o campo vazio para maximizar a produção. Use **Aço + energia** para reservar 120 de carvão por minuto e produzir 80 canos por minuto. Garanta a alimentação dos geradores no jogo antes de conectar a fábrica.

## Como funciona

- Cada mineradora entrega o menor valor entre sua extração a 100% e a capacidade da esteira de saída.
- O simulador desconta a reserva de carvão e divide a produção em linhas iguais. Cada linha cabe em uma esteira de cada insumo. O esquema mostra vazões em regime estável. O balanceamento entre jazidas e linhas é manual.
- A quantidade de máquinas é arredondada para cima por linha. O relógio exibido é aproximado. Pode haver mais máquinas do que em um projeto com linhas desiguais.
- O comando local aceita frases como “2 puras de ferro e 2 normais de carvão”. Altera somente as jazidas. Aceita de 1 a 8 por recurso e uma pureza por recurso. Não usa IA.
- Esta versão usa receitas padrão e um produto final por vez. Não simula consumo elétrico, tempo de enchimento ou comprimento das esteiras.

## Testes

Execute `node test.cjs` com Node.js 20 ou superior. Os testes usam o próprio código do HTML.

## Dados de referência

[Mineração](https://satisfactory.wiki.gg/wiki/Miner) · [Esteiras](https://satisfactory.wiki.gg/wiki/Conveyor_Belts) · [Lingotes](https://satisfactory.wiki.gg/wiki/Steel_Ingot) · [Vigas](https://satisfactory.wiki.gg/wiki/Steel_Beam) · [Canos](https://satisfactory.wiki.gg/wiki/Steel_Pipe)
