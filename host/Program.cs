using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
using System.Text.Json;
using System.Runtime.InteropServices;
using Timer=System.Windows.Forms.Timer;

static class Program {
    [STAThread] static void Main(string[] args) {
        ApplicationConfiguration.Initialize();
        var test=args.Contains("--verify");
        using var toggle=new EventWaitHandle(false,EventResetMode.AutoReset,@"Local\AFRF.LivingDesk.Studio"+(test?".Check":""),out bool first);
        if(!first){toggle.Set();return;}
        using var form=new Studio(toggle,test);
        Application.Run(form);
    }
}
sealed class Surface:Form {
    public Surface() {
        FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;
        StartPosition=FormStartPosition.Manual;Bounds=new Rectangle(-30500,-30500,960,540);
        BackColor=Color.FromArgb(13,16,22);
    }
    protected override bool ShowWithoutActivation=>true;
    protected override CreateParams CreateParams {
        get{var p=base.CreateParams;p.ExStyle|=0x08000080;return p;}
    }
}

sealed class Studio:Form {
    const string LocalSite="https://livingdesk.example/";
    readonly WebView2 editor=new();
    readonly NotifyIcon tray=new();
    readonly Timer health=new(){Interval=500}, cursor=new(){Interval=33};
    readonly ToolStripMenuItem openItem=new(),pauseItem=new(),stopItem=new(),exitItem=new();
    readonly EventWaitHandle toggle;
    readonly bool test;
    readonly string profile;
    readonly Icon appIcon;
    bool paused,automatic=true,interactive=true,fa=true,locked,covered,fullscreen,exit,initialized,pending;
    CoreWebView2Environment? environment;
    Surface? surface;
    Desktop? desktop;
    WebView2? player;
    (bool,bool,bool)? lastStudio,lastPlayer;
    bool FullscreenPreview=>fullscreen&&Visible&&WindowState!=FormWindowState.Minimized;
    FormWindowState previousState;
    Rectangle before;
    TaskCompletionSource? loading;
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(nint h,int attr,ref int value,int size);

