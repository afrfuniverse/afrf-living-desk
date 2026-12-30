using Microsoft.Web.WebView2.WinForms;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Drawing.Drawing2D;

// A tool window constrained to actual widget shapes. It is not topmost and
// never captures clicks, drops, or keystrokes outside its clipped region.
internal sealed class DesktopCards:Form {
    [DllImport("user32.dll")] static extern nint GetAncestor(nint hwnd,uint flags);
    [DllImport("user32.dll")] static extern nint GetWindow(nint hwnd,uint cmd);
    [DllImport("user32.dll")] static extern nint GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool SetWindowPos(nint h,nint after,int x,int y,int w,int height,uint flags);
    internal readonly WebView2 View=new(){Dock=DockStyle.Fill,AllowExternalDrop=true};
    readonly Desktop desk;
    readonly bool testing;
    bool modal,hasCards,prepared,quitting;
    internal Action? CloseRequested;
    internal DesktopCards(Desktop desktop,bool test){
        desk=desktop;testing=test;
        AutoScaleMode=AutoScaleMode.None;StartPosition=FormStartPosition.Manual;
        ShowInTaskbar=false;FormBorderStyle=FormBorderStyle.None;
        BackColor=View.DefaultBackgroundColor=Color.FromArgb(18,28,45);
        Bounds=desktop.Area;Controls.Add(View);
        var r=new Region();r.MakeEmpty();Region=r;
        FormClosing+=(_,e)=>{
            if(e.CloseReason==CloseReason.UserClosing&&!quitting){
                e.Cancel=true;BeginInvoke(()=>CloseRequested?.Invoke());
            }
        };
        Activated+=(_,_)=>BeginInvoke(()=>{if(!IsDisposed&&!modal)Lower();});
        Deactivate+=(_,_)=>Lower();
    }
    protected override bool ShowWithoutActivation=>true;
    protected override CreateParams CreateParams{
        get{var p=base.CreateParams;p.ExStyle|=0x80;return p;}
    }
    void Lower(){
        if(testing||IsDisposed||!Visible||quitting)return;
        // Put this tool immediately above the icon host, below ordinary windows.
        var root=GetAncestor(desk.IconView,2);
        if(root==0)return;
        var previous=GetWindow(root,3);
        if(previous==Handle)return;
        SetWindowPos(Handle,previous,0,0,0,0,0x213);
    }
    internal void UpdateBounds(JsonElement message){
        if(!message.TryGetProperty("boxes",out var boxes)||boxes.ValueKind!=JsonValueKind.Array||boxes.GetArrayLength()>12)return;
        int w=ClientSize.Width,h=ClientSize.Height;
        if(w<=0||h<=0)return;
        var region=new Region();region.MakeEmpty();hasCards=false;
        foreach(var box in boxes.EnumerateArray()){
            if(box.ValueKind!=JsonValueKind.Array||box.GetArrayLength()!=5)continue;
            var a=box.EnumerateArray().Select(x=>x.TryGetDouble(out var n)?n:double.NaN).ToArray();
            if(a.Any(x=>!double.IsFinite(x)||x<-.25||x>1.25))continue;
            int x=(int)Math.Round(a[0]*w),y=(int)Math.Round(a[1]*h);
            int width=(int)Math.Round(a[2]*w),height=(int)Math.Round(a[3]*h);
            if(width<2||height<2)continue;
            hasCards=true;
            int d=Math.Clamp((int)Math.Round(2*a[4]*w),0,Math.Min(width,height));
            if(d<2){region.Union(new Rectangle(x,y,width,height));continue;}
            using var path=new GraphicsPath();
            path.AddArc(x,y,d,d,180,90);path.AddArc(x+width-d,y,d,d,270,90);
            path.AddArc(x+width-d,y+height-d,d,d,0,90);path.AddArc(x,y+height-d,d,d,90,90);
            path.CloseFigure();region.Union(path);
        }
        region.Intersect(ClientRectangle);
        Region=region;
        bool wasModal=modal;modal=message.TryGetProperty("modal",out var flag)&&flag.ValueKind==JsonValueKind.True;
        if(modal&&!wasModal&&Visible&&!testing){Activate();View.Focus();}
        if(!modal&&wasModal)Lower();
        prepared=true;
    }
    internal bool RefreshVisibility(bool enabled){
        if(!prepared||quitting||IsDisposed)return false;
        if(enabled&&hasCards){
            if(!Visible){Show();Lower();}
            if(!testing&&!modal){
                var foreground=GetForegroundWindow();
                if(foreground==GetAncestor(desk.IconView,2)||foreground==desk.Parent){
                    if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
                    Lower();
                }
            }
        }else if(Visible)Hide();
        return Visible&&WindowState!=FormWindowState.Minimized;
    }
    internal void Shutdown(){quitting=true;Dispose();}
}
