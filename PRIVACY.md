# AFRF Living Desk privacy

[فارسی](#fa) · [English guide](README.md) · [راهنمای فارسی](README.fa.md) · [Quick start](QuickStart.txt)

This notice covers AFRF Living Desk versions 0.1.2 and 0.2.0 for Windows. The app runs locally, requires no account and includes no advertising, analytics or automatic crash reporting to AFRF. The app does not send your settings, activity or focus history to AFRF.

## What stays on your device

- **Preferences and progress.** The studio and wallpaper share WebView2 local storage. They save the selected scene, language, scene controls, sound and volume, lighting schedule, performance and interaction preferences, focus duration, timer deadline or remaining time, and number of islands earned.
- **Local diagnostics.** If the wallpaper fails to attach, the app may write an error message to `desktop-error.log` in its profile. Running the optional `--verify` developer check creates a separate temporary profile and writes app screenshots and test results to the working directory.
- **Live input.** When desktop interactions are enabled and the wallpaper is active, the app checks pointer position and the primary mouse button. It checks the accessibility role at the click location to distinguish empty desktop space from icons. It keeps no pointer history and reads no desktop item names. Disable this in **Settings → Desktop interactions**.
- **Windows state.** The app uses the system clock for lighting and focus sessions, display bounds for placement, and battery and session lock status to adjust playback. With **Pause for fullscreen apps** enabled, it checks the foreground window’s bounds and class. It does not record window contents. Lighting uses no location data. The app generates sound effects locally and never accesses your microphone. In version 0.2.0, RiFF plays a bundled voice recording on request and uses it to animate the mouth.

## Storage and removal

**Optional startup in 0.2.0.** Automatic startup at Windows sign-in is off by default. If you enable it, the Store edition uses a Windows startup task. The portable edition adds a shortcut named `AFRF Living Desk (Portable).lnk` in your own Startup folder. The shortcut contains the app path and the `--startup` argument. Turn the option off before moving or removing the portable folder. This removes its shortcut. If you already removed the portable app, open `shell:startup` in File Explorer and remove only its shortcut. Windows stores this choice separately from wallpaper preferences.

The portable build stores its WebView2 profile in `%LOCALAPPDATA%\AFRF\LivingDesk\WebView`. The settings remain there between runs, even if you move or remove the extracted application folder.

To clear the portable profile, close the app fully. If a wallpaper is active, right-click the tray icon and choose **Quit Living Desk**. Remove only the profile folder shown above. This resets all preferences, timers and earned islands for that Windows user. Files from an optional developer check are separate.

## Other services

In version 0.2.0, RiFF can display the local Windows clock. Links in the new About section open in your default browser only when selected. The app adds no user identifiers or settings to these links. The destination site handles the browser request under its own privacy policy.

Living Desk uses the installed Microsoft Edge WebView2 Runtime to display bundled files. Windows and WebView2 have their own settings for diagnostics and updates. If you choose to [open a GitHub issue](https://github.com/afrfuniverse/afrf-living-desk/issues), the issue is public. Review screenshots and logs for personal information before posting.

---

<a id="fa"></a>

<div dir="rtl" lang="fa">

## حریم خصوصی در AFRF Living Desk

این توضیحات مربوط به نسخه‌های ۰٫۱٫۲ و ۰٫۲٫۰ برنامه برای ویندوز است. برنامه روی دستگاه شما اجرا می‌شود و به حساب کاربری نیاز ندارد. برنامه تبلیغات و ابزار تحلیل رفتار کاربر ندارد و گزارش خرابی را به‌طور خودکار برای AFRF نمی‌فرستد. تنظیمات، فعالیت‌ها و سابقهٔ تمرکز شما نیز به AFRF ارسال نمی‌شوند.

### چه اطلاعاتی روی دستگاه می‌ماند؟

- **تنظیمات و پیشرفت.** پنل و پس‌زمینه از فضای ذخیره‌سازی محلی مشترک WebView2 استفاده می‌کنند. محیط انتخابی، زبان، تنظیمات هر صحنه، وضعیت و بلندی صدا، زمان‌بندی نور، گزینه‌های عملکرد و تعامل، مدت نوبت تمرکز، ساعت پایان یا زمان باقی‌مانده و تعداد جزیره‌های به‌دست‌آمده در این فضا ذخیره می‌شوند.
- **گزارش‌های محلی.** اگر برنامه نتواند پس‌زمینه را روی دسکتاپ نمایش دهد، ممکن است پیام خطا را در فایل `desktop-error.log` داخل پروفایل برنامه ثبت کند. آزمایش اختیاری توسعه‌دهندگان با گزینهٔ `--verify` پروفایل موقت جداگانه‌ای می‌سازد و تصاویر برنامه و نتیجهٔ آزمایش را در پوشهٔ کاری ذخیره می‌کند.
- **تعامل با دسکتاپ.** وقتی پس‌زمینه فعال و تعامل روشن است، برنامه موقعیت نشانگر و وضعیت دکمهٔ اصلی ماوس را بررسی می‌کند. برای تشخیص فضای خالی دسکتاپ از آیکون‌ها، نوع عنصر زیر نشانگر را از امکانات دسترس‌پذیری ویندوز می‌پرسد. نام آیکون‌ها را نمی‌خواند و سابقهٔ حرکت نشانگر را نگه نمی‌دارد. می‌توانید **تعامل با پس‌زمینه** را در **تنظیمات** خاموش کنید.
- **وضعیت ویندوز.** برنامه برای نور و تایمر از ساعت سیستم، برای نمایش تصویر از ابعاد و موقعیت نمایشگر و برای تنظیم پخش از وضعیت باتری و قفل بودن ویندوز استفاده می‌کند. اگر **توقف هنگام بازی تمام‌صفحه** روشن باشد، برنامه نوع و محدودهٔ پنجرهٔ فعال را بررسی می‌کند. محتوای پنجره‌ها ضبط نمی‌شود. تنظیم نور به موقعیت مکانی نیاز ندارد. افکت‌های صوتی روی دستگاه تولید می‌شوند. در نسخهٔ ۰٫۲٫۰، با انتخاب شما صدای ضبط‌شدهٔ ریف از فایل همراه برنامه پخش می‌شود و حرکت دهان ریف با همان صدا هماهنگ می‌شود. برنامه به میکروفون دسترسی ندارد.

### محل ذخیره و پاک کردن اطلاعات

**اجرای خودکار در نسخهٔ ۰٫۲٫۰** اختیاری است و به‌طور پیش‌فرض خاموش است. اگر آن را فعال کنید، نسخهٔ استور از قابلیت اجرای خودکار ویندوز استفاده می‌کند. نسخهٔ قابل‌حمل یک میان‌بر به نام `AFRF Living Desk (Portable).lnk` با مسیر برنامه و آرگومان `--startup` در پوشهٔ آغازین کاربر فعلی می‌سازد. پیش از جابه‌جایی یا حذف پوشه، این گزینه را خاموش کنید تا میان‌بر پاک شود. اگر برنامه را قبلاً حذف کرده‌اید، در فایل اکسپلورر `shell:startup` را باز و فقط میان‌بر همین برنامه را حذف کنید. ویندوز این انتخاب را جدا از تنظیمات تصویر زمینه نگه می‌دارد.

نسخهٔ قابل‌حمل پروفایل WebView2 را در مسیر زیر ذخیره می‌کند. با جابه‌جایی یا حذف پوشهٔ استخراج‌شدهٔ برنامه، این تنظیمات باقی می‌مانند.

</div>

`%LOCALAPPDATA%\AFRF\LivingDesk\WebView`

<div dir="rtl" lang="fa">

برای پاک کردن پروفایل نسخهٔ قابل‌حمل، برنامه را کاملاً ببندید. اگر پس‌زمینه فعال است، روی آیکون کنار ساعت ویندوز راست‌کلیک کنید و **خروج کامل** را بزنید. فقط پوشهٔ پروفایل بالا را حذف کنید. با این کار همهٔ تنظیمات، تایمر و جزیره‌های به‌دست‌آمده برای کاربر فعلی ویندوز پاک می‌شوند. فایل‌های آزمایش اختیاری توسعه‌دهندگان جداگانه ذخیره می‌شوند.

### سرویس‌های دیگر

در نسخهٔ ۰٫۲٫۰، ریف می‌تواند ساعت محلی ویندوز را نمایش دهد. پیوندهای بخش تازهٔ «دربارهٔ برنامه» با انتخاب شما در مرورگر پیش‌فرض باز می‌شوند. برنامه هیچ شناسهٔ کاربری یا تنظیمات شخصی به پیوندها اضافه نمی‌کند. وب‌سایت مقصد درخواست مرورگر را طبق سیاست حریم خصوصی خودش پردازش می‌کند.

برنامه برای نمایش فایل‌های همراه خود از Microsoft Edge WebView2 Runtime نصب‌شده روی دستگاه استفاده می‌کند. ویندوز و WebView2 برای عیب‌یابی و به‌روزرسانی تنظیمات جداگانه دارند. اگر از [بخش گزارش مشکل در گیت‌هاب](https://github.com/afrfuniverse/afrf-living-desk/issues) استفاده کنید، نوشته و پیوست‌های شما عمومی خواهند بود. پیش از ارسال تصاویر یا گزارش خطا، اطلاعات شخصی را از آن‌ها بردارید.

</div>
