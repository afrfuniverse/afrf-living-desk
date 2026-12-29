using System.Reflection;
using System.Text.Json;

// Synthetic fixture only. Do not start a picker or ask Explorer to show any file.
using var shelf = new GlassShelf();
const BindingFlags flags = BindingFlags.Instance | BindingFlags.NonPublic;
var root = typeof(GlassShelf).GetField("root", flags)!;
var resolve = typeof(GlassShelf).GetMethod("Resolve", flags)!;
var messages = new Queue<JsonElement>();
void State(object m) => messages.Enqueue(JsonSerializer.SerializeToElement(m));
void Check(bool ok, string description) {
    if (!ok) throw new Exception(description);
    Console.WriteLine("OK " + description);
}
string StateOf(JsonElement m) => m.GetProperty("state").GetString()!;
async Task<JsonElement> Read(string path) {
    root.SetValue(shelf, path);
    var done = new TaskCompletionSource<JsonElement>(TaskCreationOptions.RunContinuationsAsynchronously);
    bool loading = false;
    shelf.Refresh(m => {
        var msg = JsonSerializer.SerializeToElement(m);
        if (StateOf(msg) == "loading") loading = true;
        else done.SetResult(msg);
    });
    var result = await done.Task.WaitAsync(TimeSpan.FromSeconds(8));
    if (!loading) throw new Exception("missing loading");
    return result;
}
var dir = Directory.CreateTempSubdirectory("LD-Shelf-").FullName;
try {
    shelf.Refresh(State);
    Check(StateOf(messages.Dequeue()) == "empty", "no implicit folder");
    Check(StateOf(await Read(dir)) == "ready", "empty selected folder");
    string[] samples = ["نمونه.PDF", "snow.JPG", "app.lnk", "a.7z", "folder", "misc.bin"];
    string[] expected = ["docs", "images", "shortcuts", "archives", "folders", "other"];
    var inner = Directory.CreateDirectory(Path.Combine(dir, "folder")).FullName;
    File.WriteAllText(Path.Combine(inner, "private.txt"), "not indexed");
    foreach (var n in samples.Where(n => n != "folder")) File.WriteAllText(Path.Combine(dir, n), "not published");
    var hidden = Path.Combine(dir, "invisible.txt");
    File.WriteAllText(hidden, "");
    File.SetAttributes(hidden, FileAttributes.Hidden);
    var result = await Read(dir);
    var rows = result.GetProperty("rows").EnumerateArray().ToArray();
    Check(rows.Length == 6 && !result.GetProperty("truncated").GetBoolean(), "first level only, hidden excluded");
    Check(!result.ToString().Contains(Path.GetFileName(dir)) && !result.ToString().Contains("not published"), "no paths or contents sent");
    foreach (var r in rows) {
        var n = r.GetProperty("name").GetString()!;
        if (r.GetProperty("group").GetString() != expected[Array.IndexOf(samples,n)]) throw new Exception("group");
        if ((string?)resolve.Invoke(shelf, [r.GetProperty("id").GetInt32()]) != Path.Combine(dir,n)) throw new Exception("path");
    }
    Check(true, "all groups with valid local IDs");
    var old = rows[0].GetProperty("id").GetInt32();
    result = await Read(dir);
    Check(resolve.Invoke(shelf, [old]) == null && resolve.Invoke(shelf, [-1]) == null, "stale and unknown IDs refused");
    var id = result.GetProperty("rows")[0].GetProperty("id").GetInt32();
    shelf.Clear(State);
    Check(StateOf(messages.Dequeue()) == "empty" && resolve.Invoke(shelf, [id]) == null, "clear removes access");
    Check(StateOf(await Read(@"\\invalid\external")) == "error" && StateOf(await Read("relative")) == "error", "UNC and relative rejected");
    for (int i=0; i<394; i++) File.WriteAllText(Path.Combine(dir,"item"+i),"");
    Check(!(await Read(dir)).GetProperty("truncated").GetBoolean(), "400 entries not truncated");
    File.WriteAllText(Path.Combine(dir,"overflow"),"");
    result = await Read(dir);
    Check(result.GetProperty("rows").GetArrayLength() == 400 && result.GetProperty("truncated").GetBoolean(), "400 limit with overflow");
    // Queue the async continuation as in a desktop message loop, then clear the
    // selection before dispatch. Completed or cancelled reads must stay silent.
    var before = SynchronizationContext.Current;
    var ui = new TestContext();
    try {
        SynchronizationContext.SetSynchronizationContext(ui);
        shelf.Refresh(State);
        shelf.Clear(State);
        ui.Dispatch();
    } finally { SynchronizationContext.SetSynchronizationContext(before); }
    Check(messages.Count == 2 && StateOf(messages.Dequeue()) == "loading"
        && StateOf(messages.Dequeue()) == "empty", "clear during scan never republishes older results");
    shelf.Dispose();
    shelf.Refresh(State);
    Check(messages.Count == 0, "disposal");
} finally {
    // The test only deletes its generated top-level files and its known empty test folder.
    foreach (var file in Directory.EnumerateFiles(dir)) File.Delete(file);
    var sub = Path.Combine(dir,"folder");
    if (Directory.Exists(sub)) {
        File.Delete(Path.Combine(sub,"private.txt"));
        Directory.Delete(sub);
    }
    Directory.Delete(dir);
}

sealed class TestContext : SynchronizationContext {
    readonly System.Collections.Concurrent.BlockingCollection<Action> work = new();
    public override void Post(SendOrPostCallback d, object? state) => work.Add(() => d(state));
    internal void Dispatch() {
        if (!work.TryTake(out var action, TimeSpan.FromSeconds(8))) throw new TimeoutException();
        action();
    }
}
