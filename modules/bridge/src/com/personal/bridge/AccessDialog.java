package com.personal.bridge;

import android.app.Activity;
import android.app.AlertDialog;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/** Configure a user's own HTTPS provider. No credential or endpoint is bundled. */
final class AccessDialog {
    private final Activity host;
    private final Vault vault;
    private final Runnable done;
    private AlertDialog dialog;

    AccessDialog(Activity host, Vault vault, Runnable done) {
        this.host = host;
        this.vault = vault;
        this.done = done;
    }

    private EditText field(LinearLayout parent, String label, String hint, String value, int type) {
        TextView title = new TextView(host);
        title.setText(label);
        title.setPadding(0, 18, 0, 0);
        parent.addView(title);
        EditText input = new EditText(host);
        input.setSingleLine();
        input.setInputType(type);
        input.setHint(hint);
        input.setText(value);
        input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        parent.addView(input);
        return input;
    }

    void show() {
        ScrollView scroll = new ScrollView(host);
        LinearLayout box = new LinearLayout(host);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(host.getResources().getDisplayMetrics().density * 22);
        box.setPadding(pad, pad / 2, pad, pad / 3);
        scroll.addView(box);
        TextView state = new TextView(host);
        state.setText((vault.configured() ? "模型已配置。保存时请重新输入密钥。" : "模型未配置。仍可查看账本和修改已有记录。")
            + "\n\n对话、相关记录和你选择识别的照片会发送给下方服务。请核对服务地址，使用自己的密钥。");
        box.addView(state);
        int text = InputType.TYPE_CLASS_TEXT;
        EditText endpoint = field(box, "Chat Completions 完整地址", "https://…/v1/chat/completions",
            vault.endpoint(), text | InputType.TYPE_TEXT_VARIATION_URI);
        EditText model = field(box, "模型名称", "支持图片与工具调用的模型 ID", vault.model(),
            text | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        EditText key = field(box, "API Key", "仅保存在本机", "", text | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        HealthCore health = HealthCore.get(host);
        Button switchBook = new Button(host);
        switchBook.setText(health.isTrial() ? "切换到个人账本" : "切换到演示账本");
        switchBook.setOnClickListener(v -> {
            health.select(!health.isTrial());
            close();
            toast(health.isTrial() ? "已切换到演示账本" : "已切换到个人账本");
        });
        box.addView(switchBook);
        TextView source = new TextView(host);
        source.setText("轻盈 v0.1.0 · AGPL-3.0-only\n查看源码和第三方许可");
        source.setPadding(0, 24, 0, 16);
        source.setOnClickListener(v -> {
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW,
                android.net.Uri.parse("https://github.com/WOO-woo-Waf/mobile-personal-agent/tree/v0.1.0"));
            try { host.startActivity(i); }
            catch (android.content.ActivityNotFoundException e) { toast("未找到浏览器"); }
        });
        box.addView(source);
        Button credits = new Button(host);
        credits.setText("中式食物库来源与授权");
        credits.setOnClickListener(v -> {
            try (java.io.InputStream in = host.getAssets().open("light/LIGHTMEMO-NOTICE.txt");
                 java.util.Scanner scanner = new java.util.Scanner(in,"UTF-8").useDelimiter("\\A")) {
                new AlertDialog.Builder(host).setTitle("食物数据与识别").setMessage(scanner.next())
                    .setPositiveButton("返回",null).show();
            } catch (Exception ex) { toast("请从源码页面查看第三方许可。"); }
        });
        box.addView(credits);
        dialog = new AlertDialog.Builder(host).setTitle("账本与模型设置").setView(scroll)
            .setNegativeButton("返回", null).setPositiveButton("保存", null)
            .setNeutralButton(vault.configured() ? "移除密钥" : null, (d,b) -> {
                try { vault.clear(); toast("已移除模型配置"); }
                catch (Exception e) { toast("移除失败"); }
            }).create();
        dialog.setOnDismissListener(d -> { key.setText(""); done.run(); });
        dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            try {
                vault.put(endpoint.getText().toString().trim(), model.getText().toString().trim(),
                    key.getText().toString().trim());
                dialog.dismiss();
                toast("已保存模型配置");
            } catch (IllegalArgumentException e) { toast(e.getMessage()); }
            catch (Exception e) { toast("配置保存失败，请重试。"); }
        });
    }
    private void toast(String msg) { Toast.makeText(host, msg, Toast.LENGTH_LONG).show(); }
    void close() { if(dialog != null && dialog.isShowing()) dialog.dismiss(); }
}
