package io.github.aboalhussn.qaquo;

import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/** The game's files and sockets, from inside the phone. The rooms themselves run in the page (the hub), see android/CONTRACT.md. */
public final class GameServer {
    public interface Files { InputStream open(String path) throws IOException; }

    static final int MAX_CONNS = 64, MAX_HEAD = 8192, MAX_PLAYER = 2048, MAX_HUB = 1 << 20;
    static final int SKIP_BINARY = 16000, CUT = 1000000, HUB_SKIP = 1000000, HUB_CUT = 4000000;
    static final long HANDSHAKE_MS = 10000, STALL_MS = 30000, CLOSE_MS = 2000;
    private static final Charset UTF8 = StandardCharsets.UTF_8;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[] t = { "html", "text/html; charset=utf-8", "js", "text/javascript; charset=utf-8", "mjs", "text/javascript; charset=utf-8", "css", "text/css; charset=utf-8",
            "json", "application/json; charset=utf-8", "webmanifest", "application/manifest+json", "map", "application/json", "txt", "text/plain; charset=utf-8", "svg", "image/svg+xml",
            "png", "image/png", "jpg", "image/jpeg", "jpeg", "image/jpeg", "webp", "image/webp", "gif", "image/gif", "ico", "image/x-icon", "woff2", "font/woff2", "woff", "font/woff",
            "ttf", "font/ttf", "mp3", "audio/mpeg", "ogg", "audio/ogg", "wav", "audio/wav", "m4a", "audio/mp4", "mp4", "video/mp4", "wasm", "application/wasm", "glb", "model/gltf-binary" };
        for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]);
    }

    private final Files files;
    private final byte[] key;
    private final Object lock = new Object(); // guards everything below; a Conn's own lock is only ever taken inside it, never the other way round
    private final Map<String, Listener> lan = new LinkedHashMap<>();
    private final Set<Conn> conns = new HashSet<>();
    private final Map<Integer, Conn> players = new HashMap<>();
    private Listener home;
    private Conn hub;
    private int port, lastId;

    public GameServer(Files files, String key) { this.files = files; this.key = key.getBytes(UTF8); }

    public int start(int first) throws IOException {
        synchronized (lock) {
            if (home != null) return port;
            InetAddress me = InetAddress.getByAddress(new byte[] { 127, 0, 0, 1 });
            IOException last = null;
            for (int p = first; p < first + 50 && p < 65536 && home == null; p++) {
                try { home = new Listener(me, p); } catch (IOException e) { last = e; }
            }
            if (home == null) throw last != null ? last : new IOException("no port");
            port = home.server.getLocalPort();
            final Listener mine = home;
            home.open();
            daemon("qaquo-clock", () -> clock(mine));
            return port;
        }
    }

    public int port() { synchronized (lock) { return port; } }

    public void stop() {
        List<Conn> all;
        synchronized (lock) {
            if (home == null) return;
            shut(home.server); home = null; hub = null; port = 0;
            for (Listener l : lan.values()) shut(l.server);
            lan.clear(); players.clear(); all = new ArrayList<>(conns);
        }
        for (Conn c : all) c.kill();
    }

    public void setLan(Collection<InetAddress> want) {
        List<Conn> gone = new ArrayList<>();
        synchronized (lock) {
            if (home == null) return;
            Map<String, Listener> next = new LinkedHashMap<>(); // in the order asked for: the first is the one the friends are given
            for (InetAddress a : want) {
                if (!(a instanceof Inet4Address) || a.isAnyLocalAddress() || next.containsKey(a.getHostAddress())) continue;
                Listener l = lan.remove(a.getHostAddress());
                if (l == null) try { l = new Listener(a, port); l.open(); } catch (IOException e) { continue; }
                next.put(a.getHostAddress(), l);
            }
            for (Listener l : lan.values()) { shut(l.server); for (Conn c : conns) if (c.from == l) gone.add(c); }
            lan.clear(); lan.putAll(next);
        }
        for (Conn c : gone) if (c.ws) c.end(1001, "closed"); else c.kill();
    }

    public List<String> lan() { synchronized (lock) { return new ArrayList<>(lan.keySet()); } }

    // ---- connections

    private final class Listener {
        final ServerSocket server = new ServerSocket();
        int open; // under lock. Counted apart, so a crowd on the wifi cannot lock the phone's own page out

        Listener(InetAddress a, int p) throws IOException {
            // A door that was closed a moment ago stays taken until its thread has left accept(), so ask a few times.
            for (int k = 0; ; k++) {
                try { server.setReuseAddress(true); server.bind(new InetSocketAddress(a, p), 50); return; } catch (IOException e) {
                    if (k < 10 && String.valueOf(e.getMessage()).contains("in use") && !server.isClosed()) { pause(30); continue; }
                    shut(server); throw e;
                }
            }
        }

        void open() { daemon("qaquo-door", this::accept); }

        void accept() {
            while (!server.isClosed()) {
                Socket s = null;
                try {
                    s = server.accept();
                    Conn c = new Conn(s, this);
                    synchronized (lock) {
                        if (server.isClosed() || open >= MAX_CONNS) { shut(s); continue; }
                        open++; conns.add(c);
                    }
                    try { daemon("qaquo-in", c); } catch (Throwable e) { c.done(); }
                } catch (Exception e) { shut(s); pause(50); }
            }
        }
    }

    /** Closes whoever takes too long: to say what it wants, to take a file, or to answer a goodbye. */
    private void clock(Listener mine) {
        for (;;) {
            pause(250);
            List<Conn> late = new ArrayList<>();
            long now = now();
            synchronized (lock) {
                if (home != mine) return;
                for (Conn c : conns) if (c.deadline != 0 && now > c.deadline) late.add(c);
            }
            for (Conn c : late) c.kill();
        }
    }

    private final class Conn implements Runnable {
        final Socket s;
        final Listener from;
        final ArrayDeque<byte[]> queue = new ArrayDeque<>(); // with `queued` and `ending` under this
        long queued;
        boolean ending, dead;
        volatile boolean ws;
        volatile long deadline = now() + HANDSHAKE_MS;
        DataInputStream in;
        OutputStream out;
        Conn boss; // the hub a player belongs to; null for the hub itself
        int id;

        Conn(Socket s, Listener from) { this.s = s; this.from = from; }

        @Override public void run() {
            try {
                s.setTcpNoDelay(true);
                in = new DataInputStream(new BufferedInputStream(s.getInputStream(), 4096)); out = s.getOutputStream();
                request();
            } catch (Exception | OutOfMemoryError e) { /* gone, or talking nonsense: closed below */ } finally { done(); }
        }

        void done() {
            kill();
            List<Conn> left = new ArrayList<>();
            synchronized (lock) {
                if (conns.remove(this)) from.open--;
                if (boss != null) players.remove(id, this); else left = drop(this);
            }
            for (Conn p : left) p.end(1012, "restart");
            if (boss != null) boss.toHub(4, id, new byte[0], 0);
        }

        // -- http

        void request() throws IOException {
            String head = head();
            String[] lines = head.split("\r?\n"), first = lines[0].split(" ");
            if (first.length != 3 || !first[2].startsWith("HTTP/1.") || !first[1].startsWith("/")) { reply(400, null, null, true); return; }
            Map<String, String> h = new HashMap<>();
            for (int i = 1; i < lines.length; i++) { int c = lines[i].indexOf(':'); if (c > 0) h.put(lines[i].substring(0, c).trim().toLowerCase(Locale.ROOT), lines[i].substring(c + 1).trim()); }
            int q = first[1].indexOf('?');
            String path = q < 0 ? first[1] : first[1].substring(0, q), query = q < 0 ? "" : first[1].substring(q + 1);
            boolean get = first[0].equals("GET");
            if (path.equals("/ws") || path.equals("/hub")) { if (get) socket(path.equals("/hub"), query, h); else reply(405, null, null, true); return; }
            if (!get && !first[0].equals("HEAD")) { reply(405, null, null, true); return; }
            if (path.equals("/lan.json")) {
                List<String> l = lan();
                reply(200, TYPES.get("json"), ("{\"app\":\"qaquo\",\"phone\":true,\"url\":" + (l.isEmpty() ? "null" : "\"http://" + l.get(0) + ":" + port() + "\"") + "}").getBytes(UTF8), get);
                return;
            }
            String name = path.equals("/") ? "index.html" : clean(path);
            byte[] body = null;
            int code = 200;
            if (name == null) code = 404; else try (InputStream f = files.open(name)) {
                if (f == null) throw new FileNotFoundException(name);
                ByteArrayOutputStream all = new ByteArrayOutputStream(Math.max(1024, f.available()));
                byte[] b = new byte[16384];
                for (int n; (n = f.read(b)) > 0; ) all.write(b, 0, n);
                body = all.toByteArray();
            } catch (IOException | RuntimeException e) { code = 404; }
            String type = code != 200 ? null : TYPES.get(name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT));
            reply(code, type == null && code == 200 ? "application/octet-stream" : type, body, get);
        }

        String head() throws IOException {
            ByteArrayOutputStream b = new ByteArrayOutputStream(512);
            for (int c, ends = 0; ends < 2; ) {
                if ((c = in.read()) < 0 || b.size() >= MAX_HEAD) throw new EOFException();
                b.write(c); ends = c == '\n' ? ends + 1 : c == '\r' ? ends : 0;
            }
            return new String(b.toByteArray(), StandardCharsets.ISO_8859_1);
        }

        void reply(int code, String type, byte[] body, boolean send) throws IOException {
            String why = code == 200 ? "OK" : code == 400 ? "Bad Request" : code == 403 ? "Forbidden" : code == 404 ? "Not Found" : code == 405 ? "Method Not Allowed" : "Service Unavailable";
            if (body == null) { body = why.getBytes(UTF8); type = TYPES.get("txt"); }
            deadline = now() + STALL_MS;
            out.write(("HTTP/1.1 " + code + " " + why + "\r\ncontent-type: " + type + "\r\ncontent-length: " + body.length
                + "\r\ncache-control: no-cache\r\nx-content-type-options: nosniff\r\nconnection: close\r\n\r\n").getBytes(UTF8));
            for (int at = 0; send && at < body.length; at += 16384) { out.write(body, at, Math.min(16384, body.length - at)); deadline = now() + STALL_MS; }
            // Closing with something unread would reset the line and lose the end of the answer.
            s.shutdownOutput(); deadline = now() + CLOSE_MS;
            byte[] rest = new byte[1024];
            while (in.read(rest) >= 0) { /* until the other side closes, or the clock does */ }
        }

        // -- sockets

        void socket(boolean asHub, String query, Map<String, String> h) throws IOException {
            if (asHub) {
                boolean ok = from.server.getInetAddress().getHostAddress().equals("127.0.0.1") && s.getInetAddress().isLoopbackAddress(), known = false;
                for (String p : query.split("&")) if (p.startsWith("k=")) known = MessageDigest.isEqual(p.substring(2).getBytes(UTF8), key);
                if (!ok || !known) { reply(403, null, null, true); return; }
            }
            String k = h.get("sec-websocket-key"), up = h.get("upgrade"), con = h.get("connection");
            if (k == null || k.length() > 64 || !"websocket".equalsIgnoreCase(up) || con == null || !con.toLowerCase(Locale.ROOT).contains("upgrade") || !"13".equals(h.get("sec-websocket-version"))) { reply(400, null, null, true); return; }
            byte[] hello = ("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept(k) + "\r\n\r\n").getBytes(UTF8);
            byte[] ip = s.getInetAddress().getHostAddress().getBytes(UTF8);
            if (!asHub) s.setSendBufferSize(32768); // what waits in the phone's own buffer is old news to a slow player
            List<Conn> left = new ArrayList<>();
            Conn old = null, h2;
            synchronized (lock) {
                if (dead || home == null) return;
                if (asHub) { old = hub; if (old != null) left = drop(old); hub = this; }
                h2 = hub;
                if (h2 != null) {
                    ws = true; deadline = 0; put(hello); // first in the queue, before anybody can find this connection
                    if (!asHub) { boss = h2; id = ++lastId; players.put(id, this); h2.toHub(1, id, ip, ip.length); }
                }
            }
            if (h2 == null) { reply(503, null, null, true); return; }
            for (Conn p : left) p.end(1012, "restart");
            if (old != null) old.end(4001, "replaced");
            daemon("qaquo-out", this::write);
            read();
        }

        void read() throws IOException {
            int max = boss == null ? MAX_HUB : MAX_PLAYER, kind = 0;
            byte[] msg = null;
            for (;;) {
                int a = in.readUnsignedByte(), b = in.readUnsignedByte(), op = a & 15;
                boolean fin = a > 127;
                long len = b & 127;
                if (len == 126) len = in.readUnsignedShort(); else if (len == 127) len = in.readLong();
                boolean control = op > 7;
                if ((a & 0x70) != 0 || b < 128 || (control ? op > 10 || !fin || len > 125 : op > 2 || (op == 0) != (msg != null))) { fail(1002); return; }
                if (len < 0 || len + (control || msg == null ? 0 : msg.length) > max) { fail(1009); return; }
                byte[] mask = new byte[4], p = new byte[(int) len];
                in.readFully(mask); in.readFully(p);
                for (int i = 0; i < p.length; i++) p[i] ^= mask[i & 3];
                if (op == 8) { end(p.length > 1 ? (p[0] & 255) << 8 | p[1] & 255 : 1000, ""); flushed(); return; }
                if (op == 9) { send(10, p, 0, p.length); continue; }
                if (op == 10) continue;
                if (op != 0) { kind = op; msg = p; } else {
                    byte[] j = new byte[msg.length + p.length];
                    System.arraycopy(msg, 0, j, 0, msg.length); System.arraycopy(p, 0, j, msg.length, p.length); msg = j;
                }
                if (!fin) continue;
                if (boss == null) fromHub(kind, msg); else if (!isEnding() && !boss.toHub(kind == 1 ? 2 : 3, id, msg, msg.length)) return;
                msg = null;
            }
        }

        void fail(int code) throws IOException { end(code, ""); byte[] rest = new byte[1024]; while (in.read(rest) >= 0) { /* the clock ends it */ } }

        void fromHub(int kind, byte[] m) {
            if (kind != 2 || m.length < 5 || isEnding()) return;
            ByteBuffer b = ByteBuffer.wrap(m);
            int type = b.get();
            Conn p;
            int who = b.getInt();
            synchronized (lock) { p = hub == this ? players.get(who) : null; }
            if (p == null) return;
            if (type == 2 || type == 3) p.send(type - 1, m, 5, m.length - 5);
            else if (type == 4) p.end(m.length < 7 ? 1000 : b.getShort() & 0xffff, m.length < 8 ? "" : new String(m, 7, m.length - 7, UTF8));
        }

        /** False when the hub is so far behind that this sender has to go. */
        boolean toHub(int type, int who, byte[] m, int n) {
            long q = queuedNow();
            if (type == 3 && q > HUB_SKIP) return true;
            if (type == 2 && q > HUB_CUT) return false;
            byte[] f = ByteBuffer.allocate(5 + n).put((byte) type).putInt(who).put(m, 0, n).array();
            put(frame(2, f, 0, f.length));
            return true;
        }

        void send(int op, byte[] m, int at, int n) {
            long q = queuedNow();
            if (op == 2 && q > SKIP_BINARY) return;
            if (q > (boss == null ? 4 * HUB_CUT : CUT)) { kill(); return; }
            put(frame(op, m, at, n));
        }

        synchronized long queuedNow() { return queued; }
        synchronized boolean isEnding() { return ending; }
        synchronized void put(byte[] f) { if (ending || dead) return; queue.add(f); queued += f.length; notifyAll(); }

        /** Says goodbye after what is already waiting; the clock cuts whoever does not take it in time. */
        synchronized void end(int code, String why) {
            if (ending || dead) return;
            if (!(code >= 1000 && code <= 1014 && code != 1004 && code != 1005 && code != 1006 || code >= 3000 && code <= 4999)) code = 1000;
            byte[] w = why.getBytes(UTF8);
            int n = Math.min(w.length, 123);
            while (n > 0 && n < w.length && (w[n] & 0xC0) == 0x80) n--;
            put(frame(8, ByteBuffer.allocate(2 + n).putShort((short) code).put(w, 0, n).array(), 0, 2 + n));
            ending = true; deadline = now() + CLOSE_MS;
        }

        synchronized void flushed() { try { while (queued > 0 && !dead) wait(); } catch (InterruptedException e) { /* closing anyway */ } }

        void write() {
            try {
                for (;;) {
                    byte[] f;
                    synchronized (this) { while (queue.isEmpty()) { if (dead || ending) return; wait(); } f = queue.poll(); }
                    out.write(f);
                    synchronized (this) { queued -= f.length; notifyAll(); }
                }
            } catch (IOException | InterruptedException e) { kill(); }
        }

        void kill() { synchronized (this) { dead = true; queue.clear(); notifyAll(); } shut(s); }
    }

    /** Under lock: takes the hub away and gives back the players that were on it. */
    private List<Conn> drop(Conn h) {
        List<Conn> left = new ArrayList<>();
        if (hub != h) return left;
        hub = null; left.addAll(players.values()); players.clear();
        return left;
    }

    static byte[] frame(int op, byte[] m, int at, int n) {
        ByteBuffer b = ByteBuffer.allocate(n + (n < 126 ? 2 : n < 65536 ? 4 : 10)).put((byte) (128 | op));
        if (n < 126) b.put((byte) n); else if (n < 65536) b.put((byte) 126).putShort((short) n); else b.put((byte) 127).putLong(n);
        return b.put(m, at, n).array();
    }

    static String accept(String k) throws IOException {
        try { return Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest((k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(UTF8))); } catch (java.security.GeneralSecurityException e) { throw new IOException(e); }
    }

    /** The path inside the files, or null for anything that is not a plain name in there. */
    static String clean(String path) {
        try { path = URLDecoder.decode(path.substring(1).replace("+", "%2B"), "UTF-8"); } catch (Exception e) { return null; }
        for (int i = 0; i < path.length(); i++) if (path.charAt(i) < 32 || path.charAt(i) == '\\' || path.charAt(i) == ':') return null;
        for (String part : path.split("/", -1)) if (part.isEmpty() || part.equals(".") || part.equals("..")) return null;
        return path;
    }

    private static long now() { return System.nanoTime() / 1000000 + (1L << 40); } // never 0: that means no deadline
    private static void pause(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { /* nobody interrupts these */ } }
    private static void shut(Closeable c) { try { if (c != null) c.close(); } catch (IOException e) { /* closed */ } }
    private static void daemon(String name, Runnable r) { Thread t = new Thread(r, name); t.setDaemon(true); t.start(); }
}
