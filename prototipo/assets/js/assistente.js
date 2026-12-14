/* Ki Distribuidora — assistente virtual (simulação para o protótipo)
 * No site real, as respostas vêm de um modelo de IA que consulta o catálogo.
 * Aqui, regras simples sobre o catálogo real mostram como a conversa funciona. */
(function () {
  'use strict';
  const K = window.KI;
  const $ = s => document.querySelector(s);
  const log = $('#chat-log'), chat = $('#chat'), fab = $('#chat-fab'), bubble = $('#chat-bubble'), input = $('#chat-in'), sugs = $('#chat-sugs');
  let started = false, busy = false, awaitingCep = false;

  const WA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>';
  const HANDOFF = `<a href="#" class="handoff" data-demo="Abre o WhatsApp da Ki com o resumo da conversa, para um atendente continuar.">${WA}Falar com um atendente</a>`;

  const START_SUGS = ['Vou abrir uma lancheria, o que preciso?', 'Tem desconto comprando mais?', 'Qual o prazo de entrega?', 'Caixa de pizza 35cm', 'Formas de pagamento'];

  const KITS = [
    { re: /lanch|xis|hamburg|burger|lanche|cachorro|dog/, name: 'lancheria', ids: [596, 604, 492, 516, 522, 147, 52, 707, 560, 751] },
    { re: /pizz/, name: 'pizzaria', ids: [535, 536, 940, 471, 492, 129, 751, 576] },
    { re: /acai|sorvet/, name: 'açaiteria', ids: [612, 610, 727, 836, 639, 429, 1023, 181] },
    { re: /confeit|bolo|torta|doceria|brigadeir|padaria/, name: 'confeitaria', ids: [439, 437, 443, 415, 429, 1023, 285, 314] },
    { re: /restaurante|marmit|almoco|buffet|cozinha industrial/, name: 'restaurante', ids: [741, 347, 27, 427, 52, 990, 967, 751] }
  ];
  const STOP = new Set('quero queria preciso precisa tem teria tenho de do da dos das para pra pro um uma uns umas o a os as e ou com sem voce voces vcs quanto quantos custa custam preco precos valor qual quais me ver comprar compra vende vendem vcs ai algum alguma isso esse essa por favor pf obrigado oi ola bom boa dia tarde noite no na nos nas em sobre mais menos ainda'.split(' '));

  // ---------- interface ----------
  function open(withMsg) {
    chat.classList.add('open'); fab.style.display = 'none';
    const first = !started;
    if (first) { started = true; greet(); }
    if (withMsg) setTimeout(() => send(withMsg), first ? 1100 : 50);
    setTimeout(() => input.focus(), 250);
  }
  function close() { chat.classList.remove('open'); fab.style.display = ''; }
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function addMsg(html, who = 'bot') {
    const d = document.createElement('div');
    d.className = 'msg ' + who; d.innerHTML = html; log.appendChild(d); scroll(); return d;
  }
  function setSugs(list) { sugs.innerHTML = (list || []).map(s => `<button type="button">${K.esc(s)}</button>`).join(''); }
  function reply(html, { sugs: s, delay } = {}) {
    busy = true;
    const t = addMsg('<i></i><i></i><i></i>'); t.classList.add('typing');
    const wait = delay || Math.min(1400, 550 + html.replace(/<[^>]+>/g, '').length * 4);
    return new Promise(res => setTimeout(() => { t.remove(); const m = addMsg(html); setSugs(s); busy = false; res(m); }, wait));
  }
  function prodList(list, { tier = true } = {}) {
    return `<div class="chat-prods"><span class="ptag">Adicionar pelo chat: proposta 3</span>${list.map(p => {
      const t = p.tiers[0];
      return `<div class="chat-prod"><img src="${p.img}" alt="" onerror="${K.IMG_FALLBACK}">
        <div><div class="n">${K.esc(p.name)}</div><div class="p">${p.off ? '<span style="color:var(--muted)">Indisponível</span>' : K.brl(p.price) + (p.unit === 'kg' ? ' /kg' : '')}${tier && t && !p.off ? `<em>${t.min}+ un: ${K.brl(t.price)} cada</em>` : ''}</div></div>
        ${p.off ? `<a href="#/p/${p.id}" title="Avise-me" style="font-size:11px;font-weight:700;color:var(--blue)">Avise-me</a>` : `<button type="button" data-chat-add="${p.id}" aria-label="Adicionar ${K.esc(p.name)}">+</button>`}
      </div>`;
    }).join('')}</div>`;
  }

  // ---------- respostas ----------
  function greet() {
    reply(`<p>Oi! Eu sou o assistente da <b>Ki Distribuidora</b> 👋</p><p>Te ajudo a achar produtos, ver preços de atacado e tirar dúvidas sobre entrega e pagamento. O que você precisa hoje?</p>`, { sugs: START_SUGS, delay: 700 });
  }

  async function answer(raw) {
    const q = K.norm(raw).trim();

    // CEP depois de perguntar sobre entrega
    const cep = raw.match(/\b(\d{5})-?(\d{3})\b/);
    if (cep && (awaitingCep || /cep|entreg/.test(q))) {
      awaitingCep = false;
      return reply(`<p>Atendemos o CEP <b>${cep[1]}-${cep[2]}</b> ✅</p><p>Pedindo hoje, chega <b>amanhã</b>. Taxa de entrega: <b>R$ 8,00</b> <small style="color:var(--muted)">(valor de exemplo)</small>.</p>`, { sugs: ['Formas de pagamento', 'Tem desconto comprando mais?', 'Ver meu carrinho'] });
    }

    // pedido direto: "quero 6 milho predilecta"
    const order = q.match(/\b(quero|adiciona|adicione|coloca|coloque|manda|bota|separa|me ve|me da)\b.*?(\d+)\s*(x|un|unid\w*|fardos?|caixas?|cx|pacotes?|pcts?)?\s+(?:de\s+)?(.+)/);
    if (order) {
      const qty = parseInt(order[2], 10);
      let hits = K.search(clean(order[4]), { all: false }).filter(p => !p.off);
      // "2 fardos de saco kraft" deve escolher o fardo, não a unidade
      const pack = /^(fardo|caixa|cx)/.test(order[3] || '') ? /fardo|caixa/i : /^un/.test(order[3] || '') ? /unidade/i : null;
      if (pack && hits.some(p => pack.test(p.name))) hits = hits.filter(p => pack.test(p.name));
      if (hits[0] && qty > 0 && qty < 1000) {
        const p = hits[0]; K.addToCart(p.id, qty, true);
        const u = K.unitPrice(p, qty), t = p.tiers[0];
        let extra = '';
        if (t && qty >= t.min) extra = `<p>Com ${qty} unidades você paga o <b>preço de atacado: ${K.brl(u)}</b> cada 🎉 (economia de ${K.brl((p.price - u) * qty)}).</p>`;
        else if (t) extra = `<p>Dica: levando <b>${t.min}</b>, cada um sai por <b>${K.brl(t.price)}</b>.</p>`;
        return reply(`<p>Adicionei <b>${qty}× ${K.esc(p.name)}</b> ao seu pedido. Subtotal: <b>${K.brl(u * qty)}</b>.</p>${extra}`, { sugs: ['Ver meu carrinho', 'Qual o prazo de entrega?', 'Formas de pagamento'] });
      }
    }

    if (/^(oi|ola|opa|e ai|bom dia|boa tarde|boa noite|hey|eae)\b[\s!?.]*$/.test(q))
      return reply('<p>Oi! Tudo bem? Me conta o que você está procurando ou qual é o seu negócio, que eu monto uma sugestão.</p>', { sugs: START_SUGS });

    if (/obrigad|valeu|brigad|show|perfeito|otimo/.test(q))
      return reply('<p>Por nada! Se precisar de mais alguma coisa, é só chamar. 😊</p>', { sugs: ['Ver meu carrinho', 'Tem desconto comprando mais?'] });

    if (/carrinho|meu pedido|finalizar|fechar (o )?pedido|total/.test(q)) {
      const t = K.cartTotals();
      if (!t.items) return reply('<p>Seu carrinho ainda está vazio. Quer uma sugestão para o seu tipo de negócio?</p>', { sugs: START_SUGS.slice(0, 2) });
      setTimeout(K.openCart, 900);
      return reply(`<p>Você tem <b>${t.items} itens</b> no carrinho, total de <b>${K.brl(t.total)}</b>${t.saved > .001 ? `, já com <b>${K.brl(t.saved)}</b> de desconto de atacado` : ''}. Abri o carrinho: é só tocar em <b>Próximo</b>, conferir seus dados e o pagamento e finalizar. O pedido vai para a equipe pelo WhatsApp.</p>`);
    }

    const kit = KITS.find(k => k.re.test(q));
    if (kit && /abr|monta|comec|tenho|sou|preciso|kit|lista|basico|o que|dono|trabalho/.test(q)) {
      const list = kit.ids.map(id => K.byId.get(id)).filter(p => p && !p.off).slice(0, 7);
      const m = await reply(`<p>Boa! Para uma <b>${kit.name}</b>, separei o básico do nosso catálogo:</p>${prodList(list)}<p style="margin-top:8px"><button type="button" class="handoff" style="background:var(--blue)" data-chat-addall="${list.map(p => p.id).join(',')}">+ Adicionar todos ao pedido</button></p>`, { sugs: ['Tem desconto comprando mais?', 'Qual o prazo de entrega?', 'Falar com um atendente'] });
      return m;
    }

    if (/desconto|atacado|quantidade|mais barato|promoc|oferta|baratinho|leva mais/.test(q)) {
      const list = K.P.filter(p => p.tiers.length && !p.off).slice(0, 6);
      return reply(`<p>Sim! Em vários produtos o preço cai quando você leva mais, e o desconto entra sozinho no carrinho. Alguns exemplos:</p>${prodList(list)}<p style="margin-top:8px"><a href="#/atacado" style="color:var(--blue);font-weight:700">Ver todas as ofertas de atacado →</a></p>`, { sugs: ['Quero 6 milho predilecta', 'Qual o prazo de entrega?'] });
    }

    if (/entreg|prazo|frete|chega|demora|taxa|bairro|cep/.test(q)) {
      awaitingCep = true;
      return reply('<p>Entregamos no <b>dia seguinte ao pedido</b> 🚚, de segunda a sábado.</p><p>Se preferir, retire na loja sem fila: Av. Bento Gonçalves, 6953 – Partenon.</p><p>Me passa seu <b>CEP</b> que eu confirmo a entrega e a taxa?</p>', { sugs: ['90650-001', 'Formas de pagamento'] });
    }

    if (/pag|pix|cartao|credito|debito|dinheiro|boleto|parcel/.test(q))
      return reply('<p>Aceitamos <b>Pix, cartão e dinheiro</b>.</p><p>Você monta o pedido aqui no site e envia pelo WhatsApp. A equipe confirma o valor e combina o pagamento com você: Pix, ou cartão e dinheiro na entrega ou na retirada.</p>' + HANDOFF, { sugs: ['Qual o prazo de entrega?', 'Tem pedido mínimo?'] });

    if (/minimo|valor minimo|pedido pequeno/.test(q))
      return reply('<p><b>Não temos pedido mínimo!</b> Pode pedir só o que precisa, quando precisar.</p>', { sugs: ['Qual o prazo de entrega?', 'Tem desconto comprando mais?'] });

    if (/horario|abre|fecha|aberto|funciona|domingo|sabado|feriado/.test(q))
      return reply('<p>A loja funciona de <b>segunda a sábado, das 8h às 20h</b>. Domingo fechado.</p><p>Aqui no site você pode fazer o pedido a qualquer hora, e eu respondo 24h. 😉</p>', { sugs: ['Onde fica a loja?', 'Qual o prazo de entrega?'] });

    if (/endereco|onde fica|onde voces|localiza|retir|loja fisica|como chego|mapa/.test(q))
      return reply('<p>Estamos na <b>Av. Bento Gonçalves, 6953 – Partenon, Porto Alegre</b>.</p><p>Faça o pedido pelo site e escolha <b>Retirar na loja</b>: fica separado, sem fila.</p>', { sugs: ['Qual o horário?', 'Formas de pagamento'] });

    if (/troca|devolu|defeito|veio errado|estragad|reclama/.test(q))
      return reply('<p>Se algum produto chegar com problema, um atendente resolve para você rapidinho.</p><p>Atenção: as <b>caixas de pizza pardas</b> não têm troca.</p>' + HANDOFF);

    if (/atendente|humano|pessoa|alguem|vendedor|whats|telefone|ligar|contato/.test(q))
      return reply('<p>Claro! Vou passar a conversa para um atendente da Ki no WhatsApp, com tudo o que você já me disse.</p>' + HANDOFF + '<p style="margin-top:8px;font-size:12.5px;color:var(--muted)">Telefone: (51) 3307-3825 · seg a sáb, 8h às 20h</p>');

    if (kit) {
      const list = kit.ids.map(id => K.byId.get(id)).filter(p => p && !p.off).slice(0, 6);
      return reply(`<p>Para <b>${kit.name}</b>, estes são os mais procurados:</p>${prodList(list)}`, { sugs: ['Tem desconto comprando mais?', 'Qual o prazo de entrega?'] });
    }

    // busca no catálogo
    const term = clean(raw);
    if (term) {
      let hits = K.search(term, { all: true });
      if (!hits.length) hits = K.search(term, { all: false });
      const avail = hits.filter(p => !p.off), off = hits.filter(p => p.off);
      if (avail.length) {
        const list = avail.slice(0, 5);
        return reply(`<p>Encontrei ${avail.length > 5 ? `${avail.length} opções. As principais` : avail.length === 1 ? 'esta opção' : 'estas opções'}:</p>${prodList(list)}${avail.length > 5 ? `<p style="margin-top:8px"><a href="#/busca/${encodeURIComponent(term)}" style="color:var(--blue);font-weight:700">Ver todas as ${avail.length} →</a></p>` : ''}`, { sugs: ['Tem desconto comprando mais?', 'Qual o prazo de entrega?', 'Ver meu carrinho'] });
      }
      if (off.length)
        return reply(`<p>Esse está em falta no momento 😕</p>${prodList(off.slice(0, 2))}<p style="margin-top:8px">Toque em <b>Avise-me</b> que a gente te chama no WhatsApp quando chegar.</p>`);
    }
    return reply(`<p>Hmm, não encontrei isso no catálogo. Pode me dizer de outro jeito? Ex.: “bacon em cubos”, “copo 300ml”, “detergente 5L”.</p><p>Se preferir, chamo um atendente.</p>${HANDOFF}`, { sugs: START_SUGS.slice(0, 3) });
  }
  function clean(s) {
    return K.norm(s).replace(/[^a-z0-9,\s-]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).join(' ');
  }

  function send(text) {
    text = String(text).trim(); if (!text || busy) return;
    addMsg(K.esc(text), 'me'); setSugs([]); input.value = '';
    if (/^ver meu carrinho$/i.test(text)) return answer('carrinho');
    if (/^falar com um atendente$/i.test(text)) return answer('atendente');
    answer(text);
  }

  // ---------- eventos ----------
  $('#chat-open').onclick = () => open();
  bubble.onclick = () => open();
  $('#chat-close').onclick = close;
  $('#chat-form').onsubmit = e => { e.preventDefault(); send(input.value); };
  sugs.onclick = e => { const b = e.target.closest('button'); if (b) send(b.textContent); };
  log.addEventListener('click', e => {
    const a = e.target.closest('[data-chat-add]');
    if (a) { K.addToCart(+a.dataset.chatAdd, 1, true); a.textContent = '✓'; a.classList.add('done'); a.disabled = true; K.toast('Adicionado ao pedido. <a href="#" data-open-cart>Ver carrinho</a>'); return; }
    const all = e.target.closest('[data-chat-addall]');
    if (all) {
      const ids = all.dataset.chatAddall.split(',').map(Number);
      ids.forEach(id => K.addToCart(id, 1, true));
      all.closest('.msg').querySelectorAll('[data-chat-add]').forEach(b => { b.textContent = '✓'; b.classList.add('done'); b.disabled = true; });
      all.remove();
      const t = K.cartTotals();
      reply(`<p>Pronto! Adicionei ${ids.length} itens. Seu pedido está em <b>${K.brl(t.total)}</b>.</p><p>Quer ajustar as quantidades ou já finalizar?</p>`, { sugs: ['Ver meu carrinho', 'Tem desconto comprando mais?', 'Qual o prazo de entrega?'] });
    }
  });
  document.addEventListener('click', e => {
    const ask = e.target.closest('[data-ask]');
    if (ask) { e.preventDefault(); open(ask.dataset.ask); }
  });

  // balão de convite e abertura automática (?chat=1)
  setTimeout(() => { if (!chat.classList.contains('open')) bubble.classList.add('show'); }, 2500);
  setTimeout(() => bubble.classList.remove('show'), 14000);
  if (/[?&]chat=1/.test(location.search)) setTimeout(() => open(), 600);
})();
