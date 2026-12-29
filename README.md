# AFRF Living Desk 0.3.0

Send ripples across the water beneath the northern lights in **Aurora Cove**, or watch a cat and dog sleep by the fire in **Winter Hearth**. Living Desk brings six interactive wallpapers and seven free Glass widgets to Windows. The studio works offline in English and Persian.

**[Download the portable ZIP · v0.3.0 · Windows x64](https://github.com/afrfuniverse/afrf-living-desk/releases/download/v0.3.0/AFRF-Living-Desk-0.3.0-win-x64.zip)** · **[Get it free from Microsoft Store](https://apps.microsoft.com/detail/9N4KHK8NSLSP)**

Microsoft Store may offer the previous version while the update goes through review and rollout.

[فارسی](README.fa.md) · [Quick start](QuickStart.txt) · [Privacy](PRIVACY.md) · [License](LICENSE.txt) · [Report an issue](https://github.com/afrfuniverse/afrf-living-desk/issues)

[![Winter Hearth with a sleeping dog and kitten, a snowy window and three Glass widgets](release/screenshots/en/08-winter-hearth.png)](release/screenshots/en/08-winter-hearth.png)

**Winter Hearth** · Press **6** and unmute with **M** to hear the fire. Click the window to toggle snow or the fireplace to toggle sparks.

## First launch

Use Windows 10 build 19041 or later on x64 with the Microsoft Edge WebView2 Runtime.

1. Open Living Desk from Start after installing it from Microsoft Store. For the portable build, extract the entire ZIP and run `AFRF.LivingDesk.exe` beside its `web` folder. The ZIP includes .NET 10.
2. On a fresh install, the studio opens in Persian with the garage selected and sound off. Select **EN** at the top for English. Press **5** for Aurora Cove or **6** for Winter Hearth.
3. Open **Widgets** to arrange the cards, then choose **Lock & done**. Select **Set as wallpaper** to show the scene behind the icons on your primary display.

Closing the studio leaves an active wallpaper running. Double-click the tray icon to reopen it. Choose **Restore previous wallpaper** to remove the live layer or right-click the tray icon and choose **Quit Living Desk** to exit. Your Windows wallpaper setting stays unchanged.

## Glass widgets

[![Aurora Cove with Glass widgets and a lighthouse beneath the northern lights](release/screenshots/en/07-aurora-cove.png)](release/screenshots/en/07-aurora-cove.png)

New installations show **Clock**, **Calendar** and **System**. If you already have saved scene settings, open **Widgets** to try your first layout. Select a widget’s button to show or hide it, or select **Hide all** for an unobstructed view.

| Widget | What it shows |
| --- | --- |
| Clock | Your local time, with an optional analog dial and a 12-hour setting |
| Calendar | A Persian or Gregorian month. **Auto** follows the interface language. |
| System | Overall CPU and memory use, plus battery status when available |
| World | The time in two zones you choose |
| Focus | The Skyhaven timer, with controls to start, pause, resume or reset it |
| Memo | A short note stored locally as plain text and visible on your desktop |
| Folder | Counts by file type for one local folder you select |

**Arrange a layout.** Changes save automatically. To keep the original layout, choose **Save as** before editing. The copy includes your memo, so keep confidential information out of it. Drag a card or use the arrow keys while it has focus. Hold **Shift** for larger steps. Adjust colour, tint, frost, neon, corners, size, frame and font. **Style all** copies the look without changing each card’s size or position.

**Browse a folder.** Under **Folder**, select **Choose and browse folder** and then **Choose folder**. The optional, read-only view groups up to 400 top-level entries. Use **Refresh** to check for changes. Names appear only in the studio. Select a row to highlight it in File Explorer. Living Desk does not read file contents, scan subfolders or launch, move or delete files. Choose **Disconnect** to clear the selection. After a full quit, choose a folder again to reconnect.

## Six scenes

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
```

The build restores dependencies as needed. The folder checks use temporary sample files. [The packaging script](tools/package.ps1) creates the portable ZIP under `dist` and verifies every entry against its source using SHA-256. At runtime, the [Windows host](host/Program.cs) maps the bundled `web` folder into WebView2. The [scene engine](web/engine.js) runs locally without an application server or sign-in.

For the native smoke test, launch the built executable with `--verify` from an empty working directory. It uses a temporary WebView2 profile, probes the shell with a blank offscreen window and renders a second view under a test parent. It checks scenes, Glass layouts, lighting, focus timing, audio routing, pause and synchronization without applying a visible wallpaper. It writes screenshots and `verified.txt` or `verify-failure.txt` in the working directory.

The separate `--verify-startup` check exercises sign-in with a temporary shortcut folder and a simulated desktop, including a delayed Explorer shell. It writes `verified-login.txt` on success. Run the two checks one at a time. Neither enables startup on your account.

## License

© 2026 Alireza Foroughifar (AFRF Universe). **Free for personal and internal business use.** You can build the app for those purposes and share the [official project link](https://github.com/afrfuniverse/afrf-living-desk).

Keep the original credits. You may fork the repository under GitHub's terms, but you may not claim the app as your own. Selling or redistributing original, modified or rebranded copies requires prior written permission, subject to the exceptions in the [full license](LICENSE.txt). The Microsoft Store edition follows the terms applicable to that download.

## Credits

The scenes combine original illustrations and alternate poses created with OpenAI ImageGen, hand-positioned layers, animation code and local sound effects. Winter Hearth uses a crackling fire effect created with Sound. AFRF Universe supplied RiFF’s three-second greeting. The project includes the [Vazirmatn font license](web/fonts/OFL.txt). WebView2 and .NET notices accompany the portable build.
