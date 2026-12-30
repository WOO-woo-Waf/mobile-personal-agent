package com.personal.bridge;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.UUID;
import com.personal.bridge.fud.FudStats;

/** Private, offline ledger using Fud AI's published diary item vocabulary and date format. */
public final class FudLedger {
    private final File file;
    private JSONObject db;

    public FudLedger(Context c, boolean trial) {
        File dir = new File(c.getFilesDir(), "fud-ledger");
        if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("Cannot create private ledger directory");
        file = new File(dir, trial ? "ledger.json" : "personal.json");
        try {
            db = file.isFile() ? new JSONObject(new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8)) : fresh();
            normalize(); persist();
        } catch (Exception e) { throw new IllegalStateException("Cannot open private Fud ledger", e); }
    }

    public synchronized JSONObject call(String action, JSONObject params) throws Exception {
        JSONObject before = new JSONObject(db.toString());
        try { return callInner(action, params); }
        catch (Exception e) { db = before; throw e; }
    }

    private JSONObject callInner(String action, JSONObject params) throws Exception {
        if (params == null) params = new JSONObject();
        String date = date(params.optString("date", LocalDate.now().toString()));
        String requestId = params.optString("request_id", "").trim();
        if ("log".equals(action) && !requestId.isEmpty() && db.getJSONObject("requests").has(requestId))
            return snapshot(date);

        if ("today".equals(action)) return snapshot(date);
        if ("week".equals(action)) {
            JSONObject out = snapshot(date); JSONArray days = new JSONArray();
            LocalDate end = LocalDate.parse(date);
            for (int i=6;i>=0;i--) days.put(snapshot(end.minusDays(i).toString()));
            JSONObject balance=energy(end.minusDays(6),end);
            out.put("days", days).put("cumulativeDeficitKcal",balance.getInt("totalDeficitKcal"))
                    .put("equivalentKg",balance.getDouble("equivalentKg")).put("countedDays",balance.getInt("countedDays")); return out;
        }
        if ("export".equals(action)) return exportFud(params.optString("start", date), params.optString("end", date));
        if ("undo".equals(action)) {
            JSONArray undo = db.getJSONArray("undo");
            if (undo.length() > 0) {
                String previous = undo.getString(undo.length()-1);
                JSONArray remaining = new JSONArray(undo.toString()); remaining.remove(remaining.length()-1);
                JSONObject prior = new JSONObject(previous); prior.put("undo", remaining); db = prior;
                normalize(); persist();
            }
            return snapshot(date);
        }

        JSONObject old = new JSONObject(db.toString()); old.remove("undo");
        boolean changed = false;
        if ("log".equals(action)) {
            String name = requiredString(params, "name"); int kcal = requiredInt(params, "kcal", 0, 100000);
            double grams = requiredDouble(params, "grams", 0.000001, 100000);
            JSONObject entry = new JSONObject().put("id", UUID.randomUUID().toString()).put("name", name)
                    .put("kcal", kcal).put("calories", kcal).put("grams", grams).put("quantity_g", grams)
                    .put("count", params.has("count") ? params.getDouble("count") : JSONObject.NULL)
                    .put("time", java.time.LocalTime.now().withNano(0).toString());
            entry.put("kcalPerGram", params.optDouble("kcalPerGram",kcal/grams));
            entry.put("source",params.optString("source","manual"));
            if (params.has("protein_g") && params.has("carbs_g") && params.has("fat_g")) {
                entry.put("protein_g", requiredDouble(params,"protein_g",0,100000)).put("carbs_g",requiredDouble(params,"carbs_g",0,100000)).put("fat_g",requiredDouble(params,"fat_g",0,100000));
            }
            day(date).getJSONArray("entries").put(entry); changed = true;
            if (!requestId.isEmpty()) db.getJSONObject("requests").put(requestId, entry.getString("id"));
        } else if ("update".equals(action)) {
            JSONObject d = day(date); JSONArray a = d.getJSONArray("entries"); int idx = find(a, params.optString("id", ""));
            if (idx < 0 && !params.has("id") && a.length() > 0) idx = a.length()-1;
            if (idx < 0) throw new IllegalArgumentException(params.has("id") ? "Food entry id not found" : "No food entry to update");
            {
                JSONObject e=a.getJSONObject(idx); if (params.has("name")) e.put("name", requiredString(params,"name"));
                if (params.has("kcal")) { int nk=requiredInt(params,"kcal",0,100000); e.put("kcal",nk).put("calories",nk); }
                if (params.has("grams")) { double ng=requiredDouble(params,"grams",0.000001,100000); if (!params.has("kcal")) {
                    double og=e.optDouble("grams",0); if (og > 0) { double rate=e.optDouble("kcalPerGram",e.getDouble("kcal")/og); int nk=(int)Math.round(rate*ng); e.put("kcal",nk).put("calories",nk).put("kcalPerGram",rate); }
                } if(e.has("count")&&!e.isNull("count")){double og=e.optDouble("grams",0);if(og>0)e.put("count",e.getDouble("count")*(ng/og));} e.put("grams",ng).put("quantity_g",ng); }
                if(params.has("kcal"))e.put("kcalPerGram",e.getDouble("kcal")/e.getDouble("grams"));
                changed=true;
            }
        } else if ("body".equals(action)) {
            JSONObject d=day(date); if (params.has("weightKg")) d.put("weightKg", requiredDouble(params,"weightKg",1,1000));
            if (params.has("bodyFat")) d.put("bodyFat", requiredDouble(params,"bodyFat",0,100)); changed=params.has("weightKg")||params.has("bodyFat");
        } else if ("activity".equals(action)) {
            JSONObject d=day(date); if(params.has("steps")) d.put("steps",requiredInt(params,"steps",0,200000));
            if(params.has("expenditure")) d.put("expenditure",requiredDouble(params,"expenditure",0,100000));
            if(params.has("activeKcal")) d.put("activeKcal",requiredDouble(params,"activeKcal",0,100000));
            changed=params.has("steps")||params.has("expenditure")||params.has("activeKcal");
        } else if ("goal".equals(action)) {
            if(params.has("minDeficit")) { if(params.isNull("minDeficit")) db.remove("minDeficit"); else db.put("minDeficit",requiredDouble(params,"minDeficit",0,100000)); }
            if(params.has("maxDeficit")) { if(params.isNull("maxDeficit")) db.remove("maxDeficit"); else db.put("maxDeficit",requiredDouble(params,"maxDeficit",0,100000)); }
            if(db.has("minDeficit") && db.has("maxDeficit") && db.getDouble("minDeficit") > db.getDouble("maxDeficit")) throw new IllegalArgumentException("minDeficit must be <= maxDeficit"); changed=params.has("minDeficit")||params.has("maxDeficit");
        } else throw new IllegalArgumentException("Unknown action: " + action);
        if (changed) {
            db.getJSONArray("undo").put(old.toString());
            while(db.getJSONArray("undo").length()>30) db.getJSONArray("undo").remove(0);
            persist();
        }
        return snapshot(date);
    }

    private JSONObject snapshot(String date) throws Exception {
        JSONObject d=day(date), out=new JSONObject(); JSONArray entries=d.getJSONArray("entries"); int intake=0;
        for(int i=0;i<entries.length();i++) intake += entries.getJSONObject(i).optInt("kcal",0);
        out.put("date",date).put("intake",intake).put("minDeficit",db.has("minDeficit")?db.getDouble("minDeficit"):JSONObject.NULL).put("maxDeficit",db.has("maxDeficit")?db.getDouble("maxDeficit"):JSONObject.NULL)
                .put("expenditure", d.has("expenditure") ? d.getDouble("expenditure") : JSONObject.NULL)
                .put("steps",d.has("steps")?d.getInt("steps"):JSONObject.NULL).put("activeKcal",d.has("activeKcal")?d.getDouble("activeKcal"):JSONObject.NULL)
                .put("weightKg",d.has("weightKg")?d.getDouble("weightKg"):JSONObject.NULL).put("bodyFat",d.has("bodyFat")?d.getDouble("bodyFat"):JSONObject.NULL)
                .put("entries",new JSONArray(entries.toString())).put("canUndo",db.getJSONArray("undo").length()>0);
        if(d.has("expenditure")) out.put("deficit",d.getDouble("expenditure")-intake); else out.put("deficit",JSONObject.NULL);
        JSONObject cumulative=energy(LocalDate.parse(date),LocalDate.parse(date));
        boolean available=cumulative.getInt("countedDays")>0;
        out.put("trial", file.getName().equals("ledger.json"));
        out.put("cumulativeDeficitKcal",available?cumulative.get("totalDeficitKcal"):JSONObject.NULL)
                .put("equivalentKg",available?cumulative.get("equivalentKg"):JSONObject.NULL)
                .put("countedDays",cumulative.get("countedDays"));
        return out;
    }
    private JSONObject energy(LocalDate start,LocalDate end)throws Exception{
        java.util.ArrayList<kotlin.Pair<Long,Integer>> food=new java.util.ArrayList<>();
        java.util.ArrayList<kotlin.Pair<Long,Integer>> spend=new java.util.ArrayList<>();
        JSONObject days=db.getJSONObject("days");
        for(LocalDate d=start;!d.isAfter(end);d=d.plusDays(1)) if(days.has(d.toString())){
            JSONObject day=days.getJSONObject(d.toString()); int kcal=0; JSONArray entries=day.optJSONArray("entries");
            if(entries!=null)for(int i=0;i<entries.length();i++)kcal+=entries.getJSONObject(i).optInt("kcal",0);
            if(kcal>0 && day.has("expenditure")) {
                food.add(new kotlin.Pair<>(d.toEpochDay(),kcal));
                spend.add(new kotlin.Pair<>(d.toEpochDay(),(int)Math.round(day.getDouble("expenditure"))));
            }
        }
        com.personal.bridge.fud.FudEnergySummary s=FudStats.energySummary(food,spend);
        return new JSONObject().put("totalDeficitKcal",s.getTotalDeficitKcal()).put("equivalentKg",s.getEquivalentKg()).put("countedDays",s.getCountedDays()).put("avgExpenditure",s.getAvgExpenditure());
    }
    private JSONObject exportFud(String start,String end)throws Exception{
        LocalDate lo=LocalDate.parse(date(start)),hi=LocalDate.parse(date(end));if(lo.isAfter(hi))throw new IllegalArgumentException("start must be on or before end");
        JSONArray exportedDays=new JSONArray();JSONObject days=db.getJSONObject("days");
        for(LocalDate d=lo;!d.isAfter(hi);d=d.plusDays(1)){
            JSONObject stored=days.optJSONObject(d.toString());if(stored==null)continue;
            JSONArray entries=stored.optJSONArray("entries");JSONArray items=new JSONArray();int kcal=0;double protein=0,carbs=0,fat=0,grams=0;
            if(entries!=null)for(int i=0;i<entries.length();i++){
                JSONObject e=entries.getJSONObject(i);
                if(!e.has("protein_g")||!e.has("carbs_g")||!e.has("fat_g"))throw new IllegalStateException("Fud AI diary export needs protein_g, carbs_g and fat_g for every entry; missing values were not invented for: "+e.optString("name"));
                JSONObject item=new JSONObject().put("entry_id",e.getString("id")).put("name",e.getString("name")).put("quantity_g",r1(e.getDouble("grams"))).put("calories",e.getInt("kcal"))
                        .put("protein_g",r1(e.getDouble("protein_g"))).put("carbs_g",r1(e.getDouble("carbs_g"))).put("fat_g",r1(e.getDouble("fat_g")))
                        .put("time",e.optString("time","12:00")).put("source","manually_edited");
                items.put(item);kcal+=e.getInt("kcal");grams+=e.getDouble("grams");protein+=e.getDouble("protein_g");carbs+=e.getDouble("carbs_g");fat+=e.getDouble("fat_g");
            }
            JSONArray meals=new JSONArray();if(items.length()>0)meals.put(new JSONObject().put("type","other").put("items",items));
            JSONObject macro=new JSONObject().put("calories",kcal).put("protein_g",r1(protein)).put("carbs_g",r1(carbs)).put("fat_g",r1(fat));
            JSONArray weights=new JSONArray();if(stored.has("weightKg"))weights.put(new JSONObject().put("entry_id",UUID.nameUUIDFromBytes(("fud-ledger-weight-"+d).getBytes(StandardCharsets.UTF_8)).toString()).put("time","12:00").put("weight_kg",stored.getDouble("weightKg")));
            exportedDays.put(new JSONObject().put("date",d.toString()).put("totals",macro).put("targets",new JSONObject(macro.toString()).put("calories",0).put("protein_g",0).put("carbs_g",0).put("fat_g",0))
                    .put("remaining",new JSONObject(macro.toString()).put("calories",0).put("protein_g",0).put("carbs_g",0).put("fat_g",0)).put("meals",meals).put("water_entries",new JSONArray()).put("water_total_ml",0).put("weight_entries",weights));
        }
        return new JSONObject().put("export",new JSONObject().put("app","Fud AI").put("format_version","1.7").put("date_range",new JSONObject().put("start",lo.toString()).put("end",hi.toString()))).put("days",exportedDays);
    }
    private JSONObject day(String date) throws Exception { JSONObject days=db.getJSONObject("days"); if(!days.has(date)) days.put(date,new JSONObject().put("entries",new JSONArray())); return days.getJSONObject(date); }
    private static int find(JSONArray a,String id)throws Exception{for(int i=0;i<a.length();i++)if(a.getJSONObject(i).optString("id").equals(id))return i;return -1;}
    private static String requiredString(JSONObject p,String k)throws Exception{String s=p.optString(k,"").trim();if(s.isEmpty())throw new IllegalArgumentException(k+" required");return s;}
    private static int requiredInt(JSONObject p,String k,int lo,int hi)throws Exception{if(!p.has(k)||p.isNull(k))throw new IllegalArgumentException(k+" required");int v=p.getInt(k);if(v<lo||v>hi)throw new IllegalArgumentException(k+" out of range");return v;}
    private static double requiredDouble(JSONObject p,String k,double lo,double hi)throws Exception{if(!p.has(k)||p.isNull(k))throw new IllegalArgumentException(k+" required");double v=p.getDouble(k);if(!Double.isFinite(v)||v<lo||v>hi)throw new IllegalArgumentException(k+" out of range");return v;}
    private static String date(String s){try{return LocalDate.parse(s).toString();}catch(DateTimeParseException e){throw new IllegalArgumentException("date must be yyyy-MM-dd");}}
    private static double r1(double value){return Math.round(value*10.0)/10.0;}
    private static JSONObject fresh()throws Exception{return new JSONObject().put("version",1).put("days",new JSONObject()).put("requests",new JSONObject()).put("undo",new JSONArray());}
    private void normalize()throws Exception{if(!db.has("days"))db.put("days",new JSONObject());if(!db.has("requests"))db.put("requests",new JSONObject());if(!db.has("undo"))db.put("undo",new JSONArray());}
    private void persist()throws Exception{File tmp=new File(file.getParentFile(),"ledger.json.tmp");try(FileOutputStream out=new FileOutputStream(tmp)){out.write(db.toString().getBytes(StandardCharsets.UTF_8));out.getFD().sync();}Files.move(tmp.toPath(),file.toPath(),StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}
}
