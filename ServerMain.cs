// LogiVisionClassServer.exe: the LogiVision Training Studio web server.
// It serves the web app (app.html, embedded) and the class API on one port, and keeps accounts and progress in SQL Server.
// Installed and updated by LogiVisionServerSetup.exe (ServerSetup.cs); runs as the Windows service "LogiVisionClassServer".
//
//   LogiVisionClassServer.exe                          run as the Windows service (started by Windows)
//   LogiVisionClassServer.exe --run [--data DIR]       run in this window instead (for testing; Ctrl+C stops)
//   LogiVisionClassServer.exe --setup --sql "connection string" [--data DIR] [--port N] [--grant "DOMAIN\Account"]
//       [--admin USERNAME [--admin-name "Full Name"]]  (password from LV_ADMIN_PASSWORD)
//       creates the database and tables, writes class-server.config, creates (or resets) the setup admin
//   LogiVisionClassServer.exe --smoke-test             build check: serves the page; class API round trip on LocalDB if present
//
// Settings live in class-server.config (JSON: port, connectionString) in the data folder
// (default C:\ProgramData\LogiVisionTrainer\class). Messages go to class-server.log there.
// C# 5 (csc v4.0.30319): no newer syntax.
using System;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
#if !NET
using System.ServiceProcess;
using System.Web.Script.Serialization;
#endif

[assembly: AssemblyTitle("LogiVision Training Studio class server")]
[assembly: AssemblyDescription("Web server for LogiVision Training Studio: the web app, class accounts and progress")]
[assembly: AssemblyCompany("Aleem Maknojia")]
[assembly: AssemblyProduct("LogiVision Training Studio - Practicum Training Edition")]
[assembly: AssemblyCopyright("Created by Aleem Maknojia (2026)")]
[assembly: AssemblyVersion("2.0.0.0")]
[assembly: AssemblyFileVersion("2.0.0.0")]

namespace LogiVisionTrainer
{
    internal static class ServerProgram
    {
        public const string ServiceName = "LogiVisionClassServer";

        private static int Main(string[] args)
        {
            if (Has(args, "--smoke-test")) return RunSmokeTest();
            if (Has(args, "--setup")) return RunSetup(args);
            if (Has(args, "--run"))
            {
                Runner r = new Runner(args);
                if (!r.Start(false)) return r.ExitCode;
                Console.WriteLine("Press Ctrl+C to stop.");
                new ManualResetEvent(false).WaitOne();
                return 0;
            }
#if NET
            // Linux / Docker build: systemd or the container runs "--run"; there is no Windows service here.
            Console.WriteLine("LogiVision class server (Linux/Docker build). Set it up with --setup, then start it with --run.");
            return 1;
#else
            if (Environment.UserInteractive)
            {
                Console.WriteLine("LogiVision class server. Install it with LogiVisionServerSetup.exe, or test it here with --run.");
                return 1;
            }
            ServiceBase.Run(new ClassService(args));
            return 0;
#endif
        }

