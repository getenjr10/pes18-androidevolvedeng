package com.pes18.androidevolved;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;

/** El lanzador, con el estilo de los otros ports: carpetas y JUGAR a la izquierda, opciones y driver a la derecha. */
public final class LauncherActivity extends Activity {
    private static final int PICK_DRIVER = 1, ASK_ACCESS = 2, ACCENT = 0xFFFF3B30;
    static final String CHANNEL = "https://www.youtube.com/@daniel54bhp";
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextView status, modsStatus; private Button play, access; private LinearLayout folders, options;
    private boolean probing;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(build());
        immersive();
    }
    @Override protected void onResume() {
        super.onResume(); refresh();
        String crash = Diagnostics.unreportedCrash(this); if (crash == null) return;
        Diagnostics.acknowledge(this);
        if (GpuDrivers.diedStarting(this) && GpuDrivers.tryOther(this)) {
            refresh();
            new AlertDialog.Builder(this).setTitle("El juego se cerró al arrancar").setMessage("La próxima vez se usará otro driver de la GPU: " + GpuDrivers.describe(this) + ". Vuelve a tocar JUGAR.")
                .setPositiveButton("Entendido", null).setNeutralButton("Reportar", (d, w) -> report(crash)).show();
            return;
        }
        new AlertDialog.Builder(this).setTitle("El juego se cerró").setMessage(crash + ".\n\n¿Quieres enviar las líneas de error a GitHub para que se pueda corregir?")
            .setPositiveButton("Reportar", (d, w) -> report(crash)).setNegativeButton("Ahora no", null).show();
    }
    /** Opens GitHub's new issue with the error lines written; the whole log waits on the clipboard. */
    private void report(String what) {
        Toast.makeText(this, "Preparando el registro…", Toast.LENGTH_SHORT).show();
        android.content.Context app = getApplicationContext();
        new Thread(() -> {
            Diagnostics.Issue issue; try { issue = Diagnostics.issue(app, what); }
            catch (RuntimeException e) { android.util.Log.e("PES18", "report", e); main.post(() -> Toast.makeText(app, "No se pudo preparar el registro: " + e, Toast.LENGTH_LONG).show()); return; }
            main.post(() -> { if (isFinishing() || isDestroyed()) return;
                new AlertDialog.Builder(this).setTitle("Reportar un problema en GitHub").setMessage("Se abrirá GitHub con los datos del teléfono y las líneas de error ya escritas. "
                        + "Cuenta qué pasó y pulsa el botón para enviar; no hay que adjuntar nada. Necesitas una cuenta de GitHub.\n\nEl registro completo queda copiado: "
                        + "pégalo al final del texto para enviar todas las líneas.\n\nEl reporte es público. No incluye archivos del juego ni partidas.")
                    .setPositiveButton("Abrir GitHub", (d, w) -> { copy(issue.full); open(issue.uri.toString()); })
                    .setNeutralButton("Compartir archivo", (d, w) -> share(issue.full))
                    .setNegativeButton("Cancelar", null).show(); });
        }, "report").start();
    }
    /** El informe como archivo, para mandarlo por la app que se quiera. */
    private void share(String text) {
        try (java.io.FileOutputStream out = new java.io.FileOutputStream(ReportProvider.file(this))) { out.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
        catch (java.io.IOException e) { copy(text); Toast.makeText(this, "Registro copiado", Toast.LENGTH_SHORT).show(); return; }
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, ReportProvider.uri(this)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(android.content.ClipData.newRawUri("", ReportProvider.uri(this)));
        startActivity(Intent.createChooser(send, "Enviar el registro"));
    }
    private void copy(String text) {
        try { ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("PES18", text)); }
        catch (RuntimeException e) { Toast.makeText(this, "No se pudo copiar el registro", Toast.LENGTH_LONG).show(); }
    }
    private void open(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (android.content.ActivityNotFoundException e) { Toast.makeText(this, "No hay un navegador para abrir " + url, Toast.LENGTH_LONG).show(); }
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) immersive(); }
    private void immersive() {
        getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    private View build() {
        FrameLayout screen = new FrameLayout(this);
        ImageView back = new ImageView(this); back.setImageResource(R.drawable.background); back.setScaleType(ImageView.ScaleType.CENTER_CROP);
        back.setColorFilter(0x66000000, PorterDuff.Mode.SRC_ATOP);
        screen.addView(back, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout columns = new LinearLayout(this); columns.setPadding(dp(32), dp(12), dp(32), dp(12));
        screen.addView(columns, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout left = column(); ScrollView leftScroll = new ScrollView(this); leftScroll.setFillViewport(true); leftScroll.addView(left);
        columns.addView(leftScroll, new LinearLayout.LayoutParams(0, -1, 1.1f));
        LinearLayout header = new LinearLayout(this); header.setGravity(Gravity.CENTER_VERTICAL);
        ImageView logo = new ImageView(this); logo.setImageResource(R.drawable.logo); header.addView(logo, new LinearLayout.LayoutParams(dp(78), dp(78)));
        LinearLayout titles = column(); titles.setPadding(dp(14), 0, 0, 0);
        TextView name = label("PES 2018 ANDROID EVOLVED", 21, Color.WHITE, true); name.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD_ITALIC));
        titles.addView(name); titles.addView(label("La versión de Xbox 360, nativa para Android", 12, 0xB3FFFFFF, false));
        header.addView(titles); left.addView(header);

        LinearLayout card = card(); left.addView(card, params(-2, 8));
        card.addView(label("CARPETAS", 12, ACCENT, true));
        status = label("", 13, 0xE6FFFFFF, false); status.setPadding(0, dp(4), 0, 0); card.addView(status);
        modsStatus = label("", 13, 0xB3FFFFFF, false); modsStatus.setPadding(0, dp(2), 0, dp(2)); card.addView(modsStatus);
        access = button("Dar permiso para leer tus carpetas", false); access.setOnClickListener(v -> GameFiles.askAccess(this, ASK_ACCESS)); card.addView(access, params(dp(44), 6));
        folders = new LinearLayout(this); card.addView(folders, params(dp(44), 6));
        Button game = button("Carpeta del juego", false); game.setOnClickListener(v -> new FolderPicker(this, true, GameFiles.gameFolder(this), f -> { GameFiles.setGameFolder(this, f); refresh(); }).show());
        Button mods = button("Mods", false); mods.setOnClickListener(v -> showMods(false));
        folders.addView(game, new LinearLayout.LayoutParams(0, -1, 1.35f));
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(0, -1, 1f); mp.leftMargin = dp(8); folders.addView(mods, mp);

        LinearLayout quick = new LinearLayout(this); card.addView(quick, params(dp(42), 6));
        Button kontrolBtn = button("Kontrol", false);
        GradientDrawable kBg = (GradientDrawable) kontrolBtn.getBackground();
        kBg.setColor(0x33EC008C); kBg.setStroke(dp(1), 0x99EC008C);
        kontrolBtn.setOnClickListener(v -> showControlsDialog());
        Button patchBtn = button("Patch", false); patchBtn.setOnClickListener(v -> showMods(true));
        quick.addView(kontrolBtn, new LinearLayout.LayoutParams(0, -1, 1f));
        LinearLayout.LayoutParams pp = new LinearLayout.LayoutParams(0, -1, 1f); pp.leftMargin = dp(8); quick.addView(patchBtn, pp);

        play = button("JUGAR", true); play.setOnClickListener(v -> launch()); left.addView(play, params(dp(56), 10));
        Button channel = button("Canal del desarrollador", false);
        channel.setOnClickListener(v -> open(CHANNEL));
        Button report = button("Reportar un problema", false); report.setOnClickListener(v -> report(null));
        LinearLayout links = new LinearLayout(this); left.addView(links, params(dp(42), 8));
        links.addView(report, new LinearLayout.LayoutParams(0, -1, 1f)); LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -1, 1.2f); cp.leftMargin = dp(8); links.addView(channel, cp);

        LinearLayout right = card(); LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(0, -1, 1f); rp.leftMargin = dp(20); columns.addView(right, rp);
        right.addView(label("OPCIONES", 12, ACCENT, true));
        TextView phone = label(GpuProfile.of(this).describe(), 12, 0x99FFFFFF, false); phone.setId(android.R.id.summary); right.addView(phone);
        ScrollView scroll = new ScrollView(this); options = column(); scroll.addView(options); right.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1f));
        return screen;
    }

    private void refresh() {
        boolean allowed = GameFiles.hasAccess(this); String problem = GameFiles.problem(this);
        access.setVisibility(allowed ? View.GONE : View.VISIBLE); folders.setVisibility(allowed ? View.VISIBLE : View.GONE);
        status.setText(!allowed ? "El juego se lee directamente de la carpeta que elijas; Android pide un permiso para eso."
                : (problem == null ? "✓  Juego: " + GameFiles.shortPath(GameFiles.gameFolder(this)) : "✗  " + problem));
        List<GameFiles.Mod> mods = allowed ? GameFiles.mods(this) : Collections.emptyList(); Set<String> off = GameFiles.modsOff(this);
        int on = 0; String one = ""; for (GameFiles.Mod m : mods) if (!off.contains(m.name)) { on++; one = m.name; }
        modsStatus.setVisibility(allowed ? View.VISIBLE : View.GONE);
        modsStatus.setText(mods.isEmpty() ? "Sin mods en " + GameFiles.shortPath(GameFiles.modsFolder(this))
                : on == 0 ? "Mods: todos apagados" : on == 1 ? "✓  Mod: " + one : "✓  Mods: " + on + " de " + mods.size() + " encendidos");
        play.setEnabled(problem == null); play.setAlpha(problem == null ? 1f : .4f);
        options.removeAllViews();
        for (GameOptions.Option o : GameOptions.ALL) {
            String v = GameOptions.get(this, o.key), text = o.label(v);
            if (o.key.equals(GameOptions.RESOLUTION) && v.equals("auto")) text += " · " + GameOptions.resolution(this);
            options.addView(row(o.title, text, () -> choose(o)));
        }
        TextView gpu = label("GPU", 12, ACCENT, true); gpu.setPadding(0, dp(12), 0, dp(2)); options.addView(gpu);
        options.addView(row("Driver", GpuDrivers.describe(this), this::showDrivers));
        options.addView(row("Comprobar la GPU", probing ? "Comprobando…" : probeSummary(), () -> probe(true)));
        TextView controls = label("CONTROLES", 12, ACCENT, true); controls.setPadding(0, dp(12), 0, dp(2)); options.addView(controls);
        options.addView(row("Kontrol", Math.round(TouchControlsView.getOpacity(this) * 100) + "%", this::showControlsDialog));
        options.addView(row("Botones táctiles", "Restablecer", () -> new AlertDialog.Builder(this).setTitle("Botones táctiles")
                .setMessage("Vuelven a su sitio y a su tamaño. Durante el partido puedes moverlos, agrandarlos u ocultarlos con el botón ⚙ de arriba.")
                .setPositiveButton("Restablecer", (d, w) -> TouchControlsView.forget(this)).setNegativeButton("Cancelar", null).show()));
        options.addView(row("Mando físico", "Se detecta solo", () -> Toast.makeText(this, "Conecta el mando por USB o Bluetooth; los botones táctiles se ocultan al usarlo.", Toast.LENGTH_LONG).show()));
        // El driver automatico puede cambiar con la version: se vuelve a comprobar.
        android.content.SharedPreferences saved = GameOptions.prefs(this);
        if (!probing && !BuildConfig.VERSION_NAME.equals(saved.getString("report_version", "")))
            saved.edit().remove("gpu_report").remove("auto_driver").remove("auto_tried").putString("report_version", BuildConfig.VERSION_NAME).commit();
        if (!probing && saved.getString("gpu_report", "").isEmpty()) probe(false);
    }

    // ---- Kontrol
    private void showControlsDialog() {
        final boolean[] show = { TouchControlsView.isShowControls(this) };
        final boolean[] sprintEdge = { TouchControlsView.isSprintOnEdge(this) };
        final boolean[] touchAndPad = { !TouchControlsView.isHideWithGamepad(this) };
        final float[] opacity = { TouchControlsView.getOpacity(this) };

        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(20), dp(10), dp(20), dp(8));

        Switch sShow = new Switch(this);
        sShow.setText("Tampilkan tombol layar");
        sShow.setChecked(show[0]);
        sShow.setPadding(0, dp(8), 0, dp(8));
        sShow.setOnCheckedChangeListener((v, on) -> show[0] = on);
        panel.addView(sShow);

        Switch sSprint = new Switch(this);
        sSprint.setText("Lari di tepi stik\nGeser melewati tepi stik untuk lari (RB). Mati = pakai RB.");
        sSprint.setChecked(sprintEdge[0]);
        sSprint.setPadding(0, dp(8), 0, dp(8));
        sSprint.setOnCheckedChangeListener((v, on) -> sprintEdge[0] = on);
        panel.addView(sSprint);

        Switch sBoth = new Switch(this);
        sBoth.setText("Sentuh + stik bersamaan\nMati = tombol hilang saat stik dipakai.");
        sBoth.setChecked(touchAndPad[0]);
        sBoth.setPadding(0, dp(8), 0, dp(8));
        sBoth.setOnCheckedChangeListener((v, on) -> touchAndPad[0] = on);
        panel.addView(sBoth);

        TextView opLabel = label("Transparansi semua tombol: " + Math.round(opacity[0] * 100) + "%", 14, Color.WHITE, false);
        opLabel.setPadding(0, dp(10), 0, dp(4));
        panel.addView(opLabel);

        SeekBar bar = new SeekBar(this);
        bar.setMax(85);
        bar.setProgress(Math.max(0, Math.min(85, Math.round(opacity[0] * 100) - 15)));
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                int pct = progress + 15;
                opacity[0] = pct / 100f;
                opLabel.setText("Transparansi semua tombol: " + pct + "%");
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) { }
        });
        panel.addView(bar);

        ScrollView scroll = new ScrollView(this);
        scroll.addView(panel);
        new AlertDialog.Builder(this)
                .setTitle("Kontrol")
                .setView(scroll)
                .setPositiveButton("Selesai", (d, w) -> {
                    TouchControlsView.setSettings(this, show[0], sprintEdge[0], !touchAndPad[0], opacity[0]);
                    refresh();
                })
                .setNeutralButton("Reset", (d, w) -> {
                    TouchControlsView.forget(this);
                    Toast.makeText(this, "Tata letak kontrol direset", Toast.LENGTH_SHORT).show();
                })
                .setNegativeButton("Batal", null)
                .show();
    }

    // ---- Mods / Patch
    private void showMods(boolean asPatch) {
        List<GameFiles.Mod> mods = GameFiles.mods(this); Set<String> off = GameFiles.modsOff(this);
        String title = (asPatch ? "Patch · " : "Mods · ") + GameFiles.shortPath(GameFiles.modsFolder(this));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle(title);
        if (mods.isEmpty()) b.setMessage(asPatch
                ? "Belum ada patch .cpk di folder ini. Buat satu folder per patch lalu salin file .cpk tanpa mengubah file asli game."
                : "No hay mods en esta carpeta. Crea dentro una carpeta por cada mod y copia ahí sus archivos .cpk.");
        else {
            String[] names = new String[mods.size()]; boolean[] on = new boolean[names.length];
            for (int i = 0; i < names.length; i++) { GameFiles.Mod m = mods.get(i);
                names[i] = m.name + "\n" + m.files + (m.files == 1 ? " archivo · " : " archivos · ") + (m.bytes >> 20) + " MB"; on[i] = !off.contains(m.name); }
            b.setMultiChoiceItems(names, on, (d, i, checked) -> GameFiles.setModOn(this, mods.get(i).name, checked));
        }
        b.setPositiveButton("Listo", null).setNeutralButton("Elegir otra carpeta", (d, w) -> new FolderPicker(this, false, GameFiles.modsFolder(this), f -> { GameFiles.setModsFolder(this, f); refresh(); showMods(asPatch); }).show());
        if (!GameFiles.modsAreDefault(this)) b.setNegativeButton("La del juego", (d, w) -> GameFiles.setModsFolder(this, null));
        b.setOnDismissListener(d -> refresh()).show();
    }

    // ---- Driver de la GPU
    private void showDrivers() {
        List<String> ids = new ArrayList<>(), names = new ArrayList<>(); List<GpuDrivers.Driver> imported = GpuDrivers.imported(this);
        ids.add(GpuDrivers.AUTO); names.add("Automático (recomendado)"); ids.add(GpuDrivers.SYSTEM); names.add("El del teléfono");
        if (GpuDrivers.bundledFits(this)) { ids.add(GpuDrivers.BUNDLED); names.add("Turnip (incluido)"); }
        for (GpuDrivers.Driver d : imported) { ids.add(d.id); names.add(d.name); }
        int checked = Math.max(0, ids.indexOf(GpuDrivers.selectedId(this)));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Driver de la GPU").setSingleChoiceItems(names.toArray(new String[0]), checked, (d, i) -> {
                GpuDrivers.select(this, ids.get(i)); d.dismiss(); refresh(); }).setNegativeButton("Cerrar", null);
        // Los drivers sueltos son de Adreno: en una Mali o una Xclipse no hay cual importar.
        if (GpuDrivers.adreno()) b.setPositiveButton("Importar ZIP", (d, w) -> {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK_DRIVER); }
            catch (android.content.ActivityNotFoundException e) { Toast.makeText(this, "Este teléfono no tiene selector de archivos.", Toast.LENGTH_LONG).show(); } });
        if (!imported.isEmpty()) b.setNeutralButton("Borrar uno", (d, w) -> {
            String[] n = new String[imported.size()]; for (int i = 0; i < n.length; i++) n[i] = imported.get(i).name;
            new AlertDialog.Builder(this).setTitle("Borrar un driver importado").setItems(n, (dd, i) -> {
                try { GpuDrivers.remove(this, imported.get(i)); } catch (java.io.IOException e) { Toast.makeText(this, "No se pudo borrar: " + e.getMessage(), Toast.LENGTH_LONG).show(); }
                refresh(); }).setNegativeButton("Cancelar", null).show(); });
        b.show();
    }
    private String probeSummary() {
        try {
            org.json.JSONObject j = new org.json.JSONObject(GameOptions.prefs(this).getString("gpu_report", "{}"));
            return j.optBoolean("loaded") && j.optInt("device") == 0 ? "✓  Vulkan " + j.optString("vulkan") : j.has("error") ? "✗  No funciona" : "Sin comprobar";
        } catch (org.json.JSONException e) { return "Sin comprobar"; }
    }
    private void probe(boolean show) {
        if (probing) return;
        probing = true; if (show) refresh();
        Runnable late = () -> finishProbe("{\"loaded\":false,\"error\":\"el driver se cerró o no respondió\"}", show);
        main.postDelayed(late, 9000);
        // El Parcel de otro proceso solo conoce la clase base.
        ResultReceiver mine = new ResultReceiver(main) { @Override protected void onReceiveResult(int code, Bundle b) { main.removeCallbacks(late); finishProbe(b.getString("json", ""), show); } };
        Parcel p = Parcel.obtain(); mine.writeToParcel(p, 0); p.setDataPosition(0); ResultReceiver reply = ResultReceiver.CREATOR.createFromParcel(p); p.recycle();
        try { startService(new Intent(this, GpuProbeService.class).putExtra(GpuProbeService.EXTRA_REPLY, reply)); }
        catch (RuntimeException e) { main.removeCallbacks(late); probing = false; }
    }
    private void finishProbe(String json, boolean show) {
        if (!probing) return;
        probing = false; GameOptions.prefs(this).edit().putString("gpu_report", json).commit(); GpuProfile.forget();
        if (isFinishing() || isDestroyed()) return;
        boolean ok = false; String text;
        try {
            org.json.JSONObject j = new org.json.JSONObject(json); ok = j.optBoolean("loaded") && j.optInt("device") == 0;
            text = ok ? j.optString("gpu") + "\nVulkan " + j.optString("vulkan") + "\n" + j.optString("driver").trim() + "\n\nEl driver funciona."
                    : "El driver «" + GpuDrivers.describe(this) + "» no funciona en este teléfono: " + j.optString("error", "no pudo crear el dispositivo") + ".";
            if (!(ok && j.optBoolean("descriptorIndexing")) && GpuDrivers.tryOther(this)) { probe(show); return; }   // el automatico prueba el otro
            if (ok && !j.optBoolean("descriptorIndexing")) {
                text += "\n\nPero le falta «descriptor indexing», que el juego necesita: con este driver no arranca." + (GpuDrivers.bundledFits(this) ? " Elige Turnip." : " Prueba a actualizar el teléfono.") + ""; show = true;
            }
        } catch (org.json.JSONException e) { text = "No se pudo leer el resultado."; }
        if (!ok && GpuDrivers.active(this) != null) {      // con el del telefono siempre se puede arrancar
            GpuDrivers.select(this, GpuDrivers.SYSTEM); text += "\n\nSe usará el driver del teléfono."; show = true;
        }
        ((TextView) findViewById(android.R.id.summary)).setText(GpuProfile.of(this).describe());
        refresh();
        if (show) new AlertDialog.Builder(this).setTitle("GPU").setMessage(text).setPositiveButton("Entendido", null).show();
    }
    private void choose(GameOptions.Option o) {
        int checked = 0; String current = GameOptions.get(this, o.key);
        for (int i = 0; i < o.values.length; i++) if (o.values[i].equals(current)) checked = i;
        new AlertDialog.Builder(this).setTitle(o.title).setSingleChoiceItems(o.labels, checked, (d, which) -> {
            GameOptions.set(this, o.key, o.values[which]); d.dismiss(); refresh(); }).setNegativeButton("Cancelar", null).show();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data); refresh();
        if (request != PICK_DRIVER || result != RESULT_OK || data == null || data.getData() == null) return;
        Uri zip = data.getData(); android.content.Context app = getApplicationContext();
        new Thread(() -> {
            String error = null; GpuDrivers.Driver d = null;
            try { d = GpuDrivers.importZip(app, zip); GpuDrivers.select(app, d.id); } catch (Exception e) { android.util.Log.e("PES18", "driver", e); error = e.getMessage() == null ? e.toString() : e.getMessage(); }
            String message = error == null ? "Driver instalado: " + d.name : "No se pudo importar: " + error; boolean ok = error == null;
            main.post(() -> { Toast.makeText(app, message, Toast.LENGTH_LONG).show(); if (!isFinishing() && !isDestroyed()) { refresh(); if (ok) probe(true); } });
        }, "driver").start();
    }
    @Override public void onRequestPermissionsResult(int request, String[] names, int[] results) { super.onRequestPermissionsResult(request, names, results); refresh(); }

    private void launch() {
        // A finished game's process keeps its memory: start from a clean one.
        java.util.List<ActivityManager.RunningAppProcessInfo> all = ((ActivityManager) getSystemService(ACTIVITY_SERVICE)).getRunningAppProcesses();
        if (all != null) for (ActivityManager.RunningAppProcessInfo p : all)
            if (p.uid == android.os.Process.myUid() && p.processName.equals(getPackageName() + ":game")) android.os.Process.killProcess(p.pid);
        startActivity(new Intent(this, GameActivity.class));
    }

    private LinearLayout column() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout.LayoutParams params(int height, int top) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, height); p.topMargin = dp(top); return p; }
    private View row(String title, String value, Runnable click) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL); r.setPadding(dp(12), dp(9), dp(12), dp(9));
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0x1AFFFFFF); bg.setCornerRadius(dp(10)); r.setBackground(bg);
        r.setFocusable(true); r.setOnClickListener(v -> click.run());
        r.addView(label(title, 14, Color.WHITE, false), new LinearLayout.LayoutParams(0, -2, 1f));
        TextView t = label(value + "  ›", 13, 0xFFFF8A80, true); t.setGravity(Gravity.END); r.addView(t, new LinearLayout.LayoutParams(0, -2, 1.15f));
        r.setLayoutParams(params(-2, 5)); return r;
    }
    private LinearLayout card() {
        LinearLayout c = column(); c.setPadding(dp(16), dp(12), dp(16), dp(12));
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0xCC0B0B10); bg.setCornerRadius(dp(16)); bg.setStroke(dp(1), 0x40FFFFFF); c.setBackground(bg); return c;
    }
    private Button button(String text, boolean primary) {
        Button b = new Button(this); b.setText(text); b.setAllCaps(false); b.setTextColor(Color.WHITE); b.setTextSize(primary ? 22 : 14); b.setTypeface(Typeface.DEFAULT_BOLD);
        if (primary) b.setLetterSpacing(.12f);
        GradientDrawable bg = primary ? new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, new int[] {0xFFFF4B3E, 0xFFB00012}) : new GradientDrawable();
        if (!primary) { bg.setColor(0x26FFFFFF); bg.setStroke(dp(1), 0x59FFFFFF); }
        bg.setCornerRadius(dp(14)); b.setBackground(bg); b.setStateListAnimator(null); return b;
    }
    private TextView label(String text, int sp, int color, boolean bold) { TextView t = new TextView(this); t.setText(text); t.setTextSize(sp); t.setTextColor(color); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t; }
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
