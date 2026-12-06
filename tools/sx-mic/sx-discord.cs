// sx-discord: mutes / unmutes Discord's audio sessions through the Windows Core Audio API.
// Usage: sx-discord.exe <audio|mic> [toggle|on|off|status]
//   audio = what Discord plays (output sessions), mic = what Discord hears from the microphone (capture sessions).
//   Only sessions owned by a Discord process are touched; the system volume and the other apps are not.
// Prints "muted" or "unmuted". Exit codes: 0 ok, 2 API error, 3 Discord has no audio session.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumeratorCom { }

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator
{
    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
}

[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection
{
    [PreserveSig] int GetCount(out int count);
    [PreserveSig] int Item(int index, out IMMDevice device);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice
{
    [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
}

[ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionManager2
{
    [PreserveSig] int GetAudioSessionControl(IntPtr groupId, int flags, out IntPtr control);
    [PreserveSig] int GetSimpleAudioVolume(IntPtr groupId, int flags, out IntPtr volume);
    [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator sessions);
}

[ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionEnumerator
{
    [PreserveSig] int GetCount(out int count);
    [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
}

[ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionControl2
{
    [PreserveSig] int GetState(out int state);
    [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    [PreserveSig] int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string name, ref Guid context);
    [PreserveSig] int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string path);
    [PreserveSig] int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string path, ref Guid context);
    [PreserveSig] int GetGroupingParam(out Guid group);
    [PreserveSig] int SetGroupingParam(ref Guid group, ref Guid context);
    [PreserveSig] int RegisterAudioSessionNotification(IntPtr notify);
    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr notify);
    [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
    [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
    [PreserveSig] int GetProcessId(out uint pid);
    [PreserveSig] int IsSystemSoundsSession();
    [PreserveSig] int SetDuckingPreference([MarshalAs(UnmanagedType.Bool)] bool optOut);
}

[ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISimpleAudioVolume
{
    [PreserveSig] int SetMasterVolume(float level, ref Guid context);
    [PreserveSig] int GetMasterVolume(out float level);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid context);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}

[StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort vk, scan; public uint flags, time; public IntPtr extra; }
[StructLayout(LayoutKind.Explicit, Size = 40)] struct INPUT { [FieldOffset(0)] public uint type; [FieldOffset(8)] public KEYBDINPUT ki; }

static class Program
{
    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] inputs, int size);

    // Discord's own mute is not reachable through audio sessions (it keeps its state internally), so the key mode presses the
    // global shortcut the user binds once in Discord (Settings > Keybinds): Ctrl+Shift+Alt+F13 = toggle mute, +F14 = toggle deafen.
    static int PressKeys(ushort fkey)
    {
        ushort[] seq = { 0x11, 0x10, 0x12, fkey };
        var list = new List<INPUT>();
        foreach (var k in seq) { var i = new INPUT(); i.type = 1; i.ki.vk = k; list.Add(i); }
        for (int n = seq.Length - 1; n >= 0; n--) { var i = new INPUT(); i.type = 1; i.ki.vk = seq[n]; i.ki.flags = 2; list.Add(i); }
        return SendInput((uint)list.Count, list.ToArray(), Marshal.SizeOf(typeof(INPUT))) == list.Count ? 0 : 2;
    }

    static bool IsDiscord(uint pid)
    {
        try
        {
            string n = Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();
            return n == "discord" || n == "discordptb" || n == "discordcanary" || n == "discorddevelopment" || n == "vesktop" || n == "legcord";
        }
        catch { return false; }
    }

    static List<ISimpleAudioVolume> Sessions(int flow)
    {
        var found = new List<ISimpleAudioVolume>();
        var list = (IMMDeviceEnumerator)new MMDeviceEnumeratorCom();
        IMMDeviceCollection devices;
        if (list.EnumAudioEndpoints(flow, 1, out devices) != 0 || devices == null) return found;
        int count; devices.GetCount(out count);
        Guid iid = typeof(IAudioSessionManager2).GUID;
        for (int d = 0; d < count; d++)
        {
            IMMDevice device; object o;
            if (devices.Item(d, out device) != 0 || device == null) continue;
            if (device.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) continue;
            IAudioSessionEnumerator sessions;
            if (((IAudioSessionManager2)o).GetSessionEnumerator(out sessions) != 0 || sessions == null) continue;
            int n; sessions.GetCount(out n);
            for (int i = 0; i < n; i++)
            {
                IAudioSessionControl2 control; uint pid;
                if (sessions.GetSession(i, out control) != 0 || control == null) continue;
                if (control.GetProcessId(out pid) != 0 || !IsDiscord(pid)) continue;
                var volume = control as ISimpleAudioVolume;
                if (volume != null) found.Add(volume);
            }
        }
        return found;
    }

    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            string what = args.Length > 0 ? args[0].ToLowerInvariant() : "audio";
            string cmd = args.Length > 1 ? args[1].ToLowerInvariant() : "toggle";
            if (cmd == "key")
            {
                if (Process.GetProcessesByName("Discord").Length + Process.GetProcessesByName("DiscordPTB").Length + Process.GetProcessesByName("DiscordCanary").Length == 0) return 3;
                if (PressKeys(what == "mic" ? (ushort)0x7C : (ushort)0x7D) != 0) return 2;
                Console.WriteLine("sent");
                return 0;
            }
            var all = Sessions(what == "mic" ? 1 : 0);
            if (all.Count == 0) return 3;
            bool anyOpen = false;
            foreach (var s in all) { bool m; if (s.GetMute(out m) == 0 && !m) anyOpen = true; }
            bool muted = !anyOpen;
            if (cmd != "status")
            {
                muted = cmd == "on" || (cmd == "toggle" && anyOpen);
                Guid context = Guid.Empty;
                foreach (var s in all) s.SetMute(muted, ref context);
            }
            Console.WriteLine(muted ? "muted" : "unmuted");
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.Message);
            return 2;
        }
    }
}
