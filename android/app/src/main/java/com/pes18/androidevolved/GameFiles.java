package com.pes18.androidevolved;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.provider.Settings;
import java.io.*;
import java.util.*;

/** Las carpetas que elige el jugador: la del juego (default.xex y los dt*.cpk) y la de mods. Se leen donde estan. */
final class GameFiles {
    static final String DEFAULT_FOLDER = "pes18";
    /** Los archivos sin los que el juego no arranca o se queda a medias. */
    private static final String[] NEEDED = {"dt00_x36.cpk", "dt10_x36.cpk", "dt11_x36.cpk", "dt12_x36.cpk", "dt13_x36.cpk", "dt15_x36.cpk",
            "dt16_x36.cpk", "dt18_x36.cpk", "dt30_x36.cpk", "dt32_x36.cpk", "dt33_x36.cpk", "dt34_x36.cpk", "dt35_x36.cpk", "dt36_x36.cpk", "dt40_all.cpk"};
    static final long XEX_SIZE = 31674368L;

    private GameFiles() {}

    static boolean hasAccess(Context c) {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return c.checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }
    static void askAccess(Activity a, int request) {
        if (Build.VERSION.SDK_INT >= 30) {
            try { a.startActivityForResult(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + a.getPackageName())), request); }
            catch (RuntimeException e) { a.startActivityForResult(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION), request); }
        } else a.requestPermissions(new String[] {Manifest.permission.READ_EXTERNAL_STORAGE, Manifest.permission.WRITE_EXTERNAL_STORAGE}, request);
    }

    /** Ajustes, partidas, caches y registros: la carpeta externa de la app, visible desde un PC. */
    static File appRoot(Context c) {
        File f = c.getExternalFilesDir(null);
        if (f == null) f = c.getFilesDir();
        f.mkdirs();
        return f;
    }
    private static File defaultRoot() { return new File(Environment.getExternalStorageDirectory(), DEFAULT_FOLDER); }

    static File gameFolder(Context c) { return new File(GameOptions.prefs(c).getString("game_folder", defaultRoot().getAbsolutePath())); }
    static void setGameFolder(Context c, File f) { GameOptions.prefs(c).edit().putString("game_folder", f.getAbsolutePath()).commit(); }
    /** Sin elegir otra: la carpeta mods que hay dentro de la del juego. */
    static File modsFolder(Context c) {
        String s = GameOptions.prefs(c).getString("mods_folder", "");
        return s.isEmpty() ? new File(gameFolder(c), "mods") : new File(s);
    }
    static boolean modsAreDefault(Context c) { return GameOptions.prefs(c).getString("mods_folder", "").isEmpty(); }
    static void setModsFolder(Context c, File f) { GameOptions.prefs(c).edit().putString("mods_folder", f == null ? "" : f.getAbsolutePath()).commit(); }

    /** Donde esta default.xex: la carpeta elegida o su game_root (la del port de Switch), o null. */
    static File dataRoot(File folder) {
        for (File f : new File[] {folder, new File(folder, "game_root"), new File(folder, "juego")})
            if (new File(f, "default.xex").isFile()) return f;
        return null;
    }
    static File dataRoot(Context c) { return dataRoot(gameFolder(c)); }

    /** Que le pasa a la carpeta, en una frase, o null si esta completa. */
    static String problem(Context c) {
        if (!hasAccess(c)) return "Falta el permiso para leer tus carpetas.";
        File folder = gameFolder(c), data = dataRoot(folder);
        if (!folder.isDirectory()) return "No existe la carpeta " + shortPath(folder) + ".";
        if (data == null) return "No hay ningún default.xex en " + shortPath(folder) + ".";
        long size = new File(data, "default.xex").length();
        if (size != XEX_SIZE) return "Ese default.xex no es el de la versión compatible (" + size + " bytes en vez de " + XEX_SIZE + ").";
        List<String> missing = new ArrayList<>();
        for (String n : NEEDED) if (!new File(data, n).isFile()) missing.add(n);
        if (!missing.isEmpty()) return "Faltan archivos: " + String.join(", ", missing.subList(0, Math.min(4, missing.size()))) + (missing.size() > 4 ? " y " + (missing.size() - 4) + " más" : "") + ".";
        return null;
    }

    /** Un mod: una carpeta con archivos .cpk dentro de la de mods, o un .cpk suelto en ella. */
    static final class Mod {
        final String name; final int files; final long bytes;
        Mod(String name, int files, long bytes) { this.name = name; this.files = files; this.bytes = bytes; }
    }
    private static final int MAX_MOD_DEPTH = 5;
    private static void collectCpk(File dir, int depth, long[] stats) {
        if (dir == null || depth > MAX_MOD_DEPTH) return;
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File f : children) {
            if (f.isFile() && f.getName().toLowerCase(Locale.ROOT).endsWith(".cpk")) {
                stats[0]++;
                stats[1] += f.length();
            } else if (f.isDirectory()) {
                collectCpk(f, depth + 1, stats);
            }
        }
    }
    private static boolean containsFile(File dir, String target, int depth) {
        if (dir == null || depth > MAX_MOD_DEPTH) return false;
        if (new File(dir, target).isFile()) return true;
        File[] subdirs = dir.listFiles(File::isDirectory);
        if (subdirs != null) for (File d : subdirs) {
            if (containsFile(d, target, depth + 1)) return true;
        }
        return false;
    }
    static List<Mod> mods(Context c) {
        List<Mod> out = new ArrayList<>();
        File root = modsFolder(c);
        if (!root.isDirectory()) return out;
        File data = dataRoot(c);
        boolean isDataRoot = data != null && root.getAbsolutePath().equals(data.getAbsolutePath());
        File[] entries = root.listFiles();
        if (entries != null) for (File entry : entries) {
            if (entry.isDirectory()) {
                long[] stats = new long[2];
                collectCpk(entry, 0, stats);
                if (stats[0] > 0) out.add(new Mod(entry.getName(), (int) stats[0], stats[1]));
            } else if (!isDataRoot && entry.isFile() && entry.getName().toLowerCase(Locale.ROOT).endsWith(".cpk")) {
                out.add(new Mod(entry.getName(), 1, entry.length()));
            }
        }
        out.sort(Comparator.comparing(m -> m.name.toLowerCase(Locale.ROOT)));
        return out;
    }
    /** Si el juego vera ese archivo: en un mod encendido, suelto en la carpeta de mods o entre los datos. */
    static boolean hasArchive(Context c, String file) {
        File root = modsFolder(c), data = dataRoot(c); Set<String> off = modsOff(c);
        if (data != null && new File(data, file).isFile()) return true;
        if (!patchesEnabled(c)) return false;
        if (new File(root, file).isFile() && !off.contains(file)) return true;
        for (Mod m : mods(c)) {
            if (off.contains(m.name)) continue;
            File candidate = new File(root, m.name);
            if (candidate.isDirectory() && containsFile(candidate, file, 0)) return true;
        }
        return false;
    }
    static boolean patchesEnabled(Context c) {
        return GameOptions.prefs(c).getBoolean("patches_enabled", true);
    }
    static void setPatchesEnabled(Context c, boolean on) {
        GameOptions.prefs(c).edit().putBoolean("patches_enabled", on).commit();
    }
    static Set<String> modsOff(Context c) { return new HashSet<>(GameOptions.prefs(c).getStringSet("mods_off", Collections.emptySet())); }
    static String modsOffArg(Context c) {
        if (!patchesEnabled(c)) {
            LinkedHashSet<String> all = new LinkedHashSet<>(modsOff(c));
            for (Mod m : mods(c)) all.add(m.name);
            return String.join("|", all);
        }
        return String.join("|", modsOff(c));
    }
    static boolean hasPatch105(Context c) {
        for (Mod m : mods(c)) {
            String low = m.name.toLowerCase(Locale.ROOT);
            if (low.contains("1.05") || low.contains("105") || low.contains("dt80")) return true;
        }
        File data = dataRoot(c);
        if (data != null) {
            File[] files = data.listFiles();
            if (files != null) for (File f : files) {
                String low = f.getName().toLowerCase(Locale.ROOT);
                if (low.startsWith("dt80") || low.contains("1.05")) return true;
            }
        }
        return false;
    }
    static void setModOn(Context c, String name, boolean on) {
        Set<String> off = modsOff(c);
        if (on) off.remove(name); else off.add(name);
        GameOptions.prefs(c).edit().putStringSet("mods_off", off).commit();
    }

    static String shortPath(File f) {
        String p = f.getAbsolutePath(), root = Environment.getExternalStorageDirectory().getAbsolutePath();
        return p.equals(root) ? "Memoria interna" : p.startsWith(root + "/") ? p.substring(root.length() + 1) : p;
    }
    static long freeBytes(Context c) { try { return new StatFs(appRoot(c).getAbsolutePath()).getAvailableBytes(); } catch (RuntimeException e) { return -1; } }
}
