using System.Runtime.InteropServices;
using Windows.ApplicationModel;
using Windows.ApplicationModel.Activation;

// The OS is the source of truth. No startup preference is persisted by the web UI.
internal sealed class Startup {
    const string Id = "LivingDeskStartup";
    const string Argument = "--startup";
    const string Shortcut = "AFRF Living Desk (Portable).lnk";
    const string Description = "AFRF Living Desk - restore wallpaper at sign-in";
    const int NoPackage = 15700; // APPMODEL_ERROR_NO_PACKAGE
    const int InsufficientBuffer = 122;
    [DllImport("kernel32.dll", ExactSpelling=true)]
    static extern int GetCurrentPackageFullName(ref uint length, nint name);

    readonly string? testFolder;
    readonly bool packaged, available;
    internal string Mode => packaged ? "store" : "portable";
    internal bool IsLogin { get; }
    internal Startup(string[] args, string? testFolder=null) {
        this.testFolder=testFolder;
        if(testFolder!=null){
            available=true;
            IsLogin=args.Contains("--verify-startup");
            return;
        }
        uint length=0;
        int result=GetCurrentPackageFullName(ref length,0);
        packaged=result==InsufficientBuffer;
        available=packaged||result==NoPackage;
        if(packaged) {
            try{
                IsLogin=AppInstance.GetActivatedEventArgs() is StartupTaskActivatedEventArgs task && task.TaskId==Id;
            }catch(Exception){ /* A missing activation context must not hide a manual launch. */ }
        }else IsLogin=available&&args.Contains(Argument);
    }

    internal static string Describe(StartupTaskState state)=>state switch {
        StartupTaskState.Enabled=>"on", StartupTaskState.Disabled=>"off",
        StartupTaskState.DisabledByUser=>"blocked",
        StartupTaskState.DisabledByPolicy=>"policy", StartupTaskState.EnabledByPolicy=>"managed",
        _=>"unavailable"
    };
    internal async Task<string> Status(bool? enable=null) {
        if(!available)return "unavailable";
        if(!packaged)return Portable(enable);
        // Never fall back to a shortcut when the user or Windows disabled the Store task.
        var task=await StartupTask.GetAsync(Id);
        if(enable==true&&task.State==StartupTaskState.Disabled)
            return Describe(await task.RequestEnableAsync());
        if(enable==false&&task.State==StartupTaskState.Enabled)task.Disable();
        return Describe(task.State);
    }

    string Portable(bool? enable) {
        var folder=testFolder??Environment.GetFolderPath(Environment.SpecialFolder.Startup,
            enable==true ? Environment.SpecialFolderOption.Create : Environment.SpecialFolderOption.DoNotVerify);
        if(!Path.IsPathFullyQualified(folder))return "unavailable";
        var file=Path.Combine(folder,Shortcut);
        if(File.Exists(file)){
            if((File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||!MatchShortcut(file))return "other";
            if(enable==false){File.Delete(file);return File.Exists(file)?"on":"off";}
            return "on";
        }
        if(enable!=true)return "off";
        Directory.CreateDirectory(folder);
        // Build and read back away from Startup, then install only if the name is free.
        var staging=Path.Combine(testFolder??Path.GetTempPath(),Guid.NewGuid().ToString("N")+".lnk");
        try{
            MatchShortcut(staging,create:true);
            if(!MatchShortcut(staging))throw new IOException("Unable to validate startup shortcut.");
            File.Move(staging,file,overwrite:false);
        }finally{if(File.Exists(staging))File.Delete(staging);}
        return MatchShortcut(file)?"on":"other";
    }
    static bool MatchShortcut(string file,bool create=false) {
        // Windows Script Host's ShellLink object only reads/writes the link. No script is run.
        var shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell",true)!)!;
        object? link=null;
        try{
            link=((dynamic)shell).CreateShortcut(file);
            dynamic item=link;
            if(create){
                item.TargetPath=Application.ExecutablePath;
                item.Arguments=Argument;
                item.WorkingDirectory=AppContext.BaseDirectory;
                item.Description=Description;
                item.Save();
                return true;
            }
            return string.Equals((string)item.TargetPath,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase)
                && (string)item.Arguments==Argument && (string)item.Description==Description;
        }finally{
            if(link!=null)Marshal.ReleaseComObject(link);
            Marshal.ReleaseComObject(shell);
        }
    }
}
