package io.github.aboalhussn.qaquo;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** Looks for the game on the wifi: a PC running it, or a friend's phone that is hosting. */
public final class Finder {
    private Finder() { }
    private static final int CONNECT_MS = 700;

    public static List<String> find(List<InetAddress> mine, final int port, int ms) {
        final long end = System.nanoTime() + ms * 1000000L;
        Set<String> own = new LinkedHashSet<>(), all = new LinkedHashSet<>();
        for (InetAddress a : mine) if (a instanceof Inet4Address) own.add(a.getHostAddress());
        for (String a : own) for (int i = 1; i < 255; i++) all.add(a.substring(0, a.lastIndexOf('.') + 1) + i);
        all.removeAll(own);
        final ConcurrentSkipListMap<Integer, String> found = new ConcurrentSkipListMap<>();
        ExecutorService pool = pool(64);
        int n = 0;
        for (final String host : all) {
            final int at = n++;
            pool.execute(() -> { String kind = ask(host, port, end); if (kind != null) found.put(at, "http://" + host + ":" + port + kind); });
        }
        finish(pool, end);
        return new ArrayList<>(found.values());
    }

    public static String check(String text, int port, int ms) {
        if (text == null) return null;
        final long end = System.nanoTime() + ms * 1000000L;
        StringBuilder b = new StringBuilder(); // an Arabic keyboard types ١٩٢٫١٦٨
        for (char c : text.trim().toCharArray()) b.append(Character.isDigit(c) ? (char) ('0' + Character.digit(c, 10)) : c == '\u066B' || c == ',' || c == '\u060C' ? '.' : c);
        String host = b.toString().replaceFirst("(?i)^https?://", "").replaceFirst("[/?#].*$", "");
        int colon = host.indexOf(':');
        if (colon >= 0) {
            try { port = Integer.parseInt(host.substring(colon + 1)); } catch (NumberFormatException e) { return null; }
            host = host.substring(0, colon);
        }
        if (!host.matches("[A-Za-z0-9.-]{1,253}") || port < 1 || port > 65535) return null;
        final String h = host;
        final int p = port;
        final ConcurrentSkipListMap<Integer, String> found = new ConcurrentSkipListMap<>();
        ExecutorService pool = pool(1); // looking a name up has no time limit of its own
        pool.execute(() -> { String kind = ask(h, p, end); if (kind != null) found.put(0, "http://" + h + ":" + p + kind); });
        finish(pool, end);
        return found.get(0);
    }

    private static ExecutorService pool(int n) {
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "qaquo-find"); t.setDaemon(true); return t; });
    }

    private static void finish(ExecutorService pool, long end) {
        pool.shutdown();
        try { pool.awaitTermination(Math.max(0, end - System.nanoTime()), TimeUnit.NANOSECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        pool.shutdownNow();
    }

    private static int left(long end) { return (int) Math.max(0, (end - System.nanoTime()) / 1000000); }

    // "" = a computer runs the game there, "#phone" = a phone that hosts, null = nobody
    private static String ask(String host, int port, long end) {
        if (left(end) < 1) return null;
        try (Socket s = new Socket()) {
            InetSocketAddress to = new InetSocketAddress(host, port);
            int ms = Math.min(CONNECT_MS, left(end));
            if (ms < 1) return null;
            s.connect(to, ms);
            s.getOutputStream().write(("GET /lan.json HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            InputStream in = s.getInputStream();
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] b = new byte[1024];
            while (all.size() < 4096 && (ms = left(end)) > 0) {
                s.setSoTimeout(ms);
                int n = in.read(b);
                if (n < 0) break;
                all.write(b, 0, n);
                String t = new String(all.toByteArray(), StandardCharsets.ISO_8859_1);
                if (!t.startsWith("HTTP/1.".substring(0, Math.min(7, t.length())))) return null;
                if (t.matches("(?s)HTTP/1\\.\\d 200.*\"app\"\\s*:\\s*\"qaquo\".*\\}.*")) return t.matches("(?s).*\"phone\"\\s*:\\s*true.*") ? "#phone" : "";
            }
        } catch (Exception e) { /* nobody there */ }
        return null;
    }
}
