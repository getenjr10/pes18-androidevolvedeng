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

    static void installFile(Context c, Uri uri, String displayName) throws IOException {
        String name = displayName == null ? "Imported patch" : displayName;
        String lower = name.toLowerCase(Locale.ROOT);
        name = safeName(name.replaceFirst("(?i)\\.(zip|cpk)$", ""));
        File dest = uniqueFolder(GameFiles.modsFolder(c), name);
        String mime = c.getContentResolver().getType(uri);
        boolean zip = lower.endsWith(".zip")
                || (mime != null && mime.contains("zip"));
        if (!zip) {
            if (!lower.endsWith(".cpk"))
                throw new IOException("Only CPK files or ZIP packages are supported.");
            copyUri(c, uri, new File(dest, safeName(displayName == null ? "patch.cpk" : displayName)));
            return;
        }
        extractZip(c, uri, dest);
    }

    static void installFolder(Context c, Uri folderUri, String displayName) throws IOException {
        String name = safeName(displayName == null || displayName.isEmpty() ? "Imported patch" : displayName);
        File dest = uniqueFolder(GameFiles.modsFolder(c), name);
        copyDocumentFolder(c, folderUri, DocumentsContract.getTreeDocumentId(folderUri), dest);
        if (!containsCpk(dest))
            throw new IOException("The selected folder does not contain .cpk files.");
    }

    private static void extractZip(Context c, Uri uri, File dest) throws IOException {
        int entries = 0;
        long total = 0;
        try (InputStream in = c.getContentResolver().openInputStream(uri)) {
            if (in == null) throw new IOException("Could not open the patch ZIP.");
            try (ZipInputStream zip = new ZipInputStream(in)) {
                ZipEntry entry;
                while ((entry = zip.getNextEntry()) != null) {
                    if (++entries > MAX_ENTRIES) throw new IOException("The patch contains too many files.");
                    String name = entry.getName();
                    if (!name.toLowerCase(Locale.ROOT).endsWith(".cpk")) continue;
                    name = name.replace('\\', '/');
                    while (name.startsWith("/")) name = name.substring(1);
                    if (name.isEmpty() || name.contains("../") || name.contains("/./")) continue;
                    File out = new File(dest, name);
                    String prefix = dest.getCanonicalPath() + File.separator;
                    if (!out.getCanonicalPath().startsWith(prefix))
                        throw new IOException("The patch contains an unsafe path.");
                    out.getParentFile().mkdirs();
                    long size = 0;
                    try (OutputStream output = new FileOutputStream(out)) {
                        byte[] buffer = new byte[65536];
                        int n;
                        while ((n = zip.read(buffer)) != -1) {
                            size += n;
                            total += n;
                            if (size > MAX_TOTAL || total > MAX_TOTAL)
                                throw new IOException("The patch package is too large.");
                            output.write(buffer, 0, n);
                        }
                    }
                }
            }
        }
        if (!containsCpk(dest))
            throw new IOException("The ZIP does not contain .cpk files.");
    }

    private static void copyUri(Context c, Uri uri, File dest) throws IOException {
        try (InputStream in = c.getContentResolver().openInputStream(uri);
             OutputStream out = new FileOutputStream(dest)) {
            if (in == null) throw new IOException("Could not open the patch file.");
            copyStream(in, out);
        }
    }

    private static void copyDocumentFolder(Context c, Uri treeRoot, String documentId, File dest) throws IOException {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeRoot, documentId);
        android.database.Cursor cursor = c.getContentResolver().query(children,
                new String[]{Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE},
                null, null, null);
        if (cursor == null) throw new IOException("Could not read the patch folder.");
        try (cursor) {
            while (cursor.moveToNext()) {
                String id = cursor.getString(0), name = cursor.getString(1), mime = cursor.getString(2);
                Uri uri = DocumentsContract.buildDocumentUriUsingTree(treeRoot, id);
                if (Document.MIME_TYPE_DIR.equals(mime))
                    copyDocumentFolder(c, treeRoot, id, new File(dest, safeName(name)));
                else if (name != null && name.toLowerCase(Locale.ROOT).endsWith(".cpk")) {
                    copyUri(c, uri, new File(dest, safeName(name)));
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

    private static String safeName(String name) {
        String clean = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return clean.isEmpty() ? "Imported patch" : clean;
    }
}
