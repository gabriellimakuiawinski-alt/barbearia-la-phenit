# La Phenit Barbearia · Site vitrine

Site de uma página para a **Barbearia La Phenit** (Renovação & Beleza), Vila Gea, São Paulo.

- Serviços e valores com agendamento direto pelo WhatsApp (mensagem pronta por serviço)
- Comparador antes/depois arrastável, galeria com lightbox, dicas e mapa
- Animações: preloader com a logo, título letra a letra, poste de barbeiro girando, tesoura cortando, parallax, revelação ao rolar
- HTML, CSS e JS puros, sem dependências. Responsivo e com suporte a `prefers-reduced-motion`

## Publicar no GitHub Pages
Settings → Pages → Source: `Deploy from a branch` → Branch `main` / `(root)` → Save.

## Editar
- Número do WhatsApp: `script.js`, constante `WHATSAPP`
- Preços e textos: `index.html`
- Cores: variáveis no topo de `style.css`

## Propostas e agenda online
- `propostas.html`: as 2 opções com preço (Vitrine R$ 649,90 e Vitrine + Agenda + Dashboard R$ 849,90)
- `index.html`: vitrine (opção de R$ 649,90), sem agenda
- `completo.html`: a mesma vitrine com a agenda online embaixo (opção de R$ 849,90). O cliente precisa estar logado (WhatsApp + senha); na simulação ele já entra logado como cliente de exemplo. Só aparecem dias e horários livres
- `agendar.html`: redireciona pra `completo.html#agendar`
- `painel.html`: painel do barbeiro (senha da prévia: 1234) com agenda do dia e da semana, encaixe, remarcar, folgas, caixa, clientes e ajustes
- `agenda-dados.js`: regras da agenda. Na prévia os dados ficam no navegador (localStorage); na versão final a mesma camada passa a usar um banco online pra sincronizar cliente e barbeiro em aparelhos diferentes
