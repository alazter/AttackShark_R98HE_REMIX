// sx-procs: lists running programs (names only), used by "profile per game" to see when a game starts and stops.
// Usage: sx-procs.exe list      one lower-case "name.exe" per line (every process)
//        sx-procs.exe windows   "name.exe|window title" per line, only programs that have a visible window (for the picker)
//        sx-procs.exe watch     one "list" block every 3 s, each ended by an empty line, until its input is closed
//                               (the app starts it once; starting a program over and over froze the page)
// Reads names and window titles only; it does not touch other programs. Output is UTF-8.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text;
using System.Threading;

static class Program
{
    static string Snapshot(bool windows)
    {
        var seen = new HashSet<string>();
        var sb = new StringBuilder();
        foreach (var p in Process.GetProcesses())
        {
            try
            {
                string name = p.ProcessName.ToLowerInvariant() + ".exe";
                if (windows)
                {
                    string title = p.MainWindowTitle;
                    if (p.MainWindowHandle == IntPtr.Zero || string.IsNullOrWhiteSpace(title) || !seen.Add(name)) continue;
                    sb.Append(name).Append("|").Append(title.Replace("|", " ").Replace("\r", " ").Replace("\n", " ")).Append("\n");
                }
                else if (seen.Add(name))
                {
                    sb.Append(name).Append("\n");
                }
            }
            catch { }
            finally { p.Dispose(); }
        }
        return sb.ToString();
    }

    static int Watch()
    {
        // ends when the app closes its end of the pipe (the app quit or stopped watching)
        var stop = new ManualResetEvent(false);
        var reader = new Thread(() => { try { while (Console.In.Read() >= 0) { } } catch { } stop.Set(); });
        reader.IsBackground = true; reader.Start();
        using (var o = Console.OpenStandardOutput())
        {
            while (!stop.WaitOne(0))
            {
                try { byte[] b = new UTF8Encoding(false).GetBytes(Snapshot(false) + "\n"); o.Write(b, 0, b.Length); o.Flush(); } catch { return 0; }
                if (stop.WaitOne(3000)) break;
            }
        }
        return 0;
    }

    static int Main(string[] args)
    {
        if (args.Length > 0 && args[0].ToLowerInvariant() == "watch") return Watch();
        bool windows = args.Length > 0 && args[0].ToLowerInvariant() == "windows";
        byte[] bytes = new UTF8Encoding(false).GetBytes(Snapshot(windows));
        using (var o = Console.OpenStandardOutput()) o.Write(bytes, 0, bytes.Length);
        return 0;
    }
}
