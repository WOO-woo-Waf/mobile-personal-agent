package com.personal.bridge;

import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.content.Context;
import java.io.*;

public final class CameraProvider extends NarrowProvider {
    static final Uri CAPTURE=Uri.parse("content://com.personal.bridge.camera/capture.jpg");
    static File photo(Context c){return new File(c.getCacheDir(),"capture.jpg");}
    @Override public String getType(Uri uri){return "image/jpeg";}
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
        if(!CAPTURE.equals(uri))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(photo(getContext()),ParcelFileDescriptor.parseMode(mode));
    }
}
