// Lógica pura do Painel da Reforma: parsing de CSV e cálculos.
// Sem dependências; usada tanto pelo navegador (app.js) quanto pelos testes.

/**
 * Converte texto CSV (separado por vírgula, primeira linha = cabeçalho)
 * em um array de objetos. Suporta campos entre aspas com vírgulas dentro.
 */
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const src = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const lines = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (lines.length === 0) return [];
  const headers = lines[0].map((h) => h.trim());
  return lines.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? "").trim();
    });
    return obj;
  });
}

function toNumber(value) {
  const n = Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** Normaliza uma linha financeira (valor / valor_pago) para números. */
export function normalizeMoneyRow(row) {
  const valor = toNumber(row.valor);
  const valorPago = Math.min(Math.max(toNumber(row.valor_pago), 0), valor);
  return { ...row, valor, valor_pago: valorPago, saldo: valor - valorPago };
}

/** Totais de uma categoria: previsto, pago e saldo a pagar. */
export function summarizeCategory(rows) {
  const normalized = rows.map(normalizeMoneyRow);
  const total = normalized.reduce((sum, r) => sum + r.valor, 0);
  const pago = normalized.reduce((sum, r) => sum + r.valor_pago, 0);
  return { rows: normalized, total, pago, saldo: total - pago };
}

/**
 * Resumo geral a partir das três categorias financeiras.
 * @param {{empreiteiro: object[], prestadores: object[], materiais: object[]}} data
 */
export function summarizeAll(data) {
  const categorias = {
    empreiteiro: summarizeCategory(data.empreiteiro ?? []),
    prestadores: summarizeCategory(data.prestadores ?? []),
    materiais: summarizeCategory(data.materiais ?? []),
  };
  const total = Object.values(categorias).reduce((s, c) => s + c.total, 0);
  const pago = Object.values(categorias).reduce((s, c) => s + c.pago, 0);
  return {
    categorias,
    total,
    pago,
    saldo: total - pago,
    percentualPago: total > 0 ? (pago / total) * 100 : 0,
  };
}

/**
 * Percentual geral da obra: média dos percentuais das etapas,
 * ponderada pela coluna "peso" (se os pesos somarem zero, usa média simples).
 */
export function overallProgress(etapas) {
  if (!etapas || etapas.length === 0) return 0;
  const items = etapas.map((e) => ({
    percentual: Math.min(Math.max(toNumber(e.percentual), 0), 100),
    peso: toNumber(e.peso),
  }));
  const pesoTotal = items.reduce((s, i) => s + i.peso, 0);
  if (pesoTotal <= 0) {
    return items.reduce((s, i) => s + i.percentual, 0) / items.length;
  }
  return items.reduce((s, i) => s + i.percentual * i.peso, 0) / pesoTotal;
}

/** Status derivado dos valores: pago, parcial ou pendente. */
export function statusOf(row) {
  const { valor, valor_pago } = normalizeMoneyRow(row);
  if (valor_pago >= valor && valor > 0) return "pago";
  if (valor_pago > 0) return "parcial";
  return "pendente";
}

export function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
