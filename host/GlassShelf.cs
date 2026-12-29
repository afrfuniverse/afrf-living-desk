using System.Runtime.InteropServices;
using System.Text;

// Session-only, opt-in index. Its public surface is called on the Studio UI thread.
// The web layer gets names and opaque IDs, never a path that it can send back to open.
internal sealed partial class GlassShelf : IDisposable {
    const int Limit = 400;
    sealed record Row(int id, string name, string group);
    readonly Dictionary<int,string> names = new();
    string? root;
    CancellationTokenSource? active;
    int lastId;
    bool picking, disposed;

    internal void Pick(IWin32Window owner, Action<object> send) {
        if (disposed || picking) return;
        picking = true;
        try {
            using var dialog = new FolderBrowserDialog {
                InitialDirectory = root ?? Environment.GetFolderPath(
                    Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolderOption.DoNotVerify),
                AddToRecent = false, ShowNewFolderButton = false, Multiselect = false
            };
            if (dialog.ShowDialog(owner) != DialogResult.OK || disposed) return;
            root = dialog.SelectedPath;
            Refresh(send);
        } catch (Exception ex) when (Expected(ex)) {
            Reset();
            Publish(send, "error");
        } finally { picking = false; }
    }

    internal void Clear(Action<object> send) {
        if (disposed) return;
        Reset();
        Publish(send, "empty");
    }

    internal void Refresh(Action<object> send) {
        if (disposed) return;
        if (root == null) { Publish(send, "empty"); return; }
        active?.Cancel();
        names.Clear();
        var scan = active = new CancellationTokenSource();
        Publish(send, "loading");
        _ = ReadAsync(root, scan, send);
    }

    async Task ReadAsync(string folder, CancellationTokenSource scan, Action<object> send) {
        try {
            var list = await Task.Run(() => Index(folder, scan.Token), scan.Token);
            if (disposed || active != scan) return;
            var rows = new List<Row>(Math.Min(list.Count, Limit));
            foreach (var item in list.Take(Limit)) {
                int id = checked(++lastId);
                names.Add(id, item.name);
                rows.Add(new Row(id, item.name, item.group));
            }
            Publish(send, "ready", rows, list.Count > Limit);
        } catch (OperationCanceledException) when (scan.IsCancellationRequested) {
            // Superseded, cleared, or disposed. Never put old rows back.
        } catch (Exception ex) when (Expected(ex)) {
            if (disposed || active != scan) return;
            names.Clear();
            Publish(send, "error");
        } finally {
            if (active == scan) active = null;
            scan.Dispose();
        }
    }

    void Publish(Action<object> send, string state, List<Row>? rows = null, bool truncated = false) {
        if (!disposed) send(new { type = "shelf", rows = rows ?? [], truncated, state });
    }

    // Reject UNC, device paths, mapped network drives, and junctions in the selected
    // path. Cloud placeholders are not necessarily symlinks. Never open file contents.
    static DirectoryInfo LocalFolder(string path) {
        if (!Path.IsPathFullyQualified(path) || path.Length < 3 || !char.IsAsciiLetter(path[0])
            || path[1] != ':' || path[2] != '\\' || path.AsSpan(2).Contains(':'))
            throw new IOException();
        var folder = new DirectoryInfo(path);
        if (new DriveInfo(folder.Root.FullName).DriveType is not
            (DriveType.Fixed or DriveType.Removable or DriveType.Ram or DriveType.CDRom))
            throw new IOException();
        var parents = new Stack<DirectoryInfo>();
        for (var dir = folder; dir != null; dir = dir.Parent) parents.Push(dir);
        foreach (var dir in parents) {
            if (!dir.Exists || IsLink(dir)) throw new IOException();
        }
        return folder;
    }

    static bool IsLink(FileSystemInfo item) =>
        (item.Attributes & FileAttributes.ReparsePoint) != 0 && item.LinkTarget != null;

