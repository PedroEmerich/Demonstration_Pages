/*
  Bicho Feliz · Sistema de agendamento — camada de dados
  Demonstração sem servidor: tudo fica no localStorage do navegador.
  BF.db() lê o banco, BF.salvar() grava, BF.resetar() volta aos dados de exemplo.
*/
(() => {
  const CHAVE = "bf_sistema_v1", VERSAO = 2;
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hoje = () => iso(new Date());
  const addDias = (s, n) => { const [y, m, d] = s.split("-").map(Number); const x = new Date(y, m - 1, d + n); return iso(x); };
  const dataObj = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const difDias = (a, b) => Math.round((dataObj(b) - dataObj(a)) / 864e5);
  const uid = (p) => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const u = (id, w = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

  /* ---------- catálogo de serviços e preços ---------- */
  const SERVICOS = {
    hotel: {
      nome: "Hotelzinho", cor: "#e26a2c", icone: "casa",
      desc: "Quartinho climatizado, passeios diários e caminha de verdade.",
      diaria: { P: 85, M: 95, G: 110 },
      extras: [
        { id: "taxi_ida_volta", nome: "Táxi pet (ida e volta)", preco: 45, tipo: "fixo" },
        { id: "banho_saida", nome: "Banho na saída", preco: "banho", tipo: "porte" },
        { id: "medicacao", nome: "Medicação nos horários", preco: 10, tipo: "dia" },
        { id: "passeio_extra", nome: "Passeio extra individual", preco: 20, tipo: "dia" },
        { id: "relatorio_video", nome: "Vídeo diário do seu pet", preco: 8, tipo: "dia" },
      ],
    },
    creche: {
      nome: "Creche / Day use", cor: "#2f7d4f", icone: "sol",
      desc: "Recreação monitorada, piscina e soneca. Das 7h às 19h.",
      periodos: { integral: { nome: "Integral (7h–19h)", preco: 69 }, meio: { nome: "Meio período (até 5h)", preco: 49 } },
      pacote: { nome: "Pacote 10 diárias", preco: 590, diarias: 10 },
      extras: [
        { id: "taxi_ida_volta", nome: "Táxi pet (ida e volta)", preco: 45, tipo: "fixo" },
        { id: "banho_saida", nome: "Banho na saída", preco: "banho", tipo: "porte" },
      ],
    },
    banho: {
      nome: "Banho & tosa", cor: "#3d7be0", icone: "gota",
      desc: "Produtos hipoalergênicos e secagem silenciosa.",
      opcoes: [
        { id: "banho", nome: "Banho", dur: 60, preco: { P: 59, M: 75, G: 95 } },
        { id: "banho_higienica", nome: "Banho + tosa higiênica", dur: 75, preco: { P: 79, M: 95, G: 119 } },
        { id: "tosa_completa", nome: "Banho + tosa completa", dur: 105, preco: { P: 110, M: 135, G: 165 } },
      ],
      extras: [
        { id: "hidratacao", nome: "Hidratação de pelagem", preco: 30, tipo: "fixo" },
        { id: "unhas", nome: "Corte de unhas", preco: 15, tipo: "fixo" },
        { id: "dentes", nome: "Escovação dental", preco: 15, tipo: "fixo" },
        { id: "perfume", nome: "Laço e perfume", preco: 0, tipo: "fixo" },
        { id: "taxi_ida_volta", nome: "Táxi pet (ida e volta)", preco: 45, tipo: "fixo" },
      ],
      inicio: "08:00", fim: "18:00", passo: 30,
    },
  };
  const PROFISSIONAIS = [
    { id: "ju", nome: "Ju Martins", papel: "Banhista e tosadora", cor: "#e26a2c", foto: "1573497019940-1c28c88b4f3e" },
    { id: "rafa", nome: "Rafa Okada", papel: "Tosador", cor: "#3d7be0", foto: "1568602471122-7832951cc4c5" },
    { id: "carol", nome: "Carol Dias", papel: "Banhista", cor: "#2f7d4f", foto: "1494790108377-be9c29b29330" },
  ];
  const STATUS = {
    pendente: { nome: "Aguardando confirmação", cor: "#b7791f", bg: "#fff3d6" },
    confirmado: { nome: "Confirmado", cor: "#2f6fd0", bg: "#e4eeff" },
    andamento: { nome: "Em andamento", cor: "#c4521b", bg: "#ffe8dc" },
    concluido: { nome: "Concluído", cor: "#2f7d4f", bg: "#e2f3e8" },
    cancelado: { nome: "Cancelado", cor: "#8a7f73", bg: "#efe9e1" },
  };
  const STATUS_PEDIDO = {
    novo: { nome: "Novo", cor: "#b7791f", bg: "#fff3d6" },
    separado: { nome: "Separado", cor: "#2f6fd0", bg: "#e4eeff" },
    entregue: { nome: "Entregue", cor: "#2f7d4f", bg: "#e2f3e8" },
    cancelado: { nome: "Cancelado", cor: "#8a7f73", bg: "#efe9e1" },
  };

  /* ---------- dados de exemplo ----------
     Gerados a partir de "hoje" com sorteio de semente fixa (a demonstração é sempre a mesma).
     O banco guarda a data em que foi criado (ancora) e db() desloca tudo para o dia em que é aberto. */
  function semente() {
    const H = hoje(), D0 = (n) => addDias(H, n);
    let s = 20251218;
    const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const um = (l) => l[Math.floor(rnd() * l.length)];
    const chance = (p) => rnd() < p;
    const semDom = (d) => (dataObj(D0(d)).getDay() === 0 ? d + 1 : d); /* creche e banho fecham domingo */

    const C = (id, nome, email, tel, endereco, dias) => ({ id, nome, email, senha: "123456", papel: "cliente", tel, endereco, desde: D0(-dias) });
    const users = [
      C("u_ana", "Ana Souza", "ana@exemplo.com", "(11) 98765-4321", "Rua das Flores, 120 · Granja Viana, Cotia", 420),
      C("u_marcos", "Marcos Lima", "marcos@exemplo.com", "(11) 99812-3344", "Av. São Camilo, 900 · Cotia", 300),
      C("u_bia", "Beatriz Rocha", "bia@exemplo.com", "(11) 97777-1020", "Rua Jatobá, 45 · Carapicuíba", 190),
      C("u_caio", "Caio Ferreira", "caio@exemplo.com", "(11) 96655-0909", "Estrada da Roselândia, 300 · Cotia", 90),
      C("u_lu", "Luciana Prado", "lu@exemplo.com", "(11) 95544-7788", "Rua Ipê Roxo, 12 · Vargem Grande Paulista", 40),
      C("u_renata", "Renata Campos", "renata@exemplo.com", "(11) 99130-2211", "Rua dos Pinheiros, 77 · Granja Viana, Cotia", 610),
      C("u_thiago", "Thiago Mendes", "thiago@exemplo.com", "(11) 98422-6610", "Al. das Hortênsias, 210 · Jardim da Glória, Cotia", 540),
      C("u_camila", "Camila Nogueira", "camila@exemplo.com", "(11) 97301-4455", "Rua Tietê, 1.020 · Jandira", 365),
      C("u_diego", "Diego Arantes", "diego@exemplo.com", "(11) 96210-8833", "Estrada do Embu, 1.450 · Cotia", 250),
      C("u_helena", "Helena Vasconcelos", "helena@exemplo.com", "(11) 99987-1203", "Rua das Acácias, 33 · São Paulo II, Cotia", 480),
      C("u_andre", "André Tavares", "andre@exemplo.com", "(11) 98111-5090", "Av. Benedito Isaac Ribeiro, 500 · Cotia", 150),
      C("u_sofia", "Sofia Martins", "sofia@exemplo.com", "(11) 95420-7712", "Rua Guaçu, 88 · Granja Viana, Carapicuíba", 120),
      C("u_vitor", "Vitor Albuquerque", "vitor@exemplo.com", "(11) 94888-3390", "Rua Bem-te-vi, 19 · Vargem Grande Paulista", 60),
      C("u_marina", "Marina Costa", "marina@exemplo.com", "(11) 97654-0021", "Rua Itapeva, 401 · Itapevi", 25),
      { id: "u_equipe", nome: "Patrícia Alves", email: "equipe@bichofeliz.com.br", senha: "123456", papel: "operador", cargo: "Recepção e operação", tel: "(11) 4000-2000" },
    ];
    const P = (id, donoId, nome, especie, raca, porte, nascAnos, peso, foto, extra = {}) => ({
      id, donoId, nome, especie, raca, porte, nasc: D0(-Math.round(nascAnos * 365)), peso, foto,
      v10: D0(extra.v10 ?? 200), raiva: D0(extra.raiva ?? 160), antipulgas: D0(extra.pulgas ?? 20),
      castrado: extra.castrado ?? true, temperamento: extra.temp || "Sociável", obs: extra.obs || "", alimentacao: extra.alim || "Ração própria, 2x ao dia",
    });
    const pets = [
      P("p_thor", "u_ana", "Thor", "Cão", "Beagle", "M", 4, 13, "1543466835-00a7907e9de1", { temp: "Brincalhão e guloso", obs: "Adora bolinha. Não pode comer frango.", alim: "Ração hipoalergênica, 150 g 2x ao dia" }),
      P("p_luna", "u_ana", "Luna", "Cão", "Border collie", "G", 2, 19, "1587300003388-59208cc962cb", { temp: "Muita energia", v10: 12, obs: "Gosta de pegar frisbee." }),
      P("p_paco", "u_marcos", "Paçoca", "Cão", "Toller", "M", 5, 21, "1544568100-847a948585b9", { temp: "Calmo", obs: "Toma remédio para articulação às 8h." }),
      P("p_mel", "u_bia", "Mel", "Cão", "Shih-tzu", "P", 7, 6, "1608096299210-db7e38487075", { temp: "Tímida no começo", v10: -5, obs: "Usar shampoo para pele sensível." }),
      P("p_bidu", "u_bia", "Bidu", "Cão", "Schnauzer", "P", 3, 8, "1625316708582-7c38734be31d", { temp: "Late para estranhos" }),
      P("p_zeca", "u_caio", "Zeca", "Cão", "Pug", "P", 6, 9, "1517849845537-4d257902454a", { temp: "Preguiçoso", obs: "Braquicefálico: evitar calor e esforço." }),
      P("p_bolt", "u_caio", "Bolt", "Cão", "Bulldog francês", "P", 2, 11, "1583511655857-d19b40a7a54e", { temp: "Sociável", pulgas: -3 }),
      P("p_nina", "u_lu", "Nina", "Cão", "Golden retriever", "G", 1, 26, "1591946614720-90a587da4a36", { temp: "Muito dócil", castrado: false }),
      P("p_mingau", "u_lu", "Mingau", "Gato", "SRD", "P", 3, 4, "1592194996308-7b43878e84a6", { temp: "Independente", obs: "Só banho, não fica na creche." }),
      P("p_pipoca", "u_renata", "Pipoca", "Cão", "SRD", "P", 8, 7, "1492748046438-4b6d9ebe0c11", { temp: "Carinhosa e caseira", obs: "Idosa: prefere caminha macia e passeios curtos.", alim: "Ração sênior, 3x ao dia" }),
      P("p_fred", "u_thiago", "Fred", "Cão", "Golden retriever", "G", 5, 32, "1552053831-71594a27632d", { temp: "Ama água", raiva: -8, obs: "Sempre volta da piscina pedindo mais." }),
      P("p_bento", "u_camila", "Bento", "Cão", "Pug", "P", 4, 8, "1561130627-94d7dd29776d", { temp: "Dorminhoco", obs: "Braquicefálico: sem atividades no calor do meio-dia." }),
      P("p_frajola", "u_camila", "Frajola", "Gato", "SRD", "P", 6, 5, "1583795128727-6ec3642408f8", { temp: "Desconfiado", obs: "Só banho, chega na caixa de transporte." }),
      P("p_floco", "u_helena", "Floquinho", "Cão", "Poodle toy", "P", 3, 4, "1534361960057-19889db9621e", { temp: "Agitado e feliz", obs: "Tosa na tesoura, modelo bebê." }),
      P("p_lola", "u_helena", "Lola", "Cão", "Bichon frisé", "P", 5, 6, "1772437883387-8076cf660c65", { temp: "Vaidosa", obs: "Laço rosa depois do banho, sempre." }),
      P("p_biscoito", "u_diego", "Biscoito", "Cão", "Corgi", "M", 3, 12, "1772606270537-6eb199b55aed", { temp: "Curioso", alim: "Ração light, 100 g 2x ao dia" }),
      P("p_toddy", "u_andre", "Toddy", "Cão", "Jack Russell", "P", 4, 7, "1561037404-61cd46aa615b", { temp: "Pura energia", pulgas: -2, obs: "Pula cercas baixas: usar o pátio fechado." }),
      P("p_tapioca", "u_sofia", "Tapioca", "Cão", "Corgi", "M", 0.5, 7, "1537151608828-ea2b11777ee8", { temp: "Filhote sociável", castrado: false, v10: 25, obs: "Em adaptação: meio período por enquanto." }),
      P("p_max", "u_vitor", "Max", "Cão", "Pastor alemão", "G", 6, 36, "1695451486995-7697b5c1be51", { temp: "Protetor e tranquilo", obs: "Convive bem com gatos." }),
      P("p_cacau", "u_marina", "Cacau", "Cão", "SRD", "M", 1, 14, "1760530327971-f8523426c60a", { temp: "Brincalhona", castrado: false }),
      P("p_chico", "u_marcos", "Chico", "Cão", "Labrador", "G", 7, 31, "1518717758536-85ae29035b6d", { temp: "Guloso e calmo", alim: "Ração light, 200 g 2x ao dia", obs: "Pede petisco com a pata." }),
      P("p_bela", "u_renata", "Bela", "Cão", "Cocker spaniel", "M", 4, 13, "1588943211346-0908a1fb0b01", { temp: "Dócil", obs: "Limpar as orelhas no banho." }),
      P("p_tobias", "u_thiago", "Tobias", "Cão", "SRD", "M", 3, 16, "1477884213360-7e9d7dcc1e48", { temp: "Sociável" }),
      P("p_ruiva", "u_diego", "Ruiva", "Cão", "SRD caramelo", "M", 2, 15, "1530281700549-e82e7bf110d6", { temp: "Corre o dia inteiro" }),
      P("p_simba", "u_andre", "Simba", "Cão", "Golden retriever", "G", 0.7, 18, "1507146426996-ef05306b995a", { temp: "Filhote curioso", castrado: false, v10: 30 }),
      P("p_yoshi", "u_vitor", "Yoshi", "Cão", "Yorkshire", "P", 5, 3, "1546527868-ccb7ee7dfa6a", { temp: "Pequeno e valente", obs: "Fica no grupo dos pequenos." }),
      P("p_neve", "u_marina", "Neve", "Cão", "Samoieda", "G", 3, 24, "1596492784531-6e6eb5ea9993", { temp: "Sorridente", obs: "Escovação longa no banho: pelagem dupla." }),
    ];
    const petPor = Object.fromEntries(pets.map((p) => [p.id, p]));
    const caes = pets.filter((p) => p.especie === "Cão" && p.donoId !== "u_ana");
    const todos = pets.filter((p) => p.donoId !== "u_ana");
    const comPacote = { u_ana: true, u_caio: true, u_renata: true };

    /* ocupação para não sobrepor nada: suítes, pets e horários de cada profissional */
    const suites = Array.from({ length: 16 }, () => []);
    const petOcup = {}, profOcup = {}, petBanho = {}, crecheDia = {};
    const sobrepoe = (l, a, b) => (l || []).some(([x, y]) => a < y && b > x);
    const suiteLivre = (a, b) => { const ordem = [4, 2, 7, 9, 1, 3, 5, 6, 8, 10, 11, 12, 13, 14, 15, 16]; return ordem.find((k) => !sobrepoe(suites[k - 1], a, b)) || null; };
    const agora = new Date(), minAgora = agora.getHours() * 60 + agora.getMinutes();
    const pagamentos = ["pix", "pix", "pix", "cartao", "cartao", "unidade"];

    let n = 0;
    const agend = [];
    const A = (tipo, petId, d, o = {}) => {
      const pet = petPor[petId], ini = D0(d);
      const status = o.status || "confirmado", pagamento = o.pag || um(pagamentos);
      const pago = o.pago ?? (status === "concluido" || (status === "andamento" && pagamento !== "unidade") || (status === "confirmado" && pagamento !== "unidade" && chance(.7)));
      const a = { id: "a" + (++n), tipo, petId, donoId: pet.donoId, ini, status, criado: D0(Math.min(0, d - (o.antes ?? ent(1, 12)))), pagamento, pago, extras: o.extras || [], obs: o.obs || "" };
      ["fim", "suite", "hora", "opcao", "prof", "periodo", "pacote"].forEach((k) => { if (o[k] !== undefined) a[k] = o[k]; });
      if (tipo === "hotel") { a.fim = D0(o.fim); if (status !== "cancelado") { if (a.suite) suites[a.suite - 1].push([d, o.fim]); (petOcup[petId] ||= []).push([d, o.fim + 1]); } } /* o dia da saída também fica reservado */
      if (tipo === "creche" && status !== "cancelado") { (crecheDia[d] ||= new Set()).add(petId); (petOcup[petId] ||= []).push([d, d + 1]); }
      if (tipo === "banho" && status !== "cancelado") { const op = SERVICOS.banho.opcoes.find((x) => x.id === a.opcao); const m = minutos(a.hora); (profOcup[d + "|" + a.prof] ||= []).push([m, m + op.dur]); (petBanho[d] ||= new Set()).add(petId); }
      a.valor = calcularValor(a, pet);
      agend.push(a);
      return a;
    };
    /* status de um banho de hoje conforme o relógio */
    const stBanhoHoje = (hora, dur) => { const m = minutos(hora); return m + dur <= minAgora ? "concluido" : m <= minAgora ? "andamento" : "confirmado"; };

    /* --- Ana (conta de demonstração do cliente): histórico e agenda à mão --- */
    A("hotel", "p_thor", -1, { fim: 3, status: "andamento", suite: 4, extras: ["relatorio_video", "banho_saida"], pago: true, pag: "pix", antes: 9 });
    A("banho", "p_luna", semDom(1), { hora: "10:00", opcao: "banho_higienica", prof: "ju", extras: ["unhas"], pag: "pix", pago: true });
    A("creche", "p_luna", semDom(2), { periodo: "integral", pacote: true, pag: "pix", pago: true });
    A("creche", "p_luna", semDom(5), { periodo: "integral", pacote: true, pag: "pix", pago: true });
    A("banho", "p_thor", semDom(6), { hora: "14:30", opcao: "banho", prof: "carol", extras: ["dentes"], pag: "pix", pago: true });
    A("creche", "p_thor", semDom(9), { periodo: "meio", pag: "unidade" });
    A("hotel", "p_luna", 18, { fim: 22, status: "pendente", suite: null, extras: ["taxi_ida_volta"], pag: "cartao", pago: false });
    A("creche", "p_luna", semDom(-3), { periodo: "integral", status: "concluido", pacote: true, pag: "pix" });
    A("creche", "p_thor", semDom(-6), { periodo: "integral", status: "concluido", pacote: true, pag: "pix" });
    A("creche", "p_luna", semDom(-10), { periodo: "integral", status: "concluido", pacote: true, pag: "pix" });
    A("banho", "p_thor", semDom(-12), { hora: "14:00", opcao: "banho", prof: "carol", status: "concluido", pag: "pix" });
    A("creche", "p_luna", semDom(-17), { periodo: "integral", status: "concluido", pacote: true, pag: "pix" });
    A("banho", "p_luna", semDom(-26), { hora: "09:00", opcao: "tosa_completa", prof: "rafa", status: "concluido", extras: ["hidratacao", "perfume"], pag: "cartao" });
    A("creche", "p_thor", semDom(-24), { periodo: "integral", status: "cancelado", pag: "pix", pago: false });
    A("banho", "p_thor", semDom(-33), { hora: "11:00", opcao: "banho", prof: "ju", status: "concluido", extras: ["unhas"], pag: "pix" });
    A("hotel", "p_thor", -42, { fim: -37, status: "concluido", suite: 6, extras: ["passeio_extra"], pag: "cartao" });
    A("creche", "p_luna", semDom(-45), { periodo: "integral", status: "concluido", pag: "pix" });

    /* --- hotel: estadias dos últimos 60 dias e das próximas semanas --- */
    let pendentes = 1, saidasHoje = 0;
    for (let d = -60; d <= 30; d++) {
      const w = dataObj(D0(d)).getDay();
      let q = d > 0 ? (d <= 10 ? ent(1, 2) : chance(.45) ? 1 : 0) : d >= -18 ? ent(2, 3) : ent(0, 2);
      if (d <= 0 && (w === 5 || w === 6)) q++;
      for (let k = 0; k < q; k++) {
        let noites = um([1, 2, 2, 3, 3, 3, 4, 4, 5, 6, 7, 9]);
        if (d + noites === 0 && saidasHoje++ >= 4) noites += ent(2, 4); /* no máximo 4 saídas hoje */
        const fim = d + noites;
        const livres = caes.filter((p) => !sobrepoe(petOcup[p.id], d, fim + 1));
        if (!livres.length) continue;
        const pet = um(livres);
        let status = fim < 0 ? "concluido" : d <= 0 ? (d === 0 ? "confirmado" : "andamento") : "confirmado";
        if (status === "concluido" && chance(.06)) status = "cancelado";
        if (d > 1 && status === "confirmado" && pendentes < 5 && chance(.16)) { status = "pendente"; pendentes++; }
        const suite = status === "cancelado" || status === "pendente" ? null : suiteLivre(d, fim);
        if (!suite && status !== "cancelado" && status !== "pendente") continue;
        const extras = [];
        if (chance(.35)) extras.push("taxi_ida_volta");
        if (chance(.3)) extras.push("banho_saida");
        if (chance(.25)) extras.push("relatorio_video");
        if (chance(.15)) extras.push("passeio_extra");
        if (pet.id === "p_paco") extras.push("medicacao");
        A("hotel", pet.id, d, { fim, status, suite, extras, pago: status === "cancelado" ? false : undefined, antes: ent(2, 25) });
      }
    }
    /* quem sai hoje: deixa um check-out pendente e um já feito */
    const saindo = agend.filter((a) => a.tipo === "hotel" && a.fim === H && a.status === "andamento");
    saindo.slice(0, saindo.length > 1 ? 1 : 0).forEach((a) => { a.status = "concluido"; a.pago = true; });

    /* --- creche / day use (fecha domingo) --- */
    for (let d = -60; d <= 21; d++) {
      if (dataObj(D0(d)).getDay() === 0) continue;
      const q = d < 0 ? ent(8, 15) : d === 0 ? 14 : d <= 3 ? ent(7, 10) : d <= 10 ? ent(3, 6) : ent(0, 2);
      let feitos = 0;
      for (let t = 0; t < 40 && feitos < q; t++) {
        const pet = um(caes);
        if (sobrepoe(petOcup[pet.id], d, d + 1)) continue;
        let status = d < 0 ? (chance(.04) ? "cancelado" : "concluido") : d === 0 ? (feitos < q * .6 ? "andamento" : "confirmado") : (d > 1 && pendentes < 6 && chance(.08) ? (pendentes++, "pendente") : "confirmado");
        const extras = [];
        if (chance(.12)) extras.push("banho_saida");
        if (chance(.14)) extras.push("taxi_ida_volta");
        const periodo = pet.id === "p_tapioca" || chance(.3) ? "meio" : "integral";
        A("creche", pet.id, d, { periodo, status, extras, pacote: comPacote[pet.donoId] && periodo === "integral" ? true : undefined, pago: status === "cancelado" ? false : undefined });
        feitos++;
      }
    }

    /* --- banho & tosa: sem sobrepor horários de cada profissional nem o almoço --- */
    const inicios = []; for (let m = minutos(SERVICOS.banho.inicio); m < minutos(SERVICOS.banho.fim); m += SERVICOS.banho.passo) inicios.push(m);
    for (let d = -60; d <= 14; d++) {
      const w = dataObj(D0(d)).getDay();
      if (w === 0) continue;
      const q = d < 0 ? ent(6, 10) + (w === 6 ? 2 : 0) : d === 0 ? 10 : d <= 3 ? ent(5, 8) : d <= 7 ? ent(2, 5) : ent(0, 3);
      let feitos = 0;
      for (let t = 0; t < 60 && feitos < q; t++) {
        const pet = um(todos);
        if (petBanho[d] && petBanho[d].has(pet.id)) continue;
        const opcao = ["Poodle toy", "Bichon frisé", "Shih-tzu", "Schnauzer", "Yorkshire", "Cocker spaniel", "Samoieda"].includes(pet.raca) ? um(["tosa_completa", "tosa_completa", "banho_higienica"]) : pet.especie === "Gato" ? "banho" : um(["banho", "banho", "banho", "banho_higienica", "tosa_completa"]);
        const dur = SERVICOS.banho.opcoes.find((x) => x.id === opcao).dur;
        const prof = um(PROFISSIONAIS).id;
        const m = um(inicios);
        if (m + dur > minutos(SERVICOS.banho.fim) || (m < 13 * 60 && m + dur > 12 * 60) || sobrepoe(profOcup[d + "|" + prof], m, m + dur)) continue;
        let status = d < 0 ? (chance(.05) ? "cancelado" : "concluido") : d === 0 ? stBanhoHoje(hora(m), dur) : (d > 0 && pendentes < 8 && chance(.12) ? (pendentes++, "pendente") : "confirmado");
        const extras = [];
        if (chance(.3)) extras.push("unhas");
        if (chance(.2)) extras.push("hidratacao");
        if (chance(.15)) extras.push("dentes");
        if (chance(.25)) extras.push("perfume");
        if (chance(.1)) extras.push("taxi_ida_volta");
        A("banho", pet.id, d, { hora: hora(m), opcao, prof, status, extras, pago: status === "cancelado" ? false : undefined });
        feitos++;
      }
    }

    const produtos = [
      { id: "pr1", nome: "Ração Super Premium Cães Adultos 10 kg", cat: "Alimentação", preco: 289.9, estoque: 14, img: "1589924691995-400dc9ecc119", desc: "Proteína de frango e arroz, sem corantes. Para cães adultos de porte médio." },
      { id: "pr2", nome: "Biscoitos de osso integrais 300 g", cat: "Petiscos", preco: 24.9, estoque: 42, img: "1568640347023-a616a30bc3bd", desc: "Feitos com aveia e batata-doce, assados na receita da casa." },
      { id: "pr3", nome: "Osso de borracha maciça", cat: "Brinquedos", preco: 39.9, estoque: 18, img: "1535294435445-d7249524ef2e", desc: "Borracha atóxica, resistente para cães que adoram morder." },
      { id: "pr4", nome: "Pelúcia ovelhinha com apito", cat: "Brinquedos", preco: 49.9, estoque: 9, img: "1591946614720-90a587da4a36", desc: "Pelúcia macia com apito interno. Lavável." },
      { id: "pr5", nome: "Caminha de fibra natural", cat: "Conforto", preco: 219.0, estoque: 4, img: "1600369671236-e74521d4b6ad", desc: "Trançada à mão, com almofada removível. 60 × 45 cm." },
      { id: "pr6", nome: "Moletom pet amarelo", cat: "Roupinhas", preco: 79.9, estoque: 11, img: "1583511655857-d19b40a7a54e", desc: "Algodão com felpa. Tamanhos PP ao G." },
      { id: "pr7", nome: "Suéter de tricô vermelho", cat: "Roupinhas", preco: 89.9, estoque: 7, img: "1608096299210-db7e38487075", desc: "Tricô de lã macia para os dias frios." },
      { id: "pr8", nome: "Cachecol de lã cinza", cat: "Roupinhas", preco: 45.0, estoque: 2, img: "1517849845537-4d257902454a", desc: "Acabamento em ponto inglês. Tamanho único." },
      { id: "pr9", nome: "Jaqueta college verde", cat: "Roupinhas", preco: 119.0, estoque: 5, img: "1598133894008-61f7fdb8cc3a", desc: "Nylon impermeável com forro. P ao GG." },
      { id: "pr10", nome: "Shampoo hipoalergênico 500 ml", cat: "Higiene", preco: 54.9, estoque: 23, svg: "shampoo", desc: "O mesmo que usamos no banho & tosa. Sem parabenos." },
      { id: "pr11", nome: "Guia retrátil 5 m", cat: "Passeio", preco: 99.9, estoque: 8, svg: "guia", desc: "Trava com um clique e cabo refletivo. Até 25 kg." },
      { id: "pr12", nome: "Tapete higiênico 30 unidades", cat: "Higiene", preco: 69.9, estoque: 31, svg: "tapete", desc: "Ultra-absorvente com atrativo. 60 × 60 cm." },
    ];

    /* --- pedidos da loja --- */
    const pedidos = [];
    const clientes = users.filter((x) => x.papel === "cliente");
    const Pd = (donoId, d, itens, status, entrega, pagamento) => {
      const its = itens.map(([prodId, qtd]) => ({ prodId, qtd, preco: produtos.find((p) => p.id === prodId).preco }));
      pedidos.push({ id: "pd" + (pedidos.length + 1), donoId, itens: its, total: Math.round(its.reduce((t, i) => t + i.preco * i.qtd, 0) * 100) / 100, entrega, status, criado: D0(d), pagamento });
    };
    Pd("u_ana", -1, [["pr2", 2], ["pr3", 1]], "separado", "checkout", "pix");
    Pd("u_ana", -21, [["pr1", 1], ["pr10", 1]], "entregue", "entrega", "cartao");
    Pd("u_marcos", 0, [["pr1", 1]], "novo", "retirada", "cartao");
    Pd("u_helena", 0, [["pr7", 1], ["pr10", 1], ["pr2", 1]], "novo", "entrega", "pix");
    Pd("u_thiago", 0, [["pr4", 1], ["pr12", 2]], "novo", "checkout", "unidade");
    for (let k = 0; k < 26; k++) {
      const d = -ent(1, 45), its = [];
      const q = ent(1, 3);
      for (let i = 0; i < q; i++) { const pr = um(produtos); if (!its.some((x) => x[0] === pr.id)) its.push([pr.id, pr.preco < 60 ? ent(1, 3) : 1]); }
      const status = d === -1 ? "separado" : chance(.05) ? "cancelado" : "entregue";
      Pd(um(clientes.filter((c) => c.id !== "u_ana")).id, d, its, status, um(["retirada", "retirada", "entrega", "checkout"]), um(["pix", "pix", "cartao", "unidade"]));
    }
    pedidos.sort((a, b) => b.criado.localeCompare(a.criado));

    /* --- fotos enviadas pela equipe aos tutores --- */
    const ha = (min) => new Date(Date.now() - min * 60e3).toISOString();
    const fotos = [
      { petId: "p_thor", texto: "Thor acabou de lanchar e já pediu a bolinha de novo 🎾", img: "1543466835-00a7907e9de1", quando: ha(38), autor: "Ju" },
      { petId: "p_thor", texto: "Hora do recreio! Thor foi direto para o meio da turma no pátio.", img: "1787152467585-3b6a11777ebd", quando: ha(165), autor: "Rafa" },
      { petId: "p_thor", texto: "Brincadeira de bolinha com os amigos da creche. Ele não larga por nada.", img: "1722257401181-a04cc4df36f8", quando: ha(320), autor: "Carol" },
      { petId: "p_thor", texto: "Passeio da tarde com o Paçoca. Voltou cansado e feliz.", img: "1560743641-3914f2c45636", quando: ha(1260), autor: "Patrícia" },
      { petId: "p_thor", texto: "Chegou! Já cheirou o quarto todo e escolheu o canto da janela.", img: "1543466835-00a7907e9de1", quando: ha(1610), autor: "Patrícia" },
      { petId: "p_paco", texto: "Paçoca tomou o remédio das 8h direitinho e já tomou sol.", img: "1544568100-847a948585b9", quando: ha(190), autor: "Patrícia" },
    ];
    const frases = ["%s comeu tudo e bebeu bastante água 💧", "Soneca pós-passeio. %s está tranquilo no quartinho.", "%s fez amizade nova no pátio hoje!", "Primeira noite tranquila: %s dormiu a noite toda.", "%s aproveitou a piscina na hora mais fresca do dia.", "Banho tomado e cheiroso. %s está pronto para o colo."];
    agend.filter((a) => a.tipo === "hotel" && a.status === "andamento" && a.petId !== "p_thor").forEach((a, i) => {
      const p = petPor[a.petId];
      fotos.push({ petId: p.id, texto: frases[i % frases.length].replace("%s", p.nome), img: p.foto, quando: ha(ent(20, 600)), autor: um(["Ju", "Rafa", "Carol", "Patrícia"]) });
      if (i % 2 === 0) fotos.push({ petId: p.id, texto: um(["Recreio da manhã com a turma toda.", "Passeio no gramado antes do almoço.", "Brincadeira liberada no pátio coberto."]), img: um(["1787152467585-3b6a11777ebd", "1722257401181-a04cc4df36f8", "1548199973-03cce0bbc87b"]), quando: ha(ent(700, 1500)), autor: um(["Ju", "Rafa", "Carol"]) });
    });
    fotos.forEach((f, i) => (f.id = "f" + (i + 1)));

    const pacotes = [
      { id: "pk1", donoId: "u_ana", tipo: "creche", saldo: 4, total: 10, compra: D0(-30) },
      { id: "pk2", donoId: "u_caio", tipo: "creche", saldo: 3, total: 10, compra: D0(-52) },
      { id: "pk3", donoId: "u_renata", tipo: "creche", saldo: 7, total: 10, compra: D0(-12) },
    ];
    const config = { suites: 16, crecheVagas: 30, abreDomingo: false };
    return { versao: VERSAO, ancora: H, users, pets, agend, produtos, pedidos, fotos, pacotes, config, notas: [] };
  }

  /* ---------- preço de um agendamento ---------- */
  function calcularValor(a, pet) {
    const S = SERVICOS[a.tipo], porte = pet ? pet.porte : "M";
    let total = 0;
    const dias = a.tipo === "hotel" ? Math.max(1, difDias(a.ini, a.fim)) : 1;
    if (a.tipo === "hotel") total += S.diaria[porte] * dias;
    if (a.tipo === "creche") total += a.pacote ? 0 : S.periodos[a.periodo || "integral"].preco;
    if (a.tipo === "banho") { const o = S.opcoes.find((x) => x.id === a.opcao) || S.opcoes[0]; total += o.preco[porte]; }
    (a.extras || []).forEach((id) => {
      const e = S.extras.find((x) => x.id === id); if (!e) return;
      const p = e.preco === "banho" ? SERVICOS.banho.opcoes[0].preco[porte] : e.preco;
      total += e.tipo === "dia" ? p * dias : p;
    });
    return Math.round(total * 100) / 100;
  }

  /* ---------- persistência ---------- */
  let cache = null;
  /* a demonstração acompanha o calendário: num dia novo os dados de exemplo são gerados de novo
     para hoje, e tudo o que foi criado na demonstração (agendamentos, pets, pedidos…) é mantido */
  function renova(velho) {
    const novo = semente(), ids = (l) => new Set(l.map((x) => x.id));
    const manter = (k, ehSemente) => { const ja = ids(novo[k]); (velho[k] || []).forEach((x) => { if (!ehSemente(x) && !ja.has(x.id)) novo[k].push(x); }); };
    manter("agend", (x) => /^a\d+$/.test(x.id));
    manter("pedidos", (x) => /^pd\d+$/.test(x.id));
    manter("fotos", (x) => /^f\d+$/.test(x.id));
    manter("pets", () => false);
    manter("users", () => false);
    manter("pacotes", (x) => /^pk\d+$/.test(x.id));
    novo.config = velho.config || novo.config;
    novo.notas = velho.notas || [];
    return novo;
  }
  function db() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(CHAVE);
      if (raw) { const d = JSON.parse(raw); if (d.versao === VERSAO) { cache = d.ancora === hoje() ? d : renova(d); salvar(); return cache; } }
    } catch (e) { /* armazenamento indisponível */ }
    cache = semente(); salvar(); return cache;
  }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(cache)); } catch (e) { /* modo privado: segue só em memória */ } }
  function resetar() { cache = semente(); salvar(); }

  /* ---------- disponibilidade ---------- */
  const ativos = (lista) => lista.filter((a) => a.status !== "cancelado");
  function ocupacaoHotel(dia, ignorar) {
    /* noite de "dia": quem entra até o dia e sai depois dele */
    return ativos(db().agend).filter((a) => a.tipo === "hotel" && a.id !== ignorar && a.ini <= dia && a.fim > dia).length;
  }
  function vagasHotel(ini, fim, ignorar) {
    let menor = Infinity;
    for (let d = ini; d < fim; d = addDias(d, 1)) menor = Math.min(menor, db().config.suites - ocupacaoHotel(d, ignorar));
    return menor === Infinity ? db().config.suites : menor;
  }
  const ocupacaoCreche = (dia) => ativos(db().agend).filter((a) => a.tipo === "creche" && a.ini === dia).length + 9; /* +9 mensalistas fixos */
  const vagasCreche = (dia) => db().config.crecheVagas - ocupacaoCreche(dia);
  const minutos = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const hora = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  function horariosBanho(dia, profId, dur, ignorar) {
    const S = SERVICOS.banho, out = [];
    const ocup = ativos(db().agend).filter((a) => a.tipo === "banho" && a.ini === dia && a.prof === profId && a.id !== ignorar)
      .map((a) => { const o = S.opcoes.find((x) => x.id === a.opcao) || S.opcoes[0]; return [minutos(a.hora), minutos(a.hora) + o.dur]; });
    const agora = new Date(), minAgora = dia === hoje() ? agora.getHours() * 60 + agora.getMinutes() + 30 : 0;
    for (let m = minutos(S.inicio); m + dur <= minutos(S.fim); m += S.passo) {
      const livre = !ocup.some(([a, b]) => m < b && m + dur > a) && m >= minAgora && !(m < 13 * 60 && m + dur > 12 * 60);
      out.push({ hora: hora(m), livre });
    }
    return out;
  }
  const abertoNoDia = (dia, tipo) => { const w = dataObj(dia).getDay(); if (tipo === "hotel") return true; if (w === 0) return db().config.abreDomingo; return true; };

  /* ---------- formatação ---------- */
  const brl = (n) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const fmtData = (s, comSemana = true) => { const d = dataObj(s); return `${comSemana ? DIAS[d.getDay()] + ", " : ""}${d.getDate()} ${MESES[d.getMonth()]}`; };
  const fmtCurta = (s) => { const d = dataObj(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
  const rel = (s) => { const n = difDias(hoje(), s); return n === 0 ? "hoje" : n === 1 ? "amanhã" : n === -1 ? "ontem" : n > 1 ? `em ${n} dias` : `há ${-n} dias`; };
  const idade = (nasc) => { const a = difDias(nasc, hoje()) / 365.25; return a < 1 ? `${Math.max(1, Math.round(a * 12))} meses` : `${Math.floor(a)} ${Math.floor(a) === 1 ? "ano" : "anos"}`; };
  const desde = (isoStr) => { const m = Math.round((Date.now() - new Date(isoStr)) / 60e3); return m < 1 ? "agora" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };
  const statusVacina = (d) => { const n = difDias(hoje(), d); return n < 0 ? { k: "vencida", t: "Vencida", c: "#c0392b" } : n <= 30 ? { k: "vence", t: `Vence em ${n} d`, c: "#b7791f" } : { k: "ok", t: "Em dia", c: "#2f7d4f" }; };

  window.BF = { db, salvar, resetar, uid, u, hoje, addDias, dataObj, difDias, SERVICOS, PROFISSIONAIS, STATUS, STATUS_PEDIDO, calcularValor, ocupacaoHotel, vagasHotel, ocupacaoCreche, vagasCreche, horariosBanho, abertoNoDia, minutos, hora, brl, fmtData, fmtCurta, rel, idade, desde, statusVacina, DIAS, MESES };
})();
