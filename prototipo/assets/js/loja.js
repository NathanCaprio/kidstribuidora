/* Ki Distribuidora — protótipo do novo site (loja) */
(function () {
  'use strict';

  const P = window.CATALOGO;
  const byId = new Map(P.map(p => [p.id, p]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app');

  // ---------- utilidades ----------
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const unitPrice = (p, q) => p.tiers.reduce((u, t) => (q >= t.min ? t.price : u), p.price);
  const IMG_FALLBACK = "this.onerror=null;this.src='assets/img/mascote.png'";

  const IC = {
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.3"/><circle cx="17" cy="20.5" r="1.3"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v10h16V10M3 4h18l-1 6H4z"/><path d="M10 20v-5h4v5"/></svg>',
    pix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 9-9 9-9-9z"/><path d="m8 12 4-4 4 4-4 4z"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12 12 20l-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>'
  };

  // ---------- categorias ----------
  const CAT_ORDER = ['Embalagens', 'Utensílios', 'Congelados', 'Refrigerados', 'Condimentos', 'Conservas', 'Doces', 'Temperos', 'Limpeza', 'Higiene', 'Alimentos'];
  const CAT_IMG = { Embalagens: 536, 'Utensílios': 727, Congelados: 522, Refrigerados: 492, Condimentos: 147, Conservas: 347, Doces: 439, Limpeza: 967, Higiene: 751 };
  const CATS = CAT_ORDER.filter(c => P.some(p => p.cat === c)).map(name => {
    const items = P.filter(p => p.cat === name);
    const rep = byId.get(CAT_IMG[name]) || items.find(p => !p.off) || items[0];
    return { name, slug: encodeURIComponent(name), count: items.length, img: rep.img };
  });

  // ---------- busca ----------
  const stem = w => (w.length > 4 ? w.replace(/(oes|aes|es|s)$/, '') : w);
  function search(q, { all = true, limit = 0, includeOff = true } = {}) {
    const toks = norm(q).split(/[^a-z0-9]+/).filter(t => t.length >= 2).map(stem);
    if (!toks.length) return [];
    const res = [];
    for (const p of P) {
      if (!includeOff && p.off) continue;
      const n = norm(p.name), c = norm(p.cat);
      let score = 0, hits = 0;
      for (const t of toks) {
        const inName = n.includes(t), inCat = c.includes(t);
        if (inName) { score += 3; if (new RegExp('(^|\\s)' + t).test(n)) score += 1; }
        else if (inCat) score += 1;
        if (inName || inCat) hits++;
      }
      if (all ? hits === toks.length : hits > 0) res.push({ p, score: score - (p.off ? 2 : 0) + hits * 2 });
    }
    res.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));
    const out = res.map(r => r.p);
    return limit ? out.slice(0, limit) : out;
  }

  // ---------- carrinho ----------
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('ki-cart') || '{}'); } catch (e) { cart = {}; }
  let notes = {};
  try { notes = JSON.parse(localStorage.getItem('ki-notes') || '{}'); } catch (e) { notes = {}; }
  const saveNotes = () => localStorage.setItem('ki-notes', JSON.stringify(notes));
  const saveCart = () => { localStorage.setItem('ki-cart', JSON.stringify(cart)); refreshCart(); };
  const cartLines = () => Object.entries(cart).map(([id, q]) => ({ p: byId.get(+id), q })).filter(l => l.p && l.q > 0);
  function cartTotals() {
    let list = 0, total = 0, items = 0;
    for (const { p, q } of cartLines()) { list += p.price * q; total += unitPrice(p, q) * q; items += q; }
    return { list, total, saved: list - total, items, lines: cartLines().length };
  }
  function addToCart(id, q = 1, silent = false) {
    const p = byId.get(+id); if (!p || p.off) return;
    cart[id] = (cart[id] || 0) + q;
    saveCart();
    if (silent) return;
    const t = p.tiers[0], now = cart[id];
    let msg = `<span>Adicionado: <b>${esc(p.name)}</b></span>`;
    const p3 = '<span class="ptag">Proposta 3</span> ';
    if (t && now < t.min) msg = `<span>${p3}Adicionado! Leve mais ${t.min - now} e pague ${brl(t.price)} cada.</span>`;
    else if (t && now >= t.min) msg = `<span>${p3}Preço de atacado aplicado: ${brl(t.price)} cada.</span>`;
    toast(msg + ' <a href="#" data-open-cart>Ver carrinho</a>');
  }
  function setQty(id, q) { if (q <= 0) { delete cart[id]; delete notes[id]; saveNotes(); } else cart[id] = q; saveCart(); }

  function refreshCart() {
    const t = cartTotals();
    $('#cart-count').textContent = t.items;
    $('#cart-total-h').textContent = brl(t.total);
    renderDrawer();
  }

  function renderDrawer() {
    const lines = cartLines(), t = cartTotals();
    const body = $('#cart-body'), foot = $('#cart-foot');
    if (!lines.length) {
      body.innerHTML = `<div class="cart-empty"><img src="assets/img/mascote.png" alt=""><p><b>Seu carrinho está vazio</b></p><p>Use a busca ou peça ajuda ao assistente.</p></div>`;
      foot.innerHTML = `<a href="#/" class="btn btn-blue btn-block" data-close>Ver produtos</a>`;
      return;
    }
    body.innerHTML = lines.map(({ p, q }) => {
      const u = unitPrice(p, q), tr = p.tiers[0];
      const uTxt = u < p.price ? `<s>${brl(p.price)}</s><em>${brl(u)}</em> cada` : `${brl(u)} ${p.unit === 'kg' ? 'o kg' : 'cada'}`;
      const hint = tr && q < tr.min ? `<div class="c-hint">Leve mais ${tr.min - q} e pague ${brl(tr.price)} cada</div>` : '';
      return `<div class="c-line">
        <img src="${p.img}" alt="" onerror="${IMG_FALLBACK}">
        <div><div class="n">${esc(p.name)}</div><div class="u">${uTxt}</div></div>
        <div class="r"><b>${brl(u * q)}</b>
          <div class="stepper" data-cart-step="${p.id}"><button data-d="-1" aria-label="Menos">−</button><input value="${q}" inputmode="numeric" aria-label="Quantidade"><button data-d="1" aria-label="Mais">+</button></div>
        </div>${hint}
        <div class="c-note"><input data-note="${p.id}" value="${esc(notes[p.id] || '')}" placeholder="Alguma observação? Ex.: cor, tamanho, corte" aria-label="Observação para ${esc(p.name)}"></div></div>`;
    }).join('');
    const pickup = (localStorage.getItem('ki-ship') || 'entrega') === 'retirada';
    foot.innerHTML = `
      <div class="ship">
        <input type="radio" name="ship" id="sh1" value="entrega" ${pickup ? '' : 'checked'}><label for="sh1"><b>Entrega amanhã</b>Taxa a combinar</label>
        <input type="radio" name="ship" id="sh2" value="retirada" ${pickup ? 'checked' : ''}><label for="sh2"><b>Retirar na loja</b>Grátis, sem fila</label>
      </div>
      <div class="sum">
        <div><span>Produtos (${t.items} ${t.items === 1 ? 'item' : 'itens'})</span><span>${brl(t.list)}</span></div>
        ${t.saved > 0.001 ? `<div class="saved" data-prop="3"><span>Desconto de atacado</span><span>− ${brl(t.saved)}</span></div>` : ''}
        <div><span>Entrega</span><span>${pickup ? 'Grátis' : 'combinada no WhatsApp'}</span></div>
        <div class="tot"><span>Total estimado</span><span>${brl(t.total)}</span></div>
      </div>
      <button class="btn btn-wa btn-block" id="checkout">${IC.wa}Enviar pedido pelo WhatsApp</button>`;
  }

  // ---------- componentes ----------
  function card(p) {
    const t = p.tiers[0];
    return `<article class="card${p.off ? ' is-off' : ''}">
      <a class="img" href="#/p/${p.id}"><img loading="lazy" src="${p.img}" alt="${esc(p.name)}" onerror="${IMG_FALLBACK}"></a>
      <div class="badges">${t ? '<span class="badge badge-atac">Preço de atacado</span>' : ''}${p.off ? '<span class="badge badge-off">Indisponível</span>' : ''}${p.unit === 'kg' ? '<span class="badge badge-kg">Preço por kg</span>' : ''}</div>
      <div class="body">
        <a class="name" href="#/p/${p.id}">${esc(p.name)}</a>
        <div class="price">${brl(p.price)}${p.unit === 'kg' ? '<small> /kg</small>' : ''}</div>
        ${t ? `<div class="tier-line">A partir de ${t.min} un: ${brl(t.price)} cada</div>` : ''}
        ${p.note ? `<div class="note-line">${esc(p.note)}</div>` : ''}
        <div class="actions">${p.off
          ? `<a class="add notify" href="#/p/${p.id}">Avise-me quando chegar</a>`
          : `<div class="stepper" data-step><button data-d="-1" aria-label="Menos">−</button><input value="1" inputmode="numeric" aria-label="Quantidade"><button data-d="1" aria-label="Mais">+</button></div><button class="add" data-add="${p.id}">${IC.cart}Adicionar</button>`}
        </div>
      </div>
    </article>`;
  }
  const rail = list => `<div class="carousel">
      <button type="button" class="car-btn prev" aria-label="Anteriores" disabled>${IC.prev}</button>
      <div class="rail">${list.map(card).join('')}</div>
      <button type="button" class="car-btn next" aria-label="Próximos">${IC.next}</button>
      <div class="car-dots"></div>
    </div>`;

  // carrossel: setas, bolinhas, arrastar com o mouse e encaixe nos cards
  function initCarousels(root) {
    $$('.carousel', root).forEach(c => {
      if (c.dataset.ready) return;
      c.dataset.ready = '1';
      const r = $('.rail', c), prev = $('.prev', c), next = $('.next', c), dots = $('.car-dots', c);
      const gap = () => parseFloat(getComputedStyle(r).columnGap) || 0;
      const step = () => (r.firstElementChild ? r.firstElementChild.getBoundingClientRect().width + gap() : r.clientWidth);
      const perView = () => Math.max(1, Math.floor((r.clientWidth + gap() + 2) / step()));
      const maxScroll = () => r.scrollWidth - r.clientWidth;
      const pages = () => (maxScroll() <= 2 ? 1 : Math.ceil((r.children.length - perView()) / perView()) + 1);
      let nDots = -1;
      const update = () => {
        const n = pages();
        if (n !== nDots) {
          nDots = n;
          dots.innerHTML = n > 1 ? Array.from({ length: n }, (_, i) => `<button type="button" data-i="${i}" aria-label="Página ${i + 1}"></button>`).join('') : '';
        }
        prev.disabled = r.scrollLeft <= 10;
        next.disabled = r.scrollLeft >= maxScroll() - 10;
        const cur = next.disabled ? n - 1 : Math.min(n - 1, Math.round(r.scrollLeft / (perView() * step())));
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur));
      };
      const go = left => r.scrollTo({ left: Math.max(0, Math.min(left, maxScroll())), behavior: 'smooth' });
      prev.onclick = () => go(r.scrollLeft - perView() * step());
      next.onclick = () => go(r.scrollLeft + perView() * step());
      dots.onclick = e => { const d = e.target.closest('[data-i]'); if (d) go(+d.dataset.i * perView() * step()); };
      let raf = 0;
      r.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(() => { nDots = -1; update(); }).observe(r);

      // arrastar com o mouse (no toque, o navegador já rola sozinho)
      let down = false, moved = false, sx = 0, sl = 0;
      r.addEventListener('dragstart', e => e.preventDefault());
      r.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, input, .stepper')) return;
        down = true; moved = false; sx = e.clientX; sl = r.scrollLeft;
      });
      r.addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - sx;
        if (!moved && Math.abs(dx) > 6) { moved = true; r.classList.add('dragging'); r.setPointerCapture(e.pointerId); }
        if (moved) r.scrollLeft = sl - dx;
      });
      const end = () => {
        if (!down) return;
        down = false;
        if (moved) {
          const s = step(), dir = r.scrollLeft > sl ? 1 : -1;
          const target = (dir > 0 ? Math.ceil(r.scrollLeft / s - 0.15) : Math.floor(r.scrollLeft / s + 0.15)) * s;
          r.classList.remove('dragging');
          go(target);
          setTimeout(() => { moved = false; }, 0);
        }
      };
      r.addEventListener('pointerup', end);
      r.addEventListener('pointercancel', end);
      r.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      update();
    });
  }
  const grid = list => list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty"><img src="assets/img/mascote.png" alt=""><p><b>Nenhum produto encontrado.</b></p><p>Tente outra palavra ou pergunte ao assistente.</p></div>`;
  const avail = list => list.filter(p => !p.off);

  // ---------- páginas ----------
  function home() {
    const featured = [1144, 940, 551, 967, 560, 536, 492, 522, 147, 612, 990, 751].map(id => byId.get(id)).filter(p => p && !p.off);
    const tiered = avail(P.filter(p => p.tiers.length));
    const heroPicks = [347, 1057, 387].map(id => byId.get(id)).filter(Boolean);
    const row = (cat, sub) => {
      const c = CATS.find(x => x.name === cat);
      return `<section class="section"><div class="wrap" data-prop="3">
        <div class="sec-head"><div><h2>${cat}</h2><p>${sub}</p></div><a href="#/c/${c.slug}">Ver todos (${c.count}) →</a></div>
        ${rail(avail(P.filter(p => p.cat === cat)).slice(0, 10))}
      </div></section>`;
    };
    return `
      <section class="hero"><div class="hero-bg"></div><div class="wrap">
        <div>
          <span class="eyebrow"><i></i>Atacado em Porto Alegre · entrega no dia seguinte</span>
          <h1>Tudo para o seu negócio, <em>com preço de atacado</em></h1>
          <p>Embalagens, congelados, frios, limpeza e utensílios para restaurantes, lancherias, pizzarias e comércios. Sem pedido mínimo.</p>
          <div class="hero-cta">
            <a class="btn btn-primary" href="#/atacado">${IC.tag}Ver ofertas de atacado</a>
            <a class="btn btn-ghost" href="#" data-ask="Vou abrir uma lancheria, o que preciso?">Monte seu pedido com o assistente</a>
          </div>
        </div>
        <div class="hero-card" data-prop="3">
          <h3>Compre mais, pague menos</h3>
          <p>O desconto entra sozinho no carrinho.</p>
          ${heroPicks.map(p => `<a class="mini" href="#/p/${p.id}"><img src="${p.img}" alt="" onerror="${IMG_FALLBACK}"><div>${esc(p.name)}<b>${p.tiers[0].min}+ un: ${brl(p.tiers[0].price)}</b></div><s>${brl(p.price)}</s></a>`).join('')}
        </div>
      </div></section>

      <div class="wrap benefits"><ul>
        <li><span class="ic">${IC.truck}</span><div><b>Entrega rápida</b><span>No dia seguinte ao pedido</span></div></li>
        <li><span class="ic">${IC.box}</span><div><b>Sem pedido mínimo</b><span>Compre só o que precisa</span></div></li>
        <li><span class="ic">${IC.store}</span><div><b>Retire na loja</b><span>Peça online e pegue sem fila</span></div></li>
        <li><span class="ic">${IC.pix}</span><div><b>Pix, cartão e dinheiro</b><span>Pague como preferir</span></div></li>
      </ul></div>

      <section class="section"><div class="wrap" data-prop="3">
        <div class="sec-head"><div><h2>Compre por categoria</h2><p>${P.length} produtos em ${CATS.length} categorias</p></div></div>
        <div class="cats">
          ${CATS.map(c => `<a class="cat-tile" href="#/c/${c.slug}"><div class="ph"><img src="${c.img}" alt="" loading="lazy" onerror="${IMG_FALLBACK}"></div><b>${c.name}</b><span>${c.count} produtos</span></a>`).join('')}
          <a class="cat-tile" href="#/atacado" style="background:var(--green-50)"><div class="ph" style="background:#fff;color:var(--green)"><span style="width:44px;height:44px;display:block">${IC.tag}</span></div><b>Preço de atacado</b><span>${tiered.length} ofertas</span></a>
        </div>
      </div></section>

      <section class="section"><div class="wrap">
        <div class="sec-head"><div><h2>Mais pedidos</h2><p>Os favoritos de quem compra toda semana</p></div></div>
        ${rail(featured)}
      </div></section>

      <section class="section"><div class="wrap">
        <div class="promo-band" data-prop="3">
          <div><h2>Compre mais, <br>pague menos</h2><p>Atingiu a quantidade, o preço de atacado entra sozinho no carrinho.</p><a class="btn btn-ghost" style="margin-top:16px" href="#/atacado">Ver todas (${tiered.length})</a></div>
          ${rail(tiered.slice(0, 12))}
        </div>
      </div></section>

      ${row('Embalagens', 'Caixas de pizza, sacos kraft, potes e linha PET')}
      ${row('Congelados', 'Batatas, hambúrgueres, frango e açaí')}
      ${row('Refrigerados', 'Bacon, calabresa, queijos e massas frescas')}
      ${row('Limpeza', 'Água sanitária, desinfetantes e detergentes')}

      <section class="section"><div class="wrap">
        <div class="sec-head"><div><h2>Como comprar</h2><p>Você monta a lista no site e fecha pelo WhatsApp, como já faz hoje</p></div></div>
        <div class="steps">
          <div class="step"><i>1</i><b>Escolha os produtos</b><p>Busque pelo nome ou navegue pelas categorias. O assistente ajuda a montar a lista.</p></div>
          <div class="step"><i>2</i><b>Envie pelo WhatsApp</b><p>O carrinho vira uma mensagem pronta. A equipe confirma valor, entrega e pagamento na conversa.</p></div>
          <div class="step"><i>3</i><b>Receba amanhã</b><p>Entregamos no dia seguinte, ou você retira na loja sem fila.</p></div>
        </div>
      </div></section>

      <section class="section"><div class="wrap">
        <div class="about">
          <div class="about-img" role="img" aria-label="Fachada da Ki Distribuidora com a frota de entrega"></div>
          <div class="about-txt">
            <h2>Da Bento Gonçalves direto para o seu negócio</h2>
            <p>A Ki Distribuidora abastece restaurantes, lancherias, pizzarias e comércios de Porto Alegre com as marcas que você já conhece, entrega rápida e atendimento de quem entende do seu dia a dia.</p>
            <div class="facts">
              <div><b>${P.length}</b><span>produtos no catálogo</span></div>
              <div><b>Dia seguinte</b><span>prazo de entrega</span></div>
              <div><b>Seg a sáb</b><span>das 8h às 20h</span></div>
              <div><b>R$ 0</b><span>de pedido mínimo</span></div>
            </div>
            <a class="btn btn-blue" href="#" data-demo="Abre o Google Maps: Av. Bento Gonçalves, 6953 - Partenon.">Ver como chegar</a>
          </div>
        </div>
      </div></section>

      <section class="section"><div class="wrap">
        <div class="sec-head"><div><h2>Marcas que você encontra aqui</h2></div></div>
        <div class="brands">${['Atrius', 'Limpol', 'Veja', 'Assolan', 'Easy Chef', 'Bem Brasil', 'Aurora', 'Sadia', 'Dália', 'Bonatti', 'Vigor', 'Oderich', 'Predilecta', 'Stella', 'Arrifana', 'Italac', 'Glorinha', 'Fibraform'].map(b => `<span>${b}</span>`).join('')}</div>
      </div></section>`;
  }

  // filtros das listas (categoria, busca, atacado)
  let listState = { chip: 'Todos', sort: 'rel', showOff: false };
  function chipKey(name) {
    if (/^S-?\s?\d/i.test(name)) return 'Linha PET (S)';
    if (/^HF-?\d/i.test(name)) return 'Linha Hotform (HF)';
    const w = name.split(' ');
    const k = (w[1] && /^(de|da|do|para)$/i.test(w[1]) ? w.slice(0, 3) : w.slice(0, 1)).join(' ');
    return k.charAt(0).toUpperCase() + k.slice(1).toLowerCase();
  }
  function listPage({ crumbs, title, sub, items, chips = true }) {
    const keys = {};
    items.forEach(p => { const k = chipKey(p.name); keys[k] = (keys[k] || 0) + 1; });
    const chipList = chips ? Object.entries(keys).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k]) => k) : [];
    const draw = () => {
      let list = items.slice();
      if (listState.chip !== 'Todos') list = list.filter(p => chipKey(p.name) === listState.chip);
      const offCount = list.filter(p => p.off).length;
      if (!listState.showOff) list = list.filter(p => !p.off);
      if (listState.sort === 'asc') list.sort((a, b) => a.price - b.price);
      if (listState.sort === 'desc') list.sort((a, b) => b.price - a.price);
      if (listState.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
      if (listState.sort === 'rel') list.sort((a, b) => (a.off - b.off));
      $('#list').innerHTML = grid(list);
      $('#count').textContent = `${list.length} ${list.length === 1 ? 'produto' : 'produtos'}${!listState.showOff && offCount ? ` · ${offCount} indisponíveis ocultos` : ''}`;
    };
    const html = `
      <div class="wrap list-wrap" data-prop="3">
        <div class="page-head"><div class="crumbs">${crumbs}</div><h1>${title}</h1><p>${sub || ''}</p></div>
        <div class="toolbar">
          <div class="chips">${chipList.length ? ['Todos', ...chipList].map(k => `<button class="chip${k === listState.chip ? ' on' : ''}" data-chip="${esc(k)}">${esc(k)}</button>`).join('') : `<span id="count" style="color:var(--muted)"></span>`}</div>
          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
            ${chipList.length ? '<span id="count" style="color:var(--muted);font-size:14px"></span>' : ''}
            <label class="toggle"><input type="checkbox" id="show-off" ${listState.showOff ? 'checked' : ''}> Mostrar indisponíveis</label>
            <select id="sort" aria-label="Ordenar">
              <option value="rel">Mais relevantes</option><option value="asc">Menor preço</option><option value="desc">Maior preço</option><option value="az">Nome (A-Z)</option>
            </select>
          </div>
        </div>
        <div id="list"></div>
      </div>`;
    return { html, after: () => {
      $('#sort').value = listState.sort;
      draw();
      $$('[data-chip]').forEach(b => b.onclick = () => { listState.chip = b.dataset.chip; $$('[data-chip]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
      $('#sort').onchange = e => { listState.sort = e.target.value; draw(); };
      $('#show-off').onchange = e => { listState.showOff = e.target.checked; draw(); };
    } };
  }

  // mesmo produto em outras embalagens (unidade, fardo, caixa) e preço por unidade
  const packQty = n => {
    const m = n.match(/(?:fardo|caixa|cx\.?)\s*\(?\s*(?:com\s*)?(\d+)\s*unid/i) || n.match(/\((?:com\s*)?(\d+)\s*unid/i) || n.match(/(\d+)\s*unidades/i);
    if (m) return +m[1];
    return /\bunidade\)?$/i.test(n) ? 1 : null;
  };
  const packBase = n => norm(n).replace(/\(.*?\)/g, '').replace(/\b(fardo|caixa|unidade|un\.?)\b.*$/, '').replace(/\b\d+\s*unidades\b/, '').replace(/\s+/g, ' ').trim();
  function packOptions(p) {
    const b = packBase(p.name);
    const list = P.filter(x => x.cat === p.cat && packBase(x.name) === b);
    if (list.length < 2) return [];
    const withUnit = list.map(x => ({ p: x, q: packQty(x.name) })).map(o => ({ ...o, per: o.q ? o.p.price / o.q : null }));
    if (withUnit.filter(o => o.per).length < 2) return [];
    return withUnit.sort((a, b) => (a.q || 0) - (b.q || 0));
  }

  function product(p) {
    const t = p.tiers[0];
    const related = avail(P.filter(x => x.cat === p.cat && x.id !== p.id));
    const sameLine = related.filter(x => chipKey(x.name) === chipKey(p.name));
    const rel = [...sameLine, ...related.filter(x => !sameLine.includes(x))].slice(0, 10);
    const cat = CATS.find(c => c.name === p.cat);
    const html = `
      <div class="wrap">
        <div class="page-head" style="padding-bottom:14px"><div class="crumbs"><a href="#/">Início</a> › <a href="#/c/${cat.slug}">${p.cat}</a> › ${esc(p.name)}</div></div>
        <div class="pdp" data-prop="3">
          <div class="pdp-img">
            <div class="badges" style="position:absolute;top:14px;left:14px;display:flex;gap:6px">${t ? '<span class="badge badge-atac">Preço de atacado</span>' : ''}${p.off ? '<span class="badge badge-off">Indisponível</span>' : ''}</div>
            <img src="${p.img}" alt="${esc(p.name)}" onerror="${IMG_FALLBACK}">
          </div>
          <div>
            <a class="cat-link" href="#/c/${cat.slug}">${p.cat}</a>
            <h1>${esc(p.name)}</h1>
            <div class="price" id="pdp-price">${brl(p.price)}${p.unit === 'kg' ? '<small> /kg</small>' : ''}</div>
            ${p.note ? `<div class="note-line" style="font-size:14px">${esc(p.note)}</div>` : ''}
            ${t ? `
              <div class="tiers">
                <div class="t-head">${IC.tag}Preço por quantidade, aplicado automaticamente</div>
                <div class="t-row" data-tier="0"><span>1 a ${t.min - 1} unidades</span><b>${brl(p.price)} cada</b></div>
                <div class="t-row" data-tier="1"><span>${t.min} unidades ou mais<span class="save">economize ${Math.round((1 - t.price / p.price) * 100)}%</span></span><b>${brl(t.price)} cada</b></div>
              </div>
              <div class="nudge" id="nudge"></div>` : ''}
            ${p.off ? `
              <div class="off-box"><b>Produto indisponível no momento</b>Deixe seu WhatsApp e avisamos assim que chegar.
                <form id="notify"><input placeholder="(51) 9 9999-9999" inputmode="tel" aria-label="WhatsApp"><button class="btn btn-blue">Avise-me</button></form>
              </div>` : `
              <div class="buy">
                <div class="stepper" id="pdp-step"><button data-d="-1" aria-label="Menos">−</button><input value="1" inputmode="numeric" aria-label="Quantidade"><button data-d="1" aria-label="Mais">+</button></div>
                <button class="btn btn-primary" id="pdp-add">${IC.cart}Adicionar ao pedido</button>
              </div>
              <div class="line-total" id="line-total"></div>`}
            <div class="perks">
              <div>${IC.truck}<div><b>Entrega no dia seguinte</b><br><span>Pedido enviado e confirmado pelo WhatsApp</span></div></div>
              <div>${IC.store}<div><b>Retire na loja sem fila</b><br><span>Av. Bento Gonçalves, 6953 · Partenon</span></div></div>
              <div>${IC.pix}<div><b>Pix, cartão ou dinheiro</b><br><span>Combinado com a equipe no WhatsApp</span></div></div>
            </div>
            ${(() => {
              const opts = packOptions(p);
              if (!opts.length) return '';
              const best = Math.min(...opts.filter(o => o.per && !o.p.off).map(o => o.per));
              return `<div class="packs"><b>Também vendido como</b>${opts.map(o => `
                <a class="pack${o.p.id === p.id ? ' on' : ''}" href="#/p/${o.p.id}">
                  <span>${esc(o.p.name)}${o.p.off ? ' <small>(indisponível)</small>' : ''}</span>
                  <span class="pp"><b>${brl(o.p.price)}</b>${o.per && o.q > 1 ? `<small>${brl(o.per)} a unidade</small>` : ''}${o.per && Math.abs(o.per - best) < 0.0005 && !o.p.off && opts.some(x => x.per > best + 0.0005) ? '<em>melhor preço por unidade</em>' : ''}</span>
                </a>`).join('')}</div>`;
            })()}
            ${p.desc ? `<div class="desc"><b style="color:var(--ink)">Detalhes</b><br>${esc(p.desc)}</div>` : ''}
          </div>
        </div>
        ${rel.length ? `<section class="section" data-prop="3"><div class="sec-head"><div><h2>Veja também</h2></div><a href="#/c/${cat.slug}">Ver ${p.cat} →</a></div>${rail(rel)}</section>` : ''}
      </div>`;
    const after = () => {
      if (p.off) {
        $('#notify').onsubmit = e => { e.preventDefault(); toast('Pronto! Avisaremos no seu WhatsApp quando chegar.'); };
        return;
      }
      const inp = $('#pdp-step input');
      const upd = () => {
        const q = Math.max(1, parseInt(inp.value, 10) || 1);
        const u = unitPrice(p, q);
        $('#line-total').innerHTML = `Total: <b>${brl(u * q)}</b>${u < p.price ? ` · você economiza ${brl((p.price - u) * q)}` : ''}`;
        if (t) {
          $$('.t-row').forEach(r => r.classList.toggle('on', +r.dataset.tier === (q >= t.min ? 1 : 0)));
          const n = $('#nudge');
          n.classList.add('show');
          if (q < t.min) { n.classList.remove('ok'); n.innerHTML = `Adicione mais <b>${t.min - q}</b> e pague <b>${brl(t.price)}</b> cada (economia de ${brl((p.price - t.price) * t.min)}).`; }
          else { n.classList.add('ok'); n.innerHTML = `Preço de atacado ativado: <b>${brl(t.price)}</b> cada.`; }
          $('#pdp-price').innerHTML = q >= t.min ? `${brl(t.price)} <small style="text-decoration:line-through">${brl(p.price)}</small>` : brl(p.price);
        }
      };
      $('#pdp-step').addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (!d) return; inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) + +d.dataset.d); upd(); });
      inp.oninput = upd;
      $('#pdp-add').onclick = () => addToCart(p.id, Math.max(1, parseInt(inp.value, 10) || 1));
      upd();
    };
    return { html, after };
  }

  // ---------- roteador ----------
  function render() {
    closeAll();
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [route, ...rest] = h.split('/');
    const arg = rest.join('/');
    let view = { html: '' }, active = '';
    if (route === 'c' && CATS.some(c => c.name === arg)) {
      if (listState.cat !== arg) listState = { chip: 'Todos', sort: 'rel', showOff: false, cat: arg };
      const items = P.filter(p => p.cat === arg);
      view = listPage({ crumbs: `<a href="#/">Início</a> › ${arg}`, title: arg, sub: '', items });
      active = arg;
      document.title = `${arg} no atacado | Ki Distribuidora`;
    } else if (route === 'atacado') {
      if (listState.cat !== '#atacado') listState = { chip: 'Todos', sort: 'rel', showOff: false, cat: '#atacado' };
      view = listPage({ crumbs: '<a href="#/">Início</a> › Preço de atacado', title: 'Compre mais, pague menos', sub: 'Atingiu a quantidade, o preço de atacado entra sozinho no carrinho.', items: P.filter(p => p.tiers.length), chips: false });
      active = '#atacado';
      document.title = 'Preço de atacado | Ki Distribuidora';
    } else if (route === 'busca' && arg) {
      listState = { chip: 'Todos', sort: 'rel', showOff: false, cat: '#busca' };
      const items = search(arg);
      view = listPage({ crumbs: '<a href="#/">Início</a> › Busca', title: `Resultados para “${esc(arg)}”`, sub: '', items, chips: false });
      $('#q').value = arg;
      document.title = `Busca: ${arg} | Ki Distribuidora`;
    } else if (route === 'p' && byId.has(+arg)) {
      const p = byId.get(+arg);
      view = product(p);
      active = p.cat;
      document.title = `${p.name} | Ki Distribuidora`;
    } else {
      view = { html: home() };
      document.title = 'Ki Distribuidora — Atacado de embalagens, alimentos e limpeza em Porto Alegre';
    }
    app.innerHTML = view.html;
    view.after && view.after();
    initCarousels(app);
    $$('#catnav a').forEach(a => a.classList.toggle('active', a.dataset.cat === active));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  // ---------- busca com sugestões ----------
  function setupSearch() {
    const form = $('#search'), q = $('#q'), box = $('#suggest');
    let sel = -1;
    const close = () => { box.classList.remove('open'); sel = -1; };
    q.addEventListener('input', () => {
      const v = q.value.trim();
      if (v.length < 2) return close();
      const res = search(v, { limit: 6 });
      box.innerHTML = '<span class="ptag">Busca com sugestões: proposta 3</span>' + (res.length ? res.map(p => `<a href="#/p/${p.id}"><img src="${p.img}" alt="" onerror="${IMG_FALLBACK}"><span class="s-name">${esc(p.name)}${p.off ? ' <small style="color:var(--muted)">(indisponível)</small>' : ''}</span><span class="s-price">${brl(p.price)}</span></a>`).join('') : `<a class="s-all" href="#" data-ask="${esc(v)}">Não achou? Pergunte ao assistente</a>`)
        + (res.length ? `<a class="s-all" href="#/busca/${encodeURIComponent(v)}">Ver todos os resultados para “${esc(v)}”</a>` : '');
      box.classList.add('open');
    });
    q.addEventListener('keydown', e => {
      const items = $$('a', box);
      if (!box.classList.contains('open') || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((a, i) => a.classList.toggle('active', i === sel));
      } else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); items[sel].click(); }
      else if (e.key === 'Escape') close();
    });
    q.addEventListener('blur', () => setTimeout(close, 180));
    box.addEventListener('click', () => { close(); q.blur(); });
    form.addEventListener('submit', e => { e.preventDefault(); const v = q.value.trim(); if (v) { close(); location.hash = '#/busca/' + encodeURIComponent(v); } });
  }

  // ---------- gaveta, modal e toast ----------
  const openCart = () => { $('#drawer').classList.add('open'); $('#overlay').classList.add('open'); };
  const closeAll = () => { $('#drawer').classList.remove('open'); $('#overlay').classList.remove('open'); $('#modal').classList.remove('open'); };
  let toastT;
  function toast(html) {
    const t = $('#toast'); t.innerHTML = html; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600);
  }

  // ---------- horário de funcionamento (o Drope expõe estes horários em /wp-json/mydelivery-app/v1/horarios) ----------
  const HOURS = { 0: null, 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [8, 20] };
  const DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function storeStatus(now = new Date()) {
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60, today = HOURS[d];
    if (today && h >= today[0] && h < today[1]) return { open: true, text: `Aberto agora · até ${today[1]}h` };
    if (today && h < today[0]) return { open: false, text: `Fechado agora · abre hoje às ${today[0]}h`, next: `hoje às ${today[0]}h` };
    for (let i = 1; i <= 7; i++) {
      const nd = (d + i) % 7, hrs = HOURS[nd];
      if (hrs) { const when = i === 1 ? `amanhã às ${hrs[0]}h` : `${DAYS[nd]} às ${hrs[0]}h`; return { open: false, text: `Fechado agora · abre ${when}`, next: when }; }
    }
    return { open: false, text: 'Fechado agora' };
  }

  // ---------- pedido enviado pelo WhatsApp: o site monta a mensagem, a equipe fecha a venda na conversa ----------
  const KI_WA = '5551999906953';
  function waMessage(f) {
    const t = cartTotals();
    const lines = [];
    cartLines().forEach(({ p, q }) => {
      const u = unitPrice(p, q);
      lines.push(`• ${q}${p.unit === 'kg' ? ' kg' : '×'} ${p.name} — ${brl(u)}${p.unit === 'kg' ? '/kg' : ' cada'} = ${brl(u * q)}`);
      if (notes[p.id]) lines.push(`   Obs.: ${notes[p.id]}`);
    });
    const addr = [f.street, f.comp].filter(Boolean).join(', ');
    const out = ['Olá! Quero fazer este pedido pelo site:', '', ...lines, '',
      `Total estimado: ${brl(t.total)}` + (t.saved > .001 ? ` (já com ${brl(t.saved)} de desconto de atacado)` : '')];
    out.push(f.pickup ? 'Vou retirar na loja.' : `Entrega: ${addr || 'endereço a informar'}${f.cep ? ` · CEP ${f.cep}` : ''}`);
    if (f.pay) out.push(`Pagamento: ${f.pay}${f.pay.startsWith('Dinheiro') && f.change ? ` · troco para ${f.change}` : ''}`);
    if (f.obs) out.push(`Observação: ${f.obs}`);
    if (f.name) out.push(`Nome: ${f.name}`);
    return out.join('\n');
  }
  function checkout(step = 1) {
    const box = $('#modal-box');
    const pickup = (localStorage.getItem('ki-ship') || 'entrega') === 'retirada';
    const st = storeStatus();
    const x = `<button class="x" data-close aria-label="Fechar">${IC.close}</button>`;
    if (step === 1) {
      box.innerHTML = `${x}<h3>Enviar pedido pelo WhatsApp</h3>
        <p class="sub">O site monta a mensagem com a sua lista. A equipe da Ki confirma valores, entrega e pagamento pela conversa.</p>
        ${st.open ? '' : `<div class="closed-note">A loja está fechada agora. Pode enviar: a equipe responde ${st.next ? 'a partir de ' + st.next : 'no próximo horário de atendimento'}.</div>`}
        <p class="remembered">✓ Preenchido com os dados do seu último pedido neste aparelho</p>
        <div class="field"><span>Nome ou empresa</span><input id="f-name" value="Lancheria do Centro" autocomplete="organization"></div>
        ${pickup ? '' : `
        <div class="field-row">
          <div class="field"><span>Rua e número</span><input id="f-street" value="Av. Ipiranga, 1000" autocomplete="street-address"></div>
          <div class="field"><span>CEP</span><input id="f-cep" inputmode="numeric" value="90650-001" autocomplete="postal-code"></div>
        </div>
        <div class="field"><span>Complemento (opcional)</span><input id="f-comp" placeholder="Loja 2, fundos..."></div>`}
        <div class="field"><span>Como prefere pagar?</span></div>
        <div class="pay-opts">
          <input type="radio" name="pay" id="pg1" value="Pix" checked><label for="pg1">Pix</label>
          <input type="radio" name="pay" id="pg2" value="Cartão na entrega"><label for="pg2">Cartão</label>
          <input type="radio" name="pay" id="pg3" value="Dinheiro na entrega"><label for="pg3">Dinheiro</label>
        </div>
        <div class="field" id="change-wrap" hidden><span>Troco para quanto?</span><input id="f-change" placeholder="Ex.: R$ 200,00" inputmode="decimal"></div>
        <div class="field"><span>Observação para a equipe (opcional)</span><input id="f-obs" placeholder="Ex.: entregar depois das 14h"></div>
        <div class="field"><span>Mensagem que vai para o WhatsApp da Ki <span class="ptag">Prévia: proposta 3</span></span></div>
        <div class="wa-preview" id="wa-preview"></div>
        <button class="btn btn-wa btn-block" id="send-wa">${IC.wa}Abrir WhatsApp e enviar</button>
        <p class="fine-print">O pedido só é fechado depois da confirmação da Ki no WhatsApp.</p>`;
      const val = id => (($('#' + id) || {}).value || '').trim();
      const read = () => ({ pickup, name: val('f-name'), street: val('f-street'), cep: val('f-cep'), comp: val('f-comp'), obs: val('f-obs'), change: val('f-change'),
        pay: (box.querySelector('[name=pay]:checked') || {}).value || '' });
      const draw = () => {
        const f = read();
        $('#change-wrap').hidden = !f.pay.startsWith('Dinheiro');
        $('#wa-preview').textContent = waMessage(f);
      };
      box.oninput = draw;
      box.onchange = draw;
      draw();
      $('#send-wa').onclick = () => {
        // No site publicado: window.open('https://wa.me/' + KI_WA + '?text=' + encodeURIComponent(waMessage(read())), '_blank')
        checkout(2);
      };
    } else {
      box.oninput = box.onchange = null;
      box.innerHTML = `${x}<div class="center"><div class="ok-ic wa-ok">${IC.wa}</div><h3>Pedido enviado para o WhatsApp</h3>
        <p class="sub">No site publicado, o WhatsApp abre com a mensagem pronta para o número da Ki, (51) 99990-6953. ${st.open ? 'A equipe responde' : 'A equipe responde ' + (st.next ? 'a partir de ' + st.next : 'no próximo horário') + ','} confirmando o valor final, a entrega e o pagamento.</p>
        <a class="btn btn-blue btn-block" href="whatsapp.html" data-prop="3" style="margin-bottom:8px">Ver como a IA responde no WhatsApp</a>
        <button class="btn btn-outline btn-block" id="done">Voltar para a loja</button></div>`;
      $('#done').onclick = () => { cart = {}; notes = {}; saveNotes(); saveCart(); closeAll(); location.hash = '#/'; };
    }
    $('#drawer').classList.remove('open');
    $('#overlay').classList.add('open');
    $('#modal').classList.add('open');
  }

  // ---------- eventos globais ----------
  function bind() {
    $('#catnav').innerHTML = `<li><a href="#/" class="all" data-cat="">Início</a></li>` + CATS.map(c => `<li><a href="#/c/${c.slug}" data-cat="${c.name}">${c.name}</a></li>`).join('') + `<li><a href="#/atacado" data-cat="#atacado" style="color:var(--green)">Preço de atacado</a></li>`;

    document.addEventListener('click', e => {
      const el = e.target;
      const step = el.closest('[data-step] [data-d]');
      if (step) { const inp = step.parentElement.querySelector('input'); inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) + +step.dataset.d); return; }
      const cstep = el.closest('[data-cart-step] [data-d]');
      if (cstep) { const id = +cstep.closest('[data-cart-step]').dataset.cartStep; setQty(id, (cart[id] || 0) + +cstep.dataset.d); return; }
      const add = el.closest('[data-add]');
      if (add) { const st = add.parentElement.querySelector('[data-step] input'); addToCart(+add.dataset.add, Math.max(1, parseInt(st && st.value, 10) || 1)); if (st) st.value = 1; return; }
      if (el.closest('[data-open-cart]')) { e.preventDefault(); openCart(); return; }
      if (el.closest('[data-close]') || el === $('#overlay') || el === $('#modal')) { closeAll(); return; }
      if (el.closest('#checkout')) { checkout(1); return; }
      const demo = el.closest('[data-demo]');
      if (demo) { e.preventDefault(); toast(`<span>${esc(demo.dataset.demo)}</span>`); return; }
    });
    document.addEventListener('input', e => {
      const n = e.target.closest('[data-note]');
      if (n) { const v = n.value.trim(); if (v) notes[n.dataset.note] = v; else delete notes[n.dataset.note]; saveNotes(); }
    });
    const paintStatus = () => { const st = storeStatus(), el = $('#open-status'); el.textContent = st.text; el.classList.toggle('is-open', st.open); };
    paintStatus(); setInterval(paintStatus, 60000);
    document.addEventListener('change', e => {
      if (e.target.name === 'ship') { localStorage.setItem('ki-ship', e.target.value); renderDrawer(); }
      const cs = e.target.closest('[data-cart-step]');
      if (cs) setQty(+cs.dataset.cartStep, Math.max(0, parseInt(e.target.value, 10) || 0));
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
    $('#open-cart').onclick = openCart;
    $('#tag-toggle').onclick = () => { document.body.classList.toggle('show-tags'); localStorage.setItem('ki-tags', document.body.classList.contains('show-tags') ? '1' : '0'); };
    if (localStorage.getItem('ki-tags') === '0' || /[?&]tags=0/.test(location.search)) document.body.classList.remove('show-tags');
    window.addEventListener('hashchange', render);
  }

  // API usada pelo assistente
  window.KI = { P, byId, brl, esc, norm, unitPrice, search, addToCart, openCart, toast, cartTotals, IMG_FALLBACK };

  bind();
  setupSearch();
  refreshCart();
  render();
})();
