# AFRF Living Desk

Three interactive wallpapers for Windows x64. Start the engine in a coastal garage, watch the rain with a cat, or grow a town in the clouds as you finish focus sessions. The studio works offline in English and Persian.

**[Get it free from Microsoft Store](https://apps.microsoft.com/detail/9N4KHK8NSLSP)** · [Download the portable ZIP · v0.1.2](https://github.com/afrfuniverse/afrf-living-desk/releases/download/v0.1.2/AFRF-Living-Desk-0.1.2-win-x64.zip)

[فارسی](README.fa.md) · [Quick start](QuickStart.txt) · [Privacy](PRIVACY.md) · [License](LICENSE.txt) · [Report an issue](https://github.com/afrfuniverse/afrf-living-desk/issues)

[![After Hours in the Windows studio with a cobalt blue car, gold wheels and dusk lighting](release/screenshots/en/01-garage.png)](release/screenshots/en/01-garage.png)

## First launch

1. **Microsoft Store** — Install AFRF Living Desk and select **Open**. If you prefer the **portable ZIP**, extract the entire archive and run `AFRF.LivingDesk.exe` beside the `web` folder. The portable build includes .NET 10 and requires the Microsoft Edge WebView2 Runtime.
2. The first launch opens a muted garage preview. Select **EN** in the top bar for English. Press **M** and click the car to hear it start.
3. Select **Set as wallpaper** to show the scene behind the icons on your primary display. Changes in the studio carry over to the desktop.

With the wallpaper active, closing the studio keeps the scene running. Double-click the tray icon to reopen the studio. Select **Restore previous wallpaper** to remove the live layer, or right-click the tray icon and choose **Quit Living Desk** to exit. Your Windows wallpaper setting stays unchanged.

## Explore the scenes

In **After Hours**, try six paint colours and three wheel finishes. Click the car to toggle the engine. Use **Close garage door** to shut out the evening light.

| Rainlight | Skyhaven |
| --- | --- |
| [![The cat looking up beside the reading lamp](release/screenshots/en/02-rain.png)](release/screenshots/en/02-rain.png) | [![Preview of the completed town with five extra islands](release/screenshots/en/03-sky.png)](release/screenshots/en/03-sky.png) |
| Move the pointer near the cat, click it to put it to sleep, or switch off the lamp. Tap the glass while it rains. A few painted droplets remain at zero rainfall. | Click the windmill to speed it up or the lighthouse to toggle the lights. Choose 5, 10 or 25 minutes and select **Start focus**. Each completed session earns one island, up to five. |

The **Focus timer** saves the session’s end time. Time keeps counting if you switch scenes, pause animation or close the app. Use **Pause** on the timer for breaks. **Preview completed town** shows all five extra islands without changing your progress.

**Sync with system clock** starts enabled. Open [**Schedule**](release/screenshots/en/04-schedule.png) to edit the local start times for all three scenes. The defaults are Dawn at 05:00, Day at 08:00, Dusk at 17:00 and Night at 20:00. Choosing a period sets manual lighting. Turning sync off restores your last manual choice.

## Controls and compatibility

| Studio shortcut | Action |
| --- | --- |
| `1`, `2`, `3` | Select After Hours, Rainlight or Skyhaven |
| `M` | Toggle sound |
| `F`, `Esc` | Toggle fullscreen or leave it |
| `Space` | Pause or resume motion and sound when no button has focus |

- Living Desk runs one instance per Windows session. It opens in preview on each launch and does not add itself to Windows startup.
- Desktop integration depends on Windows Explorer. After Explorer restarts or the primary display changes, you may need to apply the wallpaper again. If desktop clicks are unavailable, use the studio controls.
- **Settings** lets you disable **Desktop interactions**, pause when the foreground window covers the primary display, or reduce motion on battery. The normal target is 30 fps. **Reduce motion on battery** lowers it to 12 fps on battery.

## Build and verify

Use PowerShell on Windows with the .NET 10 SDK. Run these commands from the repository root. The optional lighting tests also require Node.js.

```powershell
dotnet build host/LivingDesk.csproj -c Release
./tools/package.ps1
node --test tools/lighting.test.cjs
```

The build restores dependencies as needed. [The packaging script](tools/package.ps1) creates the portable ZIP under `dist` and verifies every entry against its source using SHA-256. At runtime, the [Windows host](host/Program.cs) maps the bundled `web` folder into WebView2. The [scene engine](web/engine.js) runs locally without an application server or sign-in.

For the native smoke test, launch the built executable with `--verify` from an empty working directory. It uses a temporary WebView2 profile, probes the shell with a blank offscreen window and renders a second view under a test parent. It checks scene changes, lighting, focus timing, audio routing, pause and synchronization without applying a visible wallpaper. It writes screenshots and `verified.txt` or `verify-failure.txt` in the working directory.

## License

© 2026 Alireza Foroughifar (AFRF Universe). **Free for personal and internal business use.** You can build the app for those purposes and share the [official project link](https://github.com/afrfuniverse/afrf-living-desk).

Keep the original credits. You may fork the repository under GitHub's terms, but you may not claim the app as your own. Selling or redistributing original, modified or rebranded copies requires prior written permission, subject to the exceptions in the [full license](LICENSE.txt).

## Credits

The scenes combine original illustrations and alternate poses created with OpenAI ImageGen, hand-positioned layers, animation code and synthesized audio. The project includes the [Vazirmatn font license](web/fonts/OFL.txt). WebView2 and .NET notices accompany the portable build.