        internal static bool Has(string[] args, string name)
        {
            foreach (string a in args) if (string.Equals(a, name, StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }

        internal static string ArgValue(string[] args, string name)
        {
            for (int i = 0; i < args.Length - 1; i++) if (string.Equals(args[i], name, StringComparison.OrdinalIgnoreCase)) return args[i + 1];
            return null;
        }

        internal static string DataDir(string[] args)
        {
            // --data, else LV_DATA_DIR, else C:\ProgramData\LogiVisionTrainer\class on Windows and /var/lib/logivision on Linux.
            string dir = ArgValue(args, "--data") ?? Environment.GetEnvironmentVariable("LV_DATA_DIR");
            if (string.IsNullOrEmpty(dir))
                dir = Path.DirectorySeparatorChar == '\\'
                    ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "LogiVisionTrainer", "class")
                    : "/var/lib/logivision";
            Directory.CreateDirectory(dir);
            return dir;
        }

        internal static Action<string> Logger(string dir)
        {
            string log = Path.Combine(dir, "class-server.log");
            return delegate (string m) { try { File.AppendAllText(log, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + m + Environment.NewLine); } catch { } Console.WriteLine(m); };
        }

        internal static byte[] EmbeddedHtml()
        {
            using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.html"))
            {
                if (s == null) throw new InvalidOperationException("Embedded resource 'app.html' was not found.");
                using (MemoryStream ms = new MemoryStream()) { s.CopyTo(ms); return ms.ToArray(); }
            }
        }

        // ---------- --setup ----------
        private static int RunSetup(string[] args)
        {
            string dir = DataDir(args);
            Action<string> say = Logger(dir);
            string sql = ArgValue(args, "--sql"), grant = ArgValue(args, "--grant"), admin = ArgValue(args, "--admin"), adminName = ArgValue(args, "--admin-name");
            int port = ClassServer.DefaultPort; string p = ArgValue(args, "--port"); if (p != null && !int.TryParse(p, out port)) { say("SETUP FAILED: --port must be a number."); return 2; }
            if (string.IsNullOrEmpty(sql)) { say("SETUP FAILED: --sql \"connection string\" is required."); return 2; }
            try
            {
                ClassStore.EnsureDatabase(sql, grant);
                say("Database and tables are ready." + (string.IsNullOrEmpty(grant) ? "" : " " + grant + " can use the database."));
                Dictionary<string, object> c = new Dictionary<string, object>();
                c["port"] = port; c["connectionString"] = sql;
                File.WriteAllText(Path.Combine(dir, "class-server.config"), new JavaScriptSerializer().Serialize(c), Encoding.UTF8);
                say("Settings saved to " + Path.Combine(dir, "class-server.config") + ".");
                // --admin-if-missing (Docker and Linux restarts): leave an existing admin and its password alone.
                if (!string.IsNullOrEmpty(admin) && Has(args, "--admin-if-missing") && new ClassStore(sql).AnyRole("admin"))
                    say("An admin account already exists; left as it is.");
                else if (!string.IsNullOrEmpty(admin))
                {
                    string e = new ClassServer(sql).CreateOrResetAdmin(admin, Environment.GetEnvironmentVariable("LV_ADMIN_PASSWORD"), adminName);
                    if (e != null) { say("SETUP FAILED: admin account: " + e); return 3; }
                    say("Admin account '" + admin.Trim().ToLowerInvariant() + "' is ready.");
                }
                say("SETUP OK");
                return 0;
            }
            catch (Exception ex) { say("SETUP FAILED: " + ex.Message); return 1; }
        }

        // ---------- --smoke-test ----------
        private static int RunSmokeTest()
        {
            try
            {
                byte[] html = EmbeddedHtml();
                string text = Encoding.UTF8.GetString(html);
                if (text.IndexOf("Aleem Maknojia", StringComparison.Ordinal) < 0 || text.IndexOf("Complete Guide", StringComparison.Ordinal) < 0 || text.IndexOf("classGateStart", StringComparison.Ordinal) < 0)
                { Console.Error.WriteLine("FAIL: embedded app.html is not the trainer."); return 2; }
                string err = ClassSmoke(html);
                if (err != null) { Console.Error.WriteLine("FAIL: class server: " + err); return 8; }
                Console.WriteLine("SMOKE_TEST_PASSED htmlBytes=" + html.Length);
                return 0;
            }
            catch (Exception ex) { Console.Error.WriteLine("FAIL: " + ex); return 1; }
        }

        // Web page + class API round trip against SQL Server (LV_SMOKE_SQL, else LocalDB). Skipped when neither is installed.
        private static string ClassSmoke(byte[] html)
        {
            string dbName = "LvSmoke_" + Guid.NewGuid().ToString("N").Substring(0, 12);
            string baseCs = Environment.GetEnvironmentVariable("LV_SMOKE_SQL");
            if (string.IsNullOrEmpty(baseCs)) baseCs = @"Server=(localdb)\MSSQLLocalDB;Integrated Security=True;Connect Timeout=30";
            SqlConnectionStringBuilder sb = new SqlConnectionStringBuilder(baseCs); sb.InitialCatalog = dbName;
            string cs = sb.ConnectionString;
            try { ClassStore.EnsureDatabase(cs, null); }
            catch (Exception ex) { Console.WriteLine("CLASS_TEST_SKIPPED (no SQL Server for the test: " + ex.Message.Split('\n')[0] + ")"); return null; }
            ClassServer srv = new ClassServer(cs);
            srv.HtmlBytes = html;
            TcpListener probe = new TcpListener(IPAddress.Loopback, 0); probe.Start(); int port = ((IPEndPoint)probe.LocalEndpoint).Port; probe.Stop();
            try
            {
                srv.Start(port);
                string b = "http://127.0.0.1:" + port + "/class/api/";
                int st; string r;
                r = Call("http://127.0.0.1:" + port + "/", "GET", null, null, out st); if (st != 200 || r.IndexOf("Aleem Maknojia", StringComparison.Ordinal) < 0) return "web page not served";
                string e = srv.CreateOrResetAdmin("Admin", "admin-pass-1", "Setup Admin"); if (e != null) return "admin " + e;
                r = Call(b + "login", "POST", "{\"username\":\"admin\",\"password\":\"admin-pass-1\"}", null, out st);
                string ta = Pick(r, "token"); if (st != 200 || ta == null) return "admin login " + r;
                r = Call(b + "accounts", "POST", "{\"username\":\"teacher\",\"name\":\"Teacher One\",\"role\":\"student\"}", ta, out st);
                string tempT = Pick(r, "tempPassword"); if (st != 200 || tempT == null || r.IndexOf("\"role\":\"trainer\"", StringComparison.Ordinal) < 0) return "admin add trainer " + r;
                r = Call(b + "login", "POST", "{\"username\":\"teacher\",\"password\":\"" + tempT + "\"}", null, out st);
                string tt = Pick(r, "token"); if (st != 200 || r.IndexOf("\"mustChange\":true", StringComparison.Ordinal) < 0) return "trainer login " + r;
                Call(b + "accounts", "GET", null, tt, out st); if (st != 403) return "trainer allowed in before password change";
                Call(b + "password", "POST", "{\"old\":\"" + tempT + "\",\"new\":\"teach-pass-1\"}", tt, out st); if (st != 200) return "trainer password change " + st;
                r = Call(b + "accounts", "GET", null, tt, out st); if (st != 200 || r.IndexOf("\"admin\"", StringComparison.Ordinal) >= 0) return "trainer sees admin " + r;
                Call(b + "accounts/reset", "POST", "{\"username\":\"admin\"}", tt, out st); if (st != 404 && st != 403) return "trainer reset the admin " + st;
                r = Call(b + "accounts", "POST", "{\"username\":\"teacher2\",\"name\":\"Teacher Two\"}", ta, out st); if (st != 200) return "admin add second trainer " + r;
                Call(b + "accounts/reset", "POST", "{\"username\":\"teacher2\"}", tt, out st); if (st != 403) return "trainer reset another trainer " + st;
                Call(b + "accounts/reset", "POST", "{\"username\":\"teacher2\"}", ta, out st); if (st != 200) return "admin reset a trainer " + st;
                Call(b + "accounts/remove", "POST", "{\"username\":\"teacher2\"}", tt, out st); if (st != 403) return "trainer removed another trainer " + st;
                Call(b + "accounts/remove", "POST", "{\"username\":\"teacher2\"}", ta, out st); if (st != 200) return "admin remove a trainer " + st;
                r = Call(b + "accounts", "POST", "{\"username\":\"sam\",\"name\":\"Sam Student\"}", tt, out st);
                string temp = Pick(r, "tempPassword"); if (st != 200 || temp == null) return "add student " + r;
                r = Call(b + "accounts/reset", "POST", "{\"username\":\"sam\"}", tt, out st); temp = Pick(r, "tempPassword"); if (st != 200 || temp == null) return "trainer reset a student " + r;
                Call(b + "login", "POST", "{\"username\":\"sam\",\"password\":\"wrong-pass\"}", null, out st); if (st != 401) return "wrong password accepted";
                r = Call(b + "login", "POST", "{\"username\":\"sam\",\"password\":\"" + temp + "\"}", null, out st);
                string ts = Pick(r, "token"); if (st != 200 || r.IndexOf("\"mustChange\":true", StringComparison.Ordinal) < 0) return "student login " + r;
                Call(b + "me/progress", "PUT", "{\"results\":{}}", ts, out st); if (st != 403) return "progress allowed before password change";
                Call(b + "password", "POST", "{\"old\":\"" + temp + "\",\"new\":\"my-own-pass\"}", ts, out st); if (st != 200) return "password change " + st;
                Call(b + "me/progress", "PUT", "{\"results\":{\"1.1\":{\"done\":true}},\"store\":{\"lbossDb\":{\"plus\":[]}},\"summary\":{\"totals\":{\"done\":1},\"modules\":[{\"num\":\"1\",\"lessons\":[{\"id\":\"1.1\",\"status\":\"star\",\"hints\":0}]}]}}", ts, out st); if (st != 200) return "progress put " + st;
                r = Call(b + "me/progress", "GET", null, ts, out st); if (st != 200 || r.IndexOf("\"1.1\"", StringComparison.Ordinal) < 0 || r.IndexOf("\"lbossDb\"", StringComparison.Ordinal) < 0) return "progress get " + r;
                Call(b + "accounts", "GET", null, ts, out st); if (st != 403) return "student could list accounts";
                Call(b + "me/progress", "PUT", "{\"results\":{}}", tt, out st); if (st != 403) return "trainer saved course progress";
                r = Call(b + "accounts", "GET", null, tt, out st); if (st != 200 || r.IndexOf("Sam Student", StringComparison.Ordinal) < 0 || r.IndexOf("\"done\":1", StringComparison.Ordinal) < 0) return "trainer view " + r;
                r = Call(b + "accounts", "GET", null, ta, out st); if (st != 200 || r.IndexOf("Sam Student", StringComparison.Ordinal) >= 0) return "admin sees students " + r;
                using (SqlConnection c = new SqlConnection(cs))
                {
                    c.Open();
                    if ((int)new SqlCommand("SELECT COUNT(*) FROM dbo.LvLessonResults WHERE Username = 'sam' AND LessonId = '1.1' AND Status = 'star'", c).ExecuteScalar() != 1) return "lesson row missing";
                }
                Call(b + "accounts/remove", "POST", "{\"username\":\"sam\"}", tt, out st); if (st != 200) return "remove " + st;
                Call(b + "me/progress", "GET", null, ts, out st); if (st != 401) return "removed student still signed in";
                Console.WriteLine("CLASS_TEST_PASSED");
                return null;
            }
            finally
            {
                srv.Dispose();
                try
                {
                    SqlConnection.ClearAllPools();
                    SqlConnectionStringBuilder m = new SqlConnectionStringBuilder(cs); m.InitialCatalog = "master";
                    using (SqlConnection c = new SqlConnection(m.ConnectionString)) { c.Open(); new SqlCommand("ALTER DATABASE [" + dbName + "] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [" + dbName + "]", c).ExecuteNonQuery(); }
                }
                catch { }
            }
        }

        private static string Pick(string json, string key)
        {
            if (json == null) return null;
            string k = "\"" + key + "\":\"";
            int i = json.IndexOf(k, StringComparison.Ordinal); if (i < 0) return null;
            i += k.Length; int j = json.IndexOf('"', i);
            return j < 0 ? null : json.Substring(i, j - i);
        }

        private static string Call(string url, string method, string json, string token, out int status)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Method = method; req.Timeout = 5000; req.Proxy = null;
            if (token != null) req.Headers["Authorization"] = "Bearer " + token;
            if (json != null)
            {
                byte[] data = Encoding.UTF8.GetBytes(json);
                req.ContentType = "application/json"; req.ContentLength = data.Length;
                using (Stream rs = req.GetRequestStream()) rs.Write(data, 0, data.Length);
            }
            HttpWebResponse resp;
            try { resp = (HttpWebResponse)req.GetResponse(); }
            catch (WebException ex) { resp = ex.Response as HttpWebResponse; if (resp == null) throw; }
            using (resp)
            using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
            {
                status = (int)resp.StatusCode;
                return sr.ReadToEnd();
            }
        }
    }

