import io.github.aboalhussn.qaquo.Finder;
import io.github.aboalhussn.qaquo.GameServer;
import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

/** java ServerTest            runs the tests
 *  java ServerTest serve WWW PORT KEY [lan]   only the server, on 127.0.0.1 (and 127.0.0.2), prints the port and stays */
public class ServerTest {
    static int port, passed, failed;
    static final String KEY = "s3cret";

    static GameServer.Files dir(String www) { Path root = Paths.get(www); return p -> Files.newInputStream(root.resolve(p)); }
    static InetAddress ip(String a) throws IOException { return InetAddress.getByName(a); }
    static byte[] utf(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    static void ok(boolean yes, String what) { if (yes) passed++; else failed++; System.out.println((yes ? "  ok   " : "  FAIL ") + what); }
    interface Test { void run() throws Exception; }
    static void test(String name, Test t) { System.out.println(name); try { t.run(); } catch (Throwable e) { ok(false, name + ": " + e); e.printStackTrace(System.out); } }

    static String raw(String host, String text) throws IOException {
        try (Socket s = new Socket(host, port)) {
            s.setSoTimeout(5000); s.getOutputStream().write(utf(text));
            ByteArrayOutputStream b = new ByteArrayOutputStream(); int c; while ((c = s.getInputStream().read()) >= 0) b.write(c);
            return new String(b.toByteArray(), StandardCharsets.UTF_8);
        }
    }
    static String get(String path) throws IOException { return raw("127.0.0.1", "GET " + path + " HTTP/1.1\r\nHost: x\r\n\r\n"); }

    /** A small WebSocket client. */
    static class Ws implements Closeable {
        final Socket s = new Socket(); final DataInputStream in; final String status; int op; byte[] data;
        Ws(String host, String path) throws IOException { this(host, path, 0); }
        Ws(String host, String path, int buffer) throws IOException {
            if (buffer > 0) s.setReceiveBufferSize(buffer);
            s.connect(new InetSocketAddress(host, port), 2000); s.setSoTimeout(5000); s.setTcpNoDelay(true); in = new DataInputStream(new BufferedInputStream(s.getInputStream()));
            s.getOutputStream().write(utf("GET " + path + " HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: keep-alive, Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n"));
            StringBuilder b = new StringBuilder(); while (b.indexOf("\r\n\r\n") < 0) { int c = in.read(); if (c < 0) break; b.append((char) c); } status = b.toString();
        }
        synchronized void send(int first, byte[] p) throws IOException {
            ByteBuffer b = ByteBuffer.allocate(p.length + 14).put((byte) first);
            if (p.length < 126) b.put((byte) (128 | p.length)); else if (p.length < 65536) b.put((byte) 254).putShort((short) p.length); else b.put((byte) 255).putLong(p.length);
            byte[] m = { 1, 2, 3, (byte) 200 }; b.put(m); for (int i = 0; i < p.length; i++) b.put((byte) (p[i] ^ m[i & 3]));
            s.getOutputStream().write(b.array(), 0, b.position());
        }
        void text(String t) throws IOException { send(0x81, utf(t)); }
        void hub(int type, int id, byte[] p) throws IOException { send(0x82, ByteBuffer.allocate(5 + p.length).put((byte) type).putInt(id).put(p).array()); }
        Ws next() throws IOException {
            op = in.readUnsignedByte() & 15; long n = in.readUnsignedByte(); if (n == 126) n = in.readUnsignedShort(); else if (n == 127) n = in.readLong();
            data = new byte[(int) n]; in.readFully(data); return this;
        }
        String str() { return new String(data, StandardCharsets.UTF_8); }
        /** Reads up to the goodbye: its code, or -1 when the line was just cut. */
        int bye() { try { do next(); while (op != 8); return ByteBuffer.wrap(data).getShort() & 0xffff; } catch (IOException e) { return -1; } }
        public void close() throws IOException { s.close(); }
    }

    /** Stands in for the page's worker: echoes, and notes what came. "bye" closes that player, "flood" and "texts" send it a lot. */
    static class Hub extends Thread implements Closeable {
        final Ws w; final List<String> log = Collections.synchronizedList(new ArrayList<>()); volatile int code; volatile int lastId;
        Hub() throws IOException { w = new Ws("127.0.0.1", "/hub?k=" + KEY); w.s.setSoTimeout(0); setDaemon(true); start(); }
        public void run() {
            try {
                for (;;) {
                    w.next();
                    if (w.op == 8) { code = ByteBuffer.wrap(w.data).getShort(); w.close(); return; }
                    ByteBuffer b = ByteBuffer.wrap(w.data); int type = b.get(), id = b.getInt(); byte[] p = Arrays.copyOfRange(w.data, 5, w.data.length); String t = new String(p, StandardCharsets.UTF_8);
                    log.add(type + " " + id + " " + (p.length > 60 ? "#" + p.length : t)); lastId = id;
                    if (type == 2 && t.equals("bye")) w.hub(4, id, ByteBuffer.allocate(2 + 4).putShort((short) 4001).put(utf("over")).array());
                    else if (type == 2 && t.equals("flood")) { for (int i = 0; i < 3000; i++) w.hub(3, id, new byte[2000]); w.hub(2, id, utf("after")); }
                    else if (type == 2 && t.equals("texts")) for (int i = 0; i < 300; i++) w.hub(2, id, new byte[20000]);
                    else if (type == 2 || type == 3) w.hub(type, id, p);
                }
            } catch (IOException e) { /* closed */ }
        }
        boolean saw(String re) throws InterruptedException { for (int i = 0; i < 100; i++) { synchronized (log) { for (String l : log) if (l.matches(re)) return true; } Thread.sleep(30); } return false; }
        public void close() throws IOException { w.close(); }
    }

    public static void main(String[] a) throws Exception {
        if (a.length >= 4 && a[0].equals("serve")) {
            GameServer g = new GameServer(dir(a[1]), a[3]); System.out.println(g.start(Integer.parseInt(a[2])));
            if (a.length > 4 && a[4].equals("lan")) g.setLan(Collections.singletonList(ip("127.0.0.2")));
            System.out.flush(); Thread.sleep(Long.MAX_VALUE);
        }
        Path top = Files.createTempDirectory("qaquo"), www = Files.createDirectories(top.resolve("www/assets")).getParent();
        byte[] big = new byte[3000000]; new Random(1).nextBytes(big);
        Files.write(www.resolve("index.html"), utf("<b>قاقو</b>")); Files.write(www.resolve("assets/x.js"), utf("let a")); Files.write(www.resolve("assets/a b+c.bin"), big); Files.write(top.resolve("secret.txt"), utf("SECRET"));
        ServerSocket busy = new ServerSocket(0, 5, ip("127.0.0.1"));
        GameServer g = new GameServer(dir(www.toString()), KEY);
        port = g.start(busy.getLocalPort());
        try {
            test("files", () -> {
                ok(port > busy.getLocalPort() && port == g.port() && g.start(1) == port, "takes the next free port, starts once");
                String r = get("/?room=1234");
                ok(r.startsWith("HTTP/1.1 200") && r.endsWith("<b>قاقو</b>") && r.contains("text/html") && r.contains("no-cache") && r.contains("nosniff"), "index");
                ok(get("/assets/x.js").contains("text/javascript"), "js type");
                r = raw("127.0.0.1", "HEAD /assets/x.js HTTP/1.1\r\n\r\n"); ok(r.contains("content-length: 5\r\n") && r.endsWith("\r\n\r\n"), "head");
                URLConnection u = new URL("http://127.0.0.1:" + port + "/assets/a%20b+c.bin").openConnection(Proxy.NO_PROXY);
                byte[] got = new byte[big.length]; new DataInputStream(u.getInputStream()).readFully(got); ok(Arrays.equals(got, big), "3 MB file, odd name");
                ok(get("/nope.js").startsWith("HTTP/1.1 404") && get("/assets").startsWith("HTTP/1.1 404"), "404");
                boolean safe = true;
                for (String p : new String[] { "/../secret.txt", "/%2e%2e/secret.txt", "/assets/..%2f..%2fsecret.txt", "/..%5csecret.txt", "//etc/passwd", "/%2fetc/passwd", "/a%00", "/%zz", "/./index.html" }) safe &= get(p).startsWith("HTTP/1.1 404");
                ok(safe, "nothing outside the folder");
                ok(raw("127.0.0.1", "POST / HTTP/1.1\r\ncontent-length: 3\r\n\r\nabc").startsWith("HTTP/1.1 405"), "405");
                ok(get("/lan.json").endsWith("{\"app\":\"qaquo\",\"phone\":true,\"url\":null}"), "lan.json, not hosting");
            });
            test("garbage", () -> {
                Random r = new Random(2);
                for (int i = 0; i < 40; i++) try (Socket s = new Socket("127.0.0.1", port)) { byte[] b = new byte[9000]; r.nextBytes(b); s.getOutputStream().write(b); } catch (IOException e) { /* cut */ }
                ok(raw("127.0.0.1", "hello\r\n\r\n").startsWith("HTTP/1.1 400"), "400");
                ok(get("/").startsWith("HTTP/1.1 200"), "still there");
            });
            test("without a hub", () -> {
                ok(new Ws("127.0.0.1", "/ws").status.startsWith("HTTP/1.1 503"), "/ws 503");
                ok(new Ws("127.0.0.1", "/hub?k=wrong").status.startsWith("HTTP/1.1 403") && new Ws("127.0.0.1", "/hub").status.startsWith("HTTP/1.1 403"), "wrong key, no key 403");
                ok(get("/ws").startsWith("HTTP/1.1 503") || get("/ws").startsWith("HTTP/1.1 400"), "/ws that is no socket");
            });
            Hub hub = new Hub();
            test("echo", () -> {
                Ws p = new Ws("127.0.0.1", "/ws"), q = new Ws("127.0.0.1", "/ws");
                ok(p.status.startsWith("HTTP/1.1 101") && p.status.contains("s3pPLMBiTxaQ9kYGzzhZRbK+xOo="), "handshake");
                p.text("هلا"); ok(p.next().op == 1 && p.str().equals("هلا"), "text");
                q.send(0x82, new byte[] { 0, -1, 7 }); ok(q.next().op == 2 && Arrays.equals(q.data, new byte[] { 0, -1, 7 }), "binary, to the right player");
                ok(hub.saw("1 1 127\\.0\\.0\\.1") && hub.saw("1 2 .*"), "opened with the ip");
                p.send(0x01, utf("ab")); p.send(0x89, utf("hi")); p.send(0x00, utf("cd")); p.send(0x80, utf("ef"));
                ok(p.next().op == 10 && p.str().equals("hi"), "ping between fragments"); ok(p.next().op == 1 && p.str().equals("abcdef"), "fragments");
                p.send(0x82, new byte[2048]); ok(p.next().data.length == 2048, "2048 bytes");
                p.text(""); ok(p.next().op == 1 && p.data.length == 0, "empty");
                q.send(0x88, new byte[] { 3, -24 }); ok(q.bye() == 1000 && q.in.read() < 0 && hub.saw("4 2 "), "player leaves");
                p.text("bye"); ok(p.bye() == 4001 && p.data.length == 6, "hub closes a player"); p.send(0x88, p.data); ok(p.in.read() < 0 && hub.saw("4 1 "), "and hears of it");
            });
            test("bad frames", () -> {
                Ws p = new Ws("127.0.0.1", "/ws"); p.send(0x82, new byte[2049]); ok(p.bye() == 1009, "oversize 1009");
                p = new Ws("127.0.0.1", "/ws"); p.send(0x02, new byte[2000]); p.send(0x80, new byte[49]); ok(p.bye() == 1009, "oversize in fragments");
                p = new Ws("127.0.0.1", "/ws"); p.s.getOutputStream().write(new byte[] { (byte) 0x82, (byte) 255, -1, -1, -1, -1, -1, -1, -1, -1 }); ok(p.bye() == 1009, "negative length");
                p = new Ws("127.0.0.1", "/ws"); p.s.getOutputStream().write(new byte[] { (byte) 0x81, 1, 65 }); ok(p.bye() == 1002, "not masked 1002");
                int[] bad = { 0x80, 0xC1, 0x83, 0x09, 0x8B }; boolean all = true; for (int f : bad) { p = new Ws("127.0.0.1", "/ws"); p.send(f, utf("x")); all &= p.bye() == 1002; } ok(all, "wrong opcodes 1002");
                p = new Ws("127.0.0.1", "/ws"); p.text("x"); ok(p.next().str().equals("x"), "hub unharmed"); p.close(); ok(hub.saw("4 " + hub.lastId + " "), "cut line reported");
                hub.w.send(0x82, new byte[] { 2, 0 }); hub.w.hub(9, 99, new byte[0]); hub.w.hub(2, 12345, utf("x")); hub.w.text("?");
                p = new Ws("127.0.0.1", "/ws"); p.text("y"); ok(p.next().str().equals("y"), "strange hub frames ignored"); p.close();
            });
            test("slow player", () -> {
                Ws slow = new Ws("127.0.0.1", "/ws", 4096), fast = new Ws("127.0.0.1", "/ws");
                slow.text("flood"); Thread.sleep(100); long t = System.nanoTime(); fast.text("hey"); fast.next(); ok(fast.str().equals("hey"), "others go on (" + (System.nanoTime() - t) / 1000000 + " ms, behind 6 MB of flood)");
                int n = 0; while (slow.next().op == 2) n++; ok(slow.str().equals("after") && n < 1000, "binary dropped, text kept (" + n + " of 3000 came)");
                slow.text("texts"); fast.text("hey2"); ok(fast.next().str().equals("hey2") && hub.saw("4 " + (hub.lastId - 1) + " "), "over 1e6 waiting: cut"); slow.close(); fast.close();
            });
            test("wifi side", () -> {
                Ws here = new Ws("127.0.0.1", "/ws");
                g.setLan(Arrays.asList(ip("127.0.0.2"), ip("203.0.113.9"), ip("0.0.0.0"), ip("::1"), ip("127.0.0.3")));
                ok(g.lan().equals(Arrays.asList("127.0.0.2", "127.0.0.3")), "opens what it can " + g.lan());
                ok(raw("127.0.0.3", "GET /lan.json HTTP/1.1\r\n\r\n").endsWith("\"url\":\"http://127.0.0.2:" + port + "\"}"), "lan.json url");
                ok(new Ws("127.0.0.2", "/hub?k=" + KEY).status.startsWith("HTTP/1.1 403"), "no hub from there");
                Ws b = new Ws("127.0.0.2", "/ws"), c = new Ws("127.0.0.3", "/ws"); b.text("b"); c.text("c"); ok(b.next().str().equals("b") && c.next().str().equals("c"), "players from both");
                long t = System.nanoTime(); List<String> f = Finder.find(Collections.singletonList(ip("127.0.0.77")), port, 3000);
                ok(f.equals(Arrays.asList("http://127.0.0.1:" + port + "#phone", "http://127.0.0.2:" + port + "#phone", "http://127.0.0.3:" + port + "#phone")), "found " + f + " in " + (System.nanoTime() - t) / 1000000 + " ms");
                ok(!Finder.find(Collections.singletonList(ip("127.0.0.2")), port, 3000).toString().contains("127.0.0.2"), "not itself");
                String two = "http://127.0.0.2:" + port + "#phone";
                ok(two.equals(Finder.check(" 127.0.0.2 ", port, 1000)) && two.equals(Finder.check("127.0.0.2:" + port, 1, 1000)) && two.equals(Finder.check("http://127.0.0.2:" + port + "/?room=1", 1, 1000)) && two.equals(Finder.check("١٢٧٫٠٫٠٫٢", port, 1000)), "check a typed address");
                ok(Finder.check("127.0.0.9", port, 500) == null && Finder.check("", port, 500) == null && Finder.check("a b:x", port, 500) == null && Finder.check(null, port, 500) == null, "check wrong ones");
                t = System.nanoTime(); ok(Finder.check("127.0.0.1", busy.getLocalPort(), 600) == null && (System.nanoTime() - t) / 1000000 < 900, "a silent one does not hold it up");
                g.setLan(Collections.singletonList(ip("127.0.0.3")));
                ok(b.bye() == 1001 && g.lan().equals(Collections.singletonList("127.0.0.3")), "closed with its players");
                boolean shut = false; for (int k = 0; k < 40 && !shut; k++) try { new Socket("127.0.0.2", port).close(); Thread.sleep(25); } catch (ConnectException e) { shut = true; } ok(shut, "and refuses");
                c.text("c2"); here.text("h"); ok(c.next().str().equals("c2") && here.next().str().equals("h"), "the others stay");
                g.setLan(Collections.emptyList()); ok(c.bye() == 1001 && g.lan().isEmpty(), "hosting off"); g.setLan(Collections.singletonList(ip("127.0.0.2"))); ok(g.lan().size() == 1, "on again"); here.close();
            });
            test("crowd", () -> {
                List<Socket> all = new ArrayList<>(); for (int i = 0; i < 80; i++) all.add(new Socket("127.0.0.2", port)); Thread.sleep(200);
                int cut = 0; for (Socket s : all) { s.setSoTimeout(20); try { if (s.getInputStream().read() < 0) cut++; } catch (SocketTimeoutException e) { /* open */ } catch (IOException e) { cut++; } }
                ok(cut >= 16, "limit (" + cut + " of 80 turned away)"); ok(get("/").startsWith("HTTP/1.1 200"), "own page still served"); Thread.sleep(11000);
                all.get(0).setSoTimeout(500); ok(all.get(0).getInputStream().read() < 0, "silent ones cut after 10 s"); for (Socket s : all) s.close();
                ok(raw("127.0.0.2", "GET / HTTP/1.1\r\n\r\n").startsWith("HTTP/1.1 200"), "room again");
            });
            test("hub replaced and gone", () -> {
                Ws p = new Ws("127.0.0.1", "/ws"); p.text("1"); p.next(); Hub two = new Hub(); ok(p.bye() == 1012, "players of the old one 1012"); hub.join(3000); ok(hub.code == 4001, "old hub told");
                Ws q = new Ws("127.0.0.2", "/ws"); q.text("2"); ok(q.next().str().equals("2") && two.saw("2 \\d+ 2"), "new one works");
                two.close(); ok(q.bye() == 1012, "hub gone 1012"); ok(new Ws("127.0.0.1", "/ws").status.startsWith("HTTP/1.1 503"), "then 503");
                Hub three = new Hub(); q = new Ws("127.0.0.1", "/ws"); g.stop(); ok(q.bye() == -1 && g.port() == 0 && g.lan().isEmpty(), "stop"); three.close();
                port = g.start(0); ok(get("/").startsWith("HTTP/1.1 200"), "starts again");
            });
            g.stop(); Thread.sleep(2600); List<String> left = new ArrayList<>(); for (Thread t : Thread.getAllStackTraces().keySet()) if (t.getName().startsWith("qaquo")) left.add(t.getName()); ok(left.isEmpty(), "no threads left " + left);
        } finally { g.stop(); try (java.util.stream.Stream<Path> f = Files.walk(top)) { f.sorted(Comparator.reverseOrder()).forEach(x -> x.toFile().delete()); } }
        System.out.println(passed + " passed, " + failed + " failed"); System.exit(failed > 0 ? 1 : 0);
    }
}
