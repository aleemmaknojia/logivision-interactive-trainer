// LogiVisionServerSetup.exe: one-file setup for the LogiVision class server.
//
// Copy this one file to the company's web server and double-click it. It carries the web server (LogiVisionClassServer.exe) inside and:
//   1. installs SQL Server Express if needed, or uses an existing SQL Server (on this server or a separate database server),
//   2. creates the database and tables and the setup admin account,
//   3. installs the web server as the Windows service "LogiVisionClassServer" (starts with Windows, restarts if it stops),
//   4. opens the port in Windows Firewall,
//   5. shows the address everyone on the network opens (http://SERVER:7400) and writes a desktop shortcut.
// Run it again later to update the program (the database and accounts are kept) or to remove the class server.
//
// Built by build.ps1. Command line (for IT scripts; the admin password comes from LV_ADMIN_PASSWORD):
//   LogiVisionServerSetup.exe --quiet [--install-sql --accept-sql-license [--sql-installer FILE] | --sql-instance NAME]
//       [--database NAME] [--port N] [--admin USER] [--admin-name "Full Name"] [--no-firewall] [--no-service]
//       [--install-dir DIR] [--data-dir DIR] [--out-dir DIR]
//   LogiVisionServerSetup.exe --uninstall [--quiet]        (keeps the database)
//   LogiVisionServerSetup.exe --self-test
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data.SqlClient;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security;
using System.Security.Principal;
using System.ServiceProcess;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace LogiVisionServerSetup
{
    internal class Options
    {
        public bool InstallSql = true;
        public string SqlInstallerPath = "";
        public bool AcceptSqlLicense;
        public string SqlInstance = @".\SQLEXPRESS";
        public string SqlUser = "", SqlPassword = "";
        public string ExistingConnectionString;     // update mode: keep the database exactly as configured
        public string Database = "LogiVisionClass";
        public int Port = 7400;
        public string AdminUser = "admin", AdminName = "Administrator", AdminPassword = "";
        public bool Firewall = true, Service = true;
        public string InstallDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "LogiVisionTrainer Class Server");
        public string DataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "LogiVisionTrainer", "class");
        public string OutDir = Path.GetDirectoryName(Application.ExecutablePath);
    }

    internal class Installer
    {
        public const string ServiceName = "LogiVisionClassServer";
        public const string OldTaskName = "LogiVision class server";   // start-up task used by the first test installs
        public const string RuleName = "LogiVision class server";
        public const string SqlExpressUrl = "https://go.microsoft.com/fwlink/p/?linkid=2216019&clcid=0x409&culture=en-us&country=us";
        public const string SqlDownloadsPage = "https://www.microsoft.com/en-us/sql-server/sql-server-downloads";

        public Options O;
        public Action<string> Log = delegate { };
        public Action<string> Step = delegate { };
        public string Address = "", ShortcutPath = "", ServerWarning = "";
        public List<string> Addresses = new List<string>();
        public bool RebootNeeded;

        public Installer(Options o) { O = o; }

        public string ProgramPath { get { return Path.Combine(O.InstallDir, "LogiVisionClassServer.exe"); } }

        // ---------- What is already on this server ----------
        public static string ConfigPath(string dataDir) { return Path.Combine(dataDir, "class-server.config"); }

        public static Dictionary<string, object> ReadConfig(string dataDir)
        {
            try
            {
                string f = ConfigPath(dataDir);
                if (!File.Exists(f)) return null;
                return new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(f, Encoding.UTF8));
            }
            catch { return null; }
        }

        public static List<string> SqlInstances()
        {
            List<string> list = new List<string>();
            try
            {
                using (RegistryKey hk = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64))
                using (RegistryKey k = hk.OpenSubKey(@"SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL"))
                {
                    if (k != null) foreach (string n in k.GetValueNames()) list.Add(n.Equals("MSSQLSERVER", StringComparison.OrdinalIgnoreCase) ? "." : @".\" + n);
                }
            }
            catch { }
            return list;
        }

        public static bool HasSqlExpress() { return SqlInstances().Any(i => i.Equals(@".\SQLEXPRESS", StringComparison.OrdinalIgnoreCase)); }

        public static bool ServiceExists()
        {
            return ServiceController.GetServices().Any(x => x.ServiceName.Equals(ServiceName, StringComparison.OrdinalIgnoreCase));
        }

        public static bool OldTaskExists()
        {
            int code; RunCapture("schtasks.exe", "/Query /TN \"" + OldTaskName + "\"", 1, out code);
            return code == 0;
        }

        // ---------- Install ----------
        public void Run()
        {
            if (O.ExistingConnectionString == null && O.InstallSql) InstallSqlExpress();
            Step("Stopping the old class server");
            StopServer();
            Step("Copying the program");
            CopyProgram();
            Step("Setting up the database");
            SetupDatabase();
            if (O.Firewall) { Step("Opening the firewall port"); OpenFirewall(); }
            if (O.Service) { Step("Installing and starting the web service"); InstallService(); WaitForServer(); }
            Step("Writing the shortcut");
            WriteShortcut();
        }

        private void InstallSqlExpress()
        {
            if (HasSqlExpress())
            {
                Log("SQL Server Express is already installed on this server: using it.");
                O.SqlInstance = @".\SQLEXPRESS";
                EnsureSqlRunning("SQLEXPRESS");
                return;
            }
            if (!O.AcceptSqlLicense) throw new Exception("Accept the SQL Server Express license terms to install it.");
            string work = Path.Combine(Path.GetTempPath(), "LogiVisionSqlSetup");
            Directory.CreateDirectory(work);
            string src = O.SqlInstallerPath;
            if (string.IsNullOrEmpty(src))
            {
                Step("Downloading the SQL Server Express installer");
                src = Path.Combine(work, "SQL-SSEI-Expr.exe");
                Download(SqlExpressUrl, src);
                Log("Downloaded the SQL Server Express installer from Microsoft.");
            }
            else if (!File.Exists(src)) throw new Exception("SQL Server installer not found: " + src);

            string name = Path.GetFileName(src).ToLowerInvariant(), setupExe;
            if (name == "setup.exe") setupExe = src;
            else
            {
                string media = src;
                if (name.Contains("ssei"))
                {
                    Step("Downloading SQL Server Express (about 300 MB)");
                    string mediaDir = Path.Combine(work, "media");
                    Directory.CreateDirectory(mediaDir);
                    int rc = RunWait(src, "/ACTION=Download /MEDIAPATH=\"" + mediaDir + "\" /MEDIATYPE=Core /QUIET", 90);
                    media = Directory.GetFiles(mediaDir, "SQLEXPR*.exe", SearchOption.AllDirectories).OrderByDescending(f => File.GetLastWriteTime(f)).FirstOrDefault();
                    if (media == null) throw new Exception("The SQL Server Express download did not finish (exit code " + rc + "). Check the internet connection, or download SQL Server Express yourself and choose the file.");
                    Log("Downloaded " + Path.GetFileName(media) + ".");
                }
                Step("Unpacking SQL Server Express");
                string ext = Path.Combine(work, "setup");
                if (Directory.Exists(ext)) { try { Directory.Delete(ext, true); } catch { } }
                RunWait(media, "/Q /X:\"" + ext + "\"", 30);
                setupExe = Path.Combine(ext, "SETUP.EXE");
                if (!File.Exists(setupExe)) throw new Exception("Could not unpack " + Path.GetFileName(media) + ". Choose the SQL Server Express installer file again.");
            }

            Step("Installing SQL Server Express (5 to 15 minutes)");
            string me = WindowsIdentity.GetCurrent().Name;
            int code = RunWait(setupExe, "/Q /ACTION=Install /FEATURES=SQLENGINE /INSTANCENAME=SQLEXPRESS /SQLSYSADMINACCOUNTS=\"" + me + "\" \"BUILTIN\\Administrators\" /IACCEPTSQLSERVERLICENSETERMS /UPDATEENABLED=False", 120);
            if (code == 3010) { RebootNeeded = true; Log("SQL Server asks for a restart of this server. The class server still works now; restart the server when convenient."); }
            else if (code != 0) throw new Exception("SQL Server Express setup failed (exit code " + code + "). Its log is in " + Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft SQL Server\<version>\Setup Bootstrap\Log") + ".");
            O.SqlInstance = @".\SQLEXPRESS";
            EnsureSqlRunning("SQLEXPRESS");
            Log("SQL Server Express is installed.");
        }

        private void EnsureSqlRunning(string instance)
        {
            string svc = instance.Equals("MSSQLSERVER", StringComparison.OrdinalIgnoreCase) ? "MSSQLSERVER" : "MSSQL$" + instance;
            try
            {
                using (ServiceController sc = new ServiceController(svc))
                {
                    if (sc.StartType == ServiceStartMode.Disabled) throw new Exception("The SQL Server service (" + svc + ") is disabled. Enable it in Services, then run this setup again.");
                    if (sc.Status != ServiceControllerStatus.Running)
                    {
                        Log("Starting the SQL Server service...");
                        if (sc.Status == ServiceControllerStatus.Stopped) sc.Start();
                        sc.WaitForStatus(ServiceControllerStatus.Running, TimeSpan.FromMinutes(3));
                    }
                }
            }
            catch (InvalidOperationException) { /* the service name differs: the database step reports a real problem */ }
        }

        private static void Download(string url, string file)
        {
            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072;   // TLS 1.2
            using (WebClient wc = new WebClient())
            {
                if (wc.Proxy != null) wc.Proxy.Credentials = CredentialCache.DefaultCredentials;
                wc.DownloadFile(url, file);
            }
        }

        public void StopServer()
        {
            int code;
            if (OldTaskExists())
            {
                RunCapture("schtasks.exe", "/End /TN \"" + OldTaskName + "\"", 1, out code);
                RunCapture("schtasks.exe", "/Delete /TN \"" + OldTaskName + "\" /F", 1, out code);
                Log("Removed the old start-up task (the web server now runs as a Windows service).");
            }
            if (ServiceExists())
            {
                using (ServiceController sc = new ServiceController(ServiceName))
                {
                    if (sc.Status != ServiceControllerStatus.Stopped)
                    {
                        try { sc.Stop(); sc.WaitForStatus(ServiceControllerStatus.Stopped, TimeSpan.FromSeconds(30)); Log("Stopped the web service."); } catch { }
                    }
                }
            }
            foreach (string name in new[] { "LogiVisionClassServer", "LogiVisionTrainer" })
            {
                foreach (Process p in Process.GetProcessesByName(name))
                {
                    try
                    {
                        if (p.MainModule.FileName.StartsWith(O.InstallDir, StringComparison.OrdinalIgnoreCase)) { p.Kill(); p.WaitForExit(10000); Log("Stopped a running copy of the web server."); }
                    }
                    catch { }
                }
            }
        }

        private void CopyProgram()
        {
            Directory.CreateDirectory(O.InstallDir);
            Directory.CreateDirectory(O.DataDir);
            using (Stream s = typeof(Installer).Assembly.GetManifestResourceStream("LogiVisionClassServer.exe"))
            {
                if (s == null) throw new Exception("This setup file is damaged: the web server program is missing. Build it again with build.ps1.");
                for (int attempt = 1; ; attempt++)
                {
                    try
                    {
                        using (FileStream f = File.Create(ProgramPath)) s.CopyTo(f);
                        break;
                    }
                    catch (IOException)
                    {
                        if (attempt >= 10) throw;
                        Thread.Sleep(1000); s.Position = 0;
                    }
                }
            }
            try { string old = Path.Combine(O.InstallDir, "LogiVisionTrainer.exe"); if (File.Exists(old)) File.Delete(old); } catch { }   // the desktop exe used by the first test installs
            Log("Program: " + ProgramPath);
        }

        public string ConnectionString()
        {
            if (O.ExistingConnectionString != null) return O.ExistingConnectionString;
            SqlConnectionStringBuilder b = new SqlConnectionStringBuilder();
            b.DataSource = O.SqlInstance;
            b.InitialCatalog = O.Database;
            if (string.IsNullOrEmpty(O.SqlUser)) b.IntegratedSecurity = true;
            else { b.UserID = O.SqlUser; b.Password = O.SqlPassword; }
            return b.ConnectionString;
        }

        // The service runs as LocalSystem. On another computer SQL Server sees it as this server's computer account.
        private string GrantLogin(string cs)
        {
            SqlConnectionStringBuilder b = new SqlConnectionStringBuilder(cs);
            if (!b.IntegratedSecurity) return null;
            string host = b.DataSource.Split('\\')[0].Replace("tcp:", "").Split(',')[0].Trim();
            bool local = new[] { ".", "(local)", "localhost", "127.0.0.1", Environment.MachineName }.Any(h => h.Equals(host, StringComparison.OrdinalIgnoreCase)) || host.StartsWith("(localdb)", StringComparison.OrdinalIgnoreCase);
            return local ? @"NT AUTHORITY\SYSTEM" : Environment.UserDomainName + "\\" + Environment.MachineName + "$";
        }

        private void SetupDatabase()
        {
            string cs = ConnectionString(), grant = GrantLogin(cs);
            string log = Path.Combine(O.DataDir, "class-server.log");
            int before = File.Exists(log) ? File.ReadAllLines(log).Length : 0;
            StringBuilder a = new StringBuilder();
            a.Append("--setup --data " + Quote(O.DataDir) + " --sql " + Quote(cs) + " --port " + O.Port);
            if (grant != null) a.Append(" --grant " + Quote(grant));
            bool admin = !string.IsNullOrEmpty(O.AdminPassword);
            if (admin) a.Append(" --admin " + Quote(O.AdminUser) + " --admin-name " + Quote(O.AdminName));
            ProcessStartInfo si = new ProcessStartInfo(ProgramPath, a.ToString());
            si.UseShellExecute = false; si.CreateNoWindow = true;
            if (admin) si.EnvironmentVariables["LV_ADMIN_PASSWORD"] = O.AdminPassword;
            int code;
            using (Process p = Process.Start(si))
            {
                if (!p.WaitForExit(10 * 60 * 1000)) { try { p.Kill(); } catch { } throw new Exception("The database setup did not finish in 10 minutes."); }
                code = p.ExitCode;
            }
            if (File.Exists(log)) foreach (string l in File.ReadAllLines(log).Skip(before)) Log("  " + l);
            if (code != 0) throw new Exception("The database setup failed (exit code " + code + "). See the messages above. The Windows account running this setup must be allowed to create databases on " + new SqlConnectionStringBuilder(cs).DataSource + ".");
            // Only Administrators and SYSTEM may read the settings (they may hold a SQL password).
            RunCapture("icacls.exe", Quote(ConfigPath(O.DataDir)) + " /inheritance:r /grant:r *S-1-5-32-544:F *S-1-5-18:F", 1, out code);
        }

        private void OpenFirewall()
        {
            int code;
            RunCapture("netsh.exe", "advfirewall firewall delete rule name=\"" + RuleName + "\"", 1, out code);
            string o = RunCapture("netsh.exe", "advfirewall firewall add rule name=\"" + RuleName + "\" dir=in action=allow protocol=TCP localport=" + O.Port + " profile=domain,private", 1, out code);
            if (code != 0) throw new Exception("Could not open the firewall port: " + o.Trim());
            // On a network Windows calls Public (often office Wi-Fi), allow only PCs on the same local network.
            o = RunCapture("netsh.exe", "advfirewall firewall add rule name=\"" + RuleName + "\" dir=in action=allow protocol=TCP localport=" + O.Port + " profile=public remoteip=localsubnet", 1, out code);
            if (code != 0) throw new Exception("Could not open the firewall port: " + o.Trim());
            Log("Port " + O.Port + " (TCP, inbound) is open on Domain and Private networks, and to the same local network on Public networks.");
        }

        public void InstallService()
        {
            int code; string o;
            string bin = Quote(ProgramPath) + " --data " + Quote(O.DataDir);
            string binArg = "binPath= \"" + bin.Replace("\"", "\\\"") + "\"";   // sc.exe wants the inner quotes as \"
            if (ServiceExists()) o = RunCapture("sc.exe", "config " + ServiceName + " " + binArg + " start= delayed-auto obj= LocalSystem DisplayName= \"LogiVision class server\"", 1, out code);
            else o = RunCapture("sc.exe", "create " + ServiceName + " " + binArg + " start= delayed-auto obj= LocalSystem DisplayName= \"LogiVision class server\"", 1, out code);
            if (code != 0) throw new Exception("Could not install the web service: " + o.Trim());
            RunCapture("sc.exe", "description " + ServiceName + " \"LogiVision Training Studio: the web app, class accounts and progress (port " + O.Port + ").\"", 1, out code);
            RunCapture("sc.exe", "failure " + ServiceName + " reset= 86400 actions= restart/60000/restart/60000/restart/60000", 1, out code);
            using (ServiceController sc = new ServiceController(ServiceName))
            {
                sc.Start();
                sc.WaitForStatus(ServiceControllerStatus.Running, TimeSpan.FromSeconds(60));
            }
            Log("Windows service '" + ServiceName + "' (LogiVision class server) is installed. It starts with Windows and restarts if it stops.");
        }

        public bool Answering()
        {
            try
            {
                HttpWebRequest r = (HttpWebRequest)WebRequest.Create("http://localhost:" + O.Port + "/class/api/info");
                r.Timeout = 2000; r.Proxy = null;
                using (HttpWebResponse resp = (HttpWebResponse)r.GetResponse()) return resp.StatusCode == HttpStatusCode.OK;
            }
            catch { return false; }
        }

        private void WaitForServer()
        {
            for (int i = 0; i < 30; i++) { if (Answering()) { Log("The class server is answering."); return; } Thread.Sleep(1000); }
            string log = Path.Combine(O.DataDir, "class-server.log");
            string last = File.Exists(log) ? File.ReadAllLines(log).LastOrDefault() : "";
            ServerWarning = "The class server did not answer yet. Last message: " + last + "  (log: " + log + ")";
            Log(ServerWarning);
        }

        private void WriteShortcut()
        {
            string host = "";
            try { host = Dns.GetHostEntry("").HostName; } catch { }
            if (string.IsNullOrEmpty(host)) host = Environment.MachineName;
            Address = "http://" + host.ToLowerInvariant() + ":" + O.Port;
            try { foreach (IPAddress ip in Dns.GetHostAddresses(Dns.GetHostName())) if (ip.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(ip)) Addresses.Add("http://" + ip + ":" + O.Port); } catch { }
            string url = "[InternetShortcut]\r\nURL=" + Address + "/\r\n";
            UTF8Encoding noBom = new UTF8Encoding(false);
            foreach (string dir in new[] { O.OutDir, Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory) })
            {
                try
                {
                    if (string.IsNullOrEmpty(dir)) continue;
                    File.WriteAllText(Path.Combine(dir, "LogiVision Training.url"), url, noBom);
                    File.WriteAllText(Path.Combine(dir, "classserver.txt"), Address, noBom);
                    ShortcutPath = Path.Combine(dir, "LogiVision Training.url");
                    break;
                }
                catch { }
            }
            try { File.WriteAllText(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonDesktopDirectory), "LogiVision Training.url"), url, noBom); } catch { }
            Log("Shortcut for the training PCs: " + ShortcutPath);
        }

        // ---------- Remove ----------
        public void Uninstall()
        {
            int code;
            Step("Stopping the web service");
            StopServer();
            if (ServiceExists()) { RunCapture("sc.exe", "delete " + ServiceName, 1, out code); Log("Windows service removed."); }
            RunCapture("netsh.exe", "advfirewall firewall delete rule name=\"" + RuleName + "\"", 1, out code);
            Log("Firewall rule removed.");
            try { if (File.Exists(ProgramPath)) { File.Delete(ProgramPath); Directory.Delete(O.InstallDir); } } catch { }
            try { File.Delete(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonDesktopDirectory), "LogiVision Training.url")); } catch { }
            Log("The database and " + O.DataDir + " were kept. Delete them yourself if they are no longer needed.");
        }

        // ---------- Helpers ----------
        public static string Quote(string s) { return "\"" + s.Replace("\"", "\\\"") + "\""; }

        private int RunWait(string file, string args, int minutes)
        {
            ProcessStartInfo si = new ProcessStartInfo(file, args);
            si.UseShellExecute = false; si.CreateNoWindow = true;
            si.WorkingDirectory = Path.GetDirectoryName(file);
            using (Process p = Process.Start(si))
            {
                if (!p.WaitForExit(minutes * 60 * 1000)) { try { p.Kill(); } catch { } throw new Exception(Path.GetFileName(file) + " did not finish in " + minutes + " minutes."); }
                return p.ExitCode;
            }
        }

        public static string RunCapture(string file, string args, int minutes, out int code)
        {
            ProcessStartInfo si = new ProcessStartInfo(file, args);
            si.UseShellExecute = false; si.CreateNoWindow = true; si.RedirectStandardOutput = true; si.RedirectStandardError = true;
            using (Process p = Process.Start(si))
            {
                string err = "";
                Thread t = new Thread(() => { err = p.StandardError.ReadToEnd(); }); t.Start();
                string o = p.StandardOutput.ReadToEnd();
                p.WaitForExit(minutes * 60 * 1000); t.Join(2000);
                code = p.HasExited ? p.ExitCode : -1;
                return o + err;
            }
        }
    }

    // ---------- The wizard ----------
    internal class SetupForm : Form
    {
        private static readonly Color Accent = Color.FromArgb(79, 91, 240), Ink = Color.FromArgb(31, 41, 55), Muted = Color.FromArgb(107, 114, 128);
        private readonly Options o = new Options();
        private readonly bool existing;
        private readonly Panel body = new Panel();
        private readonly Label title = new Label(), subtitle = new Label();
        private readonly Button back = new Button(), next = new Button(), cancel = new Button();
        private readonly List<Panel> pages = new List<Panel>();
        private int page;
        private bool busy, finished;
        private Installer inst;

        // page controls
        private RadioButton rbUpdate, rbRemove, rbSqlNew, rbSqlOld;
        private TextBox tbInstaller, tbDb, tbSqlUser, tbSqlPass, tbAdminUser, tbAdminName, tbPw1, tbPw2, tbLog;
        private ComboBox cbInstance;
        private CheckBox chkLicense, chkSqlLogin, chkFirewall, chkService;
        private NumericUpDown nuPort;
        private Label lblAddress, lblStep, lblDoneTitle, lblDoneText, lblAdminNote, lblSqlNew;
        private LinkLabel lnkAddress;
        private ProgressBar bar;
        private FlowLayoutPanel doneButtons;

        public SetupForm()
        {
            Dictionary<string, object> cfg = Installer.ReadConfig(o.DataDir);
            existing = cfg != null;
            if (existing)
            {
                object v;
                if (cfg.TryGetValue("connectionString", out v) && v != null) o.ExistingConnectionString = v.ToString();
                if (cfg.TryGetValue("port", out v) && v != null) int.TryParse(v.ToString(), out o.Port);
                o.InstallSql = false;
            }

            Text = "LogiVision class server setup";
            Font = new Font("Segoe UI", 9.75f);
            ClientSize = new Size(760, 540);
            FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Panel head = new Panel { Dock = DockStyle.Top, Height = 78, BackColor = Color.FromArgb(30, 30, 34) };
            Panel strip = new Panel { Dock = DockStyle.Bottom, Height = 4, BackColor = Accent };
            title.SetBounds(24, 14, 700, 30); title.ForeColor = Color.White; title.Font = new Font("Segoe UI Semibold", 15f);
            subtitle.SetBounds(25, 46, 700, 22); subtitle.ForeColor = Color.FromArgb(200, 200, 210);
            head.Controls.AddRange(new Control[] { title, subtitle, strip });

            Panel foot = new Panel { Dock = DockStyle.Bottom, Height = 58, BackColor = Color.FromArgb(244, 244, 245) };
            foreach (Button b in new[] { back, next, cancel }) { b.Size = new Size(104, 32); b.FlatStyle = FlatStyle.System; foot.Controls.Add(b); }
            cancel.Location = new Point(632, 13); next.Location = new Point(520, 13); back.Location = new Point(410, 13);
            back.Text = "< Back"; cancel.Text = "Cancel";
            back.Click += delegate { Go(page == 4 ? 3 : PrevPage()); };
            next.Click += delegate { Next(); };
            cancel.Click += delegate { Close(); };
            AcceptButton = next;

            body.Dock = DockStyle.Fill; body.Padding = new Padding(28, 20, 28, 10);
            Controls.Add(body); Controls.Add(foot); Controls.Add(head);

            BuildWelcome(); BuildDatabase(); BuildWeb(); BuildAdmin(); BuildInstall();
            Go(0);
            FormClosing += (s, e) => { if (busy) { e.Cancel = true; MessageBox.Show(this, "Setup is still working. Please wait until it finishes.", Text); } };
        }

        // ----- page building helpers -----
        private Panel NewPage() { Panel p = new Panel { Dock = DockStyle.Fill, Visible = false }; body.Controls.Add(p); pages.Add(p); return p; }
        private Label Text_(Panel p, string t, int x, int y, int w, int h, Color? c = null, float size = 9.75f, bool bold = false)
        {
            Label l = new Label { Text = t, ForeColor = c ?? Ink, AutoSize = false };
            l.SetBounds(x, y, w, h); l.Font = new Font(bold ? "Segoe UI Semibold" : "Segoe UI", size); p.Controls.Add(l); return l;
        }
        private TextBox Box(Panel p, int x, int y, int w, string val = "", bool secret = false)
        {
            TextBox t = new TextBox { Text = val, UseSystemPasswordChar = secret }; t.SetBounds(x, y, w, 26); p.Controls.Add(t); return t;
        }

        private void BuildWelcome()
        {
            Panel p = NewPage();
            if (!existing)
            {
                Text_(p, "This puts LogiVision Training Studio on this web server, so everyone on the company network can open it in a browser. No program is installed on the training PCs.", 0, 0, 700, 44);
                Text_(p, "It will:\r\n" +
                    "   1.  Install SQL Server Express (free) for the class database, or use your database server.\r\n" +
                    "   2.  Create the database and the setup admin account.\r\n" +
                    "   3.  Install the web server as a Windows service that starts with this server.\r\n" +
                    "   4.  Open its port in Windows Firewall.\r\n" +
                    "   5.  Show the address to open, for example http://" + Environment.MachineName.ToLowerInvariant() + ":7400, and make a desktop shortcut.", 0, 52, 700, 130);
                Text_(p, "Takes about 15 minutes when SQL Server Express has to be installed, about 1 minute otherwise.\r\nNothing changes until you press Install on the last page.", 0, 196, 700, 44, Muted);
            }
            else
            {
                Text_(p, "The class server is already set up on this server.", 0, 0, 700, 24, Ink, 11f, true);
                Text_(p, "Database: " + DescribeDb(o.ExistingConnectionString) + "\r\nAddress port: " + o.Port + "\r\nData folder: " + o.DataDir, 0, 32, 700, 66, Muted);
                rbUpdate = new RadioButton { Text = "Update the class server to this version (keeps the database, accounts and progress)", Checked = true };
                rbUpdate.SetBounds(0, 112, 700, 26); p.Controls.Add(rbUpdate);
                rbRemove = new RadioButton { Text = "Remove the class server from this server (keeps the database)" };
                rbRemove.SetBounds(0, 142, 700, 26); p.Controls.Add(rbRemove);
                rbRemove.CheckedChanged += delegate { next.Text = rbRemove.Checked ? "Remove" : "Next >"; };
            }
        }

        private static string DescribeDb(string cs)
        {
            try { SqlConnectionStringBuilder b = new SqlConnectionStringBuilder(cs); return b.InitialCatalog + " on " + b.DataSource; } catch { return "(unknown)"; }
        }

        private void BuildDatabase()
        {
            Panel p = NewPage();
            bool hasExpress = Installer.HasSqlExpress();
            List<string> inst = Installer.SqlInstances();
            rbSqlNew = new RadioButton { Text = hasExpress ? "Use SQL Server Express on this server (already installed)" : "Install SQL Server Express on this server (free, recommended)", Checked = hasExpress || inst.Count == 0, Font = new Font("Segoe UI Semibold", 9.75f) };
            rbSqlNew.SetBounds(0, 0, 700, 26); p.Controls.Add(rbSqlNew);
            lblSqlNew = Text_(p, hasExpress ? "Found .\\SQLEXPRESS. The class database is created in it."
                : "Downloads about 300 MB from Microsoft. SQL Server 2025 Express needs Windows Server 2019 or newer. For an older server or one without internet, download SQL Server Express yourself and choose the file:", 20, 28, 680, hasExpress ? 22 : 40, Muted);
            tbInstaller = Box(p, 20, 72, 560); tbInstaller.Visible = !hasExpress;
            Button br = new Button { Text = "Browse...", FlatStyle = FlatStyle.System, Visible = !hasExpress }; br.SetBounds(588, 71, 92, 28); p.Controls.Add(br);
            br.Click += delegate
            {
                using (OpenFileDialog d = new OpenFileDialog { Filter = "SQL Server setup (*.exe)|*.exe", Title = "Choose the SQL Server Express installer (SQL20xx-SSEI-Expr.exe, SQLEXPR_x64_ENU.exe or SETUP.EXE)" })
                    if (d.ShowDialog(this) == DialogResult.OK) tbInstaller.Text = d.FileName;
            };
            chkLicense = new CheckBox { Text = "I accept the Microsoft SQL Server Express license terms", Visible = !hasExpress }; chkLicense.SetBounds(20, 106, 380, 24); p.Controls.Add(chkLicense);
            LinkLabel lic = new LinkLabel { Text = "Read the terms", Visible = !hasExpress }; lic.SetBounds(404, 109, 200, 22); p.Controls.Add(lic);
            lic.LinkClicked += delegate { try { Process.Start(Installer.SqlDownloadsPage); } catch { } };

            rbSqlOld = new RadioButton { Text = "Use another SQL Server (on this server, or your separate database server)", Checked = !rbSqlNew.Checked, Font = new Font("Segoe UI Semibold", 9.75f) };
            rbSqlOld.SetBounds(0, 146, 700, 26); p.Controls.Add(rbSqlOld);
            Text_(p, "Server\\instance", 20, 178, 140, 22, Muted);
            cbInstance = new ComboBox { DropDownStyle = ComboBoxStyle.DropDown }; cbInstance.SetBounds(160, 175, 300, 26); p.Controls.Add(cbInstance);
            foreach (string i in inst) cbInstance.Items.Add(i);
            cbInstance.Text = inst.Count > 0 ? inst[0] : "SQLSERVER01\\SQLEXPRESS";
            chkSqlLogin = new CheckBox { Text = "Sign in with a SQL login instead of Windows" }; chkSqlLogin.SetBounds(20, 208, 400, 24); p.Controls.Add(chkSqlLogin);
            Text_(p, "SQL login", 40, 238, 120, 22, Muted); tbSqlUser = Box(p, 160, 235, 180);
            Text_(p, "Password", 360, 238, 80, 22, Muted); tbSqlPass = Box(p, 440, 235, 180, "", true);

            Text_(p, "Database name", 0, 292, 160, 22, Ink, 9.75f, true);
            tbDb = Box(p, 160, 289, 300, o.Database);
            Text_(p, "Created if it does not exist. The Windows account running this setup must be allowed to create databases.", 160, 318, 540, 40, Muted);

            EventHandler sync = delegate
            {
                bool n = rbSqlNew.Checked;
                tbInstaller.Enabled = n; chkLicense.Enabled = n;
                cbInstance.Enabled = !n; chkSqlLogin.Enabled = !n;
                tbSqlUser.Enabled = tbSqlPass.Enabled = !n && chkSqlLogin.Checked;
            };
            rbSqlNew.CheckedChanged += sync; rbSqlOld.CheckedChanged += sync; chkSqlLogin.CheckedChanged += sync; sync(null, null);
        }

        private void BuildWeb()
        {
            Panel p = NewPage();
            Text_(p, "Port", 0, 4, 120, 22, Ink, 9.75f, true);
            nuPort = new NumericUpDown { Minimum = 1024, Maximum = 65535, Value = o.Port }; nuPort.SetBounds(120, 0, 100, 26); p.Controls.Add(nuPort);
            Text_(p, "Everyone on the company network will open:", 0, 46, 700, 22, Muted);
            lblAddress = Text_(p, "", 0, 70, 700, 34, Accent, 15f, true);
            nuPort.ValueChanged += delegate { lblAddress.Text = "http://" + HostName() + ":" + nuPort.Value; };
            lblAddress.Text = "http://" + HostName() + ":" + nuPort.Value;
            chkFirewall = new CheckBox { Text = "Open this port in Windows Firewall (Domain and Private networks)", Checked = true }; chkFirewall.SetBounds(0, 124, 700, 24); p.Controls.Add(chkFirewall);
            chkService = new CheckBox { Text = "Install as a Windows service: start it now and every time this server starts", Checked = true }; chkService.SetBounds(0, 152, 700, 24); p.Controls.Add(chkService);
            Text_(p, "The address uses plain HTTP, so browsers show \"Not secure\" next to it. That is expected on a company network.\r\nUse a port nothing else on this server uses. 7400 is the usual choice.", 0, 196, 700, 50, Muted);
        }

        private static string HostName()
        {
            try { string h = Dns.GetHostEntry("").HostName; if (!string.IsNullOrEmpty(h)) return h.ToLowerInvariant(); } catch { }
            return Environment.MachineName.ToLowerInvariant();
        }

        private void BuildAdmin()
        {
            Panel p = NewPage();
            Text_(p, "The setup admin only creates trainer accounts. Trainers then add their students and other trainers.", 0, 0, 700, 24, Muted);
            Text_(p, "Username", 0, 44, 160, 22); tbAdminUser = Box(p, 170, 41, 260, o.AdminUser);
            Text_(p, "Full name", 0, 80, 160, 22); tbAdminName = Box(p, 170, 77, 260, o.AdminName);
            Text_(p, "Password", 0, 116, 160, 22); tbPw1 = Box(p, 170, 113, 260, "", true);
            Text_(p, "Password again", 0, 152, 160, 22); tbPw2 = Box(p, 170, 149, 260, "", true);
            lblAdminNote = Text_(p, "At least 8 characters. Keep it safe: it is the key to the whole class. Run this setup again to give the admin a new password.", 170, 184, 520, 44, Muted);
        }

        private void BuildInstall()
        {
            Panel p = NewPage();
            lblStep = Text_(p, "", 0, 0, 700, 24, Ink, 10.5f, true);
            bar = new ProgressBar { Style = ProgressBarStyle.Marquee, MarqueeAnimationSpeed = 30 }; bar.SetBounds(0, 30, 700, 10); p.Controls.Add(bar);
            lblDoneTitle = Text_(p, "", 0, 0, 700, 26, Ink, 12f, true); lblDoneTitle.Visible = false;
            lnkAddress = new LinkLabel { Font = new Font("Segoe UI Semibold", 15f), Visible = false, LinkColor = Accent }; lnkAddress.SetBounds(0, 30, 700, 34); p.Controls.Add(lnkAddress);
            lnkAddress.LinkClicked += delegate { try { Process.Start(lnkAddress.Text + "/"); } catch { } };
            lblDoneText = Text_(p, "", 0, 68, 700, 70, Muted); lblDoneText.Visible = false;
            doneButtons = new FlowLayoutPanel { Visible = false }; doneButtons.SetBounds(0, 140, 700, 40); p.Controls.Add(doneButtons);
            tbLog = new TextBox { Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical, BackColor = Color.FromArgb(249, 250, 251), Font = new Font("Consolas", 9f) };
            tbLog.SetBounds(0, 52, 700, 330); p.Controls.Add(tbLog);
        }

        private Button DoneButton(string t, EventHandler h)
        {
            Button b = new Button { Text = t, AutoSize = true, FlatStyle = FlatStyle.System, Height = 32, Margin = new Padding(0, 0, 8, 0) }; b.Click += h; doneButtons.Controls.Add(b); return b;
        }

        // ----- navigation -----
        private int PrevPage() { int p = page - 1; if (p == 1 && existing) p = 0; return Math.Max(0, p); }

        private void Go(int n)
        {
            page = n;
            for (int i = 0; i < pages.Count; i++) pages[i].Visible = i == n;
            string[] t = { "Welcome", "Class database", "Web address", "Setup admin account", busy ? "Installing" : "Ready" };
            string[] s = {
                existing ? "Update or remove the class server on this server." : "Put the class server on this server for the whole company network.",
                "Where the class accounts and progress are stored.",
                "The address everyone opens in Edge or Chrome.",
                existing ? "Optional: give the admin a new password." : "This account signs in first and creates the trainer accounts.",
                "" };
            title.Text = t[n]; subtitle.Text = s[n];
            back.Enabled = n > 0 && !busy && !finished;
            next.Text = n == 3 ? "Install" : (n == 0 && existing && rbRemove.Checked ? "Remove" : "Next >");
            next.Visible = n < 4;
            if (n == 3 && existing) lblAdminNote.Text = "Leave the password empty to keep the current admin password.";
        }

        private void Next()
        {
            if (page == 0)
            {
                if (existing && rbRemove.Checked) { Remove(); return; }
                Go(existing ? 2 : 1); return;
            }
            if (page == 1)
            {
                if (rbSqlNew.Checked && !Installer.HasSqlExpress())
                {
                    if (tbInstaller.Text.Trim().Length > 0 && !File.Exists(tbInstaller.Text.Trim())) { Warn("The SQL Server installer file was not found."); return; }
                    if (!chkLicense.Checked) { Warn("Tick \"I accept the Microsoft SQL Server Express license terms\" to install SQL Server Express, or choose another SQL Server."); return; }
                }
                if (rbSqlOld.Checked && cbInstance.Text.Trim().Length == 0) { Warn("Type the SQL Server name, for example SQLSERVER01\\SQLEXPRESS."); return; }
                if (rbSqlOld.Checked && chkSqlLogin.Checked && tbSqlUser.Text.Trim().Length == 0) { Warn("Type the SQL login name."); return; }
                if (!System.Text.RegularExpressions.Regex.IsMatch(tbDb.Text.Trim(), "^[A-Za-z0-9_]+$")) { Warn("Database name: letters, numbers and underscores only."); return; }
                if (rbSqlOld.Checked && !TestSql()) return;
                Go(2); return;
            }
            if (page == 2)
            {
                int port = (int)nuPort.Value;
                if (!(existing && port == o.Port) && !PortFree(port)) { Warn("Port " + port + " is already in use on this server. Choose another port."); return; }
                Go(3); return;
            }
            if (page == 3)
            {
                string u = tbAdminUser.Text.Trim().ToLowerInvariant();
                bool needPw = !existing || tbPw1.Text.Length > 0;
                if (needPw)
                {
                    if (!System.Text.RegularExpressions.Regex.IsMatch(u, "^[a-z0-9._-]{2,32}$")) { Warn("Username: 2 to 32 letters, numbers, dots, dashes or underscores."); return; }
                    if (tbPw1.Text.Length < 8) { Warn("The admin password must be at least 8 characters."); return; }
                    if (tbPw1.Text != tbPw2.Text) { Warn("The two passwords do not match."); return; }
                }
                Install();
            }
        }

        private bool TestSql()
        {
            Options t = Collect();
            SqlConnectionStringBuilder b = new SqlConnectionStringBuilder(new Installer(t).ConnectionString());
            b.InitialCatalog = "master"; b.ConnectTimeout = 8;
            Cursor = Cursors.WaitCursor;
            try { using (SqlConnection c = new SqlConnection(b.ConnectionString)) c.Open(); return true; }
            catch (Exception ex) { Warn("Could not connect to " + b.DataSource + ":\r\n\r\n" + ex.Message); return false; }
            finally { Cursor = Cursors.Default; }
        }

        private static bool PortFree(int port)
        {
            try { TcpListener l = new TcpListener(IPAddress.Any, port); l.Start(); l.Stop(); return true; } catch { return false; }
        }

        private void Warn(string m) { MessageBox.Show(this, m, Text, MessageBoxButtons.OK, MessageBoxIcon.Warning); }

        private Options Collect()
        {
            Options t = o;
            if (!existing)
            {
                t.InstallSql = rbSqlNew.Checked;
                t.SqlInstallerPath = tbInstaller.Text.Trim();
                t.AcceptSqlLicense = chkLicense.Checked;
                t.SqlInstance = rbSqlNew.Checked ? @".\SQLEXPRESS" : cbInstance.Text.Trim();
                t.SqlUser = rbSqlOld.Checked && chkSqlLogin.Checked ? tbSqlUser.Text.Trim() : "";
                t.SqlPassword = rbSqlOld.Checked && chkSqlLogin.Checked ? tbSqlPass.Text : "";
                t.Database = tbDb.Text.Trim();
            }
            t.Port = (int)nuPort.Value;
            t.Firewall = chkFirewall.Checked; t.Service = chkService.Checked;
            t.AdminUser = tbAdminUser.Text.Trim().ToLowerInvariant(); t.AdminName = tbAdminName.Text.Trim().Length > 0 ? tbAdminName.Text.Trim() : "Administrator";
            t.AdminPassword = tbPw1.Text;
            return t;
        }

        private void Start(string heading, Action<Installer> work, Action<Installer> done)
        {
            inst = new Installer(Collect());
            busy = true; Go(4); title.Text = heading; subtitle.Text = "Please wait. Do not close this window.";
            back.Enabled = false; cancel.Enabled = false;
            inst.Log = m => BeginInvoke((Action)(() => tbLog.AppendText(m + Environment.NewLine)));
            inst.Step = m => BeginInvoke((Action)(() => { lblStep.Text = m + "..."; tbLog.AppendText("== " + m + Environment.NewLine); }));
            Thread th = new Thread(() =>
            {
                Exception err = null;
                try { work(inst); } catch (Exception ex) { err = ex; }
                BeginInvoke((Action)(() =>
                {
                    busy = false; cancel.Enabled = true; bar.Visible = false;
                    if (err != null)
                    {
                        lblStep.Text = "Setup stopped: " + err.Message; lblStep.ForeColor = Color.FromArgb(185, 28, 28); lblStep.Height = 44; tbLog.Top = 52;
                        tbLog.AppendText(Environment.NewLine + "SETUP STOPPED: " + err.Message + Environment.NewLine);
                        title.Text = "Setup stopped"; subtitle.Text = "Nothing else was changed after this step. Fix the problem, then press Back and try again.";
                        back.Enabled = true; cancel.Text = "Close";
                    }
                    else done(inst);
                }));
            });
            th.IsBackground = true; th.Start();
        }

        private void Install()
        {
            Start(existing ? "Updating the class server" : "Installing the class server", i => i.Run(), i =>
            {
                finished = true; cancel.Text = "Finish"; back.Enabled = false;
                title.Text = "Done"; subtitle.Text = "The class server is ready.";
                lblStep.Visible = false;
                lblDoneTitle.Visible = true; lblDoneTitle.Text = "Everyone on the company network opens:";
                lnkAddress.Visible = true; lnkAddress.Text = i.Address;
                lblDoneText.Visible = true;
                lblDoneText.Text = (i.Addresses.Count > 0 ? "Also works as " + string.Join(" or ", i.Addresses.ToArray()) + ".  " : "") +
                    "Put the shortcut \"LogiVision Training.url\" on each training PC's desktop (C:\\Users\\Public\\Desktop).\r\n" +
                    (existing && o.AdminPassword.Length == 0 ? "Sign in as before." : "Next: open the address, choose Trainer, sign in as '" + o.AdminUser + "' and create the trainer accounts.") +
                    (i.RebootNeeded ? "\r\nSQL Server asks for a restart of this server when convenient." : "") +
                    (i.ServerWarning.Length > 0 ? "\r\n" + i.ServerWarning : "");
                lblDoneText.Height = 70;
                doneButtons.Visible = true;
                DoneButton("Open in browser", delegate { try { Process.Start(i.Address + "/"); } catch { } });
                DoneButton("Copy address", delegate { Clipboard.SetText(i.Address); });
                if (i.ShortcutPath.Length > 0) DoneButton("Show the shortcut", delegate { Process.Start("explorer.exe", "/select,\"" + i.ShortcutPath + "\""); });
                tbLog.Top = 186; tbLog.Height = 196;
            });
        }

        private void Remove()
        {
            if (MessageBox.Show(this, "Stop the class server and remove it from this server?\r\n\r\nThe database (accounts and progress) is kept, so you can set it up again later.", Text, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
            Start("Removing the class server", i => i.Uninstall(), i =>
            {
                finished = true; cancel.Text = "Finish"; title.Text = "Removed"; subtitle.Text = "The class server was removed. The database was kept.";
                lblStep.Text = "The class server is removed.";
            });
        }
    }

    internal static class Program
    {
        [DllImport("kernel32.dll")] private static extern bool AttachConsole(int pid);

        private static string Arg(string[] a, string n) { for (int i = 0; i < a.Length - 1; i++) if (string.Equals(a[i], n, StringComparison.OrdinalIgnoreCase)) return a[i + 1]; return null; }
        private static bool Flag(string[] a, string n) { return a.Any(x => string.Equals(x, n, StringComparison.OrdinalIgnoreCase)); }

        private static bool IsAdmin() { return new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator); }

        [STAThread]
        private static int Main(string[] args)
        {
            if (Flag(args, "--self-test"))
            {
                using (Stream s = typeof(Program).Assembly.GetManifestResourceStream("LogiVisionClassServer.exe")) if (s == null || s.Length < 100000) return 2;
                return 0;
            }
            bool quiet = Flag(args, "--quiet");
            Options o = new Options();
            string v;
            if ((v = Arg(args, "--install-dir")) != null) o.InstallDir = v;
            if ((v = Arg(args, "--data-dir")) != null) o.DataDir = v;
            if ((v = Arg(args, "--out-dir")) != null) o.OutDir = v;
            bool needAdmin = !quiet || !(Flag(args, "--no-service") && Flag(args, "--no-firewall") && Arg(args, "--sql-instance") != null)
                || o.InstallDir.StartsWith(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), StringComparison.OrdinalIgnoreCase)
                || o.DataDir.StartsWith(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), StringComparison.OrdinalIgnoreCase);
            if (needAdmin && !IsAdmin())
            {
                try
                {
                    ProcessStartInfo si = new ProcessStartInfo(Application.ExecutablePath, string.Join(" ", args.Select(a => Installer.Quote(a)).ToArray()));
                    si.Verb = "runas"; si.UseShellExecute = true;
                    Process p = Process.Start(si);
                    if (quiet) { p.WaitForExit(); return p.ExitCode; }
                    return 0;
                }
                catch (Win32Exception) { if (!quiet) MessageBox.Show("Setup needs administrator rights. Run it again and choose Yes.", "LogiVision class server setup"); return 5; }
            }

            if (!quiet)
            {
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                if (Flag(args, "--uninstall") && !Installer.ServiceExists() && Installer.ReadConfig(o.DataDir) == null) { MessageBox.Show("The class server is not set up on this server.", "LogiVision class server setup"); return 0; }
                Application.Run(new SetupForm());
                return 0;
            }

            // ----- quiet mode, for IT scripts -----
            AttachConsole(-1);
            Directory.CreateDirectory(o.DataDir);
            string logFile = Path.Combine(o.DataDir, "server-setup.log");
            Action<string> say = m => { Console.WriteLine(m); try { File.AppendAllText(logFile, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + m + Environment.NewLine); } catch { } };
            Installer inst = new Installer(o);
            inst.Log = say; inst.Step = m => say("== " + m);
            try
            {
                if (Flag(args, "--uninstall")) { inst.Uninstall(); say("REMOVED"); return 0; }
                Dictionary<string, object> cfg = Installer.ReadConfig(o.DataDir);
                if (Arg(args, "--sql-instance") != null) { o.InstallSql = false; o.SqlInstance = Arg(args, "--sql-instance"); }
                else if (Flag(args, "--install-sql")) o.InstallSql = true;
                else if (cfg != null && cfg.ContainsKey("connectionString")) { o.ExistingConnectionString = cfg["connectionString"].ToString(); o.InstallSql = false; }
                else throw new Exception("Pass --install-sql --accept-sql-license, or --sql-instance NAME.");
                o.AcceptSqlLicense = Flag(args, "--accept-sql-license");
                o.SqlInstallerPath = Arg(args, "--sql-installer") ?? "";
                if ((v = Arg(args, "--database")) != null) o.Database = v;
                if ((v = Arg(args, "--port")) != null) o.Port = int.Parse(v);
                else if (cfg != null && cfg.ContainsKey("port")) int.TryParse(cfg["port"].ToString(), out o.Port);
                if ((v = Arg(args, "--admin")) != null) o.AdminUser = v.Trim().ToLowerInvariant();
                if ((v = Arg(args, "--admin-name")) != null) o.AdminName = v;
                o.AdminPassword = Environment.GetEnvironmentVariable("LV_ADMIN_PASSWORD") ?? "";
                if (o.AdminPassword.Length == 0 && cfg == null) throw new Exception("Set the admin password in the LV_ADMIN_PASSWORD environment variable.");
                if (o.AdminPassword.Length > 0 && o.AdminPassword.Length < 8) throw new Exception("The admin password must be at least 8 characters.");
                o.Firewall = !Flag(args, "--no-firewall"); o.Service = !Flag(args, "--no-service");
                inst.Run();
                say("SETUP OK  Address: " + inst.Address);
                return 0;
            }
            catch (Exception ex) { say("SETUP FAILED: " + ex.Message); return 1; }
        }
    }
}
