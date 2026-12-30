package com.personal.bridge;

import android.app.Activity;
import android.os.Bundle;

/** Open the app process after an upgrade on Android versions that defer provider startup.
 * No commands, data or authentication are accepted here. */
public final class StartActivity extends Activity {
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        finish();
    }
}
