// sx-mic: mutes / unmutes the default Windows microphone through the Core Audio API.
// Usage: sx-mic.exe [toggle|on|off|status]   ("on" = muted). Prints "muted" or "unmuted".
//        sx-mic.exe key <mute|playpause|next|prev|stop|volup|voldown>   presses that media key once (knob click functions).
// Exit codes: 0 ok, 2 no microphone / API error.
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumeratorCom { }

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator
{
    int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice
{
    [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
}

[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume
{
    int RegisterControlChangeNotify(IntPtr notify);
    int UnregisterControlChangeNotify(IntPtr notify);
    int GetChannelCount(out int count);
    int SetMasterVolumeLevel(float level, ref Guid context);
    int SetMasterVolumeLevelScalar(float level, ref Guid context);
    int GetMasterVolumeLevel(out float level);
    int GetMasterVolumeLevelScalar(out float level);
    int SetChannelVolumeLevel(uint channel, float level, ref Guid context);
    int SetChannelVolumeLevelScalar(uint channel, float level, ref Guid context);
    int GetChannelVolumeLevel(uint channel, out float level);
    int GetChannelVolumeLevelScalar(uint channel, out float level);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid context);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}

static class Program
{
    const int Capture = 1;

    static IAudioEndpointVolume Endpoint(IMMDeviceEnumerator list, int role)
    {
        IMMDevice device;
        if (list.GetDefaultAudioEndpoint(Capture, role, out device) != 0 || device == null) return null;
        Guid iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        return device.Activate(ref iid, 23, IntPtr.Zero, out o) == 0 ? (IAudioEndpointVolume)o : null;
    }

    [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, int flags, UIntPtr extra);

    // media keys only: the name decides the key, nothing else is accepted
    static int PressKey(string name)
    {
        byte vk;
        switch (name)
        {
            case "mute": vk = 0xAD; break;
            case "voldown": vk = 0xAE; break;
            case "volup": vk = 0xAF; break;
            case "next": vk = 0xB0; break;
            case "prev": vk = 0xB1; break;
            case "stop": vk = 0xB2; break;
            case "playpause": vk = 0xB3; break;
            default: return 2;
        }
        keybd_event(vk, 0, 1, UIntPtr.Zero);      // KEYEVENTF_EXTENDEDKEY
        keybd_event(vk, 0, 1 | 2, UIntPtr.Zero);  // + KEYEVENTF_KEYUP
        return 0;
    }

    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            string cmd = args.Length > 0 ? args[0].ToLowerInvariant() : "toggle";
            if (cmd == "key") return args.Length > 1 ? PressKey(args[1].ToLowerInvariant()) : 2;
            var list = (IMMDeviceEnumerator)new MMDeviceEnumeratorCom();
            var main = Endpoint(list, 0);           // default device
            var comms = Endpoint(list, 2);          // default communications device
            var first = main ?? comms;
            if (first == null) return 2;
            bool muted;
            if (first.GetMute(out muted) != 0) return 2;
            if (cmd != "status")
            {
                muted = cmd == "on" || (cmd == "toggle" && !muted);
                Guid context = Guid.Empty;
                if (main != null) main.SetMute(muted, ref context);
                if (comms != null) comms.SetMute(muted, ref context);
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