    // Starts the class server from class-server.config. Used by the service and by --run.
    internal sealed class Runner
    {
        private readonly string[] _args;
        public ClassServer Server;
        public int ExitCode;
        public Runner(string[] args) { _args = args; }

        // inService: SQL Server may still be starting after a reboot, so keep trying for 10 minutes.
        public bool Start(bool inService)
        {
            string dir = ServerProgram.DataDir(_args);
            Action<string> say = ServerProgram.Logger(dir);
            int port = ClassServer.DefaultPort; string sql = null;
            try
            {
                string cfg = Path.Combine(dir, "class-server.config");
                if (File.Exists(cfg))
                {
                    Dictionary<string, object> c = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(cfg, Encoding.UTF8));
                    object v;
                    if (c.TryGetValue("port", out v) && v != null) int.TryParse(v.ToString(), out port);
                    if (c.TryGetValue("connectionString", out v) && v != null) sql = v.ToString();
                }
            }
            catch (Exception ex) { say("Could not read class-server.config: " + ex.Message); ExitCode = 2; return false; }
            string p = ServerProgram.ArgValue(_args, "--port"); if (p != null) int.TryParse(p, out port);
            if (string.IsNullOrEmpty(sql)) { say("No database is set up. Run LogiVisionServerSetup.exe on this server first."); ExitCode = 2; return false; }

