# AFRF Living Desk 0.4.0

Keep a long note beside your calendar and open the apps and folders you use together from one card. Living Desk brings six interactive live wallpapers and eight free Glass widgets to Windows. It works offline in English and Persian.

**[Download the portable ZIP · v0.4.0 · Windows x64](https://github.com/afrfuniverse/afrf-living-desk/releases/download/v0.4.0/AFRF-Living-Desk-0.4.0-win-x64.zip)** · **[Get it free from Microsoft Store](https://apps.microsoft.com/detail/9N4KHK8NSLSP)**

Microsoft Store may offer the previous version while the update goes through review and rollout.

[فارسی](README.fa.md) · [Microsoft Store](https://apps.microsoft.com/detail/9N4KHK8NSLSP) · [Quick start](QuickStart.txt) · [Privacy](PRIVACY.md) · [License](LICENSE.txt) · [Report an issue](https://github.com/afrfuniverse/afrf-living-desk/issues)

[![Searchable desktop notes, project folders and the clock on Aurora Cove](release/screenshots/en/09-organize.png)](release/screenshots/en/09-organize.png)

## First launch

Use Windows 10 build 19041 or later on x64 with the Microsoft Edge WebView2 Runtime.

1. Open Living Desk from Start after installing it from Microsoft Store. For the portable build, extract the entire ZIP and run `AFRF.LivingDesk.exe` beside its `web` folder. The ZIP includes .NET 10.
2. On a fresh install, the studio opens in Persian with the garage selected and sound off. Select **EN** at the top for English. Press **5** for Aurora Cove or **6** for Winter Hearth.
3. Open **Widgets** to arrange the cards, then choose **Lock & done**. Select **Set as wallpaper** to show the scene behind the icons on your primary display.

Closing the studio leaves an active wallpaper running. Double-click the tray icon to reopen it. Choose **Restore previous wallpaper** to remove the live layer or right-click the tray icon and choose **Quit Living Desk** to exit. Your Windows wallpaper setting stays unchanged.

## Glass widgets

**Clock**, **Calendar** and **System** are visible by default. In **Widgets**, select a widget’s button to show or hide it. Select **Hide all** for an unobstructed view.

| Widget | What it shows |
| --- | --- |
| Clock | Your local time, with an optional analog dial and a 12-hour setting |
| Calendar | A Persian or Gregorian month. **Auto** follows the interface language. |
| System | Overall CPU and memory use, plus battery status when available |
| World | The time in two zones you choose |
| Focus | The Skyhaven timer, with controls to start, pause, resume or reset it |
| Notes | One scrollable note at a time, with a searchable list for each layout |
| Groups | A launcher for your own collections of apps, shortcuts and folders |
| Folder | Read-only counts by file type for one local folder you select |

### Use the cards on your desktop

Open **Widgets**, enable **Focus**, **Folder**, **Notes** or **Groups**, then select **Lock & done** and **Set as wallpaper**. Enabling one of these widgets turns on **Desktop controls** for this layout. While the wallpaper is active, cards receive clicks above desktop icons. To reach a covered icon, drag the card by its frame or turn off **Widgets → Desktop controls**. You can still use the studio. The Windows app is required for desktop features.

**Control Focus on the desktop.** Choose 5, 10 or 25 minutes on the card. Use **Start**, **Pause** and **Resume** without opening the studio. The circular arrow resets the session. The timer continues when the studio is hidden and shares progress with Skyhaven.

[![The Focus card on RiFF Orbit](release/screenshots/en/10-focus.png)](release/screenshots/en/10-focus.png)

**Quick controls.** Switch the clock face or its 12-hour setting. Browse calendar months and use **Today** to return. Pick a city in either World row. **Peaks** shows the highest CPU and memory readings seen in this window since monitoring began or the last reset. **Choose folder** and **Refresh** work on the Folder card. **Browse in app** opens the list of filenames in the studio.

**Write and find notes.** Double-click the text to edit it or the blank area inside the note body to start a new note. You can also use the pencil or **＋**. Choose **Save** or press **Ctrl+Enter** in the editor. Text wraps to the card and scrolls to the last line. Open **Notes list** to search, display, edit or delete a note. Each layout holds up to 50 plain-text notes, each with a 16,000-character limit. Your previous memo becomes the first note in the same profile. Notes can be seen during screen sharing.

**Organize apps and folders.** In **Groups**, choose **＋** to name a group. Drop a local folder, an `.exe` app or a simple `.lnk` shortcut onto the group. You can also use **Manage groups → App or shortcut** or **Folder**. A shortcut must point to a local app or folder and have no arguments. Click an item to open it. Only add apps you trust. If a target has moved, remove the reference and add it again.

Drag an item onto another group tab to move it, or onto an item to change its position. In **Manage groups**, use the dropdown or arrows for the same tasks. Groups are shared across layouts, with up to 32 groups and 100 items per group. Removing an item or a group leaves the originals in place.

**Size and arrange cards.** Double-click a frame or select **Size** in **Widgets**. Set width and height independently or turn on **Keep proportions**. The values scale from a 1280 × 720 layout to your screen. Choose **Save** to apply them or **Cancel** to keep the previous size. In the studio, drag a card or use the arrow keys while it has focus. Hold **Shift** for larger steps. **Style all** copies the look without changing each card’s size or position.

Layout changes save automatically. To keep the original layout, choose **Save as** before editing. A copy includes all the notes. Changes to Groups apply across layouts.

**Browse a folder for this session.** In **Folder**, select **Choose and browse folder** and then **Choose folder**. This read-only widget counts up to 400 top-level entries. Use **Refresh** to check for changes. Names appear only in the studio. Select a row to highlight it in File Explorer. Folder does not read file contents, scan subfolders or launch anything. **Disconnect** clears this selection. After a full quit, choose a folder again to reconnect. Your saved **Groups** remain available.

Choose **Tidy up** to arrange cards without resizing them. If space is tight the previous layout stays in place.

## Six scenes

[![Winter Hearth with a sleeping dog and kitten, a snowy window and three Glass widgets](release/screenshots/en/08-winter-hearth.png)](release/screenshots/en/08-winter-hearth.png)

[![Aurora Cove with Glass widgets and a lighthouse beneath the northern lights](release/screenshots/en/07-aurora-cove.png)](release/screenshots/en/07-aurora-cove.png)

| Key | Scene | Try it |
| --- | --- | --- |
| `1` | After Hours | Press **M** to enable sound and click the car to start the engine. Try six paint colours, three wheel finishes and the garage door. |
| `2` | Rainlight | Move the pointer near the cat, click it to let it sleep or switch off the lamp. Tap the glass as the rain falls. |
| `3` | Skyhaven | Click the windmill to speed it up or the lighthouse to toggle the lights. Finish a focus session to earn an island. |
| `4` | RiFF Orbit | Click the visor for the local time or the sky for a shooting star. Play RiFF’s three-second greeting on demand. |
| `5` | Aurora Cove | Click the water for ripples or the lighthouse to toggle its beam. The panel has separate switches for **Lighthouse beam**, **Shimmering water** and **Fireflies**. |
| `6` | Winter Hearth | Click the fireplace to toggle **Rising sparks** or the window to toggle **Falling snow**. Enable **Crackling fire** and app sound to hear the fire. **M** mutes all sound. |

**Focus sessions.** In Skyhaven, select 5, 10 or 25 minutes and choose **Start focus**. Each completed session adds an island, up to five. Viewing the completed town leaves your progress intact. The timer saves its end time, so switching scenes, pausing motion or closing the app leaves the countdown running. Use **Pause** on the timer for breaks.

**Lighting.** All six scenes follow the same local schedule. **Sync with system clock** starts enabled. Open **Schedule** to change the defaults of 05:00 for dawn, 08:00 for day, 17:00 for dusk and 20:00 for night. Choosing a period fixes the lighting. Turning sync off restores the last manual choice.

## Controls and compatibility

The studio shortcuts **1** to **6** follow the table above. **M** toggles audio, **F** toggles fullscreen and **Esc** leaves fullscreen. **Space** pauses or resumes motion and sound when no control has focus.

- **Settings → Start at Windows sign-in** is off by default. If enabled, Windows starts the last selected scene with your saved lighting and sound preferences. RiFF’s greeting stays manual. The editor stays in the tray. Double-click its icon to reopen it. Opening the app manually brings up the editor. Only one instance runs per Windows session.
- Changing startup affects future sign-ins. Restoring the previous wallpaper or quitting only affects this session. The Store edition uses a Windows startup task. The portable edition manages a shortcut for the current user. Turn startup off before moving or deleting the portable folder, then enable it again in the new location. Windows startup settings and administrator policy take precedence.
- Desktop integration depends on Windows Explorer. After Explorer restarts or the primary display changes, you may need to apply the wallpaper again. If desktop clicks are unavailable, use the studio controls.
- **Settings** lets you disable **Desktop interactions**, pause when the foreground window covers the primary display, or reduce motion on battery. The normal target is 30 fps. **Reduce motion on battery** lowers it to 12 fps on battery.

## Build and verify

Use PowerShell on Windows with the .NET 10 SDK. Run these commands from the repository root. The optional JavaScript tests require Node.js.

```powershell
dotnet build host/LivingDesk.csproj -c Release
./tools/package.ps1
node --test tools/lighting.test.cjs tools/glass-layout.test.cjs
dotnet run --project tools/GlassShelfChecks/GlassShelfChecks.csproj -c Release
dotnet run --project tools/GroupChecks/GroupChecks.csproj -c Release
```

The build restores dependencies as needed. The Folder and Groups checks use temporary sample files. Groups tests simulate launches. [The packaging script](tools/package.ps1) creates the portable ZIP under `dist` and verifies every entry against its source using SHA-256. At runtime, the [Windows host](host/Program.cs) maps the bundled `web` folder into WebView2. The [scene engine](web/engine.js) runs locally without an application server or sign-in.

For the native smoke test, launch the built executable with `--verify` from an empty working directory. It uses a temporary WebView2 profile, probes the shell with a blank offscreen window and renders a second view under a test parent. It checks scenes, Glass layouts, lighting, focus timing, audio routing, pause and synchronization without applying a visible wallpaper. It writes screenshots and `verified.txt` or `verify-failure.txt` in the working directory.

The separate `--verify-startup` check exercises sign-in with a temporary shortcut folder and a simulated desktop, including a delayed Explorer shell. It writes `verified-login.txt` on success. Run the two checks one at a time. Neither enables startup on your account.

## License

© 2026 Alireza Foroughifar (AFRF Universe). **Free for personal and internal business use.** You can build the app for those purposes and share the [official project link](https://github.com/afrfuniverse/afrf-living-desk).

Keep the original credits. You may fork the repository under GitHub's terms, but you may not claim the app as your own. Selling or redistributing original, modified or rebranded copies requires prior written permission, subject to the exceptions in the [full license](LICENSE.txt). The Microsoft Store edition follows the terms applicable to that download.

## Credits

The scenes combine original illustrations and alternate poses created with OpenAI ImageGen, hand-positioned layers, animation code, synthesized effects and a three-second RiFF greeting supplied by AFRF Universe. The project includes the [Vazirmatn font license](web/fonts/OFL.txt). WebView2 and .NET notices accompany the portable build.
