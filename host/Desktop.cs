using System.Runtime.InteropServices;
using System.Text;
using System.Reflection;

// Owns only the child surface. Never writes the Windows wallpaper preference.
internal sealed class Desktop {
    internal nint Parent, IconView, IconList;
    internal bool Raised;
    internal Rectangle Area;
    private const int Child=0x40000000, Popup=unchecked((int)0x80000000);
    [StructLayout(LayoutKind.Sequential)] struct RECT {public int L,T,R,B;}
    delegate bool Callback(nint h,nint param);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern nint FindWindow(string cls,string? text);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern nint FindWindowEx(nint parent,nint prev,string cls,string? text);
    [DllImport("user32.dll")] static extern bool EnumWindows(Callback callback,nint param);
    [DllImport("user32.dll")] static extern nint SendMessageTimeout(nint h,uint msg,nint wp,nint lp,uint flags,uint timeout,out nint result);
    [DllImport("user32.dll")] static extern int GetWindowLongW(nint h,int index);
    [DllImport("user32.dll")] static extern int SetWindowLongW(nint h,int index,int value);
    [DllImport("user32.dll")] static extern nint SetParent(nint h,nint parent);
    [DllImport("user32.dll")] internal static extern nint GetParent(nint h);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(nint h,uint key,byte alpha,uint flags);
    [DllImport("user32.dll")] static extern bool SetWindowPos(nint h,nint after,int x,int y,int w,int height,uint flags);
    [DllImport("user32.dll")] static extern bool ScreenToClient(nint h,ref Point p);
    [DllImport("user32.dll")] static extern bool IsWindow(nint h);
    [DllImport("user32.dll")] static extern bool GetWindowRect(nint h,out RECT r);
    [DllImport("user32.dll")] static extern nint GetForegroundWindow();
    [DllImport("user32.dll")] static extern nint WindowFromPoint(Point p);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int k);
    [DllImport("user32.dll")] static extern bool IsIconic(nint h);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(nint h,StringBuilder name,int count);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(nint h);
    [DllImport("oleacc.dll")] static extern int AccessibleObjectFromPoint(Point p,[MarshalAs(UnmanagedType.IDispatch)] out object a,[MarshalAs(UnmanagedType.Struct)] out object child);

    internal static Desktop Discover(bool prepare=true) {
        var pg=FindWindow("Progman",null);
        if(pg==0) throw new InvalidOperationException("Windows desktop not found.");
        bool raised=(GetWindowLongW(pg,-20)&0x00200000)!=0;
        if(prepare) {
            // Explorer's composition surface is created lazily on some builds.
            SendMessageTimeout(pg,0x052C,13,0,2,900,out _);
            SendMessageTimeout(pg,0x052C,13,1,2,900,out _);
        }
        var view=FindWindowEx(pg,0,"SHELLDLL_DefView",null);
        nint parent=0;
        if(raised && view!=0)parent=pg;
        else {
            raised=false;
            EnumWindows((h,_)=>{
                var v=FindWindowEx(h,0,"SHELLDLL_DefView",null);
                if(v==0)return true;
                var layer=FindWindowEx(0,h,"WorkerW",null);
                if(layer==0 || !IsWindowVisible(layer) || !GetWindowRect(layer,out var r) || r.R<=r.L)return true;
                parent=layer;view=v;return false;
            },0);
        }
        if(parent==0 || view==0)throw new InvalidOperationException("Unsupported Explorer desktop layout.");
        return new(){Raised=raised,Parent=parent,IconView=view,IconList=FindWindowEx(view,0,"SysListView32",null),Area=Screen.PrimaryScreen!.Bounds};
    }

    internal void Attach(nint h,bool display=true) {
        SetWindowLongW(h,-16,(GetWindowLongW(h,-16)&~Popup)|Child);
        if(Raised) {
            SetWindowLongW(h,-20,GetWindowLongW(h,-20)|0x80000);
            if(!SetLayeredWindowAttributes(h,0,255,2))throw new InvalidOperationException("Layer creation failed.");
        }
        SetParent(h,Parent);
        if(GetParent(h)!=Parent)throw new InvalidOperationException("Could not attach wallpaper.");
        var p=Area.Location;
        if(!ScreenToClient(Parent,ref p) || !SetWindowPos(h,Raised?IconView:0,p.X,p.Y,Area.Width,Area.Height,display?0x70u:0x30u))
            throw new InvalidOperationException("Could not position wallpaper.");
    }
    internal bool Alive(nint h) => IsWindow(Parent)&&IsWindow(IconView)&&GetParent(h)==Parent&&Screen.PrimaryScreen?.Bounds==Area;
    internal static bool IsCovered(nint studio,nint cards) {
        nint w=GetForegroundWindow();
        if(w==0||w==studio||w==cards||IsIconic(w)||!GetWindowRect(w,out var r))return false;
        var s=Screen.PrimaryScreen!.Bounds;
        if(r.L>s.Left+1 || r.T>s.Top+1 || r.R<s.Right-1 || r.B<s.Bottom-1)return false;
        var name=new StringBuilder(128);GetClassName(w,name,128);
        return name.ToString() is not ("Progman" or "WorkerW" or "Shell_TrayWnd");
    }
    private static bool BlankDesktop(Point pt) {
        // Only check the accessibility role at click time. No desktop item
        // text, keyboard input or cursor history is collected.
        object? obj=null;
        try {
            if(AccessibleObjectFromPoint(pt,out obj,out var child)!=0 || obj==null || child is not int id || id!=0)return false;
            object? role=obj.GetType().InvokeMember("accRole",BindingFlags.GetProperty,null,obj,[0]);
            return role is int n && (n==0x21 || n==0x0A || n==0x10);
        } catch {return false;}
        finally { if(obj!=null&&Marshal.IsComObject(obj))Marshal.ReleaseComObject(obj); }
    }
    private Point? start,previous;
    private bool down;
    internal void Pointer(bool motion, Action<object> send) {
        Point p=Cursor.Position;
        if(!Area.Contains(p) || IconList==0 || WindowFromPoint(p)!=IconList){start=null;previous=null;down=false;return;}
        bool held=(GetAsyncKeyState(SystemInformation.MouseButtonsSwapped?2:1)&0x8000)!=0;
        if(held&&!down)start=p;
        if(start is Point a && (Math.Abs(a.X-p.X)>5 || Math.Abs(a.Y-p.Y)>5))start=null;
        var click=down&&!held&&start!=null&&BlankDesktop(p);
        down=held;
        if(!held)start=null;
        if(click || (motion&&previous!=p))send(new {type="point",x=(p.X-Area.X)/(double)Area.Width,y=(p.Y-Area.Y)/(double)Area.Height,click});
        previous=p;
    }
}
