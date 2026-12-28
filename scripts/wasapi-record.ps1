param(
  [Parameter(Mandatory = $true)]
  [string]$OutFile,
  [int]$MaxSeconds = 90
)

$ErrorActionPreference = 'Stop'

$cs = @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

namespace LumnAudio {
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    class MMDeviceEnumeratorComObject {}

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator {
        int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
    }

    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice {
        int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    }

    [Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioClient {
        int Initialize(int ShareMode, uint StreamFlags, long hnsBufferDuration, long hnsPeriodicity, IntPtr pFormat, IntPtr AudioSessionGuid);
        int GetBufferSize(out uint pNumBufferFrames);
        int GetStreamLatency(out long phnsLatency);
        int GetCurrentPadding(out uint pNumPaddingFrames);
        int IsFormatSupported(int ShareMode, IntPtr pFormat, out IntPtr ppClosestMatch);
        int GetMixFormat(out IntPtr ppDeviceFormat);
        int GetDevicePeriod(out long phnsDefaultDevicePeriod, out long phnsMinimumDevicePeriod);
        int Start();
        int Stop();
        int Reset();
        int SetEventHandle(IntPtr eventHandle);
        int GetService(ref Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object ppv);
    }

    [Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioCaptureClient {
        int GetBuffer(out IntPtr ppData, out uint pNumFramesToRead, out uint pdwFlags, out ulong pu64DevicePosition, out ulong pu64QPCPosition);
        int ReleaseBuffer(uint NumFramesRead);
        int GetNextPacketSize(out uint pNumFramesInNextPacket);
    }

    [StructLayout(LayoutKind.Sequential, Pack = 2)]
    public struct WAVEFORMATEX {
        public ushort wFormatTag;
        public ushort nChannels;
        public uint nSamplesPerSec;
        public uint nAvgBytesPerSec;
        public ushort nBlockAlign;
        public ushort wBitsPerSample;
        public ushort cbSize;
    }

    public static class WasapiLoopbackRecorder {
        const int eRender = 0;
        const int eConsole = 0;
        const int CLSCTX_ALL = 23;
        const int AUDCLNT_SHAREMODE_SHARED = 0;
        const uint AUDCLNT_STREAMFLAGS_LOOPBACK = 0x00020000;
        const uint AUDCLNT_BUFFERFLAGS_SILENT = 0x2;

        static readonly Guid IID_IAudioClient = new Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2");
        static readonly Guid IID_IAudioCaptureClient = new Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317");
        static readonly Guid KSDATAFORMAT_SUBTYPE_IEEE_FLOAT = new Guid("00000003-0000-0010-8000-00aa00389b71");
        static readonly Guid KSDATAFORMAT_SUBTYPE_PCM = new Guid("00000001-0000-0010-8000-00aa00389b71");

        static volatile bool _stopRequested = false;

        public static void RequestStop() {
            _stopRequested = true;
        }

        static void WriteWavHeader(BinaryWriter bw, int channels, int sampleRate, int bitsPerSample, bool isFloat, uint dataBytes) {
            ushort audioFormat = (ushort)(isFloat ? 3 : 1);
            ushort blockAlign = (ushort)(channels * (bitsPerSample / 8));
            uint byteRate = (uint)(sampleRate * blockAlign);
            bw.Seek(0, SeekOrigin.Begin);
            bw.Write(new byte[] { (byte)'R', (byte)'I', (byte)'F', (byte)'F' });
            bw.Write((uint)(36 + dataBytes));
            bw.Write(new byte[] { (byte)'W', (byte)'A', (byte)'V', (byte)'E' });
            bw.Write(new byte[] { (byte)'f', (byte)'m', (byte)'t', (byte)' ' });
            bw.Write((uint)16);
            bw.Write(audioFormat);
            bw.Write((ushort)channels);
            bw.Write((uint)sampleRate);
            bw.Write(byteRate);
            bw.Write(blockAlign);
            bw.Write((ushort)bitsPerSample);
            bw.Write(new byte[] { (byte)'d', (byte)'a', (byte)'t', (byte)'a' });
            bw.Write(dataBytes);
        }

        public static string Record(string outPath, int maxSeconds) {
            _stopRequested = false;
            var dir = Path.GetDirectoryName(outPath);
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);

            var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
            IMMDevice device;
            int hr = enumerator.GetDefaultAudioEndpoint(eRender, eConsole, out device);
            Marshal.ThrowExceptionForHR(hr);

            object clientObj;
            var iidClient = IID_IAudioClient;
            hr = device.Activate(ref iidClient, CLSCTX_ALL, IntPtr.Zero, out clientObj);
            Marshal.ThrowExceptionForHR(hr);
            var client = (IAudioClient)clientObj;

            IntPtr pwfx;
            hr = client.GetMixFormat(out pwfx);
            Marshal.ThrowExceptionForHR(hr);

            try {
                var wfx = (WAVEFORMATEX)Marshal.PtrToStructure(pwfx, typeof(WAVEFORMATEX));
                bool isFloat = (wfx.wFormatTag == 3);
                if (wfx.wFormatTag == 0xFFFE && wfx.cbSize >= 22) {
                    byte[] guidBytes = new byte[16];
                    Marshal.Copy(IntPtr.Add(pwfx, 24), guidBytes, 0, 16);
                    var subType = new Guid(guidBytes);
                    isFloat = (subType == KSDATAFORMAT_SUBTYPE_IEEE_FLOAT);
                    if (!isFloat && subType != KSDATAFORMAT_SUBTYPE_PCM) {
                        throw new NotSupportedException("Unsupported mix format subtype: " + subType);
                    }
                }

                int channels = wfx.nChannels;
                int sampleRate = (int)wfx.nSamplesPerSec;
                int bitsPerSample = wfx.wBitsPerSample;
                int frameBytes = wfx.nBlockAlign;

                // 200ms buffer for zero underruns even under heavy 60fps WebGL capture
                hr = client.Initialize(AUDCLNT_SHAREMODE_SHARED, AUDCLNT_STREAMFLAGS_LOOPBACK, 2000000, 0, pwfx, IntPtr.Zero);
                Marshal.ThrowExceptionForHR(hr);

                object capObj;
                var iidCap = IID_IAudioCaptureClient;
                hr = client.GetService(ref iidCap, out capObj);
                Marshal.ThrowExceptionForHR(hr);
                var capture = (IAudioCaptureClient)capObj;

                // Background stdin listener for graceful STOP command
                var stdinThread = new Thread(() => {
                    try {
                        string line;
                        while ((line = Console.In.ReadLine()) != null) {
                            if (line.Trim().Equals("STOP", StringComparison.OrdinalIgnoreCase)) {
                                _stopRequested = true;
                                break;
                            }
                        }
                    } catch { }
                    _stopRequested = true;
                });
                stdinThread.IsBackground = true;
                stdinThread.Start();

                uint totalDataBytes = 0;
                using (var fs = new FileStream(outPath, FileMode.Create, FileAccess.Write, FileShare.Read))
                using (var bw = new BinaryWriter(fs)) {
                    WriteWavHeader(bw, channels, sampleRate, bitsPerSample, isFloat, 0);
                    hr = client.Start();
                    Marshal.ThrowExceptionForHR(hr);

                    Console.WriteLine(string.Format("READY sr={0} ch={1} bits={2} float={3}", sampleRate, channels, bitsPerSample, isFloat));
                    Console.Out.Flush();

                    var deadline = DateTime.UtcNow.AddSeconds(Math.Max(2, maxSeconds));
                    byte[] copyBuf = new byte[frameBytes * 4096];

                    while (!_stopRequested && DateTime.UtcNow < deadline) {
                        uint packetLen = 0;
                        hr = capture.GetNextPacketSize(out packetLen);
                        if (hr < 0) break;

                        if (packetLen == 0) {
                            Thread.Sleep(5);
                            continue;
                        }

                        while (packetLen > 0) {
                            IntPtr dataPtr;
                            uint numFrames;
                            uint flags;
                            ulong devPos;
                            ulong qpcPos;
                            hr = capture.GetBuffer(out dataPtr, out numFrames, out flags, out devPos, out qpcPos);
                            if (hr < 0) break;

                            int nBytes = (int)(numFrames * frameBytes);
                            if (nBytes > 0) {
                                if (copyBuf.Length < nBytes) copyBuf = new byte[nBytes * 2];
                                if ((flags & AUDCLNT_BUFFERFLAGS_SILENT) != 0) {
                                    Array.Clear(copyBuf, 0, nBytes);
                                } else {
                                    Marshal.Copy(dataPtr, copyBuf, 0, nBytes);
                                }
                                bw.Write(copyBuf, 0, nBytes);
                                totalDataBytes += (uint)nBytes;
                            }

                            capture.ReleaseBuffer(numFrames);
                            hr = capture.GetNextPacketSize(out packetLen);
                            if (hr < 0) break;
                        }
                    }

                    client.Stop();
                    WriteWavHeader(bw, channels, sampleRate, bitsPerSample, isFloat, totalDataBytes);
                }

                double sec = totalDataBytes / (double)(sampleRate * frameBytes);
                return string.Format("DONE bytes={0} sec={1:F3} sr={2} ch={3} bits={4} float={5}", totalDataBytes, sec, sampleRate, channels, bitsPerSample, isFloat);
            } finally {
                Marshal.FreeCoTaskMem(pwfx);
            }
        }
    }
}
'@

Add-Type -TypeDefinition $cs -Language CSharp
$result = [LumnAudio.WasapiLoopbackRecorder]::Record($OutFile, $MaxSeconds)
Write-Output $result
