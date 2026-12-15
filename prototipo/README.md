# Protótipo do novo site da Ki Distribuidora

Prévia navegável para apresentar as propostas de melhoria ao cliente. HTML, CSS e JavaScript puros, sem build.

As três propostas mantêm o WordPress atual e o plugin Drope Delivery como sistema de pedidos. Não há migração para WooCommerce: os recursos da proposta 3 (página por produto, preço por quantidade, IA no WhatsApp) são desenvolvidos sobre o Drope.

## Como abrir

Dê dois cliques em `index.html`. Também funciona por qualquer servidor estático (por exemplo `npx serve prototipo`), o que permite abrir no celular pela rede local.

| Página | O que mostra |
| --- | --- |
| `index.html` | Apresentação: site atual e novo lado a lado no celular, e um card por proposta |
| `loja.html` | A loja nova: home, categorias (`#/c/Embalagens`), janelinha do produto ao clicar num card (como no Drope), página completa do produto (`#/p/347`, proposta 3), busca, carrinho e envio do pedido pelo WhatsApp |
| `loja.html?chat=1` | A loja já com o assistente aberto (proposta 2) |
| `whatsapp.html` | Conversa simulada da IA no WhatsApp montando um pedido (proposta 3) |

Na loja, o botão no canto inferior esquerdo liga e desliga as etiquetas que mostram de qual proposta é cada recurso. `?tags=0` abre com elas desligadas.

## Dados

- `assets/js/catalogo.js`: os 413 produtos copiados de kidistribuidora.com.br em 03/12/2026, com nomes revisados (erros de digitação corrigidos) e as regras "a partir de X unidades" convertidas em preço por quantidade.
- `assets/img/produtos/`: fotos dos produtos, com o nome igual ao ID do produto no site atual.
- `assets/img/fachada.jpg` e `mascote.png`: banner e ícone do site atual.

## O que é simulação

- O assistente (`assets/js/assistente.js`) responde com regras sobre o catálogo, não com IA de verdade. No site real ele usa um modelo de IA com as mesmas fontes de dados.
- O fechamento segue as etapas do Drope no site atual: Sacola, Dados, Pagamento (na entrega ou na retirada) e pedido concluído. No site publicado, o Drope registra o pedido no painel e abre o WhatsApp da Ki com ele. No protótipo, o número do pedido é de exemplo e nada é registrado nem enviado.
- Na conversa simulada do WhatsApp, a taxa de entrega (R$ 8,00), o número do pedido, a cliente "Carla" e o endereço são exemplos.
- Os botões de WhatsApp, Minha conta e as páginas institucionais mostram um aviso do que fariam no site publicado. Nenhum deles manda mensagem para o número real da Ki.
