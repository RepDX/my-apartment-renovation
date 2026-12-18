import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseCSV,
  summarizeCategory,
  summarizeAll,
  overallProgress,
  statusOf,
} from "../src/renovation.js";

function lerCSV(nome) {
  return parseCSV(readFileSync(new URL(`../data/${nome}`, import.meta.url), "utf8"));
}

test("parseCSV lê cabeçalho e linhas, inclusive campos entre aspas", () => {
  const rows = parseCSV('nome,valor\n"Item, com vírgula",10\nOutro,20\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].nome, "Item, com vírgula");
  assert.equal(rows[1].valor, "20");
});

test("summarizeCategory soma previsto, pago e saldo", () => {
  const cat = summarizeCategory([
    { valor: "1000", valor_pago: "1000" },
    { valor: "500", valor_pago: "200" },
    { valor: "300", valor_pago: "0" },
  ]);
  assert.equal(cat.total, 1800);
  assert.equal(cat.pago, 1200);
  assert.equal(cat.saldo, 600);
});

test("valor_pago acima do valor é limitado ao valor", () => {
  const cat = summarizeCategory([{ valor: "100", valor_pago: "999" }]);
  assert.equal(cat.pago, 100);
  assert.equal(cat.saldo, 0);
});

test("statusOf deriva pago, parcial e pendente", () => {
  assert.equal(statusOf({ valor: 100, valor_pago: 100 }), "pago");
  assert.equal(statusOf({ valor: 100, valor_pago: 40 }), "parcial");
  assert.equal(statusOf({ valor: 100, valor_pago: 0 }), "pendente");
});

test("overallProgress é média ponderada pelo peso das etapas", () => {
  const pct = overallProgress([
    { percentual: "100", peso: "1" },
    { percentual: "50", peso: "1" },
    { percentual: "0", peso: "2" },
  ]);
  assert.equal(pct, 37.5);
  assert.equal(overallProgress([]), 0);
});

test("planilha fictícia: totais por categoria e geral batem", () => {
  const resumo = summarizeAll({
    empreiteiro: lerCSV("empreiteiro.csv"),
    prestadores: lerCSV("prestadores.csv"),
    materiais: lerCSV("materiais.csv"),
  });

  assert.equal(resumo.categorias.empreiteiro.total, 12000);
  assert.equal(resumo.categorias.empreiteiro.pago, 6000);
  assert.equal(resumo.categorias.empreiteiro.saldo, 6000);

  assert.equal(resumo.categorias.prestadores.total, 6150);
  assert.equal(resumo.categorias.prestadores.pago, 3200);
  assert.equal(resumo.categorias.prestadores.saldo, 2950);

  assert.equal(resumo.categorias.materiais.total, 11570);
  assert.equal(resumo.categorias.materiais.pago, 6445);
  assert.equal(resumo.categorias.materiais.saldo, 5125);

  assert.equal(resumo.total, 29720);
  assert.equal(resumo.pago, 15645);
  assert.equal(resumo.saldo, 14075);
  assert.equal(resumo.pago + resumo.saldo, resumo.total);
});

test("planilha fictícia: andamento geral das etapas", () => {
  const etapas = lerCSV("etapas.csv");
  assert.equal(etapas.length, 10);
  assert.ok(Math.abs(overallProgress(etapas) - 52.75) < 1e-9);
});