            Server = new ClassServer(sql);
            Server.Log = say;
            Server.HtmlBytes = ServerProgram.EmbeddedHtml();
            for (int attempt = 1; ; attempt++)
            {
                try { Server.Start(port); break; }
                catch (SocketException) { say("Port " + port + " is already in use on this server. Stop the other program, or choose another port in LogiVisionServerSetup.exe."); ExitCode = 3; return false; }
                catch (Exception ex)
                {
                    if (!inService || attempt >= 40) { say("Class server stopped: the database could not be reached: " + ex.Message); ExitCode = 4; return false; }
                    if (attempt == 1) say("Waiting for the database: " + ex.Message);
                    Thread.Sleep(15000);
                }
            }
            say("Class server running on port " + port + " (" + string.Join(", ", ClassServer.LocalAddresses().ToArray()) + ").");
            try { if (!Server.Store.AnyRole("admin") && !Server.Store.AnyRole("trainer")) say("No admin or trainer account yet: run LogiVisionServerSetup.exe again to create the admin."); } catch { }
            return true;
        }
    }

#if !NET
    internal sealed class ClassService : ServiceBase
    {
        private readonly string[] _args;
        private Runner _runner;

        public ClassService(string[] args)
        {
            _args = args;
            ServiceName = ServerProgram.ServiceName;
            CanStop = true; CanShutdown = true; AutoLog = true;
        }

        protected override void OnStart(string[] startArgs)
        {
            // Windows waits only ~30 s for OnStart, and SQL Server may still be starting: connect on a worker thread.
            string[] all = startArgs != null && startArgs.Length > 0 ? startArgs : _args;
            Thread t = new Thread(() =>
            {
                Runner r = new Runner(all);
                if (r.Start(true)) _runner = r;
                else Environment.Exit(r.ExitCode == 0 ? 1 : r.ExitCode);   // unexpected exit: Windows restarts the service (recovery settings)
            });
            t.IsBackground = true; t.Start();
        }

        protected override void OnStop() { if (_runner != null && _runner.Server != null) _runner.Server.Dispose(); }
        protected override void OnShutdown() { OnStop(); }
    }
#endif
}
