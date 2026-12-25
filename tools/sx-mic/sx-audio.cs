// sx-audio: tells which sound output the keyboard's music effect should follow ("Sound source" on the lighting page).
// Usage: sx-audio.exe list                       "D<TAB>name" = Windows' default output, then "L<TAB>name" for every active output
//        sx-audio.exe watch <first> [<second>]   prints "USE<TAB>name" whenever the output to follow changes, until its input is closed.
//                                                "*" stands for Windows' default output. The first output is followed while it plays;
//                                                after 3 s of silence the second one takes over if it is playing, and the first one
//                                                gets the effect back as soon as it plays again. "**" as the second one means
//                                                "any output that is playing", Windows' default one first.
// It only reads the level meter Windows keeps for each output: no sound is recorded and nothing is changed. Output is UTF-8.
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DeviceEnumerator { }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out IDeviceCollection list); [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IDevice device); }
[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDeviceCollection { [PreserveSig] int GetCount(out int n); [PreserveSig] int Item(int i, out IDevice device); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDevice { [PreserveSig] int Activate(ref Guid iid, int context, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); [PreserveSig] int OpenPropertyStore(int access, out IPropertyStore store); }
[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetAt(int i, out PropertyKey key); [PreserveSig] int GetValue(ref PropertyKey key, out PropVariant value); }
[ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMeter { [PreserveSig] int GetPeakValue(out float peak); }
[StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid Id; public int Pid; }
[StructLayout(LayoutKind.Sequential)] struct PropVariant { public ushort Type; ushort a, b, c; public IntPtr P; IntPtr q; }

static class Program
{
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVariant v);
    const float Audible = 0.0005f;
    static readonly IDeviceEnumerator Devices = (IDeviceEnumerator)new DeviceEnumerator();

    static string Name(IDevice d)
    {
        IPropertyStore s; if (d == null || d.OpenPropertyStore(0, out s) != 0) return "";
        var key = new PropertyKey { Id = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), Pid = 14 };
        PropVariant v; string name = "";
        if (s.GetValue(ref key, out v) == 0) { if (v.Type == 31) name = Marshal.PtrToStringUni(v.P); PropVariantClear(ref v); }
        Marshal.ReleaseComObject(s);
        return name ?? "";
    }
    static List<KeyValuePair<string, IDevice>> All()
    {
        var r = new List<KeyValuePair<string, IDevice>>(); IDeviceCollection c; int n;
        if (Devices.EnumAudioEndpoints(0, 1, out c) != 0) return r;
        c.GetCount(out n);
        for (int i = 0; i < n; i++) { IDevice d; if (c.Item(i, out d) == 0) r.Add(new KeyValuePair<string, IDevice>(Name(d), d)); }
        Marshal.ReleaseComObject(c);
        return r;
    }
    static string Default() { IDevice d; if (Devices.GetDefaultAudioEndpoint(0, 0, out d) != 0) return ""; string n = Name(d); Marshal.ReleaseComObject(d); return n; }
    static void Say(System.IO.Stream o, string s) { byte[] b = new UTF8Encoding(false).GetBytes(s + "\n"); o.Write(b, 0, b.Length); o.Flush(); }

    sealed class Source
    {
        readonly string wanted; public string Name = ""; IMeter meter;
        public Source(string w) { wanted = w; Name = w; }
        public void Refresh(string def, List<KeyValuePair<string, IDevice>> all)
        {
            Name = wanted == "*" ? def : wanted;
            if (meter != null) { Marshal.ReleaseComObject(meter); meter = null; }
            foreach (var d in all)
            {
                if (d.Key != Name) continue;
                object o; Guid iid = typeof(IMeter).GUID; if (d.Value.Activate(ref iid, 23, IntPtr.Zero, out o) == 0) meter = (IMeter)o;
                break;
            }
        }
        public bool Playing() { float p; return meter != null && meter.GetPeakValue(out p) == 0 && p > Audible; }
    }

    static int Watch(string first, string second)
    {
        var stop = new ManualResetEvent(false);
        var reader = new Thread(() => { try { while (Console.In.Read() >= 0) { } } catch { } stop.Set(); });
        reader.IsBackground = true; reader.Start();
        var a = new Source(first); bool any = second == "**";
        var others = new List<Source>(); if (!any && !string.IsNullOrEmpty(second)) others.Add(new Source(second));
        Source use = a; string said = null; int quiet = 0, tick = 0;
        using (var o = Console.OpenStandardOutput())
        {
            do
            {
                if (tick++ % 20 == 0) // every 5 s: outputs come and go, and the default one can change
                {
                    var all = All(); string def = Default(); a.Refresh(def, all);
                    if (any)
                    {
                        var names = new List<string>(); if (def != "" && def != a.Name) names.Add(def);
                        foreach (var d in all) if (d.Key != "" && d.Key != a.Name && !names.Contains(d.Key)) names.Add(d.Key);
                        foreach (string n in names) if (!others.Exists(s => s.Name == n)) others.Add(new Source(n));
                        others.Sort((x, y) => names.IndexOf(x.Name).CompareTo(names.IndexOf(y.Name)));
                    }
                    foreach (var s in others) s.Refresh(def, all);
                    foreach (var d in all) Marshal.ReleaseComObject(d.Value);
                }
                if (a.Playing()) { quiet = 0; use = a; }
                else if (use != a && use.Playing()) quiet = 0; // stays with the one it found while that one plays
                else if (++quiet >= 12) foreach (var s in others) if (s != use && s.Name != a.Name && s.Playing()) { use = s; quiet = 0; break; }
                string now = use.Name;
                if (now != "" && now != said) { said = now; try { Say(o, "USE\t" + now); } catch { return 0; } }
            } while (!stop.WaitOne(250));
        }
        return 0;
    }

    [MTAThread]
    static int Main(string[] args)
    {
        if (args.Length > 1 && args[0] == "watch") return Watch(args[1], args.Length > 2 ? args[2] : "");
        using (var o = Console.OpenStandardOutput())
        {
            Say(o, "D\t" + Default());
            foreach (var d in All()) if (d.Key != "") Say(o, "L\t" + d.Key);
        }
        return 0;
    }
}
