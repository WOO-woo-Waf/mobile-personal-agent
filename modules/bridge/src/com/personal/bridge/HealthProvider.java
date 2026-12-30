package com.personal.bridge;

import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import java.util.Arrays;
import org.json.*;

abstract class NarrowProvider extends ContentProvider {
    @Override public boolean onCreate(){return true;}
    @Override public Cursor query(Uri u,String[] p,String sel,String[] args,String order){return null;}
    @Override public String getType(Uri u){return null;}
    @Override public Uri insert(Uri u,ContentValues c){throw new UnsupportedOperationException();}
    @Override public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
    @Override public int update(Uri u,ContentValues c,String s,String[] a){throw new UnsupportedOperationException();}
}

public final class HealthProvider extends NarrowProvider {
    private static final String OPERIT="com.ai.assistance.operit";
    private static final String CERT="70f26fd71ffd15188da19095c511af595bdd872328d5a1a49d69849af3eb0d0a";
    @Override public Bundle call(String action,String arg,Bundle extras){
        Context ctx=getContext();
        byte[] digest=new byte[32];
        for(int i=0;i<32;i++)digest[i]=(byte)Integer.parseInt(CERT.substring(i*2,i*2+2),16);
        PackageManager pm=ctx.getPackageManager();
        if(!OPERIT.equals(getCallingPackage())||!pm.hasSigningCertificate(
            Binder.getCallingUid(),digest,PackageManager.CERT_INPUT_SHA256))
            throw new SecurityException("Operit signature required");
        if(!Arrays.asList("log","update","undo","body","activity","goal","today","week","lookup","favorite").contains(action)
              || (arg!=null&&arg.length()>4096))throw new IllegalArgumentException("Action not allowed");
        Bundle output=new Bundle();
        try{
            JSONObject p=arg==null||arg.isEmpty()?new JSONObject():new JSONObject(arg);
            output.putString("json",HealthCore.get(ctx).perform(action,p,false).toString());
        }catch(Exception err){ output.putString("json",HealthCore.error(action,err).toString());}
        return output;
    }
}
