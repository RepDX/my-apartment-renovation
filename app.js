import {
  parseCSV,
  summarizeAll,
  overallProgress,
  statusOf,
  formatBRL,
} from "./src/renovation.js";

const FONTES = {
  etapas: "data/etapas.csv",
  empreiteiro: "data/empreiteiro.csv",
  prestadores: "data/prestadores.csv",
  materiais: "data/materiais.csv",
};

const ROTULOS_CATEGORIA = {
  empreiteiro: "Empreiteiro",
  prestadores: "Prestadores de serviço",
  materiais: "Materiais",
};

function escapar(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatarData(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : escapar(iso);
}

function selo(row) {
  const status = statusOf(row);
  return `<span class="selo ${status}">${status}</span>`;
}

async function carregarCSV(caminho) {
  const resposta = await fetch(caminho);
  if (!resposta.ok) throw new Error(`Não foi possível carregar ${caminho} (${resposta.status})`);
  return parseCSV(await resposta.text());
}

function renderizarResumo(resumo, percentualObra) {
  const cards = [
    { rotulo: "Total previsto", valor: formatBRL(resumo.total), detalhe: "empreiteiro + prestadores + materiais" },
    { rotulo: "Já pago", valor: formatBRL(resumo.pago), detalhe: `${resumo.percentualPago.toFixed(1).replace(".", ",")}% do total` },
    { rotulo: "Ainda falta pagar", valor: formatBRL(resumo.saldo), detalhe: "saldo em aberto (fictício)" },
    { rotulo: "Obra concluída", valor: `${percentualObra.toFixed(1).replace(".", ",")}%`, detalhe: "média ponderada das etapas" },
  ];
  document.getElementById("cards").innerHTML = cards
    .map(
      (c) => `<div class="card">
        <div class="rotulo">${c.rotulo}</div>
        <div class="valor">${c.valor}</div>
        <div class="detalhe">${c.detalhe}</div>
      </div>`,
    )
    .join("");
  document.getElementById("percentual-geral").textContent =
    `${percentualObra.toFixed(1).replace(".", ",")}%`;
  document.getElementById("barra-geral").style.width = `${percentualObra}%`;
}

function renderizarCategorias(resumo) {
  const linhas = Object.entries(resumo.categorias).map(
    ([chave, cat]) => `<tr>
      <td>${ROTULOS_CATEGORIA[chave]}</td>
      <td class="numero">${formatBRL(cat.total)}</td>
      <td class="numero">${formatBRL(cat.pago)}</td>
      <td class="numero">${formatBRL(cat.saldo)}</td>
    </tr>`,
  );
  linhas.push(`<tr class="total">
    <td>Total geral</td>
    <td class="numero">${formatBRL(resumo.total)}</td>
    <td class="numero">${formatBRL(resumo.pago)}</td>
    <td class="numero">${formatBRL(resumo.saldo)}</td>
  </tr>`);
  document.getElementById("tabela-categorias").innerHTML = `
    <thead><tr><th>Categoria</th><th class="numero">Previsto</th><th class="numero">Pago</th><th class="numero">Saldo</th></tr></thead>
    <tbody>${linhas.join("")}</tbody>`;
}

function renderizarEtapas(etapas) {
  document.getElementById("etapas").innerHTML = etapas
    .map((e) => {
      const pct = Math.min(Math.max(Number(e.percentual) || 0, 0), 100);
      return `<div class="etapa${pct >= 100 ? " concluida" : ""}">
        <div class="etapa-cabecalho"><span>${escapar(e.etapa)}</span><strong>${pct}%</strong></div>
        <div class="barra" aria-hidden="true"><div class="barra-preenchimento" style="width:${pct}%"></div></div>
      </div>`;
    })
    .join("");
}

function tabelaFinanceira(id, colunas, linhas, total) {
  document.getElementById(id).innerHTML = `
    <thead><tr>${colunas.map((c) => `<th${c.numero ? ' class="numero"' : ""}>${c.titulo}</th>`).join("")}</tr></thead>
    <tbody>
      ${linhas.join("")}
      <tr class="total"><td colspan="${colunas.length - 3}">Total da categoria</td>
        <td class="numero">${formatBRL(total.total)}</td>
        <td class="numero">${formatBRL(total.pago)}</td>
        <td class="numero">${formatBRL(total.saldo)}</td></tr>
    </tbody>`;
}

function celulasFinanceiras(row) {
  return `<td class="numero">${formatBRL(row.valor)}</td>
    <td class="numero">${formatBRL(row.valor_pago)}</td>
    <td class="numero">${formatBRL(row.saldo)}</td>`;
}

async function iniciar() {
  try {
    const [etapas, empreiteiro, prestadores, materiais] = await Promise.all([
      carregarCSV(FONTES.etapas),
      carregarCSV(FONTES.empreiteiro),
      carregarCSV(FONTES.prestadores),
      carregarCSV(FONTES.materiais),
    ]);

    const resumo = summarizeAll({ empreiteiro, prestadores, materiais });
    renderizarResumo(resumo, overallProgress(etapas));
    renderizarCategorias(resumo);
    renderizarEtapas(etapas);

    const colunasValor = [
      { titulo: "Valor", numero: true },
      { titulo: "Pago", numero: true },
      { titulo: "Saldo", numero: true },
    ];

    tabelaFinanceira(
      "tabela-empreiteiro",
      [{ titulo: "Parcela" }, { titulo: "Responsável" }, { titulo: "Vencimento" }, { titulo: "Status" }, ...colunasValor],
      resumo.categorias.empreiteiro.rows.map(
        (r) => `<tr><td>${escapar(r.descricao)}</td><td>${escapar(r.responsavel)}</td>
          <td>${formatarData(r.vencimento)}</td><td>${selo(r)}</td>${celulasFinanceiras(r)}</tr>`,
      ),
      resumo.categorias.empreiteiro,
    );

    tabelaFinanceira(
      "tabela-prestadores",
      [{ titulo: "Serviço" }, { titulo: "Prestador" }, { titulo: "Data" }, { titulo: "Status" }, ...colunasValor],
      resumo.categorias.prestadores.rows.map(
        (r) => `<tr><td>${escapar(r.servico)}</td><td>${escapar(r.prestador)}</td>
          <td>${formatarData(r.data)}</td><td>${selo(r)}</td>${celulasFinanceiras(r)}</tr>`,
      ),
      resumo.categorias.prestadores,
    );

    tabelaFinanceira(
      "tabela-materiais",
      [{ titulo: "Item" }, { titulo: "Loja" }, { titulo: "Qtd." }, { titulo: "Data" }, { titulo: "Status" }, ...colunasValor],
      resumo.categorias.materiais.rows.map(
        (r) => `<tr><td>${escapar(r.item)}</td><td>${escapar(r.loja)}</td>
          <td>${escapar(r.quantidade)} ${escapar(r.unidade)}</td>
          <td>${formatarData(r.data)}</td><td>${selo(r)}</td>${celulasFinanceiras(r)}</tr>`,
      ),
      resumo.categorias.materiais,
    );
  } catch (erro) {
    const el = document.getElementById("erro");
    el.hidden = false;
    el.textContent =
      "Não foi possível carregar a planilha fictícia (data/*.csv). " +
      "Sirva a pasta com um servidor local — por exemplo: python3 -m http.server — " +
      "porque o navegador bloqueia a leitura dos CSVs ao abrir o arquivo direto (file://). " +
      `Detalhe: ${erro.message}`;
  }
}

iniciar();
