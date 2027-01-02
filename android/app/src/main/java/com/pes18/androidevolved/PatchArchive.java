package com.pes18.androidevolved;

import android.content.Context;
import android.net.Uri;
import android.provider.DocumentsContract;
import java.io.*;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import android.provider.DocumentsContract.Document;

/** Installs PES CPK patches from a file, ZIP or SAF folder into the selected mods folder. */
final class PatchArchive {
    private static final long MAX_TOTAL = 2L * 1024 * 1024 * 1024;
    private static final int MAX_ENTRIES = 5000;
    private static final int MAX_FOLDER_DEPTH = 6;

    static void installFile(Context c, Uri uri, String displayName) throws IOException {
        String rawName = displayName == null || displayName.trim().isEmpty() ? "Imported patch" : displayName;
        String lower = rawName.toLowerCase(Locale.ROOT);
        String mime = c.getContentResolver().getType(uri);
        boolean zip = lower.endsWith(".zip") || (mime != null && mime.contains("zip"));
        if (!zip && !lower.endsWith(".cpk")) {
            throw new IOException("Only .cpk files or .zip packages containing .cpk are supported.");
        }
        String folderName = safeName(rawName.replaceFirst("(?i)\\.(zip|cpk)$", ""));
        File dest = uniqueFolder(GameFiles.modsFolder(c), folderName);
        try {
            if (!zip) {
                copyUri(c, uri, safeChild(dest, safeName(baseName(rawName))));
                return;
            }
            extractZip(c, uri, dest);
        } catch (IOException | RuntimeException e) {
            deleteTree(dest);
            throw e;
        }
    }

    static void installFolder(Context c, Uri folderUri, String displayName) throws IOException {
        String name = safeName(displayName == null || displayName.trim().isEmpty() ? "Imported patch" : displayName);
        File dest = uniqueFolder(GameFiles.modsFolder(c), name);
        try {
            Set<String> usedNames = new HashSet<>();
            copyDocumentFolder(c, folderUri, DocumentsContract.getTreeDocumentId(folderUri), dest, 0, usedNames);
            if (!containsCpk(dest)) {
                throw new IOException("The selected folder does not contain .cpk files.");
            }
        } catch (IOException | RuntimeException e) {
            deleteTree(dest);
            throw e;
        }
    }

    /** Extracts every .cpk flat into dest/<file.cpk> so the engine sees a 1-level mod folder. */
    private static void extractZip(Context c, Uri uri, File dest) throws IOException {
        int entries = 0;
        long total = 0;
        Set<String> usedNames = new HashSet<>();
        try (InputStream in = c.getContentResolver().openInputStream(uri)) {
            if (in == null) throw new IOException("Could not open the patch ZIP.");
            try (ZipInputStream zip = new ZipInputStream(in)) {
                ZipEntry entry;
                byte[] buffer = new byte[65536];
                while ((entry = zip.getNextEntry()) != null) {
                    if (++entries > MAX_ENTRIES) throw new IOException("The patch contains too many files.");
                    if (entry.isDirectory()) continue;
                    String entryPath = entry.getName().replace('\\', '/');
                    if (isIgnoredEntry(entryPath)) continue;
                    String fileName = baseName(entryPath);
                    if (!fileName.toLowerCase(Locale.ROOT).endsWith(".cpk")) continue;
                    File out = uniqueChild(dest, safeName(fileName), usedNames);
                    long size = 0;
                    try (OutputStream output = new FileOutputStream(out)) {
                        int n;
                        while ((n = zip.read(buffer)) != -1) {
                            size += n;
                            total += n;
                            if (size > MAX_TOTAL || total > MAX_TOTAL) {
                                throw new IOException("The patch package is too large.");
                            }
                            output.write(buffer, 0, n);
                        }
                    }
                }
            }
        }
        if (!containsCpk(dest)) {
            throw new IOException("The ZIP does not contain .cpk files.");
        }
    }

    private static void copyUri(Context c, Uri uri, File dest) throws IOException {
        try (InputStream in = c.getContentResolver().openInputStream(uri);
             OutputStream out = new FileOutputStream(dest)) {
            if (in == null) throw new IOException("Could not open the patch file.");
            copyStream(in, out);
        }
    }

