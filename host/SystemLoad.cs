using System.Runtime.InteropServices;

// Only aggregate percentages cross the local WebView bridge. No process enumeration,
// performance counter installation, persisted history, or independent polling thread.
internal sealed class SystemLoad {
    const long IntervalMs=2000;
    long nextReadMs;
    (ulong Idle,ulong Kernel,ulong User)? previous;

    [DllImport("kernel32.dll",ExactSpelling=true)]
    static extern bool GetSystemTimes(out ulong idle,out ulong kernel,out ulong user);

    [StructLayout(LayoutKind.Sequential)]
    struct MemoryStatus {
        public uint Size,Load;
        public ulong TotalPhysical,AvailablePhysical,TotalPageFile,AvailablePageFile,
            TotalVirtual,AvailableVirtual,AvailableExtendedVirtual;
    }

    [DllImport("kernel32.dll",ExactSpelling=true)]
    static extern bool GlobalMemoryStatusEx(ref MemoryStatus status);

    internal void Reset(){
        previous=null;
        nextReadMs=0;
    }

    int? ReadCpu(){
        var before=previous;
        if(!GetSystemTimes(out ulong idle,out ulong kernel,out ulong user)){
            previous=null;
            return null;
        }
        previous=(idle,kernel,user);
        if(before is not { } prev||idle<prev.Idle||kernel<prev.Kernel||user<prev.User)return null;
        // Windows kernel time includes the idle threads.
        ulong total=(kernel-prev.Kernel)+(user-prev.User),inactive=idle-prev.Idle;
        if(total==0||inactive>total)return null;
        return (int)Math.Round(100.0*(total-inactive)/total);
    }

    internal object? ReadIfDue(PowerStatus power){
        long now=Environment.TickCount64;
        if(now<nextReadMs)return null;
        if(now-nextReadMs>10000)previous=null; // First sample after a long sleep.
        nextReadMs=now+IntervalMs;
        var memory=new MemoryStatus{Size=(uint)Marshal.SizeOf<MemoryStatus>()};
        int? ram=GlobalMemoryStatusEx(ref memory)&&memory.Load<=100?(int)memory.Load:null;
        var battery=power.BatteryChargeStatus;
        var fraction=power.BatteryLifePercent;
        int? batteryLevel=battery!=BatteryChargeStatus.Unknown&&(battery&BatteryChargeStatus.NoSystemBattery)==0
            &&fraction is >=0 and <=1?(int)Math.Round(100*fraction):null;
        bool? plugged=power.PowerLineStatus switch{
            PowerLineStatus.Online=>true,
            PowerLineStatus.Offline=>false,
            _=>null
        };
        return new{type="glassStats",cpu=ReadCpu(),ram,batteryLevel,plugged};
    }
}
