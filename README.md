# Forja · Planejador para Satisfactory

Baixe o repositório em **Code → Download ZIP**, extraia a pasta e abra **index.html**. O app funciona sem servidor, sem conta e sem bibliotecas externas. Mantenha os arquivos juntos.

## Planta por andares

Em **Fundação**, informe **X × Y** e toque em **Aplicar**. X é a altura da planta em fileiras e Y é a largura em colunas. A medida vale para os quatro andares. Cada lado aceita de 6 a 24 fundações.

Por exemplo, `10x14` cria 10 fileiras e 14 colunas. Por andar, são 140 fundações no total, 28 reservadas para o corredor e 112 utilizáveis antes de posicionar equipamentos. Planos novos iniciam em 8 × 14. Os planos antigos mantêm a orientação salva.

Use **Planta → Editar área** para alterar as medidas. A ampliação preserva as posições. Ao reduzir, o app pede confirmação para redistribuir máquinas que não cabem e bloqueia cortes em componentes, curvas ou máquinas conectadas que ficariam sem espaço.

Abra **Planta** para distribuir a produção. As fileiras 4 e 5 começam reservadas como corredor. Selecione uma máquina, escolha o andar, gire se necessário e toque no destino. **Reorganizar** restaura a distribuição automática. A área reservada é aproximada. Verifique folgas e conexões no jogo. O quarto andar começa vazio.

## Áreas por andar

Em **Planta → Áreas**, selecione **Corredor**, **Escada**, **Reserva** ou **Liberar**. Toque em uma casa para editar uma fundação, uma fileira ou uma coluna. Para um retângulo, toque nos dois cantos opostos. Ative **Aplicar nos quatro andares** para alinhar as escadas. **Desfazer** restaura a última edição enquanto o modo permanece aberto.

Uma marcação substitui a anterior na mesma casa. Por exemplo, para deslocar um corredor, libere as fileiras antigas e marque as novas. O contador mostra a área utilizável e as casas ainda livres em cada andar. A planta preserva as marcações ao salvar ou trocar de projeto pronto. Ao ampliar um piso personalizado, as casas novas começam livres.

A distribuição automática respeita as marcações. Se houver máquinas sem conexões na área escolhida, confirme a redistribuição. Máquinas conectadas, componentes, pontos de curva e posições atravessadas por elevadores impedem a marcação. Os segmentos de esteira podem passar sobre uma área. Verifique a altura no jogo. A escada é uma reserva de espaço e não simula o trajeto do jogador.

Execute `node areas.test.cjs` para testar as marcações.

## Planejador de produção

Use **Mover** para arrastar grupos de máquinas e **Concluir** para voltar à navegação. **Organizar** restaura as posições automáticas. Selecione um bloco para adicionar máquinas e dividir a carga. Em **Esteiras**, ajuste as linhas paralelas por conexão. O mínimo necessário é mantido automaticamente. As posições e os ajustes acompanham o plano salvo ou compartilhado. As conexões seguem a receita selecionada.

1. Escolha um dos cinco projetos ou adicione produtos com suas taxas por minuto.
2. Selecione a esteira mais rápida disponível. Marque receitas alternativas desbloqueadas e itens que já chegam de outra fábrica.
3. Toque em um bloco do fluxo para consultar insumos por máquina e destinos. Ajuste o zoom ou arraste a área do diagrama.
4. Use **Construção** para ver as máquinas e seus relógios e **Esteiras** para consultar as conexões. Cada destino tem sua própria rota. As linhas paralelas dividem a carga igualmente.
5. Em **Meus planos**, salve uma cópia nomeada no navegador. O link contém as configurações no fragmento da URL. Para compartilhar por endereço web, use uma cópia hospedada.

O planejador oferece 23 produtos e quatro receitas alternativas. Ele soma os insumos compartilhados, desconta as etapas externas e aumenta a quantidade de máquinas quando uma porta individual precisa de mais vazão que a esteira suporta. O cálculo parte da demanda e pressupõe recursos disponíveis. Não otimiza receitas automaticamente nem simula energia ou fluidos.

Execute `node planner.test.cjs` e `node test.cjs` para testar os dois modos. Consulte a [tabela de receitas](https://satisfactory.wiki.gg/wiki/Recipes).

# Siderúrgica por jazidas

Planejador independente de siderúrgicas para Satisfactory, em português. Abra aco.html no navegador. Funciona offline, sem conta, servidor ou dependências.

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

## Desenhar conexões na planta

Em **Planta → Conexões**, escolha uma ferramenta. O ponto laranja marca a entrada e o verde a saída. A indicação 1→3 representa uma entrada e três saídas.

1. No projeto **Chapas reforçadas**, coloque um elevador de lingotes de ferro no primeiro andar com destino ao segundo. Escolha uma posição livre nos dois pisos, por exemplo a coluna 6 da fileira 7.
2. Toque em uma fornalha, marque curvas opcionais nas casas livres e toque no elevador. Confira a taxa e pressione **Ligar esteira**.
3. No segundo andar, conecte a saída do elevador ao construtor de chapas. Para ramificar uma linha, coloque um divisor antes dos destinos. Use um juntador para somar até três esteiras do mesmo item.
4. Use uma entrada externa para representar a alimentação da fábrica e um armazém para o produto final. Para refazer uma linha, use **Desligar** abaixo da planta.

O desenho registra as vazões planejadas por trecho e alerta sobre saldos desiguais nos componentes. Não simula o balanceamento físico, o conteúdo das esteiras ou a divisão automática. Confira as colisões e a orientação real das portas no jogo. Se alterar o plano, revise as linhas marcadas com avisos.

Teste adicional com `node logistics.test.cjs`.
