# AFRF Living Desk 0.4.0 · Privacy

[فارسی](#fa) · [Quick start / راهنمای شروع](QuickStart.txt)

All six wallpapers and eight free Glass widgets work offline. Living Desk requires no account and includes no advertising or analytics. It does not send your files, settings, activity, notes or crash reports to AFRF. It does not fetch weather or request your location.

## What stays on your device

- **Preferences and progress.** The studio and wallpaper share WebView2 local storage. They save the selected scene, language, scene controls, sound and volume, lighting schedule, performance and interaction preferences, focus duration, timer deadline or remaining time, and number of islands earned.
- **Glass layouts and notes.** The app stores the active layout, layout names, widget visibility, position, dimensions, styles, clock and calendar options, time zones, desktop control settings and plain-text notes. It saves the selected note and its list in each layout. **Save as** copies all the notes. Search runs locally. The selected note, group names and item labels can be visible on your desktop and when sharing your screen. Avoid storing confidential information.
- **Desktop controls.** Turning on Notes or Groups enables direct controls for that layout. While your live wallpaper runs, cards can receive clicks, scrolling, typing in their editors and drops on Groups above the desktop icons. To stop direct input and reach icons behind the cards, switch off **Widgets → Desktop controls**. This option is separate from the wallpaper’s pointer effects.
- **Saved Groups.** When you drop or select an app, shortcut or folder, the Windows app checks its local path and type. For a shortcut, it reads the destination and checks for arguments. Only simple local shortcuts to folders and executable apps without arguments qualify. Group names, order, local IDs, source and destination paths and item types are saved locally in `launch-groups.v1.json` in the app profile. All layouts share this file. The card receives names, item types and IDs. Group entries persist after you quit. Adding or removing a reference leaves the original in place. Clicking an item asks Windows to open a rechecked destination. Use only apps you trust. Launched apps follow their own privacy policies and may connect to the internet.
- **System widget.** When active, this widget shows the computer’s overall CPU and memory usage and available battery information. Peak CPU and memory percentages stay in memory for the current view until you reset them or close that view. No usage history is written to disk.
- **Folder widget for this session.** The read-only Folder widget lists up to 400 top-level entries by name, type and extension from a local folder you choose. The panel skips hidden and system entries and symbolic links. It does not read file contents, scan subfolders or move, run or delete anything. The app checks the folder when you select it and when you choose **Refresh**. It does not monitor the folder for changes. Selecting a row asks Windows Explorer to highlight it. Windows may keep its own selection or activity history.
- **Folder selection.** Living Desk keeps the selected path in memory in its Windows host. Item names appear only in the editor and are kept in memory for the current session. The wallpaper shows group counts. Local storage can contain these counts and an indication that the list was truncated. Hiding the widget keeps the selection active. Choose **Disconnect** to clear the selection and counts. Closing the studio while the wallpaper runs keeps the session alive. After a full quit, folder access requires a new selection.
- **Local diagnostics.** If the wallpaper fails to start, the app may write an error message to `desktop-error.log` in its profile. Running the optional `--verify` developer check creates a separate temporary profile and writes app screenshots and test results to the working directory.
- **Live input.** When desktop interactions are enabled and the wallpaper is active, the app checks pointer position and the primary mouse button. It checks the accessibility role at the click location to distinguish empty desktop space from icons. This check reads no icon names and keeps no pointer history. Disable it in **Settings → Desktop interactions**.
- **Windows state.** The app uses the system clock for lighting and focus sessions, display bounds for placement, and battery and session lock status to adjust playback. With **Pause for fullscreen apps** enabled, it checks the foreground window’s bounds and class. It does not record window contents. Lighting uses no location data. Sound effects, including the fireplace crackle, play locally. RiFF plays a bundled voice recording on request. The app uses that recording to animate the mouth and never accesses your microphone.

## Storage and removal

To remove a note, open **Notes list** and confirm **Delete** in every layout containing a copy. To remove an app or folder reference, use **Manage groups** and confirm removal of the item or group. This takes effect in all layouts. Hiding either widget keeps the data. **Disconnect** in Folder clears only the temporary folder selection and counts.

**Optional startup.** The **Start at Windows sign-in** switch in **Settings** is off by default. The Store edition uses a Windows startup task. The portable edition adds a shortcut named `AFRF Living Desk (Portable).lnk` in your own Startup folder. The shortcut contains the app path and the `--startup` argument. Turn the option off before moving or removing the portable folder. This removes its shortcut. If you already removed the portable app, open `shell:startup` in File Explorer and remove only its shortcut. Windows stores this choice separately from wallpaper preferences.

The portable build stores its WebView2 profile in `%LOCALAPPDATA%\AFRF\LivingDesk\WebView`. The settings remain there between runs, even if you move or remove the extracted application folder.

To clear the portable profile, close the app fully. If a wallpaper is active, right-click the tray icon and choose **Quit Living Desk**. Remove only the profile folder shown above. This erases that Windows user’s layouts, notes, saved groups, preferences, timers and earned islands, including data saved by earlier versions in this profile. Files in selected folders stay intact. Files from an optional developer check are separate.

## Other services

RiFF can display the local Windows clock. About links open in your default browser only when selected. The app adds no user identifiers or settings to these links. The destination site handles the browser request under its own privacy policy.

Living Desk uses the installed Microsoft Edge WebView2 Runtime to display bundled files. Windows and WebView2 have their own settings for diagnostics and updates. If you choose to [open a GitHub issue](https://github.com/afrfuniverse/afrf-living-desk/issues), the issue is public. Review screenshots and logs for personal information before posting.

---

<a id="fa"></a>

<div dir="rtl" lang="fa">

## حریم خصوصی AFRF Living Desk نسخهٔ ۰٫۴٫۰

هر شش پس‌زمینه و هر هشت ویجت شیشه‌ای رایگان به‌صورت آفلاین کار می‌کنند. برنامه به حساب کاربری نیازی ندارد و تبلیغ یا ابزار تحلیل رفتار ندارد. فایل‌ها، تنظیمات، فعالیت‌ها، یادداشت‌ها و گزارش خرابی شما به AFRF ارسال نمی‌شوند. برنامه اطلاعات آب‌وهوا را از اینترنت دریافت نمی‌کند و موقعیت مکانی شما را نمی‌خواهد.

### چه اطلاعاتی روی دستگاه می‌ماند؟

- **تنظیمات و پیشرفت.** پنل و پس‌زمینه از فضای ذخیره‌سازی محلی مشترک WebView2 استفاده می‌کنند. محیط انتخابی، زبان، تنظیمات هر صحنه، وضعیت و بلندی صدا، زمان‌بندی نور، گزینه‌های عملکرد و تعامل، مدت نوبت تمرکز، ساعت پایان یا زمان باقی‌مانده و تعداد جزیره‌های به‌دست‌آمده در این فضا ذخیره می‌شوند.
- **چیدمان و یادداشت‌ها.** برنامه چیدمان فعال، نام چیدمان‌ها، وضعیت نمایش، محل، اندازه و ظاهر ویجت‌ها، تنظیمات ساعت و تقویم، مناطق زمانی و وضعیت کنترل روی دسکتاپ را ذخیره می‌کند. یادداشت انتخابی و فهرست یادداشت‌های هر چیدمان به‌صورت متن ساده ذخیره می‌شوند. «ذخیره با نام» همهٔ یادداشت‌های چیدمان را کپی می‌کند. جست‌وجو روی دستگاه انجام می‌شود. یادداشت انتخابی، نام گروه‌ها و نام موارد داخل آن‌ها ممکن است روی دسکتاپ و هنگام اشتراک صفحه دیده شوند. اطلاعات محرمانه را در این بخش‌ها ننویسید.
- **کنترل روی دسکتاپ.** با فعال کردن «یادداشت» یا «گروه‌ها»، کنترل مستقیم برای همان چیدمان روشن می‌شود. تا وقتی پس‌زمینه فعال است، کارت‌ها روی آیکون‌ها به کلیک و پیمایش پاسخ می‌دهند. ویرایشگرها متن تایپ‌شده را می‌گیرند و ویجت گروه‌ها موارد رهاشده را دریافت می‌کند. برای توقف این تعامل و دسترسی به آیکون‌های زیر کارت‌ها، **کنترل روی دسکتاپ** را در **ویجت‌ها** خاموش کنید. این گزینه از تعامل با جلوه‌های پس‌زمینه جداست.
- **گروه‌های ذخیره‌شده.** وقتی برنامه، میان‌بر یا پوشه‌ای را انتخاب می‌کنید یا روی گروه می‌کشید، برنامه مسیر و نوع آن را بررسی می‌کند. در مورد میان‌بر، برنامه مقصد را می‌خواند و وجود آرگومان را بررسی می‌کند. فقط میان‌بر سادهٔ بدون آرگومان به یک پوشه یا برنامهٔ اجرایی محلی پذیرفته می‌شود. نام گروه‌ها، ترتیب، شناسه‌های محلی، مسیر مبدأ و مقصد و نوع موارد در فایل `launch-groups.v1.json` در پروفایل محلی برنامه ذخیره می‌شوند. این فایل بین همهٔ چیدمان‌ها مشترک است. کارت نام‌ها، نوع موارد و شناسه‌ها را دریافت می‌کند. گروه‌ها بعد از خروج باقی می‌مانند. با افزودن یا حذف یک مورد، اصل آن تغییر نمی‌کند. با کلیک روی هر مورد، برنامه مقصد را دوباره بررسی می‌کند و از ویندوز می‌خواهد آن را باز کند. فقط برنامه‌هایی را باز کنید که به آن‌ها اعتماد دارید. برنامه‌های بازشده سیاست حریم خصوصی خود را دارند و ممکن است به اینترنت وصل شوند.
- **ویجت سیستم.** این ویجت هنگام فعالیت، میزان استفاده از پردازنده و حافظهٔ کل سیستم و در صورت دسترسی وضعیت باتری را نشان می‌دهد. بیشترین درصد مصرف پردازنده و حافظه تا بازنشانی یا بسته شدن همان پنجره در حافظهٔ موقت می‌ماند. سابقهٔ مصرف روی دیسک ذخیره نمی‌شود.
- **ویجت پوشه در نشست جاری.** دسترسی به پوشه فقط خواندنی است. با انتخاب یک پوشهٔ محلی، برنامه حداکثر ۴۰۰ مورد از سطح اول آن را با توجه به نام، نوع و پسوند فهرست می‌کند. موارد مخفی، سیستمی و پیوندهای نمادین در فهرست نمی‌آیند. ویجت پوشه محتوای فایل‌ها را نمی‌خواند، وارد زیرپوشه‌ها نمی‌شود و چیزی را اجرا، جابه‌جا یا حذف نمی‌کند. برنامه فقط هنگام انتخاب پوشه و با زدن «تازه‌سازی» فهرست را به‌روز می‌کند و تغییرات پوشه را در پس‌زمینه زیر نظر نمی‌گیرد. انتخاب هر ردیف آن مورد را در اکسپلورر نشان می‌دهد. خود ویندوز ممکن است سابقهٔ انتخاب‌ها یا فعالیت‌ها را نگه دارد.
- **انتخاب موقت پوشه.** برنامه مسیر پوشه را در حافظهٔ بخش ویندوزی خود نگه می‌دارد. نام موارد فقط در پنل و در حافظهٔ همین نشست نگهداری می‌شود. روی پس‌زمینه تعداد هر گروه دیده می‌شود. این تعدادها و نشانهٔ ناقص بودن فهرست ممکن است در فضای محلی ذخیره شوند. پنهان کردن ویجت دسترسی را قطع نمی‌کند. برای پاک کردن انتخاب پوشه و تعدادها، «قطع دسترسی» را بزنید. بستن پنل در زمان اجرای پس‌زمینه، نشست را پایان نمی‌دهد. پس از خروج کامل برای دسترسی مجدد باید دوباره پوشه را انتخاب کنید.
- **گزارش‌های محلی.** اگر برنامه نتواند پس‌زمینه را روی دسکتاپ نمایش دهد، ممکن است پیام خطا را در فایل `desktop-error.log` داخل پروفایل برنامه ثبت کند. آزمایش اختیاری توسعه‌دهندگان با گزینهٔ `--verify` پروفایل موقت جداگانه‌ای می‌سازد و تصاویر برنامه و نتیجهٔ آزمایش را در پوشهٔ کاری ذخیره می‌کند.
- **تعامل با دسکتاپ.** وقتی پس‌زمینه فعال و تعامل روشن است، برنامه موقعیت نشانگر و وضعیت دکمهٔ اصلی ماوس را بررسی می‌کند. برای تشخیص فضای خالی دسکتاپ از آیکون‌ها، نوع عنصر زیر نشانگر را از امکانات دسترس‌پذیری ویندوز می‌پرسد. نام آیکون‌ها را نمی‌خواند و سابقهٔ حرکت نشانگر را نگه نمی‌دارد. می‌توانید **تعامل با پس‌زمینه** را در **تنظیمات** خاموش کنید.
- **وضعیت ویندوز.** برنامه برای نور و تایمر از ساعت سیستم، برای نمایش تصویر از ابعاد و موقعیت نمایشگر و برای تنظیم پخش از وضعیت باتری و قفل بودن ویندوز استفاده می‌کند. اگر **توقف هنگام بازی تمام‌صفحه** روشن باشد، برنامه نوع و محدودهٔ پنجرهٔ فعال را بررسی می‌کند. محتوای پنجره‌ها ضبط نمی‌شود. تنظیم نور به موقعیت مکانی نیاز ندارد. جلوه‌های صوتی از جمله صدای سوختن هیزم روی دستگاه پخش می‌شوند. برنامه با انتخاب شما صدای ضبط‌شدهٔ ریف را از فایل همراه برنامه پخش می‌کند و با همان فایل دهان ریف را حرکت می‌دهد. برنامه به میکروفون دسترسی ندارد.

### محل ذخیره و پاک کردن اطلاعات

برای حذف یادداشت، در هر چیدمانی که نسخه‌ای از آن را دارد، **فهرست یادداشت‌ها** را باز و **حذف** را تأیید کنید. برای حذف مسیر برنامه یا پوشه، در **مدیریت گروه‌ها** حذف مورد یا گروه را تأیید کنید. این تغییر در همهٔ چیدمان‌ها اعمال می‌شود. با پنهان کردن هر یک از این ویجت‌ها، اطلاعات آن باقی می‌ماند. **قطع دسترسی** در ویجت پوشه فقط انتخاب موقت پوشه و تعدادهای مربوط به آن را پاک می‌کند.

گزینهٔ **اجرا هنگام ورود به ویندوز** در **تنظیمات** به‌طور پیش‌فرض خاموش است. نسخهٔ استور از قابلیت اجرای خودکار ویندوز استفاده می‌کند. نسخهٔ قابل‌حمل یک میان‌بر به نام `AFRF Living Desk (Portable).lnk` با مسیر برنامه و آرگومان `--startup` در پوشهٔ آغازین کاربر فعلی می‌سازد. پیش از جابه‌جایی یا حذف پوشه، این گزینه را خاموش کنید تا میان‌بر پاک شود. اگر برنامه را قبلاً حذف کرده‌اید، در فایل اکسپلورر `shell:startup` را باز و فقط میان‌بر همین برنامه را حذف کنید. ویندوز این انتخاب را جدا از تنظیمات تصویر زمینه نگه می‌دارد.

نسخهٔ قابل‌حمل پروفایل WebView2 را در مسیر زیر ذخیره می‌کند. با جابه‌جایی یا حذف پوشهٔ استخراج‌شدهٔ برنامه، این تنظیمات باقی می‌مانند.

</div>

`%LOCALAPPDATA%\AFRF\LivingDesk\WebView`

<div dir="rtl" lang="fa">

برای پاک کردن پروفایل نسخهٔ قابل‌حمل، برنامه را کاملاً ببندید. اگر پس‌زمینه فعال است، روی آیکون کنار ساعت ویندوز راست‌کلیک کنید و **خروج کامل** را بزنید. فقط پوشهٔ پروفایل بالا را حذف کنید. با این کار چیدمان‌ها، یادداشت‌ها، گروه‌های ذخیره‌شده، تنظیمات، تایمر و جزیره‌های به‌دست‌آمدهٔ کاربر فعلی ویندوز، از جمله اطلاعات نسخه‌های قبلی در همین پروفایل، پاک می‌شوند. فایل‌های پوشه‌های انتخابی دست‌نخورده می‌مانند. فایل‌های آزمایش اختیاری توسعه‌دهندگان جداگانه ذخیره می‌شوند.

### سرویس‌های دیگر

ریف می‌تواند ساعت محلی ویندوز را نمایش دهد. پیوندهای «دربارهٔ برنامه» با انتخاب شما در مرورگر پیش‌فرض باز می‌شوند. برنامه هیچ شناسهٔ کاربری یا تنظیمات شخصی به پیوندها اضافه نمی‌کند. وب‌سایت مقصد درخواست مرورگر را طبق سیاست حریم خصوصی خودش پردازش می‌کند.

برنامه برای نمایش فایل‌های همراه خود از Microsoft Edge WebView2 Runtime نصب‌شده روی دستگاه استفاده می‌کند. ویندوز و WebView2 برای عیب‌یابی و به‌روزرسانی تنظیمات جداگانه دارند. اگر از [بخش گزارش مشکل در گیت‌هاب](https://github.com/afrfuniverse/afrf-living-desk/issues) استفاده کنید، نوشته و پیوست‌های شما عمومی خواهند بود. پیش از ارسال تصاویر یا گزارش خطا، اطلاعات شخصی را از آن‌ها بردارید.

</div>
