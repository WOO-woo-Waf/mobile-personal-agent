package com.personal.bridge;

import java.io.BufferedReader;
import java.io.IOException;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.Map;

/** Deterministic, exact Chinese names only. A label is handled separately and takes priority. */
final class ChineseFoodTable {
    static final class Food {
        final String code, name, state;
        final double kcal;
        final Double protein, carbs, fat;
        Food(String[] row) {
            code = row[0]; name = row[1]; kcal = Double.parseDouble(row[2]);
            protein = optional(row[3]); carbs = optional(row[4]); fat = optional(row[5]);
            state = row[6];
        }
        private static Double optional(String s) { return s.isEmpty() ? null : Double.valueOf(s); }
        String reference() {
            String origin = code.startsWith("recipe:") ? "中式配方估算，油量和配比会影响结果"
                : code.startsWith("gz:") ? "广州健康科普参考"
                : code.startsWith("ingredient:") ? "USDA 食材参考" : "TFDA 食品营养样品";
            return origin + " · " + name + (state.isEmpty() ? "" : "（"+state+"）")
                + "，每 100 克约 " + Math.round(kcal) + " 千卡。";
        }
    }
    private final Map<String,Food> index = new HashMap<>();
    private static String key(String raw) {
        return Normalizer.normalize(raw, Normalizer.Form.NFKC).replaceAll("\\s+", "");
    }
    ChineseFoodTable(BufferedReader reader) throws IOException {
        if (!"source\tname\tkcal\tprotein\tcarbs\tfat\tstate\tqueries".equals(reader.readLine()))
            throw new IOException("Unsupported Chinese food table");
        String line;
        while ((line = reader.readLine()) != null) {
            String[] row = line.split("\\t", -1);
            if (row.length != 8) throw new IOException("Invalid Chinese food row");
            Food food = new Food(row);
            index.put(food.code, food);
            for (String alias : row[7].split("\\|")) {
                if (alias.isEmpty()) continue;
                String k = key(alias);
                // Never break an alias tie by input order.
                if (index.containsKey(k) && index.get(k) != food) index.put(k, null);
                else index.put(k, food);
            }
        }
        if (index.isEmpty()) throw new IOException("No Chinese food rows");
    }
    Food match(String raw) { return raw == null ? null : index.get(key(raw)); }
}
