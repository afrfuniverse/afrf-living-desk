using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Text.Json;

// Owned by Studio on its UI thread. Only Add receives paths, directly from a
// native picker or a WebView2 drop. The two views share references, never paths.
internal sealed class LaunchGroups {
    const int MaxGroups = 32, MaxItems = 100, MaxBytes = 8 * 1024 * 1024;
    sealed record Link(string Id, string Source, string Destination, string Kind, string TargetKind);
    sealed record Group(string Id, string Name, List<Link> Items);
    readonly string file;
    readonly Action<ProcessStartInfo> launch;
    readonly bool unavailable;
    List<Group> groups = [];

    public LaunchGroups(string profile) : this(profile, info => Process.Start(info)?.Dispose()) { }

    internal LaunchGroups(string profile, Action<ProcessStartInfo> launch) {
        this.launch = launch;
        file = Path.Combine(profile, "launch-groups.v1.json");
        try {
            using var stream = File.OpenRead(file);
            if (stream.Length > MaxBytes) throw new JsonException();
            var data = JsonSerializer.Deserialize<List<Group>>(stream);
            var ids = new HashSet<string>();
            bool Unique(string id) => Guid.TryParseExact(id, "N", out _) && ids.Add(id);
            if (data == null || data.Count > MaxGroups || data.Any(g => g == null || !Unique(g.Id)
                || !ValidName(g.Name) || g.Items == null || g.Items.Count > MaxItems
                || g.Items.Any(i => i == null || !Unique(i.Id) || !LocalSyntax(i.Source)
                    || !LocalSyntax(i.Destination) || i.Kind is not ("folder" or "app" or "shortcut")
                    || i.TargetKind is not ("folder" or "app"))))
                throw new JsonException();
            groups = data; // Never resolve or open a shortcut at startup.
        } catch (FileNotFoundException) {
        } catch (DirectoryNotFoundException) {
        } catch (Exception ex) when (Expected(ex)) {
            unavailable = true; // Do not overwrite an unreadable or damaged collection.
        }
    }

    static bool Expected(Exception ex) => ex is IOException or UnauthorizedAccessException or JsonException
        or ArgumentException or NotSupportedException or COMException or InvalidOperationException
        or System.ComponentModel.Win32Exception or System.Security.SecurityException;

    static bool UnsafeChar(char c) => char.IsControl(c) || c is >= '\u202A' and <= '\u202E' or >= '\u2066' and <= '\u2069';
    static bool ValidName(string name) => !string.IsNullOrWhiteSpace(name) && name.Length <= 48 && !name.Any(UnsafeChar);
    static string NewId() => Guid.NewGuid().ToString("N");
    static bool Same(string a, string b) => string.Equals(a, b, StringComparison.OrdinalIgnoreCase);
    static string Label(Link item) {
        var name = Path.GetFileName(item.Source);
        if (name.Length == 0) return item.Source[..2]; // drive root
        return item.Kind == "folder" ? name : Path.GetFileNameWithoutExtension(name);
    }

    public object Snapshot(string status = "ok") => new {
        type = "launchGroups", status = unavailable ? "unavailable" : status,
        groups = groups.Select(g => new {
            id = g.Id, name = g.Name, items = g.Items.Select(i => new {
                id = i.Id, name = Label(i), kind = i.Kind
            }).ToArray()
        }).ToArray()
    };

