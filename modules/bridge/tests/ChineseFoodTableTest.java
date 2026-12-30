package com.personal.bridge;

import java.nio.file.Files;
import java.nio.file.Path;

public class ChineseFoodTableTest {
    public static void main(String[] args) throws Exception {
        ChineseFoodTable foods;
        try (var r = Files.newBufferedReader(Path.of(args[0]))) { foods = new ChineseFoodTable(r); }
        check(foods, "米饭（蒸）", 180, 209, "gz:");
        check(foods, "蒸米饭", 180, 209, "gz:");
        check(foods, "白馒头", 100, 223, "gz:");
        check(foods, "卤蛋", 50, 92, "tfda:");
        check(foods, "茶叶蛋", 100, 145, "tfda:");
        check(foods, "无糖豆浆", 200, 70, "tfda:");
        check(foods, "豆浆", 200, 120, "tfda:");
        check(foods, "番茄炒鸡蛋", 150, 166, "recipe:");
        check(foods, "青椒肉丝", 160, 203, "recipe:");
        check(foods, "水煮蛋", 100, 144, "tfda:");
        if (foods.match("熟米饭").protein != null) throw new AssertionError("missing macro was invented");
        for (String unknown : new String[]{"大米先生米饭", "某品牌卤蛋", "青椒肉丝盖饭", "新包装", ""})
            if (foods.match(unknown) != null) throw new AssertionError("unexpected match " + unknown);
        int count = 0;
        try (var rows = Files.lines(Path.of(args[0]))) {
            for (var line : (Iterable<String>)rows.skip(1)::iterator) {
                String[] row = line.split("\\t", -1);
                if (foods.match(row[0]) == null) throw new AssertionError(row[0]);
                for (String term : row[7].split("\\|")) {
                    if (term.isBlank()) continue;
                    var found = foods.match(term);
                    if (found == null || !found.code.equals(row[0])) throw new AssertionError(term);
                    count++;
                }
            }
        }
        System.out.println("Checked " + count + " search terms, energy examples and unknown names");
    }
    private static void check(ChineseFoodTable table, String query, double grams, long expected, String type) {
        var food = table.match(query);
        if (food == null || !food.code.startsWith(type) || Math.round(food.kcal * grams / 100) != expected)
            throw new AssertionError(query);
        System.out.println(query + " " + grams + " g = " + expected + " kcal / " + food.reference());
    }
}
