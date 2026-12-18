// Class server: the LogiVision web app, accounts and live course progress, stored in SQL Server.
// Runs as the Windows service in LogiVisionClassServer.exe (ServerMain.cs). Plain HTTP on the company network (see docs/class-accounts-plan.md).
// C# 5 (csc v4.0.30319): no newer syntax.
using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace LogiVisionTrainer
{
    internal sealed class ClassAccount
    {
        public string username;
        public string name;
        public string role;        // "admin" (setup only: manages trainers) | "trainer" | "student"
        public string salt;
        public string hash;
        public int iter;
        public bool mustChange;
        public DateTime createdUtc;
        public object lastSeenUtc;     // DateTime or null
        public object updatedUtc;      // progress saved, DateTime or null
        public string summaryJson;
    }

    // ---------- SQL Server storage ----------
    internal sealed class ClassStore
    {
        private readonly string _cs;
        public ClassStore(string connectionString) { _cs = connectionString; }

        private SqlConnection Open() { SqlConnection c = new SqlConnection(_cs); c.Open(); return c; }

        private static SqlCommand Cmd(SqlConnection c, SqlTransaction t, string sql, params object[] nameValue)
        {
            SqlCommand cmd = new SqlCommand(sql, c, t);
            for (int i = 0; i + 1 < nameValue.Length; i += 2) cmd.Parameters.AddWithValue((string)nameValue[i], nameValue[i + 1] ?? DBNull.Value);
            return cmd;
        }

        public const string Schema = @"
IF OBJECT_ID(N'dbo.LvAccounts') IS NULL CREATE TABLE dbo.LvAccounts (
  Username   NVARCHAR(32)  NOT NULL PRIMARY KEY,
  FullName   NVARCHAR(100) NOT NULL,
  Role       VARCHAR(10)   NOT NULL CHECK (Role IN ('admin','trainer','student')),
  Salt       VARCHAR(44)   NOT NULL,
  Hash       VARCHAR(64)   NOT NULL,
  Iter       INT           NOT NULL,
  MustChange BIT           NOT NULL,
  CreatedUtc DATETIME2     NOT NULL,
  CreatedBy  NVARCHAR(32)  NULL,
  LastSeenUtc DATETIME2    NULL);
IF OBJECT_ID(N'dbo.LvProgress') IS NULL CREATE TABLE dbo.LvProgress (
  Username   NVARCHAR(32)  NOT NULL PRIMARY KEY REFERENCES dbo.LvAccounts(Username) ON DELETE CASCADE,
  DataJson   NVARCHAR(MAX) NULL,
  SummaryJson NVARCHAR(MAX) NULL,
  UpdatedUtc DATETIME2     NOT NULL);
IF OBJECT_ID(N'dbo.LvLessonResults') IS NULL CREATE TABLE dbo.LvLessonResults (
  Username   NVARCHAR(32)  NOT NULL REFERENCES dbo.LvAccounts(Username) ON DELETE CASCADE,
  LessonId   VARCHAR(16)   NOT NULL,
  Status     VARCHAR(10)   NOT NULL,
  Hints      INT           NOT NULL,
  Attempts   INT           NOT NULL,
  QuizMisses INT           NOT NULL,
  DoneAt     VARCHAR(30)   NULL,
  UpdatedUtc DATETIME2     NOT NULL,
  PRIMARY KEY (Username, LessonId));
IF OBJECT_ID(N'dbo.LvSessions') IS NULL CREATE TABLE dbo.LvSessions (
  TokenHash  VARCHAR(44)   NOT NULL PRIMARY KEY,
  Username   NVARCHAR(32)  NOT NULL REFERENCES dbo.LvAccounts(Username) ON DELETE CASCADE,
  ExpiresUtc DATETIME2     NOT NULL);";

        // Setup: create the database (if missing), the tables, and optionally a Windows login for the account the server runs as.
        public static void EnsureDatabase(string connectionString, string grantLogin)
        {
            SqlConnectionStringBuilder b = new SqlConnectionStringBuilder(connectionString);
            string db = b.InitialCatalog;
            if (string.IsNullOrEmpty(db)) throw new Exception("The connection string has no Database=... name.");
            foreach (char ch in db) if (!(char.IsLetterOrDigit(ch) || ch == '_')) throw new Exception("Database name: letters, numbers and underscores only.");
            if (grantLogin != null) foreach (char ch in grantLogin) if (!(char.IsLetterOrDigit(ch) || " \\._-$".IndexOf(ch) >= 0)) throw new Exception("Login name has characters that are not allowed.");
            SqlConnectionStringBuilder m = new SqlConnectionStringBuilder(connectionString); m.InitialCatalog = "master";
            using (SqlConnection c = new SqlConnection(m.ConnectionString))
            {
                c.Open();
                Cmd(c, null, "IF DB_ID(@n) IS NULL EXEC(N'CREATE DATABASE [" + db + "]')", "@n", db).ExecuteNonQuery();
                if (!string.IsNullOrEmpty(grantLogin))
                    Cmd(c, null, "IF SUSER_ID(@l) IS NULL EXEC(N'CREATE LOGIN [" + grantLogin.Replace("'", "''") + "] FROM WINDOWS')", "@l", grantLogin).ExecuteNonQuery();
            }
            using (SqlConnection c = new SqlConnection(connectionString))
            {
                c.Open();
                Cmd(c, null, Schema).ExecuteNonQuery();
                if (!string.IsNullOrEmpty(grantLogin))
                {
                    string q = grantLogin.Replace("'", "''");
                    Cmd(c, null, "IF USER_ID(@l) IS NULL EXEC(N'CREATE USER [" + q + "] FOR LOGIN [" + q + "]'); EXEC(N'ALTER ROLE db_owner ADD MEMBER [" + q + "]')", "@l", grantLogin).ExecuteNonQuery();
                }
            }
        }

        public void EnsureSchema() { using (SqlConnection c = Open()) Cmd(c, null, Schema).ExecuteNonQuery(); }

        private const string AccountCols = "a.Username, a.FullName, a.Role, a.Salt, a.Hash, a.Iter, a.MustChange, a.CreatedUtc, a.LastSeenUtc, p.UpdatedUtc, p.SummaryJson";
        private static ClassAccount Read(SqlDataReader r)
        {
            ClassAccount a = new ClassAccount();
            a.username = r.GetString(0); a.name = r.GetString(1); a.role = r.GetString(2); a.salt = r.GetString(3); a.hash = r.GetString(4);
            a.iter = r.GetInt32(5); a.mustChange = r.GetBoolean(6); a.createdUtc = r.GetDateTime(7);
            a.lastSeenUtc = r.IsDBNull(8) ? null : (object)r.GetDateTime(8);
            a.updatedUtc = r.IsDBNull(9) ? null : (object)r.GetDateTime(9);
            a.summaryJson = r.IsDBNull(10) ? null : r.GetString(10);
            return a;
        }

        public ClassAccount Find(string username)
        {
            using (SqlConnection c = Open())
            using (SqlDataReader r = Cmd(c, null, "SELECT " + AccountCols + " FROM dbo.LvAccounts a LEFT JOIN dbo.LvProgress p ON p.Username = a.Username WHERE a.Username = @u", "@u", username).ExecuteReader())
                return r.Read() ? Read(r) : null;
        }

        public List<ClassAccount> All()
        {
            List<ClassAccount> list = new List<ClassAccount>();
            using (SqlConnection c = Open())
            using (SqlDataReader r = Cmd(c, null, "SELECT " + AccountCols + " FROM dbo.LvAccounts a LEFT JOIN dbo.LvProgress p ON p.Username = a.Username ORDER BY CASE a.Role WHEN 'admin' THEN 0 WHEN 'trainer' THEN 1 ELSE 2 END, a.FullName").ExecuteReader())
                while (r.Read()) list.Add(Read(r));
            return list;
        }

        public bool AnyRole(string role)
        {
            using (SqlConnection c = Open()) return (int)Cmd(c, null, "SELECT COUNT(*) FROM dbo.LvAccounts WHERE Role = @r", "@r", role).ExecuteScalar() > 0;
        }

        public void Insert(ClassAccount a, string createdBy)
        {
            using (SqlConnection c = Open())
                Cmd(c, null, "INSERT dbo.LvAccounts (Username, FullName, Role, Salt, Hash, Iter, MustChange, CreatedUtc, CreatedBy) VALUES (@u, @n, @r, @s, @h, @i, @m, SYSUTCDATETIME(), @b)",
                    "@u", a.username, "@n", a.name, "@r", a.role, "@s", a.salt, "@h", a.hash, "@i", a.iter, "@m", a.mustChange, "@b", createdBy).ExecuteNonQuery();
        }

        public void SetPassword(string username, string salt, string hash, int iter, bool mustChange)
        {
            using (SqlConnection c = Open())
                Cmd(c, null, "UPDATE dbo.LvAccounts SET Salt = @s, Hash = @h, Iter = @i, MustChange = @m WHERE Username = @u", "@u", username, "@s", salt, "@h", hash, "@i", iter, "@m", mustChange).ExecuteNonQuery();
        }

        public void Delete(string username)
        {
            using (SqlConnection c = Open()) Cmd(c, null, "DELETE dbo.LvAccounts WHERE Username = @u", "@u", username).ExecuteNonQuery();
        }

        public void Touch(string username)
        {
            using (SqlConnection c = Open()) Cmd(c, null, "UPDATE dbo.LvAccounts SET LastSeenUtc = SYSUTCDATETIME() WHERE Username = @u", "@u", username).ExecuteNonQuery();
        }

        public string GetProgress(string username, out object updatedUtc)
        {
            updatedUtc = null;
            using (SqlConnection c = Open())
            using (SqlDataReader r = Cmd(c, null, "SELECT DataJson, UpdatedUtc FROM dbo.LvProgress WHERE Username = @u", "@u", username).ExecuteReader())
            {
                if (!r.Read()) return null;
                updatedUtc = r.GetDateTime(1);
                return r.IsDBNull(0) ? null : r.GetString(0);
            }
        }

        public sealed class LessonRow { public string id, status, doneAt; public int hints, attempts, quizMisses; }

        // One transaction: the student's progress, plus one row per lesson so the database can be queried directly.
        public void PutProgress(string username, string dataJson, string summaryJson, List<LessonRow> lessons)
        {
            using (SqlConnection c = Open())
            using (SqlTransaction t = c.BeginTransaction())
            {
                Cmd(c, t, @"UPDATE dbo.LvProgress SET DataJson = @d, SummaryJson = @s, UpdatedUtc = SYSUTCDATETIME() WHERE Username = @u;
IF @@ROWCOUNT = 0 INSERT dbo.LvProgress (Username, DataJson, SummaryJson, UpdatedUtc) VALUES (@u, @d, @s, SYSUTCDATETIME());
UPDATE dbo.LvAccounts SET LastSeenUtc = SYSUTCDATETIME() WHERE Username = @u;
DELETE dbo.LvLessonResults WHERE Username = @u;", "@u", username, "@d", dataJson, "@s", summaryJson).ExecuteNonQuery();
                foreach (LessonRow l in lessons)
                    Cmd(c, t, "INSERT dbo.LvLessonResults (Username, LessonId, Status, Hints, Attempts, QuizMisses, DoneAt, UpdatedUtc) VALUES (@u, @l, @s, @h, @a, @q, @d, SYSUTCDATETIME())",
                        "@u", username, "@l", l.id, "@s", l.status, "@h", l.hints, "@a", l.attempts, "@q", l.quizMisses, "@d", string.IsNullOrEmpty(l.doneAt) ? null : l.doneAt).ExecuteNonQuery();
                t.Commit();
            }
        }

        public void AddSession(string tokenHash, string username, DateTime expiresUtc)
        {
            using (SqlConnection c = Open())
                Cmd(c, null, "DELETE dbo.LvSessions WHERE ExpiresUtc < SYSUTCDATETIME(); INSERT dbo.LvSessions (TokenHash, Username, ExpiresUtc) VALUES (@t, @u, @e)", "@t", tokenHash, "@u", username, "@e", expiresUtc).ExecuteNonQuery();
        }

        public string SessionUser(string tokenHash)
        {
            using (SqlConnection c = Open())
            {
                object v = Cmd(c, null, "SELECT Username FROM dbo.LvSessions WHERE TokenHash = @t AND ExpiresUtc > SYSUTCDATETIME()", "@t", tokenHash).ExecuteScalar();
                return v == null || v is DBNull ? null : (string)v;
            }
        }

        public void DropSession(string tokenHash) { using (SqlConnection c = Open()) Cmd(c, null, "DELETE dbo.LvSessions WHERE TokenHash = @t", "@t", tokenHash).ExecuteNonQuery(); }
        public void DropSessionsFor(string username) { using (SqlConnection c = Open()) Cmd(c, null, "DELETE dbo.LvSessions WHERE Username = @u", "@u", username).ExecuteNonQuery(); }
    }

    // ---------- HTTP server ----------
    internal sealed class ClassServer : IDisposable
    {
        public const int DefaultPort = 7400;
        private const int MaxBody = 2 * 1024 * 1024;
        private const int Iterations = 10000;
        private static readonly char[] TempChars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789".ToCharArray();

        private readonly ClassStore _store;
        private readonly object _sync = new object();
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private readonly Dictionary<string, int> _fails = new Dictionary<string, int>();
        private readonly Dictionary<string, DateTime> _lockedUntil = new Dictionary<string, DateTime>();
        private readonly Dictionary<string, DateTime> _touched = new Dictionary<string, DateTime>();
        private TcpListener _listener;
        private Thread _worker;
        private volatile bool _running;

        public byte[] HtmlBytes;   // GET / serves the web app itself
        public Action<string> Log;
        public int Port { get; private set; }

        public ClassServer(string connectionString)
        {
            _store = new ClassStore(connectionString);
            _json.MaxJsonLength = 16 * 1024 * 1024;
        }

        public ClassStore Store { get { return _store; } }

        public void Start(int port)
        {
            _store.EnsureSchema();
            Port = port;
            _listener = new TcpListener(IPAddress.Any, port);
            _listener.Start();
            _running = true;
            _worker = new Thread(AcceptLoop);
            _worker.IsBackground = true;
            _worker.Start();
        }

        public void Dispose()
        {
            _running = false;
            try { if (_listener != null) _listener.Stop(); } catch { }
        }

        public static List<string> LocalAddresses()
        {
            List<string> list = new List<string>();
            try
            {
                foreach (IPAddress a in Dns.GetHostAddresses(Dns.GetHostName()))
                    if (a.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(a)) list.Add(a.ToString());
            }
            catch { }
            return list;
        }

        // ---------- passwords ----------
        private static string NewSalt()
        {
            byte[] b = new byte[16];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider()) rng.GetBytes(b);
            return Convert.ToBase64String(b);
        }

        private static string HashPassword(string password, string salt, int iter)
        {
            using (Rfc2898DeriveBytes kdf = new Rfc2898DeriveBytes(password, Convert.FromBase64String(salt), iter))
                return Convert.ToBase64String(kdf.GetBytes(32));
        }

        private static bool SlowEquals(string a, string b)
        {
            if (a == null || b == null) return false;
            int diff = a.Length ^ b.Length;
            for (int i = 0; i < a.Length && i < b.Length; i++) diff |= a[i] ^ b[i];
            return diff == 0;
        }

        public static string TempPassword()
        {
            byte[] b = new byte[10];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider()) rng.GetBytes(b);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < b.Length; i++) sb.Append(TempChars[b[i] % TempChars.Length]);
            return sb.ToString();
        }

        private static string NewToken()
        {
            byte[] b = new byte[24];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider()) rng.GetBytes(b);
            return Convert.ToBase64String(b).Replace('+', '-').Replace('/', '_').TrimEnd('=');
        }

        // Only a SHA-256 of each sign-in token is stored, never the token itself.
        private static string TokenKey(string token)
        {
            using (SHA256 sha = SHA256.Create()) return Convert.ToBase64String(sha.ComputeHash(Encoding.UTF8.GetBytes(token)));
        }

        private static ClassAccount NewAccount(string username, string name, string role, string password, bool mustChange)
        {
            ClassAccount a = new ClassAccount();
            a.username = username; a.name = string.IsNullOrEmpty(name) ? username : name; a.role = role; a.mustChange = mustChange;
            a.salt = NewSalt(); a.iter = Iterations; a.hash = HashPassword(password, a.salt, a.iter);
            return a;
        }

        private static string NormUser(object v) { return v == null ? "" : v.ToString().Trim().ToLowerInvariant(); }

        private static bool ValidUser(string u)
        {
            if (u.Length < 2 || u.Length > 32) return false;
            foreach (char c in u) if (!(char.IsLetterOrDigit(c) || c == '.' || c == '-' || c == '_')) return false;
            return true;
        }

        // Setup: the admin account manages trainers only. Run again with the same username to set a new password.
        public string CreateOrResetAdmin(string username, string password, string name)
        {
            string u = NormUser(username);
            if (!ValidUser(u)) return "Username: 2-32 letters, numbers, dots, dashes or underscores.";
            if ((password ?? "").Length < 8) return "The password must be at least 8 characters.";
            ClassAccount old = _store.Find(u);
            ClassAccount a = NewAccount(u, string.IsNullOrEmpty(name) ? "Administrator" : name, "admin", password, false);
            if (old == null) _store.Insert(a, "(setup)");
            else if (old.role == "admin") { _store.SetPassword(u, a.salt, a.hash, a.iter, false); _store.DropSessionsFor(u); }
            else return "That username belongs to a " + old.role + " account. Choose another username for the admin.";
            return null;
        }

        // ---------- HTTP (minimal, one request per connection) ----------
        private void AcceptLoop()
        {
            while (_running)
            {
                TcpClient client = null;
                try { client = _listener.AcceptTcpClient(); }
                catch { if (!_running) break; continue; }
                ThreadPool.QueueUserWorkItem(delegate (object o) { Serve((TcpClient)o); }, client);
            }
        }

        private void Serve(TcpClient client)
        {
            using (client)
            {
                try
                {
                    client.ReceiveTimeout = 10000;
                    client.SendTimeout = 10000;
                    NetworkStream ns = client.GetStream();
                    string method, path; Dictionary<string, string> headers; byte[] body;
                    if (!ReadRequest(ns, out method, out path, out headers, out body)) return;
                    int status; string json;
                    if (method == "GET" && (path == "/" || path == "/index.html") && HtmlBytes != null) { WriteHtml(ns, HtmlBytes); return; }
                    if (method == "OPTIONS") { status = 204; json = ""; }
                    else
                    {
                        try { Handle(method, path, headers, body, out status, out json); }
                        catch (SqlException ex)
                        {
                            status = 503; json = Err("The class database is not available right now. Tell your instructor.");
                            if (Log != null) Log("Database error: " + ex.Message);
                        }
                        catch (Exception ex) { status = 500; json = Err("Server error: " + ex.Message); if (Log != null) Log("Error: " + ex); }
                    }
                    WriteResponse(ns, status, json);
                }
                catch { }
            }
        }

        private static bool ReadRequest(NetworkStream ns, out string method, out string path, out Dictionary<string, string> headers, out byte[] body)
        {
            method = null; path = null; headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); body = new byte[0];
            MemoryStream head = new MemoryStream();
            int b; uint last4 = 0; bool ended = false;
            while ((b = ns.ReadByte()) >= 0)
            {
                head.WriteByte((byte)b);
                if (head.Length > 16384) return false;
                last4 = (last4 << 8) | (uint)b;
                if (last4 == 0x0D0A0D0A) { ended = true; break; }   // blank line after the headers
            }
            if (!ended) return false;
            string[] lines = Encoding.ASCII.GetString(head.ToArray()).Split(new string[] { "\r\n" }, StringSplitOptions.None);
            string[] first = lines[0].Split(' ');
            if (first.Length < 2) return false;
            method = first[0].ToUpperInvariant();
            path = first[1];
            int q = path.IndexOf('?'); if (q >= 0) path = path.Substring(0, q);
            for (int i = 1; i < lines.Length; i++)
            {
                int c = lines[i].IndexOf(':');
                if (c > 0) headers[lines[i].Substring(0, c).Trim()] = lines[i].Substring(c + 1).Trim();
            }
            string cl;
            if (headers.TryGetValue("Content-Length", out cl))
            {
                int len;
                if (!int.TryParse(cl, out len) || len < 0 || len > MaxBody) return false;
                body = new byte[len];
                int read = 0;
                while (read < len) { int n = ns.Read(body, read, len - read); if (n <= 0) return false; read += n; }
            }
            return true;
        }

        private static void WriteResponse(NetworkStream ns, int status, string json)
        {
            byte[] bytes = Encoding.UTF8.GetBytes(json ?? "");
            string reason = status == 200 ? "OK" : status == 204 ? "No Content" : status == 400 ? "Bad Request" : status == 401 ? "Unauthorized" : status == 403 ? "Forbidden" : status == 404 ? "Not Found" : status == 409 ? "Conflict" : status == 429 ? "Too Many Requests" : status == 503 ? "Service Unavailable" : "Error";
            StringBuilder h = new StringBuilder();
            h.Append("HTTP/1.1 ").Append(status).Append(' ').Append(reason).Append("\r\n");
            h.Append("Content-Type: application/json; charset=utf-8\r\n");
            h.Append("Content-Length: ").Append(bytes.Length).Append("\r\n");
            h.Append("Cache-Control: no-store\r\n");
            // The trainer app on each PC is another origin, so the API allows cross-origin calls; auth is a bearer token, not a cookie.
            h.Append("Access-Control-Allow-Origin: *\r\n");
            h.Append("Access-Control-Allow-Headers: Content-Type, Authorization\r\n");
            h.Append("Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS\r\n");
            h.Append("Access-Control-Allow-Private-Network: true\r\n");
            h.Append("Connection: close\r\n\r\n");
            byte[] hb = Encoding.ASCII.GetBytes(h.ToString());
            ns.Write(hb, 0, hb.Length);
            if (bytes.Length > 0) ns.Write(bytes, 0, bytes.Length);
            ns.Flush();
        }

        private static void WriteHtml(NetworkStream ns, byte[] bytes)
        {
            byte[] hb = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + bytes.Length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
            ns.Write(hb, 0, hb.Length); ns.Write(bytes, 0, bytes.Length); ns.Flush();
        }

        private string Err(string msg) { return "{\"ok\":false,\"error\":" + _json.Serialize(msg) + "}"; }
        private string Ok(Dictionary<string, object> extra)
        {
            if (extra == null) extra = new Dictionary<string, object>();
            extra["ok"] = true;
            return _json.Serialize(extra);
        }
        private static object Get(Dictionary<string, object> d, string k) { object v; return d != null && d.TryGetValue(k, out v) ? v : null; }
        private static string Str(Dictionary<string, object> d, string k) { object v = Get(d, k); return v == null ? "" : v.ToString(); }
        private static int Int(Dictionary<string, object> d, string k) { object v = Get(d, k); int n; return v != null && int.TryParse(v.ToString(), out n) ? n : 0; }
        private static string Iso(object utc) { return utc is DateTime ? DateTime.SpecifyKind((DateTime)utc, DateTimeKind.Utc).ToString("o") : null; }

        private string TokenOf(Dictionary<string, string> headers)
        {
            string auth;
            if (!headers.TryGetValue("Authorization", out auth) || !auth.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)) return null;
            return auth.Substring(7).Trim();
        }

        private ClassAccount Authed(Dictionary<string, string> headers)
        {
            string token = TokenOf(headers);
            if (string.IsNullOrEmpty(token)) return null;
            string u = _store.SessionUser(TokenKey(token));
            return u == null ? null : _store.Find(u);
        }

        private Dictionary<string, object> AccountView(ClassAccount a)
        {
            Dictionary<string, object> v = new Dictionary<string, object>();
            v["username"] = a.username; v["name"] = a.name; v["role"] = a.role; v["mustChange"] = a.mustChange; v["createdAt"] = Iso(a.createdUtc);
            v["lastSeen"] = Iso(a.lastSeenUtc); v["updatedAt"] = Iso(a.updatedUtc);
            object s = null;
            if (!string.IsNullOrEmpty(a.summaryJson)) { try { s = _json.DeserializeObject(a.summaryJson); } catch { } }
            v["summary"] = s;
            return v;
        }

        // Who may manage whom: the admin manages trainers only; trainers manage students and other trainers; nobody touches the admin.
        private static bool CanManage(ClassAccount me, string targetRole)
        {
            if (targetRole == "admin") return false;
            if (me.role == "admin") return targetRole == "trainer";
            if (me.role == "trainer") return targetRole == "trainer" || targetRole == "student";
            return false;
        }

        // Resets and removals are narrower: only the admin resets or removes trainers; a trainer does that for students only, never another trainer.
        private static bool CanReset(ClassAccount me, string targetRole)
        {
            if (me.role == "admin") return targetRole == "trainer";
            if (me.role == "trainer") return targetRole == "student";
            return false;
        }

        private static List<ClassStore.LessonRow> LessonRows(object summary)
        {
            List<ClassStore.LessonRow> rows = new List<ClassStore.LessonRow>();
            Dictionary<string, object> s = summary as Dictionary<string, object>;
            object[] mods = s == null ? null : Get(s, "modules") as object[];
            if (mods == null) { System.Collections.ArrayList al = s == null ? null : Get(s, "modules") as System.Collections.ArrayList; if (al != null) mods = al.ToArray(); }
            if (mods == null) return rows;
            foreach (object mo in mods)
            {
                Dictionary<string, object> m = mo as Dictionary<string, object>;
                object lv = m == null ? null : Get(m, "lessons");
                System.Collections.IEnumerable lessons = lv as System.Collections.IEnumerable;
                if (lessons == null || lv is string) continue;
                foreach (object lo in lessons)
                {
                    Dictionary<string, object> l = lo as Dictionary<string, object>;
                    if (l == null) continue;
                    string id = Str(l, "id"), st = Str(l, "status");
                    if (id.Length == 0 || id.Length > 16 || st.Length > 10) continue;
                    ClassStore.LessonRow r = new ClassStore.LessonRow();
                    r.id = id; r.status = st.Length > 0 ? st : "new"; r.hints = Int(l, "hints"); r.attempts = Int(l, "attempts"); r.quizMisses = Int(l, "quizMisses");
                    string d = Str(l, "doneAt"); r.doneAt = d.Length > 30 ? d.Substring(0, 30) : d;
                    rows.Add(r);
                }
            }
            return rows;
        }

        private void Handle(string method, string path, Dictionary<string, string> headers, byte[] body, out int status, out string json)
        {
            status = 200;
            Dictionary<string, object> req = null;
            if (body.Length > 0)
            {
                try { req = _json.Deserialize<Dictionary<string, object>>(Encoding.UTF8.GetString(body)); }
                catch { status = 400; json = Err("The request was not valid JSON."); return; }
            }
            if (!path.StartsWith("/class/api/")) { status = 404; json = Err("Not found"); return; }
            string ep = path.Substring("/class/api/".Length);

            if (ep == "info" && method == "GET")
            {
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["app"] = "LogiVision Training Studio class server"; r["v"] = 2; r["hasTrainer"] = _store.AnyRole("trainer"); r["hasAdmin"] = _store.AnyRole("admin");
                json = Ok(r); return;
            }

            if (ep == "login" && method == "POST")
            {
                string u = NormUser(Get(req, "username")), pw = Str(req, "password");
                lock (_sync)
                {
                    DateTime until;
                    if (_lockedUntil.TryGetValue(u, out until) && DateTime.UtcNow < until) { status = 429; json = Err("Too many wrong passwords. Wait a minute, then try again."); return; }
                }
                ClassAccount a = u.Length > 0 ? _store.Find(u) : null;
                if (a == null || !SlowEquals(HashPassword(pw, a.salt, a.iter), a.hash))
                {
                    lock (_sync)
                    {
                        int n; _fails.TryGetValue(u, out n); n++; _fails[u] = n;
                        if (n >= 5) { _lockedUntil[u] = DateTime.UtcNow.AddSeconds(60); _fails[u] = 0; }
                    }
                    status = 401; json = Err("Wrong username or password."); return;
                }
                lock (_sync) _fails.Remove(u);
                string token = NewToken();
                _store.AddSession(TokenKey(token), a.username, DateTime.UtcNow.AddHours(12));
                _store.Touch(a.username);
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["token"] = token; r["username"] = a.username; r["name"] = a.name; r["role"] = a.role; r["mustChange"] = a.mustChange;
                json = Ok(r); return;
            }

            ClassAccount me = Authed(headers);
            if (me == null) { status = 401; json = Err("Please sign in again."); return; }

            if (ep == "logout" && method == "POST") { _store.DropSession(TokenKey(TokenOf(headers))); json = Ok(null); return; }

            if (ep == "password" && method == "POST")
            {
                string old = Str(req, "old"), nw = Str(req, "new");
                if (!SlowEquals(HashPassword(old, me.salt, me.iter), me.hash)) { status = 401; json = Err("The current password is wrong."); return; }
                if (nw.Length < 8) { status = 400; json = Err("The new password must be at least 8 characters."); return; }
                if (nw == old) { status = 400; json = Err("Choose a password different from the old one."); return; }
                ClassAccount n = NewAccount(me.username, me.name, me.role, nw, false);
                _store.SetPassword(me.username, n.salt, n.hash, n.iter, false);
                json = Ok(null); return;
            }

            if (me.mustChange) { status = 403; json = Err("Change your temporary password first."); return; }

            if (ep == "me/progress" && method == "GET")
            {
                object upd; string data = _store.GetProgress(me.username, out upd);
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["data"] = data == null ? null : _json.DeserializeObject(data); r["updatedAt"] = Iso(upd);
                json = Ok(r); return;
            }

            if (ep == "me/progress" && method == "PUT")
            {
                if (me.role != "student") { status = 403; json = Err("Only student accounts save course progress."); return; }
                Dictionary<string, object> data = new Dictionary<string, object>();
                foreach (string k in new string[] { "results", "missionsDone", "learner", "tourDone" }) data[k] = Get(req, k);
                // The student's practice store (register, back office): only an object is kept, so it follows them to any PC.
                object storeSnap = Get(req, "store");
                if (storeSnap is Dictionary<string, object>) data["store"] = storeSnap;
                object summary = Get(req, "summary");
                _store.PutProgress(me.username, _json.Serialize(data), summary == null ? null : _json.Serialize(summary), LessonRows(summary));
                json = Ok(null); return;
            }

            if (ep == "me/seen" && method == "POST")
            {
                // At most one database write per account per minute.
                bool write;
                lock (_sync) { DateTime t; write = !_touched.TryGetValue(me.username, out t) || (DateTime.UtcNow - t).TotalSeconds > 50; if (write) _touched[me.username] = DateTime.UtcNow; }
                if (write) _store.Touch(me.username);
                json = Ok(null); return;
            }

            // ---------- trainer and admin ----------
            if (me.role != "trainer" && me.role != "admin") { status = 403; json = Err("Only a trainer can do that."); return; }

            if (ep == "accounts" && method == "GET")
            {
                List<object> list = new List<object>();
                int students = 0, online = 0;
                foreach (ClassAccount a in _store.All())
                {
                    if (a.role == "student") { students++; if (a.lastSeenUtc is DateTime && (DateTime.UtcNow - (DateTime)a.lastSeenUtc).TotalSeconds < 150) online++; }
                    if (me.role == "admin" && a.role == "student") continue;      // the admin sees trainers only (and the counts)
                    if (me.role == "trainer" && a.role == "admin") continue;      // trainers never see the setup account
                    list.Add(AccountView(a));
                }
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["accounts"] = list; r["now"] = DateTime.UtcNow.ToString("o"); r["students"] = students; r["studentsOnline"] = online;
                json = Ok(r); return;
            }

            if (ep == "accounts" && method == "POST")
            {
                string u = NormUser(Get(req, "username")), nm = Str(req, "name").Trim(), role = Str(req, "role") == "trainer" ? "trainer" : "student";
                if (me.role == "admin") role = "trainer";
                if (!CanManage(me, role)) { status = 403; json = Err("You cannot create that kind of account."); return; }
                if (!ValidUser(u)) { status = 400; json = Err("Username: 2-32 letters, numbers, dots, dashes or underscores."); return; }
                if (nm.Length > 100) nm = nm.Substring(0, 100);
                if (_store.Find(u) != null) { status = 409; json = Err("That username is already taken."); return; }
                string temp = TempPassword();
                ClassAccount a = NewAccount(u, nm, role, temp, true);
                _store.Insert(a, me.username);
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["username"] = u; r["name"] = a.name; r["role"] = role; r["tempPassword"] = temp;
                json = Ok(r); return;
            }

            if (ep == "accounts/reset" && method == "POST")
            {
                ClassAccount a = _store.Find(NormUser(Get(req, "username")));
                if (a == null) { status = 404; json = Err("No such account."); return; }
                if (a.username == me.username) { status = 400; json = Err("Use Change password for your own account."); return; }
                if (!CanReset(me, a.role)) { status = 403; json = Err(a.role == "trainer" ? "Only the admin account can reset a trainer's password." : "You cannot reset that account."); return; }
                string temp = TempPassword();
                ClassAccount n = NewAccount(a.username, a.name, a.role, temp, true);
                _store.SetPassword(a.username, n.salt, n.hash, n.iter, true);
                _store.DropSessionsFor(a.username);
                lock (_sync) { _lockedUntil.Remove(a.username); _fails.Remove(a.username); }
                Dictionary<string, object> r = new Dictionary<string, object>();
                r["username"] = a.username; r["name"] = a.name; r["role"] = a.role; r["tempPassword"] = temp;
                json = Ok(r); return;
            }

            if (ep == "accounts/remove" && method == "POST")
            {
                ClassAccount a = _store.Find(NormUser(Get(req, "username")));
                if (a == null) { status = 404; json = Err("No such account."); return; }
                if (a.username == me.username) { status = 400; json = Err("You cannot remove your own account."); return; }
                if (!CanReset(me, a.role)) { status = 403; json = Err(a.role == "trainer" ? "Only the admin account can remove a trainer." : "You cannot remove that account."); return; }
                _store.Delete(a.username);   // progress, lesson rows and sign-ins go with it (ON DELETE CASCADE)
                json = Ok(null); return;
            }

            status = 404; json = Err("Not found");
        }
    }
}