    List<Group> Copy() => groups.Select(g => g with { Items = [..g.Items] }).ToList();
    object Commit(List<Group> next, string status = "ok") {
        var tmp = file + "." + NewId() + ".tmp";
        try {
            var bytes = JsonSerializer.SerializeToUtf8Bytes(next);
            if (bytes.Length > MaxBytes) return Snapshot("limit");
            Directory.CreateDirectory(Path.GetDirectoryName(file)!);
            using (var output = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None)) {
                output.Write(bytes);
                output.Flush(true);
            }
            // Indexers may briefly hold the file during a burst of edits. Retry
            // only the atomic replacement. A persistent lock keeps the old list.
            for(int retry=0;;retry++){
                try{ File.Move(tmp,file,true);break; }
                catch(Exception ex) when(retry<4 && (ex is IOException or UnauthorizedAccessException)
                    && (ex.HResult & 0xffff) is 5 or 32 or 33){ Thread.Sleep(12<<retry); }
            }
            groups = next;
            return Snapshot(status);
        } catch (Exception ex) when (Expected(ex)) {
            try { File.Delete(tmp); } catch (Exception cleanup) when (Expected(cleanup)) { }
            return Snapshot("error");
        }
    }

    public object Add(string groupId, IEnumerable<string> paths) {
        if (unavailable) return Snapshot();
        var next = Copy();
        var group = next.Find(g => g.Id == groupId);
        if (group == null) return Snapshot("invalid");
        var count = group.Items.Count;
        string? skipped = null;
        int seen = 0;
        foreach (var path in paths) {
            if (group.Items.Count >= MaxItems || ++seen > MaxItems) { skipped = "limit"; break; }
            var item = Inspect(path);
            if (item == null) { skipped = "unsupported"; continue; }
            if (group.Items.Any(i => Same(i.Source, item.Source))) { skipped = "duplicate"; continue; }
            group.Items.Add(item);
        }
        if (count == group.Items.Count) return Snapshot(skipped ?? "unsupported");
        return Commit(next, skipped == null ? "ok" : "partial");
    }

    public object Command(string action, string groupId, string id, string name, string target, int index) {
        if (unavailable) return Snapshot();
        var next = Copy();
        var group = next.Find(g => g.Id == groupId);
        if (action is "create" or "rename") {
            name = name?.Trim() ?? "";
            if (!ValidName(name)) return Snapshot("invalid");
            if (next.Any(g => (action == "create" || g != group) && Same(g.Name, name))) return Snapshot("duplicate");
            if (action == "create") {
                if (next.Count >= MaxGroups) return Snapshot("limit");
                next.Add(new(NewId(), name, []));
            } else {
                if (group == null) return Snapshot("invalid");
                next[next.IndexOf(group)] = group with { Name = name };
            }
            return Commit(next);
        }
        if (group == null) return Snapshot("invalid");
        if (action is "delete" or "reorder") {
            next.Remove(group);
            if (action == "reorder") next.Insert(Position(index, next.Count), group);
            return Commit(next);
        }
        var item = group.Items.Find(i => i.Id == id);
        if (item == null) return Snapshot("invalid");
        if (action == "open") return Open(item);
        if (action is not ("move" or "remove")) return Snapshot("invalid");
        group.Items.Remove(item);
        if (action == "move") {
            var to = next.Find(g => g.Id == target);
            if (to == null) return Snapshot("invalid");
            if (to.Items.Count >= MaxItems) return Snapshot("limit");
            if (to.Items.Any(i => Same(i.Source, item.Source))) return Snapshot("duplicate");
            to.Items.Insert(Position(index, to.Items.Count), item);
        }
        return Commit(next);
    }

    static int Position(int index, int count) => index < 0 ? count : Math.Min(index, count);

    // Restrict both the source and any link destination to existing local paths.
    // A reparse point on OneDrive may be a cloud placeholder, not a redirect.
    static bool LocalSyntax(string path) => path is { Length: >= 3 and <= 32767 }
        && char.IsAsciiLetter(path[0]) && path[1] == ':' && path[2] == '\\'
        && !path.AsSpan(2).Contains(':') && !path.Any(UnsafeChar)
        && path.IndexOfAny(['/', '*', '?', '"', '|', '>', '<']) < 0;

    static string? LocalKind(string path) {
        if (!LocalSyntax(path) || new DriveInfo(path[..3]).DriveType is not
            (DriveType.Fixed or DriveType.Removable or DriveType.Ram or DriveType.CDRom)) return null;
        // Check each component in order before touching its children.
        string part = path[..3];
        foreach (var component in path[3..].Split('\\', StringSplitOptions.RemoveEmptyEntries)) {
            if (component.EndsWith(' ') || component.EndsWith('.')) return null;
            part = Path.Combine(part, component);
            var attrs = File.GetAttributes(part);
            if ((attrs & FileAttributes.ReparsePoint) != 0) {
                FileSystemInfo entry = (attrs & FileAttributes.Directory) != 0 ? new DirectoryInfo(part) : new FileInfo(part);
                if (entry.LinkTarget != null) return null;
            }
        }
        if (Directory.Exists(path)) return "folder";
        if (!File.Exists(path)) return null;
        return Path.GetExtension(path).ToLowerInvariant() switch { ".exe" => "app", ".lnk" => "shortcut", _ => null };
    }

    static Link? Inspect(string path) {
        try {
            if (!LocalSyntax(path)) return null;
            var source = Path.TrimEndingDirectorySeparator(Path.GetFullPath(path));
            string? kind = LocalKind(source);
            if (kind == null) return null;
            string destination = source, targetKind = kind;
            if (kind == "shortcut") {
                string? plain = LinkPath(source);
                if (plain == null || !LocalSyntax(plain)) return null;
                destination = Path.TrimEndingDirectorySeparator(Path.GetFullPath(plain));
                var resolved = LocalKind(destination);
                if (resolved is not ("app" or "folder")) return null;
                targetKind = resolved;
            }
            var link = new Link(NewId(), source, destination, kind, targetKind);
            return string.IsNullOrWhiteSpace(Label(link)) ? null : link;
        } catch (Exception ex) when (Expected(ex)) { return null; }
    }

    object Open(Link item) {
        var check = Inspect(item.Source);
        if (check == null || check.Kind != item.Kind || check.TargetKind != item.TargetKind
            || !Same(check.Destination, item.Destination))
            return Snapshot("missing");
        try {
            // No command string, link arguments, working directory or elevation verb.
            launch(new ProcessStartInfo { FileName = check.Destination, UseShellExecute = true, Verb = "open" });
            return Snapshot();
        } catch (Exception ex) when (Expected(ex)) { return Snapshot("error"); }
    }

    // Read a link without searching for moved targets, displaying UI, or invoking
    // the shortcut handler. Only a plain, argument-free local destination qualifies.
    static string? LinkPath(string source) {
        var link = (IShellLinkW)new ShellLink();
        try {
            ((IPersistFile)link).Load(source, 0);
            var text = new StringBuilder(32768);
            if (link.GetArguments(text, text.Capacity) != 0 || text.Length != 0) return null;
            const uint RawPath = 4;
            if (link.GetPath(text, text.Capacity, 0, RawPath) != 0 || text.Length == 0) return null;
            return Environment.ExpandEnvironmentVariables(text.ToString());
        } finally { Marshal.ReleaseComObject(link); }
    }

    [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
    class ShellLink { }

    [ComImport, Guid("000214F9-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellLinkW {
        [PreserveSig] int GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int length, nint find, uint flags);
        void GetIDList();
        void SetIDList();
        void GetDescription();
        void SetDescription();
        void GetWorkingDirectory();
        void SetWorkingDirectory();
        [PreserveSig] int GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder arguments, int length);
    }
}
