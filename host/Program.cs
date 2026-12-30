using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
using System.Text.Json;
using System.Runtime.InteropServices;
using Timer=System.Windows.Forms.Timer;

static class Program {
    // Keep the installed 0.2.x profile, local storage origin and single-instance name.
    internal const string ProfileName="LivingDesk";
    [STAThread] static void Main(string[] args) {
        ApplicationConfiguration.Initialize();
        var test=args.Contains("--verify")||args.Contains("--verify-startup");
        string? temporary=test?Path.Combine(Path.GetTempPath(),"AFRF-LD-QA-"+Guid.NewGuid().ToString("N")):null;
        var startup=new Startup(args,temporary==null?null:Path.Combine(temporary,"Check startup"));
        if(test)Environment.ExitCode=1; // Only a completed verification is a pass.
        using var toggle=new EventWaitHandle(false,EventResetMode.AutoReset,test?null:@"Local\AFRF."+ProfileName+".Studio",out bool first);
        if(!first){if(!startup.IsLogin)toggle.Set();return;}
        using var form=new Studio(toggle,startup,temporary);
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
    const string StudioPage=LocalSite+"index.html";
    const string AboutLink=LocalSite+"about-link/";
    readonly WebView2 editor=new();
    readonly LaunchGroups groups;
    DesktopCards? cards;
    bool cardsVisible,picking;
    readonly GlassShelf shelf=new();
    readonly NotifyIcon tray=new();
    readonly SystemLoad systemLoad=new();
    bool statsEnabled;
    readonly Timer health=new(){Interval=500}, cursor=new(){Interval=33};
    readonly ToolStripMenuItem openItem=new(),pauseItem=new(),stopItem=new(),exitItem=new();
    readonly EventWaitHandle toggle;
    readonly bool test;
    readonly Startup startup;
    bool firstDisplay=true, startupBusy;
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

    public Studio(EventWaitHandle toggle,Startup startup,string? temporary){
        this.toggle=toggle;this.startup=startup;test=temporary!=null;
        profile=temporary??
          Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"AFRF",Program.ProfileName,"WebView");
        groups=new LaunchGroups(profile);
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
        editor.AllowExternalDrop=true;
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
        if(!startup.IsLogin)Shown+=async(_,_)=>await Launch();
    }
    protected override bool ShowWithoutActivation=>test;
    // Keep the editor alive for preferences and timers without ever flashing it on sign-in.
    protected override void SetVisibleCore(bool value){
        if(value && firstDisplay && startup.IsLogin){
            firstDisplay=false;
            _=Handle;
            _=editor.Handle;
            BeginInvoke(async()=>await Launch());
            return;
        }
        base.SetVisibleCore(value);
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
        var powerStatus=SystemInformation.PowerStatus;
        bool power=powerStatus.PowerLineStatus==PowerLineStatus.Offline;
        covered=!test&&automatic&&Desktop.IsCovered(Handle,cards?.Handle??0);
        SyncCards();
        bool stop=locked||covered;
        var a=(stop||hidden,false,power);
        var b=(stop||FullscreenPreview,!hidden,power);
        if(lastStudio!=a){Send(editor,new{type="screen",paused=a.Item1,quiet=false,battery=power});lastStudio=a;}
        if(player!=null&&lastPlayer!=b){Send(player,new{type="screen",paused=b.Item1,quiet=b.Item2,battery=power});lastPlayer=b;}
        bool showStudio=!a.Item1;
        bool showWallpaper=player!=null&&!pending&&!b.Item1;
        if(!statsEnabled||paused||(!showStudio&&!showWallpaper))systemLoad.Reset();
        else if(systemLoad.ReadIfDue(powerStatus) is { } stats){
            if(showStudio)Send(editor,stats);
            if(showWallpaper)Send(player,stats);
            if(cardsVisible)Send(cards?.View,stats);
        }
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
            if(test){
                if(startup.IsLogin)await VerifyLogin();
                else await Verify();
                return;
            }
            health.Start();
            if(startup.IsLogin){
                if(await startup.Status() is not ("on" or "managed")){exit=true;Close();return;}
                await Apply(atLogin:true);
                if(!exit&&surface==null&&!Visible){
                    // A slow or unsupported Explorer layout should never leave a stranded process.
                    tray.Visible=true;
                    tray.ShowBalloonTip(5000,Text,T("پس‌زمینه فعال نشد. برای تلاش دوباره پنل را باز کن.","Wallpaper could not start. Open Living Desk to try again."),ToolTipIcon.Warning);
                }
            }
        }catch(Exception ex){
            if(test)File.WriteAllText("verify-failure.txt",ex.ToString());
            else if(startup.IsLogin){try{File.WriteAllText(Path.Combine(profile,"desktop-error.log"),ex.Message);}catch{}}
            else MessageBox.Show(this,T("اجرای برنامه ممکن نشد. نصب WebView2 و فایل‌های همراه برنامه را بررسی کن.","Check the WebView2 runtime and the application files.")+"\n"+ex.Message,Text);
            exit=true;Close();
        }
    }
    void OpenAboutLink(object? sender,CoreWebView2NewWindowRequestedEventArgs e){
        // These are local action keys. Only the fixed destinations below reach Windows.
        e.Handled=true;
        if(test||exit||!initialized||!Visible||locked||fullscreen||WindowState==FormWindowState.Minimized||
           !e.IsUserInitiated||editor.CoreWebView2.Source!=StudioPage)return;
        var target=e.Uri switch{
            AboutLink+"website"=>"https://afrfuniverse.com/",
            AboutLink+"instagram"=>"https://www.instagram.com/afrfuniverse/",
            AboutLink+"youtube"=>"https://www.youtube.com/@afrfuniverse",
            AboutLink+"tiktok"=>"https://www.tiktok.com/@afrfuniverse",
            AboutLink+"github"=>"https://github.com/afrfuniverse/afrf-living-desk",
            AboutLink+"issues"=>"https://github.com/afrfuniverse/afrf-living-desk/issues",
            AboutLink+"privacy"=>"https://github.com/afrfuniverse/afrf-living-desk/blob/main/PRIVACY.md",
            _=>null
        };
        if(target==null)return;
        try{
            using var browser=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(target){UseShellExecute=true});
        }catch(Exception ex) when(ex is System.ComponentModel.Win32Exception or InvalidOperationException){
            Send(editor,new{type="aboutLinkError"});
        }
    }
    void SyncCards(){
        bool visible=cards?.RefreshVisibility(!pending&&!locked&&!FullscreenPreview&&!exit)==true;
        if(visible!=cardsVisible){cardsVisible=visible;Send(player,new{type="cardsVisible",value=visible});}
    }
    void CardsFailed(){
        cards?.Shutdown();cards=null;SyncCards();
        Send(editor,new{type="cardsError"});
    }
    async Task MakeCards(Desktop host){
        try{
            var layer=cards=new DesktopCards(host,test);
            layer.CloseRequested=()=>{if(cards==layer){CardsFailed();Restore();}};
            _=layer.Handle;_=layer.View.Handle;
            await Init(layer.View,false,true);
        }catch(Exception){if(!exit)CardsFailed();}
    }
    async Task Init(WebView2 view,bool wallpaper,bool tools=false){
        await view.EnsureCoreWebView2Async(environment);
        var core=view.CoreWebView2;
        if(test)core.IsMuted=true;
        core.SetVirtualHostNameToFolderMapping("livingdesk.example",Path.Combine(AppContext.BaseDirectory,"web"),CoreWebView2HostResourceAccessKind.Deny);
        var opt=core.Settings;
        opt.AreDefaultContextMenusEnabled=false;opt.AreDevToolsEnabled=false;
        opt.AreBrowserAcceleratorKeysEnabled=false;opt.IsZoomControlEnabled=false;
        opt.IsStatusBarEnabled=false;opt.IsPinchZoomEnabled=false;
        opt.AreHostObjectsAllowed=false;opt.IsPasswordAutosaveEnabled=false;opt.IsGeneralAutofillEnabled=false;
        var page=tools?LocalSite+"desk.html":StudioPage+(wallpaper?"?desktop":"");
        if(wallpaper||tools)core.NewWindowRequested+=(_,e)=>e.Handled=true;
        else core.NewWindowRequested+=OpenAboutLink;
        core.PermissionRequested+=(_,e)=>e.State=CoreWebView2PermissionState.Deny;
        core.NavigationStarting+=(_,e)=>e.Cancel=e.Uri!=page;
        core.FrameNavigationStarting+=(_,e)=>e.Cancel=true;
        core.DownloadStarting+=(_,e)=>e.Cancel=true;
        var ready=new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        if(wallpaper)loading=ready;
        core.WebMessageReceived+=(_,e)=>{
            if(e.Source!=page||view.IsDisposed||exit)return;
            using var doc=JsonDocument.Parse(e.WebMessageAsJson);
            var msg=doc.RootElement;
            var kind=msg.GetProperty("type").GetString();
            if(kind=="ready"){ready.TrySetResult();return;}
            if(!wallpaper&&kind=="groups"){GroupsMessage(view,msg,e);return;}
            if(tools){
                if(kind=="cardBounds"&&cards?.View==view){cards.UpdateBounds(msg);SyncCards();}
                else if((kind is "timerCommand" or "glassFolder") && cards?.View==view && cardsVisible && !pending && !locked && !FullscreenPreview && initialized){
                    if(kind=="glassFolder")FolderMessage(view,msg);
                    else if(msg.TryGetProperty("action",out var verb)&&verb.ValueKind==JsonValueKind.String){
                        var action=verb.GetString();
                        if(action is "start" or "pause" or "resume" or "reset")
                            Send(editor,new{type="timerCommand",action});
                        else if(action=="duration" && msg.TryGetProperty("minutes",out var duration) &&
                                duration.ValueKind==JsonValueKind.Number && duration.TryGetInt32(out int minutes) && minutes is 5 or 10 or 25)
                            Send(editor,new{type="timerCommand",action,minutes});
                    }
                }
                return;
            }
            if(!wallpaper)Receive(msg);
        };
        core.NavigationCompleted+=(_,e)=>{if(!e.IsSuccess)ready.TrySetException(new IOException(e.WebErrorStatus.ToString()));};
        core.ProcessFailed+=(_,e)=>{
            if(e.ProcessFailedKind is not (CoreWebView2ProcessFailedKind.BrowserProcessExited or CoreWebView2ProcessFailedKind.RenderProcessExited))return;
            if(!IsDisposed&&IsHandleCreated)BeginInvoke(()=>{if(tools){if(cards?.View==view)CardsFailed();}else if(wallpaper&&player==view){Stop(false,true);Restore();}else if(!wallpaper){exit=true;Close();}});
        };
        if(test&&startup.IsLogin&&!wallpaper&&!tools){
            // Reproduce an upgrade before either editor script sees the disposable profile.
            await core.AddScriptToExecuteOnDocumentCreatedAsync("""
                if(localStorage.getItem('living-desk.v1')===null) localStorage.setItem('living-desk.v1', JSON.stringify({
                  scene:'riff',signal:'lime',riffClock:true,sound:false,time:'night',lang:'en',
                  paint:'blue',rims:'gold'
                }));
                """);
        }
        core.Navigate(page);
        await ready.Task.WaitAsync(TimeSpan.FromSeconds(16));
        if(tools){SyncCards();return;}
        if(!wallpaper)initialized=true;
        else lastPlayer=null; // A health tick before navigation could not deliver the initial state.
        Sync();
    }
    void GroupsMessage(WebView2 view,JsonElement msg,CoreWebView2WebMessageReceivedEventArgs e){
        string Read(string k)=>msg.TryGetProperty(k,out var x)&&x.ValueKind==JsonValueKind.String?x.GetString()??"":"";
        string action=Read("action"),gid=Read("groupId");
        if(action=="list"){Send(view,groups.Snapshot());return;}
        bool Allowed()=>!exit&&!locked&&!pending&&!fullscreen&&initialized&&!view.IsDisposed&&
           (view==editor?Visible&&WindowState!=FormWindowState.Minimized:cards?.View==view&&cardsVisible);
        if(!Allowed()||picking)return;
        void Share(object response){Send(view,response);Send(view==editor?cards?.View:editor,groups.Snapshot());}
        if(action=="drop"){
            try{
                var files=e.AdditionalObjects?.OfType<CoreWebView2File>().Take(101).Select(x=>x.Path).ToArray()??[];
                Share(groups.Add(gid,files));
            }catch(Exception){Send(view,groups.Snapshot("unsupported"));}
            return;
        }
        if(action is "files" or "folder"){
            if(test)return;
            BeginInvoke(()=>{
                if(!Allowed()||picking)return;
                picking=true;
                try{
                    var owner=view.FindForm();
                    if(action=="files"){
                        using var select=new OpenFileDialog{Filter=T("برنامه و میان‌بر","Apps and shortcuts")+"|*.exe;*.lnk",Multiselect=true,
                            DereferenceLinks=false,CheckFileExists=true,AddToRecent=false,RestoreDirectory=true};
                        if(select.ShowDialog(owner)==DialogResult.OK&&Allowed())Share(groups.Add(gid,select.FileNames));
                    }else{
                        using var select=new FolderBrowserDialog{ShowNewFolderButton=false,AddToRecent=false};
                        if(select.ShowDialog(owner)==DialogResult.OK&&Allowed())Share(groups.Add(gid,[select.SelectedPath]));
                    }
                }catch(Exception){Send(view,groups.Snapshot("error"));}
                finally{picking=false;}
            });return;
        }
        if(action=="open"&&(test||!view.ContainsFocus))return;
        int index=msg.TryGetProperty("index",out var position)&&position.TryGetInt32(out int i)?i:-1;
        var result=groups.Command(action,gid,Read("id"),Read("name"),Read("target"),index);
        if(action=="open")Send(view,result);else Share(result);
    }
    async Task StartupAction(bool? enable=null,bool manage=false){
        if(startupBusy||exit)return;
        startupBusy=true;
        var state="unavailable";
        bool failed=false;
        try{
            if(!initialized||!Visible||locked||fullscreen||WindowState==FormWindowState.Minimized)
                throw new InvalidOperationException();
            if(manage&&!test){
                using var settings=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("ms-settings:startupapps"){UseShellExecute=true});
            }
            state=await startup.Status(enable);
            failed=enable.HasValue&&(state is "on" or "off")&&(state=="on")!=enable.Value;
        }catch(Exception){
            failed=true;
            try{state=await startup.Status();}catch(Exception){}
        }finally{startupBusy=false;}
        if(!exit)Send(editor,new{type="startup",state,mode=startup.Mode,failed});
    }
    void FolderMessage(WebView2 view,JsonElement m){
        // Names never leave the studio. The desktop receives only category counts.
        void Rows(object value){if(!exit)Send(editor,value);}
        bool Allowed()=>!exit&&!locked&&!pending&&!FullscreenPreview&&initialized&&!view.IsDisposed&&
           (view==editor?Visible&&WindowState!=FormWindowState.Minimized:cards?.View==view&&cardsVisible);
        if(!Allowed()||picking||!m.TryGetProperty("action",out var verb)||verb.ValueKind!=JsonValueKind.String)return;
        switch(verb.GetString()){
            case "browse" when view!=editor:
                BeginInvoke(()=>{if(Allowed()){Restore();Send(editor,new{type="browseShelf"});}});
                break;
            case "pick" when !test:
                BeginInvoke(()=>{
                    if(!Allowed()||picking||view.FindForm() is not Form owner)return;
                    picking=true;
                    try{shelf.Pick(owner,Rows);}finally{picking=false;}
                });
                break;
            case "refresh":shelf.Refresh(Rows);break;
            case "clear" when view==editor:shelf.Clear(Rows);break;
            case "reveal" when view==editor&&!test:
                if(m.TryGetProperty("id",out var id)&&id.ValueKind==JsonValueKind.Number&&id.TryGetInt32(out int rowId))shelf.Reveal(rowId);
                break;
        }
    }
    void Receive(JsonElement m){
        bool Flag(string key)=>m.GetProperty(key).GetBoolean();
        switch(m.GetProperty("type").GetString()){
            case "glassFolder":FolderMessage(editor,m);break;
            case "glassStats":
                statsEnabled=m.TryGetProperty("value",out var enabled)&&enabled.ValueKind==JsonValueKind.True;
                Sync();break;
            case "startupQuery": _=StartupAction();break;
            case "startupSet": _=StartupAction(Flag("value"));break;
            case "startupManage": _=StartupAction(manage:true);break;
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
    async Task Apply(bool atLogin=false, Func<Desktop>? simulated=null){
        if(pending||surface!=null||exit||(test&&simulated==null))return;
        pending=true;
        try{
            surface=new Surface();
            player=new WebView2{Dock=DockStyle.Fill,AllowExternalDrop=false,DefaultBackgroundColor=BackColor};
            surface.Controls.Add(player);surface.Show();
            await Init(player,true);
            if(exit||surface==null)return;
            for(int attempt=0;;attempt++){
                try{
                    desktop=simulated!=null?simulated():Desktop.Discover();
                    desktop.Attach(surface.Handle);
                    break;
                }catch(InvalidOperationException) when(atLogin && attempt<5){
                    // Explorer may not have created its desktop window yet.
                    await Task.Delay(test?20:Math.Min(4000,500<<attempt));
                    if(exit||surface==null)return;
                }
            }
            await MakeCards(desktop);
            if(exit||surface==null)return;
            tray.Visible=!test;
            Send(player,new{type="pause",value=paused});
            Send(editor,new{type="wall",active=true,feedback=!atLogin});
        }catch(Exception ex){
            if(!exit){
                try{File.WriteAllText(Path.Combine(profile,"desktop-error.log"),ex.Message);}catch{}
                Stop(false,true);
            }
        }finally{pending=false;loading=null;if(!exit){Localize();Sync();}}
    }
    void Stop(bool feedback,bool fail=false){
        cursor.Stop();
        cards?.Shutdown();cards=null;cardsVisible=false;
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
        shelf.Dispose();cursor.Dispose();health.Dispose();
        base.OnFormClosing(e);
    }

    // Test the same hidden launch and retry path using an isolated profile, folder and shell.
    async Task VerifyLogin(){
        var log=new List<string>();
        void Check(bool passed,string message){
            if(!passed)throw new IOException(message);
            log.Add("OK "+message);
        }
        Check(!Visible&&initialized,"Sign-in did not show the studio");
        Check(await startup.Status()=="off","No startup registration by default");
        Check(await startup.Status(true)=="on"&&await startup.Status()=="on","Verified shortcut and arguments");
        var link=Directory.GetFiles(Path.Combine(profile,"Check startup"),"*.lnk").Single();
        Check(await startup.Status(true)=="on"&&File.Exists(link),"Enabling twice keeps a single shortcut");
        Check(Startup.Describe(Windows.ApplicationModel.StartupTaskState.DisabledByUser)=="blocked"&&
              Startup.Describe(Windows.ApplicationModel.StartupTaskState.DisabledByPolicy)=="policy"&&
              Startup.Describe(Windows.ApplicationModel.StartupTaskState.EnabledByPolicy)=="managed",
              "Mapped Windows user and policy restrictions");
        using var shell=new Surface();
        using var icons=new Panel{Bounds=new Rectangle(0,0,960,540)};
        shell.Controls.Add(icons);shell.Show();
        int calls=0;
        await Apply(true,()=>{
            if(++calls==1)throw new InvalidOperationException("Explorer still starting");
            return new Desktop{Raised=true,Parent=shell.Handle,IconView=icons.Handle,Area=shell.Bounds};
        });
        Check(calls==2&&surface!=null&&Desktop.GetParent(surface.Handle)==shell.Handle,"Retried on delayed Explorer and attached to isolated shell");
        await Task.Delay(400);
        Check(!Visible&&!pending&&await editor.ExecuteScriptAsync("active && hostPause")=="true","Hidden editor with active wallpaper");
        Check(await player!.ExecuteScriptAsync("wall && !hostPause && S.scene==='riff' && S.signal==='lime' && S.riffClock && !S.sound && lastPeriod==='night' && !scene.speaking")=="true","Restored scene, clock, tint, lighting and audio without auto-greeting");
        const string preserved="S.lang==='en' && S.paint==='blue' && S.rims==='gold' && S.scene==='riff' && S.riffClock && S.signal==='lime' && S.time==='night' && !S.sound && localStorage.getItem(GlassModel.key)===null && !document.querySelector('.ld-pane:not([hidden])')";
        Check(await editor.ExecuteScriptAsync(preserved)=="true"&&await player.ExecuteScriptAsync(preserved)=="true"&&!statsEnabled,
              "Preserved legacy preferences without adding widgets or enabling system readings on upgrade");
        var widgets=cards?.View??throw new IOException("Missing desktop interaction layer");
        await editor.ExecuteScriptAsync("$('#glassOpen').click();$('[data-toggle=focus]').click();$('#glassDone').click()");
        async Task Expect(WebView2 page,string expression,string title){
            for(int i=0;i<60;i++){
                if(!Visible&&await page.ExecuteScriptAsync(expression)=="true"){Check(true,title);return;}
                await Task.Delay(80);
            }
            throw new IOException(title+" failed");
        }
        const string toggle="[data-timer-action=toggle]";
        await Expect(widgets,"!!$('"+toggle+"') && !$('#glassLayer').hidden","Sign-in cards ready");
        for(int i=0;i<40&&!cardsVisible;i++){Sync();await Task.Delay(60);}
        Check(cardsVisible,"Direct controls are usable without opening the studio");
        await widgets.ExecuteScriptAsync("$('[data-timer-action=duration]').click();$('#deskMinutes').value='5';$('#deskSetMinutes').click()");
        await Expect(widgets,"S.mins===5","Changed focus duration from the desktop");
        await widgets.ExecuteScriptAsync("$('"+toggle+"').click()");
        await Expect(editor,"S.end>Date.now() && S.mins===5 && S.remain===0","Started in hidden studio");
        await Expect(widgets,"S.end>0 && $('[data-timer-action=toggle]').textContent==='Pause'","Desktop shows running timer");
        await widgets.ExecuteScriptAsync("$('"+toggle+"').click()");
        await Expect(widgets,"S.end===0 && S.remain>0 && S.remain<=300000","Paused and saved remaining time");
        await widgets.ExecuteScriptAsync("$('"+toggle+"').click()");
        await Expect(widgets,"S.end>0 && S.remain===0","Resumed from the desktop");
        await widgets.ExecuteScriptAsync("$('[data-timer-action=reset]').click()");
        await Expect(widgets,"!S.end && !S.remain && S.mins===5","Reset from the desktop");
        await editor.ExecuteScriptAsync("patch({level:0,end:Date.now()-1})");
        Send(editor,new{type="pulse"});Send(editor,new{type="pulse"});
        await Expect(editor,"S.level===1 && S.end===0","Expired hidden timer credited once");
        await Expect(widgets,"$('[data-timer-action=toggle]').textContent==='Start'","Completed timer is ready again");
        Show();Sync();
        Check(Visible&&surface!=null,"Studio can reopen without losing wallpaper");
        Check(await startup.Status(false)=="off"&&!File.Exists(link)&&surface!=null,"Disabling startup removes only the shortcut and preserves current wallpaper");
        Check(await startup.Status(false)=="off","Disabling a second time is safe");
        Stop(true);
        Check(surface==null&&player==null,"Wallpaper can be stopped");
        File.WriteAllLines("verified-login.txt",log);
        Environment.ExitCode=0;
        exit=true;Close();
    }

    // Isolated smoke test, a hidden local form plays the role of the shell.
    async Task Verify(){
        var report=new List<string>();
        async Task Assert(WebView2 v,string expr,bool wait=false){
            var result=await v.ExecuteScriptAsync(expr);
            // Asset decoding and storage events can finish in different WebView2 processes.
            for(int i=0;wait && result!="true" && i<40;i++){
                await Task.Delay(100);
                result=await v.ExecuteScriptAsync(expr);
            }
            if(result!="true")throw new InvalidOperationException(expr+" gave "+result);
            report.Add("OK "+expr);
        }
        var c=editor.CoreWebView2;
        async Task Capture(string name,CoreWebView2? source=null){
            using var f=File.Create("verified-"+name+".png");
            await (source??c).CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
        }
        await Task.Delay(750);
        await Assert(editor,"lastScene==='garage' && root.querySelector('img').naturalWidth===1672 && document.fonts.check('16px Vazir')");
        const string startupOff="!$('#startupToggle').disabled && $('#startupToggle').getAttribute('aria-checked')==='false' && startupState==='off'";
        await c.ExecuteScriptAsync("$('#settings').click()");
        await Assert(editor,startupOff,true);
        await Task.Delay(250);
        await Capture("startup-fa");
        await c.ExecuteScriptAsync("$('#startupToggle').click()");
        await Assert(editor,"!$('#startupToggle').disabled && $('#startupToggle').getAttribute('aria-checked')==='true' && startupState==='on' && !('startup' in load())",true);
        if(await startup.Status()!="on")throw new IOException("Missing test shortcut");
        await c.ExecuteScriptAsync("$('#dismiss').click();$('#lang').click();$('#settings').click()");
        await Assert(editor,"startupState==='on' && S.lang==='en' && !$('#startupToggle').disabled && !$('#startupManage').hidden",true);
        await Task.Delay(250);
        await Capture("startup-en");
        await c.ExecuteScriptAsync("$('#startupToggle').click()");
        await Assert(editor,startupOff,true);
        await c.ExecuteScriptAsync("$('#dismiss').click();$('#lang').click()");
        if(await startup.Status()!="off")throw new IOException("Unexpected startup registration");
        report.Add("OK startup disabled after settings test");
        await GlassShelf.VerifyAsync(profile);
        report.Add("OK folder selection scope, hidden files, stale IDs and clearing in isolated folder");
        using var shell=new Surface{ClientSize=new Size(1920,1080)};
        using var icons=new Panel{Dock=DockStyle.Fill};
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
        // Health polling is disabled under --verify. Exercise the actual bridge on
        // both offscreen views and allow one full interval for the first CPU delta.
        const string metersReady="['cpu','ram'].every(k=>{const el=document.querySelector('[data-glass-'+k+']'); return !!el && el.getClientRects().length>0 && /^[0-9]{1,3}$/.test(el.dataset.value) && Number(el.dataset.value)<=100;})";
        const string toggleStats="document.querySelector('[data-toggle=stats]')";
        await c.ExecuteScriptAsync("$('#glassOpen').click()");
        await Assert(editor,toggleStats+"?.getAttribute('aria-pressed')==='true'",true);
        await c.ExecuteScriptAsync(toggleStats+".click();$('#glassDone').click()");
        await Task.Delay(350);
        if(statsEnabled)throw new IOException("System widget did not stop sampling");
        await c.ExecuteScriptAsync("$('#glassOpen').click()");
        await Assert(editor,toggleStats+"?.getAttribute('aria-pressed')==='false'",true);
        await c.ExecuteScriptAsync(toggleStats+".click();$('#glassDone').click()");
        await Task.Delay(350);
        if(!statsEnabled)throw new IOException("System widget did not request samples");
        systemLoad.Reset();Sync();
        await Task.Delay(2200);Sync();
        await Assert(editor,metersReady,true);
        await Assert(testView,metersReady,true);
        report.Add("OK on-demand CPU and RAM readings reached studio and isolated wallpaper");
        await Capture("glass-meters");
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
        await Capture("schedule");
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
        await Assert(editor,"Array.from(document.querySelectorAll('#collection [data-scene]'),b=>b.dataset.scene).join(',')==='garage,rain,sky,riff,cove,hearth'");
        foreach(var name in new[]{"garage","rain","sky","riff","cove","hearth"}){
            if(name=="riff")await c.ExecuteScriptAsync("patch({lang:'en',time:'dusk'})");
            await c.ExecuteScriptAsync($"$('[data-scene={name}]').click()");
            await Task.Delay(800);
            var ready=$"S.scene==='{name}' && lastScene===S.scene && root.querySelector('img')?.complete && root.querySelector('img').naturalWidth>0";
            await Assert(editor,ready,true);
            await Assert(testView,ready,true);
            if(name=="riff"){
                const string initial="S.lang==='en' && lastPeriod==='dusk' && S.signal==='cyan' && !S.riffClock && S.meteors && S.aurora && !!root.querySelector('canvas')";
                await Assert(editor,initial+" && $('#toast').hidden",true);
                await Assert(testView,initial,true);
            }
            if(name is "cove" or "hearth"){
                var (key,others)=name=="cove" ? ("beacon","S.waves===true && S.fireflies===true") : ("snowfall","S.embers===true && S.crackle===true");
                var dusk=$"S.scene==='{name}' && S.time==='dusk' && lastPeriod==='dusk' && S.{key}===true && {others} && !!root.querySelector('canvas')";
                var control=$"$('[data-switch={key}]')";
                await Assert(editor,dusk+" && "+control+"?.getAttribute('aria-checked')==='true'",true);
                await Assert(testView,dusk,true);
                player=testView;surface=layer;lastPlayer=null;
                systemLoad.Reset();Sync();
                await c.ExecuteScriptAsync(control+".click()");
                await Assert(editor,$"S.{key}===false && load().{key}===false && {control}.getAttribute('aria-checked')==='false'",true);
                await Assert(testView,$"S.{key}===false && {others}",true);
                await c.ExecuteScriptAsync(control+".click()");
                await Assert(editor,dusk+$" && load().{key} && $('#toast').hidden",true);
                await Assert(testView,dusk,true);
                await Task.Delay(2200);Sync();
                const string cyanGlass="""
                    document.querySelectorAll('.ld-pane:not([hidden])').length===3 &&
                    ['clock','calendar','stats'].every(k =>
                      document.querySelector('[data-pane='+k+']:not([hidden])') &&
                      JSON.parse(localStorage.getItem(GlassModel.key)).list[0].items[k].tone.toLowerCase()==='#87f3ff')
                    """;
                foreach(var (lang,dir) in new[]{("en","ltr"),("fa","rtl")}){
                    await c.ExecuteScriptAsync($"if(S.lang!=='{lang}')$('#lang').click()");
                    var localized=dusk+$" && S.lang==='{lang}' && document.documentElement.dir==='{dir}' && "+cyanGlass+" && "+metersReady;
                    await Assert(editor,localized,true);
                    await Assert(testView,localized,true);
                    await Task.Delay(450);
                    await Capture(name+"-"+lang);
                    await Capture(name+"-wallpaper-"+lang,testView.CoreWebView2);
                    if(name!="cove")continue;
                    await c.ExecuteScriptAsync("$('#glassOpen').click();$('#glassPanel').scrollTop=0");
                    await Assert(editor,"$('#glassDone').getBoundingClientRect().width>0 && "+cyanGlass,true);
                    await Task.Delay(350);
                    await Capture("glass-cove-"+lang);
                    await c.ExecuteScriptAsync("$('#glassDone').click()");
                }
                await c.ExecuteScriptAsync("$('#lang').click()");
                await Assert(editor,"S.lang==='en' && "+dusk,true);
                if(name=="hearth"){
                    await Assert(editor,"!scene.playing && !S.sound");
                    await c.ExecuteScriptAsync("scene.point(1160,392,true);mute()");
                    await Assert(editor,"S.sound && !S.embers && scene.playing",true);
                    await Assert(testView,"!S.embers && S.sound && !scene.playing && backgroundAudio",true);
                    await c.ExecuteScriptAsync("$('[data-switch=crackle]').click()");
                    await Assert(editor,"!S.crackle && !scene.playing",true);
                    await c.ExecuteScriptAsync("mute();scene.point(1160,392,true);$('[data-switch=crackle]').click()");
                    await Assert(testView,"!S.sound && S.crackle && S.embers && !scene.playing",true);
                }
                player=null;surface=null;lastPlayer=null;
            }else await Capture(name);
        }
        await c.ExecuteScriptAsync("$('[data-scene=riff]').click()");
        await Assert(editor,"lastScene==='riff' && root.querySelector('img')?.naturalWidth>0",true);
        await Assert(testView,"lastScene==='riff' && S.lang==='en'",true);
        await c.ExecuteScriptAsync("document.documentElement.classList.add('desktop');scale()");
        await Task.Delay(350);
        await Capture("orbit-wallpaper");
        await c.ExecuteScriptAsync("document.documentElement.classList.remove('desktop');scale()");
        await c.ExecuteScriptAsync("$('#glassOpen').click();$('#glassNew').click();$('#glassName').value='Studio';$('#glassNameForm').requestSubmit()");
        await Assert(editor,"$('#glassLayouts').options.length===2 && $('#glassLayouts').value==='1'");
        await c.ExecuteScriptAsync("$('#glassTarget').value='clock';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}))");
        await Assert(editor,"!!$('#glassAnalog')");
        await c.ExecuteScriptAsync("""
            $('#glassAnalog').click();
            $('#glassTwelve').click();
            $('#glassFrame').click();
            for(const [k,v] of Object.entries({blur:23,opacity:44,halo:45,curve:33,scale:95})){
              const s=document.querySelector('[data-param='+k+']');
              s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));
            }
            $('#glassCopyStyle').click();
            $('#glassTarget').value='calendar';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));$('#glassGregorian').click();
            for(const key of ['zones','focus','shelf','note'])document.querySelector('[data-toggle='+key+']').click();
            $('#glassMemo').value='Test <em>tag</em>';$('#glassMemo').dispatchEvent(new Event('input',{bubbles:true}));
            """);
        const string populated="document.querySelectorAll('.ld-pane:not([hidden])').length===7 && !!$('.dial') && $('[data-pane=calendar]').style.getPropertyValue('--frost')==='23px' && $('[data-pane=note] p').textContent==='Test <em>tag</em>' && !$('[data-pane=note] em')";
        await Assert(editor,populated,true);
        await Assert(testView,populated,true);
        await MakeCards(target);
        if(cards==null)throw new IOException("Missing desktop interaction layer");
        var widgets=cards.View;
        await Assert(widgets,populated,true);
        await Task.Delay(550);
        if(!cardsVisible||cards.Region==null||!cards.Region.IsVisible(120,130)||cards.Region.IsVisible(1880,1010))
            throw new IOException("Unexpected desktop controls region "+cardsVisible+" "+cards.Bounds+" "+await widgets.ExecuteScriptAsync("JSON.stringify({last,frame,w:innerWidth,h:innerHeight})"));
        report.Add("OK interactive region does not intercept the rest of the desktop");
        await Assert(widgets,"['analog','h12','prev','next','today','stats','zone1','zone2'].every(k=>!!document.querySelector('[data-quick='+k+']'))");
        await widgets.ExecuteScriptAsync("$('[data-quick=next]').click()");
        await Assert(widgets,"!$('.g-days .mark')");
        await widgets.ExecuteScriptAsync("$('[data-quick=today]').click();$('[data-quick=stats]').click()");
        await Assert(widgets,"!!$('[data-peak=cpu]') && $('#glassDialog').open");
        await widgets.ExecuteScriptAsync("$('[data-quick=closePeaks]').click();$('[data-shelf-action=browse]').click()");
        await Assert(editor,"$('#glassDialog').open && !!$('#glassPick')",true);
        await c.ExecuteScriptAsync("$('#glassDismiss').click()");
        await widgets.ExecuteScriptAsync("$('[data-timer-action=toggle]').click()");
        await Assert(editor,"S.end>Date.now()",true);
        await Assert(widgets,"S.end>0 && $('[data-timer-action=toggle]').textContent==='Pause'",true);
        await c.ExecuteScriptAsync("$('#glassMemo').value='Today • Book the studio';$('#glassMemo').dispatchEvent(new Event('input',{bubbles:true}));$('#glassTarget').value='focus';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));$('#glassPanel').scrollTop=0");
        await Assert(widgets,"$('.dn-text').textContent.includes('Book the studio')",true);
        await Task.Delay(350);await Capture("desktop-actions",widgets.CoreWebView2);
        await Capture("focus-en");
        await c.ExecuteScriptAsync("patch({lang:'fa'});$('#glassTarget').value='note';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));$('#glassMemo').value='امروز • رزرو استودیو';$('#glassMemo').dispatchEvent(new Event('input',{bubbles:true}));$('#glassTarget').value='focus';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));$('#glassPanel').scrollTop=0");
        await Assert(widgets,"S.lang==='fa' && $('[data-timer-action=toggle]').textContent==='مکث'",true);
        await Task.Delay(380);await Capture("focus-fa");
        await c.ExecuteScriptAsync("patch({lang:'en'});$('#glassTarget').value='note';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}))");
        await widgets.ExecuteScriptAsync("$('[data-timer-action=reset]').click()");
        await Assert(editor,"S.end===0 && S.remain===0",true);
        await widgets.ExecuteScriptAsync("document.querySelector('[data-note-action=new]').click()");
        await Assert(widgets,"!!$('#deskNoteText')",true);
        await widgets.ExecuteScriptAsync("""
            $('#deskNoteText').value='Project ideas\n'+'A long note — متن فارسی\n'.repeat(100)+'Last line';
            $('#deskNoteSave').click();
            """);
        await Assert(editor,"$('#glassMemo')?.value.endsWith('Last line')",true);
        await Assert(testView,"$('.dn-text').textContent.endsWith('Last line')",true);
        await Assert(widgets,"(()=>{let n=$('.dn-text');n.scrollTop=n.scrollHeight;return n.scrollTop>0 && n.scrollTop+n.clientHeight>=n.scrollHeight-1})()");
        await widgets.ExecuteScriptAsync("$('[data-pane=note]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))");
        await Assert(widgets,"!!$('#ds-width')",true);
        await widgets.ExecuteScriptAsync("$('#ds-width').value=350;$('#ds-height').value=240;$('#ds-save').click()");
        await Assert(editor,"$('[data-pane=note]').style.width==='350px' && $('[data-pane=note]').style.height==='240px'",true);
        await c.ExecuteScriptAsync("$('[data-toggle=groups]').click();$('#glassGroups').click()");
        await Assert(editor,"!!$('#dg-name')",true);
        await c.ExecuteScriptAsync("$('#dg-name').value='Workspace';$('#dg-name').form.requestSubmit()");
        await Assert(widgets,"$('.dg-tabs')?.textContent.includes('Workspace')",true);
        var groupId=JsonSerializer.SerializeToElement(groups.Snapshot()).GetProperty("groups")[0].GetProperty("id").GetString()!;
        var examples=new[]{"Projects","Photographs","Design","Music","Reference"}.Select(s=>Directory.CreateDirectory(Path.Combine(profile,s)).FullName).ToArray();
        var refs=groups.Add(groupId,examples);
        Send(editor,refs);Send(widgets,refs);
        await Assert(widgets,"document.querySelectorAll('.dg-grid [data-item]').length===5",true);
        await c.ExecuteScriptAsync("$('#glassDialog').close();$('#glassPanel').scrollTop=0");
        await Task.Delay(300);await Capture("group-workspace",widgets.CoreWebView2);
        // Use the real UI in the disposable profile for the localized release previews.
        await c.ExecuteScriptAsync("""
            for(const k of ['zones','focus','stats','shelf','calendar'])document.querySelector('[data-toggle='+k+']').click();
            $('#glassTidy').click();
            $('#glassTarget').value='note';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));
            $('[data-scene=cove]').click();patch({time:'dusk'});
            """);
        await Assert(editor,"lastScene==='cove' && !!$('#glassMemo')",true);
        foreach(var locale in new[]{"en","fa"}){
            await c.ExecuteScriptAsync("patch({lang:'"+locale+"'})");
            await Task.Delay(160);
            await c.ExecuteScriptAsync("""
                $('#glassMemo').value=S.lang==='fa'?'آخر هفته کنار دریا\n\n☐ شارژ دوربین\n☐ انتخاب مسیر پیاده‌روی\n☐ چاپ عکس‌های سفر':'Weekend by the sea\n\n☐ Charge the camera\n☐ Plan a coastal walk\n☐ Print the travel photos';
                $('#glassMemo').dispatchEvent(new Event('input',{bubbles:true}));
                $('#glassPanel').scrollTop=0;$('.dn-text').scrollTop=0;
                """);
            await Task.Delay(360);await Capture("organize-"+locale);
        }
        await c.ExecuteScriptAsync("patch({lang:'en'});$('[data-scene=riff]').click();$('[data-toggle=shelf]').click()");
        await Assert(editor,"lastScene==='riff' && !!$('#glassFolder')",true);
        await c.ExecuteScriptAsync("$('#glassDirect').click()");
        await Assert(widgets,"$('#glassLayer').hidden",true);
        await Task.Delay(350);
        if(cardsVisible)throw new IOException("Desktop controls did not release click region");
        cards.Shutdown();cards=null;cardsVisible=false;
        await c.ExecuteScriptAsync("$('#glassTarget').value='shelf';$('#glassTarget').dispatchEvent(new Event('change',{bubbles:true}));$('#glassFolder').click()");
        await Assert(editor,"$('#glassDialog').open && $('#glassRefresh').disabled");
        await c.ExecuteScriptAsync("$('#glassDismiss').click();$('#glassLayouts').value='0';$('#glassLayouts').dispatchEvent(new Event('change',{bubbles:true}));$('#glassPanel').scrollTop=0");
        await Assert(testView,"document.querySelectorAll('.ld-pane:not([hidden])').length===3 && !$('.dial') && $('[data-pane=note]').hidden",true);
        await Task.Delay(350);
        await Capture("glass-editor-en");
        await c.ExecuteScriptAsync("patch({lang:'fa'});$('#glassAnalog').click();$('#glassPanel').scrollTop=0");
        await Assert(editor,"document.documentElement.dir==='rtl' && !!$('.dial') && $('#glassDone').getBoundingClientRect().width>0",true);
        await Task.Delay(400);
        await Capture("glass-editor-fa");
        await c.ExecuteScriptAsync("$('#glassAnalog').click();$('#glassManage').click();$('#glassDismiss').click();$('#glassDone').click();document.documentElement.classList.add('desktop');scale()");
        await Task.Delay(350);
        await Capture("glass-orbit-fa");
        await c.ExecuteScriptAsync("document.documentElement.classList.remove('desktop');scale();patch({lang:'en'})");
        await c.ExecuteScriptAsync("patch({riffClock:true,signal:'lime',meteors:false,aurora:false})");
        const string custom="S.scene==='riff' && S.riffClock && S.signal==='lime' && !S.meteors && !S.aurora";
        const string controls="$('[data-signal=lime]').getAttribute('aria-pressed')==='true' && $('[data-switch=riffClock]').getAttribute('aria-checked')==='true'";
        await Assert(editor,custom+" && "+controls);
        await Assert(testView,custom,true);
        await Task.Delay(450);
        await Capture("riff-clock");
        // The studio analyser runs upstream of the muted test WebView. No system sound is changed.
        await Assert(editor,"!S.sound && !scene.speaking && $('#greet').textContent==='Unmute and hear RiFF'");
        await c.ExecuteScriptAsync("$('#greet').click()");
        await Assert(editor,"scene.speaking && scene.voiceLevel>.1 && $('#greet').getAttribute('aria-pressed')==='true'",true);
        await Assert(testView,"S.sound && !scene.speaking && S.riffClock",true);
        await Assert(editor,"!scene.speaking && S.riffClock && $('#greet').textContent==='Hear RiFF'",true);
        await c.ExecuteScriptAsync("$('#greet').click();$('#greet').click()");
        await Assert(editor,"!scene.speaking && S.riffClock");
        await c.ExecuteScriptAsync("$('#greet').click();doPause()");
        await Assert(editor,"!scene.speaking && $('#greet').disabled");
        await c.ExecuteScriptAsync("doPause();$('#greet').click();mute()");
        await Assert(editor,"!S.sound && !scene.speaking && S.riffClock");
        // A sky click is transient. A face click changes both the wallpaper and editor.
        await Assert(editor,"(()=>{const saved=localStorage.getItem(key),state=JSON.stringify(S);return scene.point(480,212,true) && saved===localStorage.getItem(key) && state===JSON.stringify(S)})()");
        await testView.ExecuteScriptAsync("scene.point(1259,358,true)");
        await Assert(editor,"!S.riffClock && !load().riffClock && $('[data-switch=riffClock]').getAttribute('aria-checked')==='false'",true);
        await c.ExecuteScriptAsync("scene.point(1259,358,true)");
        await Assert(testView,custom,true);
        await c.ExecuteScriptAsync("$('#greet').click();$('[data-scene=garage]').click();mute()");
        await Assert(testView,"lastScene==='garage' && S.paint==='blue' && S.rims==='gold'",true);
        await c.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit4'}))");
        await Assert(editor,custom+" && "+controls+" && !scene.speaking && !S.sound && JSON.stringify(load())===JSON.stringify(S)");
        await Assert(testView,custom+" && lastScene==='riff'",true);
        await c.ExecuteScriptAsync("$('#syncLight').click()");
        await Assert(testView,"lastScene==='riff' && S.time==='auto' && lastPeriod===currentLight().period",true);
        await c.ExecuteScriptAsync("$('#syncLight').click()");
        await Assert(testView,"S.time==='dusk' && lastPeriod==='dusk'",true);
        foreach(var (lang,dir,label) in new[]{("en","ltr","Close"),("fa","rtl","بستن")}){
            await c.ExecuteScriptAsync($"if(S.lang!=='{lang}')$('#lang').click()");
            await Task.Delay(250);
            await Capture("riff-"+lang);
            await c.ExecuteScriptAsync("$('#about').click()");
            await Assert(editor,$"$('#aboutDialog').open && document.documentElement.lang==='{lang}' && document.documentElement.dir==='{dir}' && $('#aboutClose').getAttribute('aria-label')==='{label}'");
            await Assert(editor,"['.aboutOrbit img','#about-website img'].every(q=>$(q)?.complete && $(q).naturalWidth>0)",true);
            await Assert(editor,"['website','instagram','youtube','tiktok','github','issues','privacy'].every(k=>$('#about-'+k)?.href===location.origin+'/about-link/'+k)");
            await Task.Delay(200);
            await Capture("about-"+lang);
            await c.ExecuteScriptAsync("$('#aboutClose').click()");
            await Assert(editor,"!$('#aboutDialog').open && lastScene==='riff'");
        }
        await c.ExecuteScriptAsync("$('[data-scene=sky]').click()");
        await Assert(testView,"lastScene==='sky'",true);
        await c.ExecuteScriptAsync("patch({end:Date.now()+250,level:0})");
        await Task.Delay(1550);
        await Assert(editor,"S.level===1 && S.end===0");
        await Assert(testView,"S.level===1");
        await c.ExecuteScriptAsync("doPause()");
        await Assert(editor,"halted() && raf===0");
        File.WriteAllLines("verified.txt",report);
        Environment.ExitCode=0;
        exit=true;Close();
    }
}

internal sealed partial class GlassShelf {
    // Exercise the real asynchronous scan and ID resolver without displaying a
    // folder picker, reading a user folder, or asking Explorer to select anything.
    internal static async Task VerifyAsync(string temporaryProfile) {
        var folder = Directory.CreateDirectory(Path.Combine(temporaryProfile, "Check shelf")).FullName;
        var nested = Directory.CreateDirectory(Path.Combine(folder, "Subfolder")).FullName;
        var document = Path.Combine(folder, "یادداشت.txt");
        var hidden = Path.Combine(folder, "hidden.txt");
        File.WriteAllText(document, "contents stay local");
        File.WriteAllText(hidden, "");
        File.SetAttributes(hidden, FileAttributes.Hidden);
        File.WriteAllText(Path.Combine(nested, "nested.txt"), "");
        using var sample = new GlassShelf { root = folder };
        async Task<int> Scan() {
            var ready = new TaskCompletionSource<JsonElement>(TaskCreationOptions.RunContinuationsAsynchronously);
            sample.Refresh(message => {
                var payload = JsonSerializer.SerializeToElement(message);
                if (payload.GetProperty("state").GetString() != "loading") ready.TrySetResult(payload);
            });
            var data = await ready.Task.WaitAsync(TimeSpan.FromSeconds(10));
            var rows = data.GetProperty("rows");
            if (data.GetProperty("state").GetString() != "ready" || rows.GetArrayLength() != 2 ||
                rows.EnumerateArray().Any(row => row.EnumerateObject().Any(p => p.Name is not ("id" or "name" or "group"))))
                throw new IOException("Unexpected shelf payload.");
            var doc = rows.EnumerateArray().Single(row => row.GetProperty("group").GetString() == "docs");
            if (doc.GetProperty("name").GetString() != Path.GetFileName(document) ||
                !rows.EnumerateArray().Any(row => row.GetProperty("name").GetString() == "Subfolder" &&
                    row.GetProperty("group").GetString() == "folders"))
                throw new IOException("Shelf scan escaped the selected folder.");
            return doc.GetProperty("id").GetInt32();
        }
        var id = await Scan();
        if (sample.Resolve(id) != document || sample.Resolve(-1) != null)
            throw new IOException("Shelf ID mismatch.");
        var current = await Scan();
        if (sample.Resolve(id) != null || sample.Resolve(current) != document)
            throw new IOException("Stale shelf ID survived a refresh.");
        File.SetAttributes(document, FileAttributes.Hidden);
        if (sample.Resolve(current) != null) throw new IOException("Hidden shelf item still resolved.");
        sample.Clear(_ => { });
        if (sample.root != null || sample.names.Count != 0)
            throw new IOException("Shelf was not cleared.");
    }
}