    public Studio(EventWaitHandle toggle,bool test){
        this.toggle=toggle;this.test=test;
        profile=test?Path.Combine(Path.GetTempPath(),"AFRF-LD-QA-"+Guid.NewGuid().ToString("N")):
          Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"AFRF","LivingDesk","WebView");
        Text="AFRF Living Desk";BackColor=Color.FromArgb(13,16,22);
        appIcon=Icon.ExtractAssociatedIcon(Application.ExecutablePath)??SystemIcons.Application;
        Icon=appIcon;StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.None;
        var area=Screen.PrimaryScreen!.WorkingArea;
        var scale=DeviceDpi/96d;
        MinimumSize=new Size(Math.Min(area.Width,(int)(940*scale)),Math.Min(area.Height,(int)(650*scale)));
        ClientSize=new Size(Math.Min(area.Width-45,(int)(1300*scale)),Math.Min(area.Height-90,(int)(780*scale)));
        if(test){StartPosition=FormStartPosition.Manual;Location=new Point(-23000,-23000);ShowInTaskbar=false;}
        Controls.Add(editor);editor.Dock=DockStyle.Fill;editor.DefaultBackgroundColor=BackColor;
        editor.AllowExternalDrop=false;
        var menu=new ContextMenuStrip();
        menu.Items.AddRange(new ToolStripItem[]{openItem,pauseItem,stopItem,new ToolStripSeparator(),exitItem});
        openItem.Click+=(_,_)=>Restore();
        pauseItem.Click+=(_,_)=>Pause(!paused);
        stopItem.Click+=(_,_)=>{Stop(true);Restore();};
        exitItem.Click+=(_,_)=>{exit=true;Close();};
        tray.Icon=appIcon;tray.ContextMenuStrip=menu;tray.Text=Text;
        tray.DoubleClick+=(_,_)=>Restore();Localize();
        cursor.Tick+=(_,_)=>{if(interactive && !paused && !locked && !covered && !FullscreenPreview && !pending && player!=null && !test)
            desktop?.Pointer(true,m=>Send(player,m));};
        health.Tick+=(_,_)=>{
            if(toggle.WaitOne(0))Restore();
            if(!pending && surface!=null && (surface.IsDisposed || !surface.IsHandleCreated || desktop?.Alive(surface.Handle)!=true)){
                Stop(false,true);Restore();
            }
            Sync();
            if(!Visible || WindowState==FormWindowState.Minimized)Send(editor,new{type="pulse"});
        };
        VisibleChanged+=(_,_)=>Sync();
        Resize+=(_,_)=>Sync();
        SystemEvents.SessionSwitch+=Session;
        Shown+=async(_,_)=>await Launch();
    }
    protected override void OnHandleCreated(EventArgs e){
        base.OnHandleCreated(e);int dark=1;DwmSetWindowAttribute(Handle,20,ref dark,4);
    }
    void Session(object s,SessionSwitchEventArgs e) {
        if(e.Reason==SessionSwitchReason.SessionLock)locked=true;
        if(e.Reason==SessionSwitchReason.SessionUnlock)locked=false;
        if(IsHandleCreated&&!IsDisposed)BeginInvoke(Sync);
    }
    string T(string persian,string english)=>fa?persian:english;
    void Localize(){
        var menu=tray.ContextMenuStrip!;
        menu.RightToLeft=fa?RightToLeft.Yes:RightToLeft.No;
        openItem.Text=T("باز کردن Living Desk","Open Living Desk");
        pauseItem.Text=paused?T("ادامهٔ حرکت","Resume"):T("توقف حرکت و صدا","Pause motion and sound");
        stopItem.Text=T("بازگرداندن پس‌زمینه","Restore wallpaper");
        exitItem.Text=T("خروج کامل","Quit Living Desk");
        stopItem.Enabled=surface!=null&&!pending;
    }
    void Restore(){
        if(IsDisposed)return;
        Show();if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        Activate();Sync();
    }
    void Pause(bool value){
        paused=value;
        Send(editor,new{type="pause",value});Send(player,new{type="pause",value});
        Localize();Sync();
    }
    void Sync(){
        if(!initialized||exit)return;
        bool hidden=!Visible||WindowState==FormWindowState.Minimized;
        bool power=SystemInformation.PowerStatus.PowerLineStatus==PowerLineStatus.Offline;
        covered=automatic&&Desktop.IsCovered(Handle);
        bool stop=locked||covered;
        var a=(stop||hidden,false,power);
        var b=(stop||FullscreenPreview,!hidden,power);
        if(lastStudio!=a){Send(editor,new{type="screen",paused=a.Item1,quiet=false,battery=power});lastStudio=a;}
        if(player!=null&&lastPlayer!=b){Send(player,new{type="screen",paused=b.Item1,quiet=b.Item2,battery=power});lastPlayer=b;}
        cursor.Enabled=interactive&&!paused&&!stop&&!FullscreenPreview&&surface!=null&&!pending&&!test;
    }
    static void Send(WebView2? view,object msg){
        if(view==null||view.IsDisposed)return;
        try{view.CoreWebView2?.PostWebMessageAsJson(JsonSerializer.Serialize(msg));}
        catch(InvalidOperationException){}catch(COMException){}
    }
    async Task Launch(){
        try{
            var options=new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
            environment=await CoreWebView2Environment.CreateAsync(null,profile,options);
            await Init(editor,false);
            if(test){await Verify();return;}
            health.Start();
        }catch(Exception ex){
            if(test)File.WriteAllText("verify-failure.txt",ex.ToString());
            else MessageBox.Show(this,T("اجرای برنامه ممکن نشد. نصب WebView2 و فایل‌های همراه برنامه را بررسی کن.","Check the WebView2 runtime and the application files.")+"\n"+ex.Message,Text);
            exit=true;Close();
        }
    }
    async Task Init(WebView2 view,bool wallpaper){
        await view.EnsureCoreWebView2Async(environment);
        var core=view.CoreWebView2;
        core.SetVirtualHostNameToFolderMapping("livingdesk.example",Path.Combine(AppContext.BaseDirectory,"web"),CoreWebView2HostResourceAccessKind.Deny);
        var opt=core.Settings;
        opt.AreDefaultContextMenusEnabled=false;opt.AreDevToolsEnabled=false;
        opt.AreBrowserAcceleratorKeysEnabled=false;opt.IsZoomControlEnabled=false;
        opt.IsStatusBarEnabled=false;opt.IsPinchZoomEnabled=false;
        opt.AreHostObjectsAllowed=false;opt.IsPasswordAutosaveEnabled=false;opt.IsGeneralAutofillEnabled=false;
        core.NewWindowRequested+=(_,e)=>e.Handled=true;
        core.PermissionRequested+=(_,e)=>e.State=CoreWebView2PermissionState.Deny;
        core.NavigationStarting+=(_,e)=>e.Cancel=!e.Uri.StartsWith(LocalSite,StringComparison.Ordinal);
        core.DownloadStarting+=(_,e)=>e.Cancel=true;
        var ready=new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        if(wallpaper)loading=ready;
        core.WebMessageReceived+=(_,e)=>{
            if(!e.Source.StartsWith(LocalSite,StringComparison.Ordinal)||view.IsDisposed||exit)return;
            using var doc=JsonDocument.Parse(e.WebMessageAsJson);
            var msg=doc.RootElement;
            if(msg.GetProperty("type").GetString()=="ready"){ready.TrySetResult();return;}
            if(!wallpaper)Receive(msg);
        };
        core.NavigationCompleted+=(_,e)=>{if(!e.IsSuccess)ready.TrySetException(new IOException(e.WebErrorStatus.ToString()));};
        core.ProcessFailed+=(_,e)=>{
            if(e.ProcessFailedKind is not (CoreWebView2ProcessFailedKind.BrowserProcessExited or CoreWebView2ProcessFailedKind.RenderProcessExited))return;
            if(!IsDisposed&&IsHandleCreated)BeginInvoke(()=>{if(wallpaper&&player==view){Stop(false,true);Restore();}else if(!wallpaper){exit=true;Close();}});
        };
        core.Navigate(LocalSite+"index.html"+(wallpaper?"?desktop":""));
        await ready.Task.WaitAsync(TimeSpan.FromSeconds(16));
        if(!wallpaper)initialized=true;
        else lastPlayer=null; // A health tick before navigation could not deliver the initial state.
        Sync();
    }
    void Receive(JsonElement m){
        bool Flag(string key)=>m.GetProperty(key).GetBoolean();
        switch(m.GetProperty("type").GetString()){
            case "apply": if(!test)BeginInvoke(async()=>await Apply()); break;
            case "stop": BeginInvoke(()=>Stop(true));break;
            case "hide": if(surface!=null)Hide();break;
            case "prefs":
                fa=Flag("fa");automatic=Flag("auto");interactive=Flag("pointer");
                Localize();Sync();break;
            case "fullscreen": SetFull(Flag("value"));break;
            case "pause":Pause(Flag("value"));break;
            case "finished":if(!Visible&&tray.Visible)tray.ShowBalloonTip(4000,Text,T("زمان تمرکز به پایان رسید.","Focus session complete."),ToolTipIcon.Info);break;
        }
    }
    void SetFull(bool value){
        if(value==fullscreen)return;
        fullscreen=value;
        if(value){
            previousState=WindowState;before=previousState==FormWindowState.Normal?Bounds:RestoreBounds;
            var bounds=Screen.FromControl(this).Bounds;
            WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=bounds;
        }else{
            FormBorderStyle=FormBorderStyle.Sizable;Bounds=before;WindowState=previousState;
        }
        Sync();
    }
    async Task Apply(){
        if(pending||surface!=null)return;
        pending=true;
        try{
            desktop=Desktop.Discover();
            surface=new Surface();
            player=new WebView2{Dock=DockStyle.Fill,AllowExternalDrop=false,DefaultBackgroundColor=BackColor};
            surface.Controls.Add(player);surface.Show();
            await Init(player,true);
            if(exit||surface==null)return;
            desktop.Attach(surface.Handle);
            tray.Visible=true;
            Send(player,new{type="pause",value=paused});
            Send(editor,new{type="wall",active=true,feedback=true});
        }catch(Exception ex){
            if(!exit){
                try{File.WriteAllText(Path.Combine(profile,"desktop-error.log"),ex.Message);}catch{}
                Stop(false,true);
            }
        }finally{pending=false;loading=null;if(!exit){Localize();Sync();}}
    }
    void Stop(bool feedback,bool fail=false){
        cursor.Stop();
        var win=surface;player=null;surface=null;desktop=null;lastPlayer=null;
        if(win!=null&&!win.IsDisposed)win.Dispose();
        tray.Visible=false;
        if(!exit){Localize();Send(editor,new{type="wall",active=false,feedback,fail});}
    }
    protected override void OnFormClosing(FormClosingEventArgs e){
        if(!exit && !pending && surface!=null && e.CloseReason==CloseReason.UserClosing){
            e.Cancel=true;Hide();return;
        }
        exit=true;health.Stop();loading?.TrySetCanceled();Stop(false);
        SystemEvents.SessionSwitch-=Session;tray.ContextMenuStrip?.Dispose();tray.Dispose();
        cursor.Dispose();health.Dispose();
        base.OnFormClosing(e);
    }

    // Isolated smoke test, a hidden local form plays the role of the shell.
    async Task Verify(){
        var report=new List<string>();
        async Task Assert(WebView2 v,string expr){
            var result=await v.ExecuteScriptAsync(expr);
            if(result!="true")throw new InvalidOperationException(expr+" gave "+result);
            report.Add("OK "+expr);
        }
        var c=editor.CoreWebView2;
        await Task.Delay(750);
        await Assert(editor,"lastScene==='garage' && root.querySelector('img').naturalWidth===1672 && document.fonts.check('16px Vazir')");
        try{
            var d=Desktop.Discover(false);
            report.Add($"Shell present. Raised={d.Raised} List={d.IconList!=0} Primary={d.Area.Size}");
            // Validate Windows parenting against the actual shell with a hidden,
            // empty, off-screen window. No desktop composition switch is sent.
            using var probe=new Surface();
            d.Area=new Rectangle(-30500,-30500,16,16);
            d.Attach(probe.Handle,false);
            report.Add("OK hidden Windows shell child probe");
        }
        catch(Exception ex){report.Add("Shell probe: "+ex.Message);}
        using var shell=new Surface();
        using var icons=new Panel{Bounds=new Rectangle(0,0,960,540)};
        shell.Controls.Add(icons);shell.Show();
        using var layer=new Surface();
        var testView=new WebView2{Dock=DockStyle.Fill};
        layer.Controls.Add(testView);layer.Show();
        // A pending startup can overlap a health tick before navigation.
        player=testView;surface=layer;pending=true;automatic=false;
        Sync();
        await Init(testView,true);
        pending=false;Sync();
        await Task.Delay(250);
        await Assert(testView,"backgroundAudio===true");
        fullscreen=true;Sync();await Task.Delay(250);
        await Assert(testView,"hostPause===true");
        var close=new FormClosingEventArgs(CloseReason.UserClosing,false);
        OnFormClosing(close);Sync();await Task.Delay(250);
        await Assert(testView,"!hostPause && !backgroundAudio");
        if(!close.Cancel||Visible)throw new IOException("Unexpected fullscreen close state");
        fullscreen=false;Show();Sync();await Task.Delay(250);
        await Assert(testView,"!hostPause && backgroundAudio");
        player=null;surface=null;lastPlayer=null;
        var target=new Desktop{Raised=true,Parent=shell.Handle,IconView=icons.Handle,Area=shell.Bounds};
        target.Attach(layer.Handle);
        if(Desktop.GetParent(layer.Handle)!=shell.Handle)throw new IOException("Test layering failed");
        report.Add("OK simulated layered child");
        await Assert(editor,"S.time==='auto' && document.querySelector('#syncLight').getAttribute('aria-checked')==='true'");
        await c.ExecuteScriptAsync("document.querySelector('[data-time=night]').click()");
        await Task.Delay(350);
        await Assert(testView,"S.time==='night' && lastPeriod==='night'");
        await c.ExecuteScriptAsync("document.querySelector('#scheduleButton').click()");
        await Task.Delay(200);
        using(var screenshot=File.Create("verified-schedule.png"))
            await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,screenshot);
        await c.ExecuteScriptAsync("document.querySelector('#start-dusk').value='16:35';document.querySelector('#saveHours').click()");
        await Task.Delay(400);
        await Assert(testView,"S.time==='auto' && S.starts[2]===995 && lastPeriod===currentLight().period");
        await c.ExecuteScriptAsync("document.querySelector('#syncLight').click()");
        await Assert(editor,"S.time==='night' && lastPeriod==='night'");
        await c.ExecuteScriptAsync("document.querySelector('#scheduleButton').click();document.querySelector('#defaultHours').click();document.querySelector('#saveHours').click()");
        await Task.Delay(400);
        await Assert(testView,"S.time==='auto' && S.starts[2]===1020");
        await c.ExecuteScriptAsync("patch({engine:true,paint:'blue',rims:'gold'})");
        await Task.Delay(450);
        await Assert(testView,"wall && S.engine && S.paint==='blue' && S.rims==='gold'");
        foreach(var name in new[]{"garage","rain","sky"}){
            await c.ExecuteScriptAsync($"patch({{scene:'{name}'}})");
            await Task.Delay(800);
            await Assert(testView,$"S.scene==='{name}' && root.querySelector('img').naturalWidth>0");
            using var f=File.Create("verified-"+name+".png");
            await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
        }
        await c.ExecuteScriptAsync("patch({end:Date.now()+250,level:0})");
        await Task.Delay(1550);
        await Assert(editor,"S.level===1 && S.end===0");
        await Assert(testView,"S.level===1");
        await c.ExecuteScriptAsync("doPause()");
        await Assert(editor,"halted() && raf===0");
        File.WriteAllLines("verified.txt",report);
        exit=true;Close();
    }
}
