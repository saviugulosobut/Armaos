package com.armaos.workspacear;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "WorkspaceDevice")
public class WorkspaceDevice extends Plugin {
    private OutputStream output;
    private Uri destination;
    private boolean pending;

    @PluginMethod
    public synchronized void createDocument(PluginCall call) {
        if (pending || output != null) { call.reject("Outra exportação está em andamento."); return; }
        String name = call.getString("name", "arquivo").replaceAll("[\\\\/\\p{Cntrl}]", "_");
        if (name.length() > 200) name = name.substring(0, 200);
        String mime = call.getString("mime", "application/octet-stream");
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mime.isEmpty() ? "application/octet-stream" : mime);
        intent.putExtra(Intent.EXTRA_TITLE, name.isEmpty() ? "arquivo" : name);
        pending = true;
        try { startActivityForResult(call, intent, "documentSelected"); }
        catch (ActivityNotFoundException e) { pending = false; call.reject("Nenhum aplicativo para salvar arquivos foi encontrado."); }
    }

    @ActivityCallback
    private synchronized void documentSelected(PluginCall call, ActivityResult result) {
        pending = false;
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            JSObject data = new JSObject(); data.put("cancelled", true); call.resolve(data); return;
        }
        try {
            destination = result.getData().getData();
            output = getContext().getContentResolver().openOutputStream(destination, "wt");
            if (output == null) throw new IOException("Destino indisponível");
            JSObject data = new JSObject(); data.put("cancelled", false); call.resolve(data);
        } catch (Exception e) { cleanup(true); call.reject("Não foi possível abrir o destino.", e); }
    }

    @PluginMethod
    public synchronized void writeChunk(PluginCall call) {
        String data = call.getString("data");
        if (output == null || data == null || data.length() > 400000) { call.reject("Dados de exportação inválidos."); return; }
        try { output.write(Base64.decode(data, Base64.DEFAULT)); call.resolve(); }
        catch (Exception e) { cleanup(true); call.reject("Não foi possível gravar o arquivo.", e); }
    }

    @PluginMethod
    public synchronized void finishDocument(PluginCall call) {
        if (output == null) { call.reject("Nenhuma exportação em andamento."); return; }
        try { output.close(); output = null; destination = null; call.resolve(); }
        catch (IOException e) { cleanup(true); call.reject("Não foi possível concluir a exportação.", e); }
    }

    @PluginMethod
    public synchronized void abortDocument(PluginCall call) { cleanup(true); call.resolve(); }

    @PluginMethod
    public void openExternal(PluginCall call) {
        Uri uri = Uri.parse(call.getString("url", ""));
        if (!("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) || uri.getHost() == null) {
            call.reject("Endereço externo inválido."); return;
        }
        try { getActivity().startActivity(new Intent(Intent.ACTION_VIEW, uri)); call.resolve(); }
        catch (ActivityNotFoundException e) { call.reject("Nenhum navegador disponível."); }
    }

    private void cleanup(boolean delete) {
        try { if (output != null) output.close(); } catch (IOException ignored) {}
        output = null;
        if (delete && destination != null) try { getContext().getContentResolver().delete(destination, null, null); } catch (Exception ignored) {}
        destination = null;
    }

    @Override
    protected synchronized void handleOnDestroy() { cleanup(true); }
}
