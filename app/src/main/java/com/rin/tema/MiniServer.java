package com.rin.tema;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Tiny HTTP server: serves generated files (profile, icons, wallpapers) to an iPhone in the same Wi-Fi. */
class MiniServer {

    private static class Entry {
        final byte[] data;
        final String mime;

        Entry(byte[] data, String mime) {
            this.data = data;
            this.mime = mime;
        }
    }

    private final Map<String, Entry> files = new LinkedHashMap<>();
    private final ExecutorService pool = Executors.newFixedThreadPool(4);
    private ServerSocket socket;
    private int port;

    synchronized void put(String name, byte[] data, String mime) {
        files.put(name, new Entry(data, mime));
    }

    synchronized void clear() {
        files.clear();
    }

    synchronized int ensureStarted() throws IOException {
        if (socket == null || socket.isClosed()) {
            try {
                socket = new ServerSocket(8080);
            } catch (IOException busy) {
                socket = new ServerSocket(0);
            }
            port = socket.getLocalPort();
            final ServerSocket s = socket;
            Thread t = new Thread(() -> loop(s), "rin-tema-server");
            t.setDaemon(true);
            t.start();
        }
        return port;
    }

    synchronized void stop() {
        try {
            if (socket != null) socket.close();
        } catch (IOException ignored) {
        }
        socket = null;
    }

    private void loop(ServerSocket s) {
        while (!s.isClosed()) {
            try {
                final Socket c = s.accept();
                pool.execute(() -> handle(c));
            } catch (IOException e) {
                return;
            }
        }
    }

    private void handle(Socket c) {
        try {
            c.setSoTimeout(8000);
            InputStream in = c.getInputStream();
            BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.ISO_8859_1));
            String line = r.readLine();
            if (line == null) {
                c.close();
                return;
            }
            String l;
            while ((l = r.readLine()) != null && !l.isEmpty()) {
                // skip headers
            }
            String[] parts = line.split(" ");
            String method = parts.length > 0 ? parts[0] : "GET";
            String path = parts.length > 1 ? parts[1] : "/";
            int q = path.indexOf('?');
            if (q >= 0) path = path.substring(0, q);
            if (path.startsWith("/")) path = path.substring(1);
            path = URLDecoder.decode(path.replace("+", "%2B"), "UTF-8");

            Entry e;
            synchronized (this) {
                e = files.get(path);
            }
            OutputStream out = c.getOutputStream();
            byte[] body;
            String mime;
            int status = 200;
            String reason = "OK";
            if (path.isEmpty()) {
                body = indexPage().getBytes(StandardCharsets.UTF_8);
                mime = "text/html; charset=utf-8";
            } else if (e == null) {
                body = "Not found".getBytes(StandardCharsets.UTF_8);
                mime = "text/plain; charset=utf-8";
                status = 404;
                reason = "Not Found";
            } else {
                body = e.data;
                mime = e.mime;
            }
            String head = "HTTP/1.1 " + status + " " + reason + "\r\n"
                    + "Content-Type: " + mime + "\r\n"
                    + "Content-Length: " + body.length + "\r\n"
                    + "Cache-Control: no-store\r\n"
                    + "Connection: close\r\n\r\n";
            out.write(head.getBytes(StandardCharsets.ISO_8859_1));
            if (!"HEAD".equals(method)) out.write(body);
            out.flush();
            c.close();
        } catch (Exception ex) {
            try {
                c.close();
            } catch (IOException ignored) {
            }
        }
    }

    private synchronized String indexPage() {
        StringBuilder sb = new StringBuilder();
        sb.append("<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\">")
                .append("<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">")
                .append("<title>Rin-tema</title><style>")
                .append("body{margin:0;padding:28px 20px;background:#0b0c0e;color:#e9e4d8;font-family:-apple-system,Helvetica,sans-serif}")
                .append("h1{font-size:20px;letter-spacing:.18em;text-transform:uppercase;margin:0 0 6px}")
                .append("p{color:#8b8f98;font-size:14px;margin:0 0 22px}")
                .append("a{display:block;padding:15px 16px;margin:0 0 10px;border:1px solid #2a2d33;border-radius:12px;")
                .append("background:#14161a;color:#e9e4d8;text-decoration:none;font-size:16px}")
                .append("a small{display:block;color:#c8a45c;margin-top:4px;font-size:12px}")
                .append("</style></head><body><h1>Rin-tema</h1><p>Файлы для вашего iPhone. Нажмите на нужный.</p>");
        if (files.isEmpty()) {
            sb.append("<p>Пока ничего нет. Подготовьте файлы в приложении.</p>");
        }
        for (Map.Entry<String, Entry> en : files.entrySet()) {
            String n = en.getKey();
            String kind = n.endsWith(".mobileconfig") ? "Профиль: установить в Настройках" : "Изображение: удерживать, Сохранить в Фото";
            sb.append("<a href=\"").append(enc(n)).append("\">").append(esc(n)).append("<small>").append(kind).append("</small></a>");
        }
        sb.append("</body></html>");
        return sb.toString();
    }

    private static String enc(String s) {
        try {
            return java.net.URLEncoder.encode(s, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return s;
        }
    }

    private static String esc(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