    static List<(string name,string group)> Index(string path, CancellationToken token) {
        token.ThrowIfCancellationRequested();
        var folder = LocalFolder(path);
        var options = new EnumerationOptions {
            RecurseSubdirectories = false, IgnoreInaccessible = false,
            AttributesToSkip = FileAttributes.System | FileAttributes.Hidden
        };
        var found = new List<(string name,string group)>();
        foreach (var item in folder.EnumerateFileSystemInfos("*", options)) {
            token.ThrowIfCancellationRequested();
            if (IsLink(item)) continue;
            string group = item is DirectoryInfo ? "folders" : item.Extension.ToLowerInvariant() switch {
                ".doc" or ".docx" or ".odt" or ".pdf" or ".txt" or ".md" or ".rtf" or
                ".xlsx" or ".xls" or ".ods" or ".csv" or ".ppt" or ".pptx" or ".odp" => "docs",
                ".jpg" or ".jpeg" or ".png" or ".gif" or ".bmp" or ".webp" or ".avif" or
                ".tif" or ".tiff" or ".heic" or ".svg" => "images",
                ".lnk" or ".url" or ".appref-ms" => "shortcuts",
                ".zip" or ".rar" or ".7z" or ".gz" or ".tar" or ".xz" or ".bz2" => "archives",
                _ => "other"
            };
            found.Add((item.Name, group));
            if (found.Count > Limit) break;
        }
        return found;
    }

    string? Resolve(int id) {
        if (disposed || root == null || !names.TryGetValue(id, out var name)) return null;
        var folder = LocalFolder(root);
        var path = Path.GetFullPath(name, folder.FullName);
        if (!string.Equals(Path.GetDirectoryName(path), Path.TrimEndingDirectorySeparator(folder.FullName),
            StringComparison.OrdinalIgnoreCase) || Path.GetFileName(path) != name) return null;
        var attr = File.GetAttributes(path);
        if ((attr & (FileAttributes.System | FileAttributes.Hidden)) != 0) return null;
        FileSystemInfo item = (attr & FileAttributes.Directory) != 0 ? new DirectoryInfo(path) : new FileInfo(path);
        return item.Exists && !IsLink(item) ? path : null;
    }

    // Use the Shell's parent-folder selection API. Never execute a file, interpret
    // a filename as command-line options, or follow a shortcut as an application.
    internal void Reveal(int id) {
        nint pidl = 0;
        try {
            string? path = Resolve(id);
            if (path == null || SHParseDisplayName(path, 0, out pidl, 0, 0) < 0 || pidl == 0) return;
            var actual = new StringBuilder(32768);
            if (SHGetPathFromIDListEx(pidl, actual, (uint)actual.Capacity, 0)
                && string.Equals(actual.ToString(), path, StringComparison.OrdinalIgnoreCase))
                _ = SHOpenFolderAndSelectItems(pidl, 0, 0, 0);
        } catch (Exception ex) when (Expected(ex)) {
            // Missing or changed since refresh. No fallback to opening the item.
        } finally { if (pidl != 0) Marshal.FreeCoTaskMem(pidl); }
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    static extern int SHParseDisplayName(string name, nint context, out nint pidl, uint flags, nint attributes);
    [DllImport("shell32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    static extern bool SHGetPathFromIDListEx(nint pidl, StringBuilder path, uint size, uint flags);
    [DllImport("shell32.dll", ExactSpelling = true)]
    static extern int SHOpenFolderAndSelectItems(nint pidl, uint count, nint items, uint flags);

    static bool Expected(Exception ex) => ex is IOException or UnauthorizedAccessException
        or ArgumentException or NotSupportedException or COMException or InvalidOperationException
        or System.ComponentModel.Win32Exception or OverflowException or System.Security.SecurityException;

    void Reset() {
        active?.Cancel();
        active = null;
        names.Clear();
        root = null;
    }
    public void Dispose() {
        disposed = true;
        Reset();
    }
}
