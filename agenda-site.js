/* Agendamento dentro do site (opção Vitrine + Agenda + Dashboard).
   O cliente precisa estar logado. Na simulação ele já entra logado
   com um cliente de exemplo. */
(function () {
  var U = Agenda.util;
  var $ = function (id) { return document.getElementById(id); };
  var CONTAS = 'laphenit-contas', SESSAO = 'laphenit-sessao', SAIU = 'laphenit-saiu';
  var est = { servico: null, data: null, hora: null };
  var modoLogin = 'entrar';

  function lerJSON(k, padrao) { try { return JSON.parse(localStorage.getItem(k)) || padrao; } catch (e) { return padrao; } }
  function gravarJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- cliente de exemplo ---------- */
  function clienteExemplo() {
    var a = Agenda.ler().agendamentos.filter(function (x) { return x.nome === 'Rafael Souza'; })[0];
    return { nome: 'Rafael Souza', tel: a ? a.tel : '11980011070', senha: '1234' };
  }
  function garantirExemplo() {
    var contas = lerJSON(CONTAS, {}), ex = clienteExemplo();
    if (!contas[ex.tel]) { contas[ex.tel] = ex; gravarJSON(CONTAS, contas); }
    return ex;
  }

  /* ---------- sessão ---------- */
  function sessao() { return lerJSON(SESSAO, null); }
  function entrar(conta) {
    gravarJSON(SESSAO, { nome: conta.nome, tel: conta.tel });
    try { sessionStorage.removeItem(SAIU); } catch (e) {}
    mostrar();
  }
  function sair() {
    localStorage.removeItem(SESSAO);
    try { sessionStorage.setItem(SAIU, '1'); } catch (e) {}
    est = { servico: null, data: null, hora: null };
    mostrar();
  }

  // simulação: já entra logado, a não ser que tenha clicado em "Sair" nesta visita
  var ex = garantirExemplo();
  var saiu = false; try { saiu = sessionStorage.getItem(SAIU) === '1'; } catch (e) {}
  if (!sessao() && !saiu) gravarJSON(SESSAO, { nome: ex.nome, tel: ex.tel });

  function mostrar(aba) {
    var s = sessao();
    $('conta').hidden = !s;
    $('ag-login').hidden = !!s;
    if (!s) { ['ag-fluxo', 'ag-ok', 'ag-meus'].forEach(function (id) { $(id).hidden = true; }); return; }
    $('c-avatar').textContent = s.nome.trim().charAt(0).toUpperCase();
    $('c-nome').textContent = 'Olá, ' + s.nome.split(' ')[0];
    $('c-tel').textContent = U.telBonito(s.tel);
    trocarAba(aba || 'agendar');
  }

  function trocarAba(aba) {
    document.querySelectorAll('[data-ag]').forEach(function (b) { b.classList.toggle('ativo', b.dataset.ag === aba); });
    $('ag-fluxo').hidden = aba !== 'agendar';
    $('ag-ok').hidden = true;
    $('ag-meus').hidden = aba !== 'meus';
    if (aba === 'agendar') { desenharServicos(); desenharDias(); desenharHoras(); resumo(); }
    if (aba === 'meus') listarMeus();
  }
  document.querySelectorAll('[data-ag]').forEach(function (b) { b.addEventListener('click', function () { trocarAba(b.dataset.ag); }); });
  $('c-sair').addEventListener('click', sair);

  /* ---------- login / criar conta ---------- */
  function mascara(el) {
    el.addEventListener('input', function () {
      var t = U.soDigitos(el.value).slice(0, 11), r = t;
      if (t.length > 2) r = '(' + t.slice(0, 2) + ') ' + t.slice(2);
      if (t.length > 7) r = '(' + t.slice(0, 2) + ') ' + t.slice(2, 7) + '-' + t.slice(7);
      el.value = r;
    });
  }
  mascara($('lg-tel'));
  document.querySelectorAll('[data-lg]').forEach(function (b) {
    b.addEventListener('click', function () {
      modoLogin = b.dataset.lg;
      document.querySelectorAll('[data-lg]').forEach(function (x) { x.classList.toggle('ativo', x === b); });
      $('lg-nome-c').hidden = modoLogin !== 'criar';
      $('lg-ok').textContent = modoLogin === 'criar' ? 'Criar conta' : 'Entrar';
      $('lg-txt').textContent = modoLogin === 'criar' ? 'Primeira vez? Crie sua conta em segundos.' : 'Entre com seu WhatsApp e senha pra ver os horários livres.';
      $('lg-senha').autocomplete = modoLogin === 'criar' ? 'new-password' : 'current-password';
      $('lg-erro').textContent = '';
    });
  });
  $('lg-ok').addEventListener('click', function () {
    var tel = U.soDigitos($('lg-tel').value), senha = $('lg-senha').value, contas = lerJSON(CONTAS, {});
    if (tel.length < 10) { $('lg-erro').textContent = 'Digite seu WhatsApp com DDD.'; return; }
    if (senha.length < 4) { $('lg-erro').textContent = 'A senha precisa ter pelo menos 4 caracteres.'; return; }
    if (modoLogin === 'criar') {
      var nome = $('lg-nome').value.trim();
      if (nome.length < 2) { $('lg-erro').textContent = 'Digite seu nome.'; return; }
      if (contas[tel]) { $('lg-erro').textContent = 'Esse WhatsApp já tem conta. Use "Entrar".'; return; }
      contas[tel] = { nome: nome, tel: tel, senha: senha };
      gravarJSON(CONTAS, contas);
      entrar(contas[tel]);
    } else {
      var c = contas[tel];
      if (!c || c.senha !== senha) { $('lg-erro').textContent = 'WhatsApp ou senha incorretos.'; return; }
      entrar(c);
    }
    $('lg-senha').value = '';
  });
  $('lg-senha').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('lg-ok').click(); });
  $('lg-demo').addEventListener('click', function () { entrar(garantirExemplo()); });

  /* ---------- 1. serviço ---------- */
  function desenharServicos() {
    var d = Agenda.ler();
    $('servs').innerHTML = d.config.servicos.map(function (s) {
      return '<label class="serv' + (est.servico === s.id ? ' sel' : '') + '" data-id="' + s.id + '"><input type="radio" name="serv" value="' + s.id + '">' +
        '<b>' + s.nome + '</b><small>' + s.dur + ' min</small><span class="pr">' + U.reais(s.preco) + '</span></label>';
    }).join('');
    $('servs').querySelectorAll('.serv').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); escolherServico(el.dataset.id, true); });
    });
  }
  function escolherServico(id, rolar) {
    est.servico = id; est.hora = null;
    $('servs').querySelectorAll('.serv').forEach(function (x) { x.classList.toggle('sel', x.dataset.id === id); });
    liberar('b2');
    desenharDias();
    if (est.data) desenharHoras();
    resumo();
    if (rolar && !est.data) rolarPara('b2');
  }

  /* ---------- 2. dia (só dias com horário livre) ---------- */
  function desenharDias() {
    var dias = Agenda.diasDisponiveis().filter(function (x) {
      if (!x.aberto) return false;
      if (!est.servico) return true;
      return Agenda.horarios(x.data, est.servico).some(function (h) { return h.livre; });
    });
    if (est.data && !dias.some(function (x) { return x.data === est.data; })) { est.data = null; est.hora = null; }
    $('dias').innerHTML = dias.length ? dias.map(function (x) {
      return '<button type="button" class="dia' + (est.data === x.data ? ' sel' : '') + '" data-d="' + x.data + '">' +
        '<span>' + (x.data === U.hoje() ? 'Hoje' : x.semana) + '</span><b>' + x.num + '</b><small>' + x.mes + '</small></button>';
    }).join('') : '<p class="vazio">Nenhum dia livre nas próximas semanas. Chama a barbearia no WhatsApp.</p>';
    $('dias').querySelectorAll('.dia').forEach(function (el) {
      el.addEventListener('click', function () {
        est.data = el.dataset.d; est.hora = null;
        $('dias').querySelectorAll('.dia').forEach(function (x) { x.classList.toggle('sel', x === el); });
        liberar('b3');
        desenharHoras();
        resumo();
        rolarPara('b3');
      });
    });
  }

  /* ---------- 3. só os horários livres ---------- */
  function desenharHoras() {
    if (!est.servico || !est.data) { $('horas').innerHTML = '<p class="vazio">Escolha o ' + (est.servico ? 'dia' : 'serviço') + ' primeiro.</p>'; return; }
    var livres = Agenda.horarios(est.data, est.servico).filter(function (h) { return h.livre; });
    if (!livres.length) { $('horas').innerHTML = '<p class="vazio">Esse dia acabou de lotar. Escolha outro dia.</p>'; return; }
    $('horas').innerHTML = livres.map(function (h, i) {
      return '<button type="button" class="hora' + (est.hora === h.hora ? ' sel' : '') + '" style="animation-delay:' + (i * 0.02) + 's" data-h="' + h.hora + '">' + h.hora + '</button>';
    }).join('');
    $('horas').querySelectorAll('.hora').forEach(function (el) {
      el.addEventListener('click', function () {
        est.hora = el.dataset.h;
        $('horas').querySelectorAll('.hora').forEach(function (x) { x.classList.toggle('sel', x === el); });
        liberar('b4');
        resumo();
        rolarPara('b4');
      });
    });
  }

  function liberar(id) { $(id).classList.remove('travado'); }
  function travar(id) { $(id).classList.add('travado'); }
  function rolarPara(id) { var y = $(id).getBoundingClientRect().top + window.scrollY - 100; window.scrollTo({ top: y, behavior: 'smooth' }); }

  /* ---------- 4. confirmar ---------- */
  function resumo() {
    if (!est.data) travar('b3');
    if (!est.hora) travar('b4');
    var s = est.servico && Agenda.servico(est.servico);
    $('conf-resumo').innerHTML = s && est.data && est.hora ?
      '<div><small>Serviço</small><b>' + s.nome + '</b></div><div><small>Quando</small><b>' + U.DIAS_C[U.deIso(est.data).getDay()] + ' ' + U.deIso(est.data).getDate() + '/' + (U.deIso(est.data).getMonth() + 1) + ' · ' + est.hora + '</b></div><div><small>Valor</small><b>' + U.reais(s.preco) + '</b></div>' : '';
  }

  $('confirmar').addEventListener('click', function () {
    var s = sessao();
    if (!s) { mostrar(); return; }
    var r = Agenda.agendar({ servico: est.servico, data: est.data, hora: est.hora, nome: s.nome, tel: s.tel, obs: $('obs').value });
    if (!r.ok) { $('erro').textContent = r.erro; est.hora = null; desenharDias(); desenharHoras(); resumo(); rolarPara('b3'); return; }
    $('erro').textContent = ''; $('obs').value = '';
    confirmado(r.agendamento);
  });

  function confirmado(a) {
    var s = Agenda.servico(a.servico);
    $('ag-fluxo').hidden = true; $('ag-ok').hidden = false;
    $('ok-nome').textContent = a.nome.split(' ')[0];
    $('ticket').innerHTML =
      '<div><span>Serviço</span><strong>' + s.nome + '</strong></div>' +
      '<div><span>Dia</span><strong>' + U.rotulo(a.data) + '</strong></div>' +
      '<div><span>Horário</span><strong>' + a.hora + '</strong></div>' +
      '<div><span>Valor</span><strong>' + U.reais(a.preco) + '</strong></div>' +
      '<div><span>Endereço</span><strong>R. Arnaldo Magniccaro, 1196</strong></div>';
    $('ok-cal').onclick = function () { baixarIcs(a, s); };
    est = { servico: null, data: null, hora: null };
    rolarPara('ag-ok');
  }
  $('ok-novo').addEventListener('click', function () { trocarAba('agendar'); rolarPara('agendar'); });
  $('ok-meus').addEventListener('click', function () { trocarAba('meus'); });

  function baixarIcs(a, s) {
    var ini = a.data.replace(/-/g, '') + 'T' + a.hora.replace(':', '') + '00';
    var fim = a.data.replace(/-/g, '') + 'T' + U.hora(U.min(a.hora) + a.dur).replace(':', '') + '00';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//La Phenit//Agenda//PT', 'BEGIN:VEVENT',
      'UID:' + a.id + '@laphenit', 'DTSTART;TZID=America/Sao_Paulo:' + ini, 'DTEND;TZID=America/Sao_Paulo:' + fim,
      'SUMMARY:' + s.nome + ' · La Phenit', 'LOCATION:Rua Arnaldo Magniccaro\\, 1196 - Vila Gea\\, São Paulo',
      'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Seu horário na La Phenit', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    link.download = 'la-phenit-' + a.data + '.ics';
    document.body.appendChild(link); link.click(); link.remove();
  }

  /* ---------- meus horários ---------- */
  function listarMeus() {
    var s = sessao(); if (!s) return;
    var lista = Agenda.meus(s.tel), el = $('lista-meus');
    if (!lista.length) { el.innerHTML = '<p class="vazio">Você não tem horário marcado. <a href="#" id="ir-ag" style="color:var(--terra)">Agendar agora</a></p>'; $('ir-ag').onclick = function (e) { e.preventDefault(); trocarAba('agendar'); }; return; }
    el.innerHTML = lista.map(function (a, i) {
      var sv = Agenda.servico(a.servico), dt = U.deIso(a.data);
      var inicio = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), +a.hora.slice(0, 2), +a.hora.slice(3));
      var pode = inicio - new Date() > 2 * 3600 * 1000;
      return '<div class="meu" style="animation-delay:' + i * 0.06 + 's"><div class="quando"><small>' + U.DIAS_C[dt.getDay()] + '</small><b>' + dt.getDate() + '</b><small>' + U.MESES[dt.getMonth()] + '</small></div>' +
        '<div class="info"><b>' + (sv ? sv.nome : a.servico) + ' · ' + a.hora + '</b><small>' + U.reais(a.preco) + '</small></div>' +
        (pode ? '<button class="link-btn" data-id="' + a.id + '">Desmarcar</button>' : '<small style="color:#8a8a7c">Falta menos de 2h</small>') + '</div>';
    }).join('');
    el.querySelectorAll('[data-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Desmarcar esse horário?')) return;
        Agenda.cancelar(b.dataset.id, s.tel);
        listarMeus();
      });
    });
  }

  /* ---------- cards de serviço do site levam pra agenda já com o serviço ---------- */
  document.querySelectorAll('[data-servico]').forEach(function (c) {
    c.addEventListener('click', function (e) {
      e.preventDefault();
      if (sessao()) { trocarAba('agendar'); escolherServico(c.dataset.servico, false); }
      setTimeout(function () { rolarPara(sessao() ? 'b2' : 'agendar'); }, 30);
    });
  });

  // se o painel mexer na agenda (outra aba), atualiza os horários
  window.addEventListener('storage', function (e) {
    if (e.key === Agenda.CHAVE && !$('ag-fluxo').hidden) { desenharDias(); desenharHoras(); }
    if (e.key === SESSAO) mostrar();
  });

  mostrar();
})();
