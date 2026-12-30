"""Recreate the checked-in Chinese index from LightMemo v2.0.1 open data and recipes.
Only regeneration needs opencc-python-reimplemented==0.1.7 and the upstream checkout.
"""
from __future__ import annotations
import csv
import gzip
import io
import subprocess
import unicodedata
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from opencc import OpenCC

HERE = Path(__file__).resolve().parent
VENDOR = HERE.parents[2] / "vendor" / "lightmemo"
SHA = "0af7fa51bb30ffeb02dbd9fa2c9221e96327b7df"
OUT = HERE / "assets" / "chinese_foods.tsv"
CONVERT = OpenCC("t2s")

# Mainland names mapped deliberately to a representative sample. No brand matching.
NAMES = {
    "K01201": "卤蛋|卤鸡蛋|酱卤鸡蛋|卤水蛋", "K01121": "茶叶蛋|茶鸡蛋",
    "K0111101": "水煮蛋|白煮蛋|煮鸡蛋|水煮鸡蛋|白水蛋|鸡蛋|熟鸡蛋",
    "K0111601": "水煮蛋白|熟蛋白", "K0111801": "水煮蛋黄|熟蛋黄",
    "K01503": "蒸蛋", "K0320101": "卤鹌鹑蛋", "K0311101": "水煮鹌鹑蛋",
    "R2400401": "花卷", "R2201501": "包菜水饺|卷心菜水饺", "R2200801": "熟猪肉水饺",
    "R2200901": "熟素水饺", "R4700902": "豆腐|北豆腐|老豆腐|板豆腐",
    "R4701201": "嫩豆腐|南豆腐", "R4700801": "百页豆腐", "R4700401": "豆皮",
    "H1150201": "无糖豆浆|原味无糖豆浆|豆浆无糖|无糖豆奶", "R5000101": "豆浆|甜豆浆",
    "L01021": "鲜牛奶|纯牛奶|牛奶|全脂牛奶|全脂纯牛奶|全脂奶",
    "L0106101": "低脂牛奶|低脂奶", "L0312101": "全脂酸奶", "L0316101": "低脂酸奶",
    "D32004": "苹果|生苹果", "D08001": "香蕉", "D19002": "西瓜", "D11002": "菠萝|凤梨",
    "D15002": "番石榴|芭乐", "D0900101": "牛油果|鳄梨", "D2300101": "桂圆|龙眼",
    "B0700202": "土豆|生土豆|马铃薯|洋芋", "E04001": "白萝卜", "E02001": "胡萝卜|红萝卜",
    "E30001": "包菜|卷心菜|圆白菜|洋白菜|甘蓝", "E74001": "西红柿|番茄",
    "E74004": "圣女果|小番茄|小西红柿", "E75001": "青椒|青甜椒",
    "E6400201": "黄瓜|青瓜|小黄瓜", "E5800402": "西兰花|西蓝花|青花菜",
    "E5800101": "菜花|花菜|花椰菜", "E5300601": "球生菜|圆生菜", "E7700701": "绿豆芽",
    "E62001": "冬瓜", "J04024": "三文鱼|大西洋鲑鱼", "I0306101": "猪里脊|猪里脊肉",
    "R2000101": "干面条|挂面", "A0810101": "燕麦片|干燕麦片",
}


def rows(filename):
    path = f"{SHA}:app/src/main/assets/{filename}.tsv.gz"
    raw = subprocess.check_output(["git", "-C", str(VENDOR), "show", path])
    return list(csv.reader(io.StringIO(gzip.decompress(raw).decode()), delimiter="\t"))[1:]


def text(s):
    return unicodedata.normalize("NFKC", CONVERT.convert(s)).strip()


def main():
    samples, fdc = rows("tfda_macros"), rows("fdc_sr_legacy_macros")
    if len(samples) != 2160 or len(fdc) != 7793:
        raise ValueError("unexpected data snapshot")
    ingredients = {row[0]: [Decimal(s) for s in row[2:6]] for row in fdc}
    catalog = {}
    candidates = defaultdict(set)
    preferred = {}

    def register(key, name, macros, aliases=(), state=""):
        if key in catalog or not name or not 0 <= float(macros[0]) <= 1000:
            raise ValueError(key)
        catalog[key] = (key, name, *macros, state)
        for alias in (name, *aliases):
            if alias:
                candidates[alias].add(key)

    def prefer(key, aliases):
        for name in aliases.split("|"):
            if not name:
                continue
            if preferred.setdefault(name, key) != key:
                raise ValueError(f"ambiguous explicit alias {name}")
            candidates[name].add(key)

    for code, raw, _, kcal, protein, carbs, fat, aliases, state in samples:
        name = text(raw)
        names = [raw, *(text(x) for x in aliases.split(","))]
        if name.endswith("平均值"):
            names.append(name[:-3])
        register("tfda:" + code, name, [kcal, protein, carbs, fat], names, state)
    for code, names in NAMES.items():
        prefer("tfda:" + code, names)

    # Guangzhou health education (see LIGHTMEMO-NOTICE). Energy-only references.
    for name, kcal, aliases in [
        ("熟米饭", 116, "米饭|熟米饭|米饭(蒸)|熟白米饭|白米饭|蒸米饭|蒸饭|白饭|大米饭|白米饭(熟)"),
        ("白馒头", 223, "馒头|白馒头|白面馒头|蒸馒头|馍馍"),
    ]:
        key = "gz:" + name
        register(key, name, [kcal, "", "", ""], state="熟")
        prefer(key, aliases)

    # Exact dish names only. Recipe weights refer to edible mass in 100 g of finished food.
    with (HERE / "data" / "chinese_recipes.tsv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            parts = [p.split(":") for p in r["ingredients"].split(",")]
            if sum(Decimal(g) for _, g in parts) != 100 or any(Decimal(g) <= 0 for _, g in parts):
                raise ValueError(r["name"])
            macros = [sum(ingredients[i][m] * Decimal(g) for i, g in parts) / 100 for m in range(4)]
            key = "recipe:" + r["name"]
            register(key, r["name"], [str(round(v, 3)) for v in macros], state="成品")
            prefer(key, r["name"] + "|" + r["aliases"])
    for fdc_id, names in [("171477", "烤鸡胸肉|熟鸡胸肉|鸡胸肉"), ("171478", "炖鸡胸肉|水煮鸡胸肉")]:
        code = "ingredient:" + fdc_id
        register(code, names.split("|")[0], ingredients[fdc_id], state="熟")
        prefer(code, names)

    selected = defaultdict(list)
    for alias, matches in sorted(candidates.items()):
        if alias in preferred:
            key = preferred[alias]
        elif len(matches) == 1:
            key = next(iter(matches))
        else:
            continue
        if key not in catalog or any(x in alias for x in "|\r\n\t"):
            raise ValueError((alias, key))
        selected[key].append(alias)
    with OUT.open("w", encoding="utf-8", newline="\n") as out:
        out.write("source\tname\tkcal\tprotein\tcarbs\tfat\tstate\tqueries\n")
        for key, fields in catalog.items():
            # Keep every sample addressable by its source ID, even with an ambiguous name.
            out.write("\t".join(map(str, (*fields, "|".join(selected[key])))) + "\n")
    print(len(catalog), "foods,", sum(map(len, selected.values())), "search terms")


if __name__ == "__main__":
    main()
