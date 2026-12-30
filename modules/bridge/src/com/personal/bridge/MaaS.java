package com.personal.bridge;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.util.Base64;
import java.io.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class MaaS {
    private final Vault vault;
    MaaS(Vault vault){ this.vault=vault; }

    private JSONObject post(JSONObject body) throws Exception {
        final HttpsURLConnection conn;
        synchronized(vault){
            if(!vault.configured())throw new IllegalArgumentException("请先在设置中配置模型服务。");
            conn=(HttpsURLConnection)Vault.validateEndpoint(vault.endpoint()).openConnection();
            body.put("model",vault.model());
            conn.setRequestProperty("Authorization","Bearer "+vault.read());
        }
        try {
            conn.setRequestMethod("POST"); conn.setInstanceFollowRedirects(false);
            conn.setUseCaches(false); conn.setConnectTimeout(12000); conn.setReadTimeout(55000);
            conn.setRequestProperty("Content-Type","application/json; charset=utf-8");
            conn.setDoOutput(true);
            byte[] request=body.toString().getBytes(StandardCharsets.UTF_8);
            conn.setFixedLengthStreamingMode(request.length);
            try(OutputStream out=conn.getOutputStream()){out.write(request);}
            int code=conn.getResponseCode();
            if(code!=200)throw new IllegalArgumentException("模型请求 HTTP "+code+"。未写入，请检查网络与授权。");
            StringBuilder response=new StringBuilder();
            try(BufferedReader r=new BufferedReader(new InputStreamReader(conn.getInputStream(),StandardCharsets.UTF_8))){
                String line;
                while((line=r.readLine())!=null){
                    if(response.length()+line.length()>2000000)throw new IOException("oversized");
                    response.append(line);
                }
            }
            JSONObject data=new JSONObject(response.toString());
            // Compatible providers can resolve a user-selected model alias to a dated name.
            return data.getJSONArray("choices").getJSONObject(0).getJSONObject("message");
        } finally {conn.disconnect();}
    }

    static JSONObject msg(String role,Object value)throws JSONException {
        return new JSONObject().put("role",role).put("content",value);
    }

    JSONObject complete(JSONArray messages, JSONArray tools)throws Exception {
        JSONObject body=new JSONObject().put("stream",false)
                .put("messages",messages).put("max_tokens",2300).put("temperature",0.1);
        if(tools!=null)body.put("tools",tools).put("tool_choice","auto");
        return post(body);
    }

    String vision(Context c,Uri uri,String prompt)throws Exception {
        ImageDecoder.Source src=ImageDecoder.createSource(c.getContentResolver(),uri);
        Bitmap bitmap=ImageDecoder.decodeBitmap(src,(dec,info,source)->{
            int w=info.getSize().getWidth(),h=info.getSize().getHeight();
            double scale=Math.min(1.0,1600.0/Math.max(w,h));
            dec.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            dec.setTargetSize(Math.max(1,(int)(w*scale)),Math.max(1,(int)(h*scale)));
        });
        ByteArrayOutputStream buffer=new ByteArrayOutputStream();
        try{ if(!bitmap.compress(Bitmap.CompressFormat.JPEG,90,buffer))throw new IOException("bad image");}
        finally{bitmap.recycle();}
        String encoded=Base64.encodeToString(buffer.toByteArray(),Base64.NO_WRAP);
        JSONArray input=new JSONArray().put(new JSONObject().put("type","text").put("text",prompt))
                .put(new JSONObject().put("type","image_url").put("image_url",
                        new JSONObject().put("url","data:image/jpeg;base64,"+encoded)));
        return complete(new JSONArray().put(msg("user",input)),null).getString("content");
    }
}
