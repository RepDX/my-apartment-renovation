#!/usr/bin/env python3
"""Gera data/controle-de-obra-ficticio.xlsx a partir dos CSVs fictícios em data/.

Requer openpyxl (pip install openpyxl). Os CSVs são a fonte que o painel lê;
o .xlsx é só a mesma planilha fictícia em formato Excel, para abrir/editar.
"""
import csv
from pathlib import Path

from openpyxl import Workbook

ROOT = Path(__file__).resolve().parent.parent
TABS = {
    "Etapas": "etapas.csv",
    "Empreiteiro": "empreiteiro.csv",
    "Prestadores": "prestadores.csv",
    "Materiais": "materiais.csv",
}

wb = Workbook()
ws = wb.active
ws.title = "LEIA-ME"
ws["A1"] = "Dados fictícios de demonstração — nenhum valor real."
ws["A2"] = "Nomes, valores e datas inventados. O painel lê os CSVs em data/, não este arquivo."

for tab, filename in TABS.items():
    sheet = wb.create_sheet(tab)
    with open(ROOT / "data" / filename, newline="", encoding="utf-8") as f:
        for row in csv.reader(f):
            sheet.append(row)

out = ROOT / "data" / "controle-de-obra-ficticio.xlsx"
wb.save(out)
print(f"Gerado: {out}")
