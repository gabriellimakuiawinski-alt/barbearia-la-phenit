/* =========================================================
   Agenda La Phenit · dados compartilhados (cliente + painel)
   Na prévia tudo fica salvo neste navegador (localStorage).
   Na versão final, as mesmas funções falam com o banco
   online, e o painel do barbeiro recebe os agendamentos
   de qualquer celular.
   ========================================================= */
(function () {
  var CHAVE = 'laphenit-agenda-v1';
  var WHATS_BARBEARIA = '5511987245602';

  var PADRAO = {
    abre: '09:00',
    fecha: '19:00',
    dias: [2, 3, 4, 5, 6],            // 0 = domingo ... 6 = sábado
    passo: 30,                         // minutos entre horários
    antecedencia: 30,                  // minutos mínimos antes do horário
    diasVisiveis: 21,                  // até quantos dias à frente o cliente agenda
    pin: '1234',
    servicos: [
      { id: 'tradicional', nome: 'Corte Tradicional', preco: 45, dur: 30 },
      { id: 'degrade',     nome: 'Corte Degradê',     preco: 48, dur: 45 },
      { id: 'infantil',    nome: 'Corte Infantil',    preco: 48, dur: 30 },
      { id: 'barba',       nome: 'Barba Completa',    preco: 30, dur: 30 },
      { id: 'desenhada',   nome: 'Barba Desenhada',   preco: 35, dur: 30 },
      { id: 'combo',       nome: 'Corte + Barba',     preco: 70, dur: 60 }
    ]
  };

  /* ---------- utilidades de data ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function deIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function hoje() { return iso(new Date()); }
  function somaDias(s, n) { var d = deIso(s); d.setDate(d.getDate() + n); return iso(d); }
  function min(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }
  function hora(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var DIAS_C = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function rotulo(s) { var d = deIso(s); return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function reais(v) { return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function telBonito(t) { t = soDigitos(t); if (t.length === 11) return '(' + t.slice(0, 2) + ') ' + t.slice(2, 7) + '-' + t.slice(7); return t; }

  /* ---------- leitura e gravação ---------- */
  function ler() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) {}
    if (!d || !d.config) { d = semente(); gravar(d); }
    return d;
  }
  function gravar(d) {
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); return true; } catch (e) { return false; }
  }

  /* ---------- dados de exemplo pra prévia ---------- */
  function semente() {
    var d = { config: JSON.parse(JSON.stringify(PADRAO)), agendamentos: [], bloqueios: [] };
    var nomes = ['Rafael Souza', 'Lucas Andrade', 'Thiago Lima', 'Bruno Costa', 'Pedro Henrique', 'Matheus Alves',
      'João Vitor', 'Diego Martins', 'Felipe Rocha', 'Carlos Eduardo', 'André Santos', 'Gustavo Nunes',
      'Leonardo Dias', 'Vinícius Ramos', 'Rodrigo Pires', 'Miguel (filho do Rafael)', 'Enzo Gabriel', 'Marcos Paulo'];
    var tels = nomes.map(function (_, i) { return '1198' + pad((i * 37) % 100) + pad((i * 53 + 11) % 100) + pad((i * 71 + 7) % 100) + (i % 10); });
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var base = hoje();
    for (var off = -45; off <= 9; off++) {
      var dia = somaDias(base, off);
      if (d.config.dias.indexOf(deIso(dia).getDay()) < 0) continue;
      var ocupado = [];
      var qtd = off < 0 ? 5 + Math.floor(rnd() * 6) : (off === 0 ? 7 : Math.max(1, 6 - off + Math.floor(rnd() * 2)));
      for (var k = 0; k < qtd * 3 && ocupado.length < qtd; k++) {
        var s = d.config.servicos[Math.floor(rnd() * d.config.servicos.length)];
        var ini = min(d.config.abre) + Math.floor(rnd() * 20) * 30;
        if (ini + s.dur > min(d.config.fecha)) continue;
        var bate = ocupado.some(function (o) { return ini < o[1] && ini + s.dur > o[0]; });
        if (bate) continue;
        ocupado.push([ini, ini + s.dur]);
        var c = Math.floor(rnd() * nomes.length);
        if (s.id === 'infantil') c = 15 + Math.floor(rnd() * 2);
        var status = 'confirmado';
        var agoraM = new Date().getHours() * 60 + new Date().getMinutes();
        if (off < 0 || (off === 0 && ini + s.dur <= agoraM)) { var r = rnd(); status = r < 0.86 ? 'concluido' : (r < 0.94 ? 'faltou' : 'cancelado'); }
        d.agendamentos.push({
          id: uid() + k, servico: s.id, nome: nomes[c], tel: tels[c], data: dia, hora: hora(ini),
          dur: s.dur, preco: s.preco, status: status, origem: rnd() < 0.8 ? 'site' : 'painel',
          criado: new Date(deIso(dia).getTime() - 86400000 * (1 + Math.floor(rnd() * 4))).toISOString()
        });
      }
    }
    // cliente que sumiu (pra aparecer em "chamar de volta")
    d.agendamentos.push({ id: uid(), servico: 'combo', nome: 'Fernando Silva', tel: '11991234567', data: somaDias(base, -52),
      hora: '10:00', dur: 60, preco: 70, status: 'concluido', origem: 'site', criado: new Date().toISOString() });
    // almoço de exemplo nos próximos dias
    for (var b = 0; b < 7; b++) {
      var db = somaDias(base, b);
      if (d.config.dias.indexOf(deIso(db).getDay()) >= 0) d.bloqueios.push({ id: uid() + b, data: db, inicio: '12:00', fim: '13:00', motivo: 'Almoço' });
    }
    return d;
  }

  /* ---------- regras da agenda ---------- */
  function servico(d, id) { return d.config.servicos.filter(function (s) { return s.id === id; })[0]; }
  function abertoNoDia(d, data) { return d.config.dias.indexOf(deIso(data).getDay()) >= 0; }

  function bloqueiaDiaInteiro(d, data) {
    return d.bloqueios.some(function (b) { return b.data === data && min(b.inicio) <= min(d.config.abre) && min(b.fim) >= min(d.config.fecha); });
  }

  function ocupacoes(d, data, ignorarId) {
    var lista = [];
    d.agendamentos.forEach(function (a) {
      if (a.data !== data || a.id === ignorarId) return;
      if (a.status === 'cancelado') return;
      lista.push([min(a.hora), min(a.hora) + a.dur]);
    });
    d.bloqueios.forEach(function (b) { if (b.data === data) lista.push([min(b.inicio), min(b.fim)]); });
    return lista;
  }

  function livre(d, data, ini, dur, ignorarId) {
    if (ini < min(d.config.abre) || ini + dur > min(d.config.fecha)) return false;
    return !ocupacoes(d, data, ignorarId).some(function (o) { return ini < o[1] && ini + dur > o[0]; });
  }

  function horarios(data, servicoId) {
    var d = ler();
    var s = servico(d, servicoId);
    if (!s || !abertoNoDia(d, data)) return [];
    var agora = new Date();
    var limite = data === hoje() ? agora.getHours() * 60 + agora.getMinutes() + d.config.antecedencia : -1;
    var res = [];
    for (var m = min(d.config.abre); m + s.dur <= min(d.config.fecha); m += d.config.passo) {
      res.push({ hora: hora(m), livre: m >= limite && livre(d, data, m, s.dur) });
    }
    return res;
  }

  function diasDisponiveis() {
    var d = ler(), res = [];
    for (var i = 0; i < d.config.diasVisiveis; i++) {
      var dia = somaDias(hoje(), i);
      var aberto = abertoNoDia(d, dia) && !bloqueiaDiaInteiro(d, dia);
      res.push({ data: dia, aberto: aberto, semana: DIAS_C[deIso(dia).getDay()], num: deIso(dia).getDate(), mes: MESES[deIso(dia).getMonth()] });
    }
    return res;
  }

  /* ---------- ações do cliente ---------- */
  function agendar(dados) {
    var d = ler();
    var s = servico(d, dados.servico);
    if (!s) return { ok: false, erro: 'Serviço não encontrado.' };
    if (!dados.nome || dados.nome.trim().length < 2) return { ok: false, erro: 'Digite seu nome.' };
    if (soDigitos(dados.tel).length < 10) return { ok: false, erro: 'Digite um WhatsApp com DDD.' };
    if (!livre(d, dados.data, min(dados.hora), s.dur, null)) return { ok: false, erro: 'Esse horário acabou de ser ocupado. Escolha outro.' };
    var a = {
      id: uid(), servico: s.id, nome: dados.nome.trim(), tel: soDigitos(dados.tel), data: dados.data, hora: dados.hora,
      dur: s.dur, preco: s.preco, status: 'confirmado', origem: dados.origem || 'site', obs: dados.obs || '',
      criado: new Date().toISOString()
    };
    d.agendamentos.push(a);
    gravar(d);
    return { ok: true, agendamento: a };
  }

  function meus(tel) {
    var t = soDigitos(tel), d = ler(), h = hoje();
    if (t.length < 10) return [];
    return d.agendamentos.filter(function (a) { return a.tel === t && a.data >= h && a.status === 'confirmado'; })
      .sort(function (x, y) { return (x.data + x.hora).localeCompare(y.data + y.hora); });
  }

  function cancelar(id, tel) {
    var d = ler();
    var a = d.agendamentos.filter(function (x) { return x.id === id; })[0];
    if (!a) return { ok: false, erro: 'Agendamento não encontrado.' };
    if (tel && a.tel !== soDigitos(tel)) return { ok: false, erro: 'Esse agendamento é de outro número.' };
    a.status = 'cancelado';
    a.canceladoEm = new Date().toISOString();
    gravar(d);
    return { ok: true };
  }

  /* ---------- ações do painel ---------- */
  function atualizar(id, campos) {
    var d = ler();
    d.agendamentos.forEach(function (a) { if (a.id === id) for (var k in campos) a[k] = campos[k]; });
    gravar(d);
  }
  function remarcar(id, data, horaNova) {
    var d = ler();
    var a = d.agendamentos.filter(function (x) { return x.id === id; })[0];
    if (!a) return { ok: false, erro: 'Agendamento não encontrado.' };
    if (!livre(d, data, min(horaNova), a.dur, id)) return { ok: false, erro: 'Esse horário está ocupado.' };
    a.data = data; a.hora = horaNova; a.status = 'confirmado';
    gravar(d);
    return { ok: true };
  }
  function bloquear(b) {
    var d = ler();
    b.id = uid();
    d.bloqueios.push(b);
    gravar(d);
    return b;
  }
  function desbloquear(id) {
    var d = ler();
    d.bloqueios = d.bloqueios.filter(function (b) { return b.id !== id; });
    gravar(d);
  }
  function salvarConfig(c) {
    var d = ler();
    for (var k in c) d.config[k] = c[k];
    gravar(d);
  }
  function resetar() { localStorage.removeItem(CHAVE); return ler(); }

  function linkWhats(numero, texto) {
    var n = soDigitos(numero);
    if (n.length <= 11) n = '55' + n;
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto);
  }

  window.Agenda = {
    CHAVE: CHAVE, WHATS_BARBEARIA: WHATS_BARBEARIA,
    ler: ler, gravar: gravar, horarios: horarios, diasDisponiveis: diasDisponiveis,
    agendar: agendar, meus: meus, cancelar: cancelar, atualizar: atualizar, remarcar: remarcar,
    bloquear: bloquear, desbloquear: desbloquear, salvarConfig: salvarConfig, resetar: resetar,
    servico: function (id) { return servico(ler(), id); }, livre: function (data, h, dur, ign) { return livre(ler(), data, min(h), dur, ign); },
    util: { pad: pad, iso: iso, deIso: deIso, hoje: hoje, somaDias: somaDias, min: min, hora: hora, rotulo: rotulo,
      reais: reais, telBonito: telBonito, soDigitos: soDigitos, linkWhats: linkWhats, DIAS: DIAS, DIAS_C: DIAS_C, MESES: MESES }
  };
})();
