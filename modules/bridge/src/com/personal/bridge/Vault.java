package com.personal.bridge;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

final class Vault {
    private static final String ALIAS = "personal.maas.token.v1";
    private final SharedPreferences prefs;
    Vault(Context ctx) { prefs = ctx.getSharedPreferences("access", Context.MODE_PRIVATE); }
    synchronized boolean configured() {
        return prefs.contains("sealed") && !endpoint().isEmpty() && !model().isEmpty();
    }
    String endpoint() { return prefs.getString("endpoint",""); }
    String model() { return prefs.getString("model",""); }
    static java.net.URL validateEndpoint(String value) {
        try {
            java.net.URI uri = new java.net.URI(value);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost()==null ||
                uri.getUserInfo()!=null || uri.getQuery()!=null || uri.getFragment()!=null ||
                !uri.getPath().endsWith("/chat/completions")) throw new IllegalArgumentException();
            return uri.toURL();
        } catch(Exception ex) {
            throw new IllegalArgumentException("请填写以 /chat/completions 结尾的 HTTPS 地址，不含密钥和查询参数。");
        }
    }
    private byte[] context(String endpoint, String model) {
        return (endpoint+"\n"+model).getBytes(StandardCharsets.UTF_8);
    }
    private SecretKey get(boolean create) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS)) return (SecretKey)ks.getKey(ALIAS, null);
        if (!create) throw new IllegalStateException("请重新配置模型服务。");
        KeyGenerator gen = KeyGenerator.getInstance("AES","AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return gen.generateKey();
    }
    synchronized void put(String endpoint, String model, String token) throws Exception {
        validateEndpoint(endpoint);
        if (model.isEmpty() || model.length()>256 || model.indexOf('\n')>=0 || model.indexOf('\r')>=0)
            throw new IllegalArgumentException("请核对模型名称。");
        if (token.length()<10 || token.length()>3000 || !token.matches("[!-~]+")) throw new IllegalArgumentException("密钥格式不正确。");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, get(true));
        c.updateAAD(context(endpoint,model));
        byte[] data = c.doFinal(token.getBytes(StandardCharsets.UTF_8));
        if (!prefs.edit().putString("endpoint",endpoint).putString("model",model).putString("iv",Base64.encodeToString(c.getIV(),2))
            .putString("sealed",Base64.encodeToString(data,2)).commit()) throw new IllegalStateException("未保存配置。");
    }
    synchronized String read() throws Exception {
        if (!configured()) throw new IllegalArgumentException("请先在设置中连接模型服务。");
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,get(false),new GCMParameterSpec(128,Base64.decode(prefs.getString("iv",""),2)));
        c.updateAAD(context(endpoint(),model()));
        byte[] raw=c.doFinal(Base64.decode(prefs.getString("sealed",""),2));
        try {return new String(raw,StandardCharsets.UTF_8);} finally {Arrays.fill(raw,(byte)0);}
    }
    synchronized void clear() throws Exception {
        prefs.edit().clear().commit();
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS);
    }
}
