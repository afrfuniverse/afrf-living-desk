using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;

// Use only generated test files. Intercept the process launcher, including the
// successful-open case, to ensure the tests never start an app or Explorer.
static class Program {
    static int checks;
    static void Check(bool success, string reason) {
        if (!success) throw new Exception(reason);
        checks++;
    }

    static void Shortcut(string link, string path, string arguments = "") {
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true)!)!;
        dynamic shortcut = shell.CreateShortcut(link);
        try {
            shortcut.TargetPath = path;
            shortcut.Arguments = arguments;
            shortcut.Save();
        } finally {
            Marshal.ReleaseComObject(shortcut);
            Marshal.ReleaseComObject(shell);
        }
    }

    [STAThread] static int Main() {
        try { Run(); return 0; }
        catch (Exception ex) { Console.Error.WriteLine(ex); return 1; }
    }

    static void Run() {
        var root = Directory.CreateTempSubdirectory("LD-GroupCheck-").FullName;
        var dir = Directory.CreateDirectory(Path.Combine(root, "پوشه کار")).FullName;
        var profile = Path.Combine(root, "profile");
        var file = Path.Combine(profile, "launch-groups.v1.json");
        var app = Path.Combine(root, "Fake & Test.exe");
        var many = Enumerable.Range(1, 100).Select(i => Path.Combine(root, $"Sample {i}.exe")).ToArray();
        var script = Path.Combine(root, "not-app.cmd");
        var shortcut = Path.Combine(root, "My App.lnk");
        var shortcutArgs = Path.Combine(root, "With Args.lnk");
        var shortcutFolder = Path.Combine(root, "My Folder.lnk");
        var shortcutScript = Path.Combine(root, "Script.lnk");
        var invalid = Path.Combine(root, "Not a shortcut.lnk");
        var starts = new List<ProcessStartInfo>();
        var store = new LaunchGroups(profile, starts.Add);
        JsonElement Reply(object msg, string expected = "ok") {
            var value = JsonSerializer.SerializeToElement(msg);
            var status = value.GetProperty("status").GetString();
            Check(value.GetProperty("type").GetString() == "launchGroups" && expected == status,
                $"Expected {expected}, got {value}");
            Check(!value.ToString().Contains(Path.GetFileName(root)), "paths exposed to web");
            return value.GetProperty("groups");
        }
        JsonElement Command(string action, string group = "", string item = "", string name = "",
            string target = "", int index = -1, string expect = "ok") =>
            Reply(store.Command(action, group, item, name, target, index), expect);
        static string Id(JsonElement item) => item.GetProperty("id").GetString()!;
        static JsonElement Items(JsonElement group) => group.GetProperty("items");
        try {
            File.WriteAllText(app, "not executable");
            File.WriteAllText(script, "");
            File.WriteAllText(invalid, "invalid shortcut");
            Shortcut(shortcut, app);
            Shortcut(shortcutFolder, root);
            Shortcut(shortcutArgs, app, "--untrusted");
            Shortcut(shortcutScript, script);
            Check(Reply(store.Snapshot()).GetArrayLength() == 0 && !Directory.Exists(profile), "empty startup");
            Command("create", name: "  ", expect: "invalid");
            Command("create", name: "test\u202e", expect: "invalid");
            Command("create", name: new string('x', 49), expect: "invalid");
            var first = Id(Command("create", name: "  Test  ")[0]);
            Command("create", name: "test", expect: "duplicate");
            var second = Id(Command("create", name: "درس")[1]);
            Command("rename", first, name: "درس", expect: "duplicate");
            Check(Command("rename", first, name: "دفتر کار")[0].GetProperty("name").GetString() == "دفتر کار", "rename");
            Reply(store.Add("invalid", [dir]), "invalid");
            Reply(store.Add(first, [@"\\invalid\share", @"\\?\C:\", "./test", "shell:appsFolder", "https://example.invalid",
                app + ":stream", script, invalid, shortcutArgs, shortcutScript, Path.Combine(root, "missing.exe")]), "unsupported");
            var items = Items(Reply(store.Add(first, [dir, app, shortcut, shortcutFolder, script]), "partial")[0]);
            Check(items.GetArrayLength() == 4 && items.EnumerateArray().Select(i => i.GetProperty("kind").GetString())
                .SequenceEqual(["folder", "app", "shortcut", "shortcut"]), "local and plain link types");
            Reply(store.Add(first, [app, dir, shortcut]), "duplicate");
            var folderId = Id(items[0]);
            var appId = Id(items[1]);
            var shortcutId = Id(items[2]);
            var linkFolderId = Id(items[3]);
            Check(Id(Items(Command("move", first, appId, target: first, index: 3)[0])[3]) == appId, "reorder item");
            Check(Id(Items(Command("move", first, appId, target: second)[1])[0]) == appId, "move across groups");
            Reply(store.Add(first, [app]));
            Command("move", second, appId, target: first, expect: "duplicate");
            Command("move", second, appId, target: "missing", expect: "invalid");
            Command("remove", first, appId, expect: "invalid");
            Command("open", first, app, expect: "invalid");
            Command("unknown", first, folderId, expect: "invalid");
            Check(Id(Command("reorder", second, index: 0)[0]) == second, "group order");
            store = new LaunchGroups(profile, starts.Add);
            Check(Id(Items(Reply(store.Snapshot())[0])[0]) == appId && starts.Count == 0, "persist ids without opening");
            Command("open", first, folderId);
            Command("open", second, appId);
            Command("open", first, shortcutId);
            Command("open", first, linkFolderId);
            Check(starts.Select(s => s.FileName).SequenceEqual([dir, app, app, root]) &&
                starts.All(s => s.Arguments.Length == 0 && s.ArgumentList.Count == 0 && s.Verb == "open"),
                "explicit exact destination only");
            Shortcut(shortcut, root);
            Command("open", first, shortcutId, expect: "missing");
            Shortcut(shortcut, app, "-changed");
            Command("open", first, shortcutId, expect: "missing");
            File.Move(app, app + ".held");
            Command("open", second, appId, expect: "missing");
            Directory.CreateDirectory(app);
            Shortcut(shortcut, app);
            Command("open", first, shortcutId, expect: "missing");
            Directory.Delete(app);
            File.Move(app + ".held", app);
            Check(starts.Count == 4, "modified or missing entries denied");
            using (var locked = File.Open(file, FileMode.Open, FileAccess.Read, FileShare.Read)) {
                var existing = Command("delete", second, expect: "error");
                Check(existing.GetArrayLength() == 2 && Id(existing[0]) == second, "save error preserves state");
            }
            Check(Items(Command("remove", second, appId)[0]).GetArrayLength() == 0, "remove reference");
            foreach (var path in many) File.WriteAllText(path, "fixture only");
            Check(Items(Reply(store.Add(second, many))[0]).GetArrayLength() == 100, "100 references accepted");
            Reply(store.Add(second, [dir]), "limit");
            Command("move", first, folderId, target: second, expect: "limit");
            Check(Id(Items(Reply(store.Snapshot())[1])[0]) == folderId, "full target leaves source intact");
            Command("delete", first);
            Command("delete", second);
            Check(File.ReadAllText(app) == "not executable" && Directory.Exists(dir) && File.Exists(shortcut), "originals unchanged");
            for (var i = 0; i < 32; ++i) Command("create", name: "group " + i);
            Command("create", name: "overflow", expect: "limit");
            File.WriteAllText(file, "{broken");
            store = new LaunchGroups(profile, starts.Add);
            Reply(store.Snapshot(), "unavailable");
            Command("create", name: "do not overwrite", expect: "unavailable");
            Check(File.ReadAllText(file) == "{broken", "corrupt file preserved");
            Console.WriteLine($"PASS {checks} checks (injected launcher, zero real launches)");
        } finally {
            foreach (var path in many) File.Delete(path);
            if (Directory.Exists(app)) Directory.Delete(app);
            foreach (var path in new[] { file, app, app + ".held", script, invalid, shortcut, shortcutArgs,
                shortcutFolder, shortcutScript }) File.Delete(path);
            if (Directory.Exists(profile)) Directory.Delete(profile);
            Directory.Delete(dir);
            Directory.Delete(root);
        }
    }
}