    /** Walks nested SAF subfolders and copies every .cpk flat into dest/<file.cpk>. */
    private static void copyDocumentFolder(
            Context c, Uri treeRoot, String documentId, File dest, int depth, Set<String> usedNames) throws IOException {
        if (depth > MAX_FOLDER_DEPTH) return;
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeRoot, documentId);
        android.database.Cursor cursor = c.getContentResolver().query(children,
                new String[]{Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE},
                null, null, null);
        if (cursor == null) throw new IOException("Could not read the patch folder.");
        try (cursor) {
            while (cursor.moveToNext()) {
                String id = cursor.getString(0), name = cursor.getString(1), mime = cursor.getString(2);
                if (name == null || name.isEmpty() || name.equalsIgnoreCase("__MACOSX") || isIgnoredEntry(name)) continue;
                Uri uri = DocumentsContract.buildDocumentUriUsingTree(treeRoot, id);
                if (Document.MIME_TYPE_DIR.equals(mime)) {
                    copyDocumentFolder(c, treeRoot, id, dest, depth + 1, usedNames);
                } else if (name.toLowerCase(Locale.ROOT).endsWith(".cpk")) {
                    File out = uniqueChild(dest, safeName(baseName(name)), usedNames);
                    copyUri(c, uri, out);
                }
            }
        }
    }

    private static void copyStream(InputStream in, OutputStream out) throws IOException {
        byte[] buffer = new byte[65536];
        long total = 0;
        int n;
        while ((n = in.read(buffer)) != -1) {
            total += n;
            if (total > MAX_TOTAL) throw new IOException("The patch package is too large.");
            out.write(buffer, 0, n);
        }
    }

    private static boolean isIgnoredEntry(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        String base = baseName(path);
        return lower.startsWith("__macosx/") || lower.contains("/__macosx/") || base.startsWith("._");
    }

    private static String baseName(String path) {
        String clean = path.replace('\\', '/');
        while (clean.endsWith("/")) clean = clean.substring(0, clean.length() - 1);
        int slash = clean.lastIndexOf('/');
        return slash >= 0 ? clean.substring(slash + 1) : clean;
    }

    private static File safeChild(File dest, String fileName) throws IOException {
        File out = new File(dest, fileName);
        String prefix = dest.getCanonicalPath() + File.separator;
        if (!out.getCanonicalPath().startsWith(prefix)) {
            throw new IOException("The patch contains an unsafe path.");
        }
        return out;
    }

    private static File uniqueChild(File dest, String fileName, Set<String> usedNames) throws IOException {
        String candidate = fileName;
        String lower = candidate.toLowerCase(Locale.ROOT);
        if (usedNames.contains(lower)) {
            int dot = fileName.lastIndexOf('.');
            String stem = dot > 0 ? fileName.substring(0, dot) : fileName;
            String ext = dot > 0 ? fileName.substring(dot) : "";
            int n = 2;
            do {
                candidate = stem + " (" + n++ + ")" + ext;
                lower = candidate.toLowerCase(Locale.ROOT);
            } while (usedNames.contains(lower));
        }
        usedNames.add(lower);
        return safeChild(dest, candidate);
    }

    private static boolean containsCpk(File folder) {
        File[] files = folder.listFiles();
        if (files == null) return false;
        for (File f : files) {
            if (f.isDirectory() && containsCpk(f)) return true;
            if (f.isFile() && f.getName().toLowerCase(Locale.ROOT).endsWith(".cpk")) return true;
        }
        return false;
    }

    private static File uniqueFolder(File root, String name) throws IOException {
        root.mkdirs();
        File dest = new File(root, name);
        int i = 2;
        while (dest.exists()) dest = new File(root, name + " (" + i++ + ")");
        if (!dest.mkdirs()) throw new IOException("Could not create the patch folder.");
        return dest;
    }

    private static void deleteTree(File target) {
        if (target == null || !target.exists()) return;
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) deleteTree(child);
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }

    private static String safeName(String name) {
        String clean = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return clean.isEmpty() ? "Imported patch" : clean;
    }
}
