package app.codesnap.studio;

import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "NativeExport")
public class NativeExportPlugin extends Plugin {

    @PluginMethod
    public void pickFolder(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            intent.addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION |
                Intent.FLAG_GRANT_WRITE_URI_PERMISSION |
                Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION |
                Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            );
            startActivityForResult(call, intent, "handlePickFolderResult");
        } catch (Exception ex) {
            call.reject("Could not open folder picker: " + ex.getMessage(), ex);
        }
    }

    @ActivityCallback
    private void handlePickFolderResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            JSObject cancelled = new JSObject();
            cancelled.put("cancelled", true);
            call.resolve(cancelled);
            return;
        }

        Uri treeUri = data.getData();
        try {
            int takeFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            getContext().getContentResolver().takePersistableUriPermission(treeUri, takeFlags);
        } catch (Exception ignored) {
            // Some document providers do not support persistable permissions
        }

        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("uri", treeUri.toString());
        ret.put("displayPath", formatTreeUriDisplayPath(treeUri));
        call.resolve(ret);
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String base64 = call.getString("base64");
        String filename = sanitizeFilename(call.getString("filename", "snapshot.png"));
        String mimeType = call.getString("mimeType", "image/png");
        String folderUri = call.getString("folderUri", "");
        String folderPath = call.getString("folderPath", "Downloads");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        byte[] bytes;
        try {
            bytes = Base64.decode(base64, Base64.DEFAULT);
        } catch (Exception ex) {
            call.reject("Invalid base64 data: " + ex.getMessage(), ex);
            return;
        }

        Context context = getContext();
        ContentResolver resolver = context.getContentResolver();

        // 1. If user chose a folder via Android SAF (ACTION_OPEN_DOCUMENT_TREE), write directly there
        if (folderUri != null && !folderUri.trim().isEmpty()) {
            try {
                Uri treeUri = Uri.parse(folderUri);
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri parentDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                Uri createdUri = DocumentsContract.createDocument(resolver, parentDocUri, mimeType, filename);
                if (createdUri != null) {
                    try (OutputStream out = resolver.openOutputStream(createdUri)) {
                        if (out == null) {
                            throw new IllegalStateException("Could not open output stream for selected folder");
                        }
                        out.write(bytes);
                        out.flush();
                    }
                    String displayFolder = (folderPath != null && !folderPath.trim().isEmpty())
                        ? folderPath.trim()
                        : formatTreeUriDisplayPath(treeUri);
                    JSObject ret = new JSObject();
                    ret.put("saved", true);
                    ret.put("location", displayFolder + "/" + filename);
                    ret.put("uri", createdUri.toString());
                    call.resolve(ret);
                    return;
                }
            } catch (Exception ignored) {
                // Fall through to MediaStore if the picked folder is unavailable or permission expired
            }
        }

        // 2. Android 10+ (API 29+): Save via MediaStore (zero permissions needed, visible in Files/Gallery)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                SaveTarget target = resolveMediaStoreTarget(folderPath, mimeType);
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, target.relativePath);
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);

                Uri itemUri = resolver.insert(target.collection, values);
                if (itemUri == null) {
                    // Retry with Downloads collection if Pictures/Documents collection rejected MIME type
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    target = new SaveTarget(MediaStore.Downloads.EXTERNAL_CONTENT_URI, Environment.DIRECTORY_DOWNLOADS);
                }

                if (itemUri != null) {
                    try (OutputStream out = resolver.openOutputStream(itemUri)) {
                        if (out == null) {
                            throw new IllegalStateException("Could not open MediaStore output stream");
                        }
                        out.write(bytes);
                        out.flush();
                    }
                    ContentValues doneValues = new ContentValues();
                    doneValues.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    resolver.update(itemUri, doneValues, null, null);

                    JSObject ret = new JSObject();
                    ret.put("saved", true);
                    ret.put("location", target.relativePath + "/" + filename);
                    ret.put("uri", itemUri.toString());
                    call.resolve(ret);
                    return;
                }
            } catch (Exception ignored) {
                // Fall through to legacy/app storage fallback
            }
        }

        // 3. Android 9 and below or fallback: public storage or app-specific external Downloads
        try {
            File targetDir = resolveLegacyDirectory(context, folderPath);
            if (!targetDir.exists()) {
                targetDir.mkdirs();
            }
            File outFile = new File(targetDir, filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            MediaScannerConnection.scanFile(context, new String[] { outFile.getAbsolutePath() }, new String[] { mimeType }, null);

            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("location", targetDir.getName() + "/" + filename);
            ret.put("uri", Uri.fromFile(outFile).toString());
            call.resolve(ret);
        } catch (Exception ex) {
            try {
                File appDir = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (appDir == null) {
                    appDir = context.getFilesDir();
                }
                if (!appDir.exists()) {
                    appDir.mkdirs();
                }
                File outFile = new File(appDir, filename);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                }
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("location", "Downloads/" + filename);
                ret.put("uri", Uri.fromFile(outFile).toString());
                call.resolve(ret);
            } catch (Exception finalEx) {
                call.reject("Could not save file: " + finalEx.getMessage(), finalEx);
            }
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String base64 = call.getString("base64");
        String filename = sanitizeFilename(call.getString("filename", "snapshot.png"));
        String mimeType = call.getString("mimeType", "image/png");
        String title = call.getString("title", "Share snapshot");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            Context context = getContext();
            File outFile = new File(context.getCacheDir(), filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }

            Uri contentUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                outFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
            shareIntent.setClipData(ClipData.newRawUri(filename, contentUri));
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, title);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Activity activity = getActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> activity.startActivity(chooser));
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(chooser);
            }

            JSObject ret = new JSObject();
            ret.put("shared", true);
            call.resolve(ret);
        } catch (Exception ex) {
            call.reject("Could not share file: " + ex.getMessage(), ex);
        }
    }

    private static class SaveTarget {
        final Uri collection;
        final String relativePath;

        SaveTarget(Uri collection, String relativePath) {
            this.collection = collection;
            this.relativePath = relativePath;
        }
    }

    @TargetApi(Build.VERSION_CODES.Q)
    private SaveTarget resolveMediaStoreTarget(String rawPath, String mimeType) {
        String cleaned = cleanRelativePath(rawPath);
        String[] parts = cleaned.isEmpty() ? new String[0] : cleaned.split("/");
        String first = parts.length > 0 ? parts[0].toLowerCase() : "";
        StringBuilder rest = new StringBuilder();
        for (int i = 1; i < parts.length; i++) {
            if (rest.length() > 0) rest.append("/");
            rest.append(parts[i]);
        }

        boolean isRasterImage = "image/png".equalsIgnoreCase(mimeType) || "image/jpeg".equalsIgnoreCase(mimeType);

        if ("pictures".equals(first) || "dcim".equals(first)) {
            if (isRasterImage) {
                String base = "dcim".equals(first) ? Environment.DIRECTORY_DCIM : Environment.DIRECTORY_PICTURES;
                String rel = rest.length() > 0 ? base + "/" + rest : base;
                return new SaveTarget(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, rel);
            }
            String rel = rest.length() > 0 ? Environment.DIRECTORY_DOWNLOADS + "/" + rest : Environment.DIRECTORY_DOWNLOADS;
            return new SaveTarget(MediaStore.Downloads.EXTERNAL_CONTENT_URI, rel);
        }

        if ("documents".equals(first)) {
            String rel = rest.length() > 0 ? Environment.DIRECTORY_DOCUMENTS + "/" + rest : Environment.DIRECTORY_DOCUMENTS;
            return new SaveTarget(MediaStore.Files.getContentUri("external"), rel);
        }

        if ("download".equals(first) || "downloads".equals(first) || first.isEmpty()) {
            String rel = rest.length() > 0 ? Environment.DIRECTORY_DOWNLOADS + "/" + rest : Environment.DIRECTORY_DOWNLOADS;
            return new SaveTarget(MediaStore.Downloads.EXTERNAL_CONTENT_URI, rel);
        }

        return new SaveTarget(MediaStore.Downloads.EXTERNAL_CONTENT_URI, Environment.DIRECTORY_DOWNLOADS + "/" + cleaned);
    }

    @SuppressWarnings("deprecation")
    private File resolveLegacyDirectory(Context context, String rawPath) {
        String cleaned = cleanRelativePath(rawPath);
        String[] parts = cleaned.isEmpty() ? new String[0] : cleaned.split("/");
        String first = parts.length > 0 ? parts[0].toLowerCase() : "";
        StringBuilder rest = new StringBuilder();
        for (int i = 1; i < parts.length; i++) {
            if (rest.length() > 0) rest.append("/");
            rest.append(parts[i]);
        }

        File base;
        if ("pictures".equals(first)) {
            base = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
        } else if ("dcim".equals(first)) {
            base = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM);
        } else if ("documents".equals(first)) {
            base = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS);
        } else {
            base = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (!"download".equals(first) && !"downloads".equals(first) && !cleaned.isEmpty()) {
                return new File(base, cleaned);
            }
        }
        return rest.length() > 0 ? new File(base, rest.toString()) : base;
    }

    private String formatTreeUriDisplayPath(Uri treeUri) {
        try {
            String docId = DocumentsContract.getTreeDocumentId(treeUri);
            if (docId == null || docId.isEmpty()) {
                return "Selected Folder";
            }
            int colonIdx = docId.indexOf(':');
            if (colonIdx >= 0) {
                String volume = docId.substring(0, colonIdx);
                String path = docId.substring(colonIdx + 1);
                if ("primary".equalsIgnoreCase(volume)) {
                    return path.isEmpty() ? "Internal Storage" : path;
                }
                if ("home".equalsIgnoreCase(volume)) {
                    return path.isEmpty() ? "Documents" : "Documents/" + path;
                }
                return path.isEmpty() ? volume : volume + "/" + path;
            }
            return docId;
        } catch (Exception ex) {
            return "Selected Folder";
        }
    }

    private String cleanRelativePath(String rawPath) {
        if (rawPath == null) return "";
        String normalized = rawPath.replace('\\', '/').trim();
        String[] segments = normalized.split("/");
        StringBuilder out = new StringBuilder();
        for (String seg : segments) {
            String s = seg.trim();
            if (s.isEmpty() || ".".equals(s) || "..".equals(s)) continue;
            s = s.replaceAll("[<>:\"|?*\\x00-\\x1F]", "_");
            if (out.length() > 0) out.append("/");
            out.append(s);
        }
        return out.toString();
    }

    private String sanitizeFilename(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            return "snapshot.png";
        }
        String clean = rawName.trim().replaceAll("[<>:\"/\\\\|?*\\x00-\\x1F]", "_");
        return clean.isEmpty() ? "snapshot.png" : clean;
    }
}
