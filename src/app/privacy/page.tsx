import type { Metadata } from 'next';
import Link from 'next/link';
import { DocwizeLogo } from '@/components/DocwizeLogo';

export const metadata: Metadata = {
  title: 'سیاست حفظ حریم خصوصی | Docwize',
  description: 'سیاست حفظ حریم خصوصی Docwize — نحوه جمع‌آوری، استفاده و حفاظت از داده‌های شما.',
};

export default function PrivacyPage() {
  return (
    <div className="bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 min-h-screen" dir="rtl">
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A]">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <DocwizeLogo className="w-8 h-8 text-gold-500" />
            <span className="font-black text-lg">Docwize</span>
          </Link>
          <Link href="/terms" className="text-xs font-bold text-brand-cobalt hover:underline">
            شرایط استفاده
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black mb-2">سیاست حفظ حریم خصوصی</h1>
        <p className="text-xs text-neutral-500 mb-8">آخرین به‌روزرسانی: ۱۴ آذر ۱۴۰۵</p>

        <div className="prose prose-sm max-w-none space-y-6 text-sm leading-relaxed">

          <section>
            <h2 className="text-lg font-bold mb-2">۱. مقدمه</h2>
            <p>
              داک‌وایز (Docwize) که در این سند «ما»، «سرویس» یا «پلتفرم» نامیده می‌شود، به حریم خصوصی کاربران خود احترام می‌گذارد.
              این سیاست توضیح می‌دهد که چه داده‌هایی جمع‌آوری می‌کنیم، چگونه از آن‌ها استفاده می‌کنیم، با چه اشخاص ثالثی به اشتراک می‌گذاریم،
              و شما چه حقوقی نسبت به داده‌های خود دارید. استفاده از سرویس به معنای پذیرش این سیاست است.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۲. داده‌هایی که جمع‌آوری می‌کنیم</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li><strong>اطلاعات حساب:</strong> شماره موبایل، ایمیل (در صورت ورود با گوگل)، و نام نمایشی.</li>
              <li><strong>فایل‌های بارگذاری‌شده:</strong> اسناد PDF، Word، Excel، PowerPoint، تصاویر و فایل‌های متنی که شما آپلود می‌کنید.</li>
              <li><strong>متن استخراج‌شده:</strong> محتوای متنی استخراج‌شده از فایل‌ها برای پردازش توسط هوش مصنوعی.</li>
              <li><strong>گفتگوها:</strong> پیام‌هایی که در چت یا پروژه ارسال می‌کنید و پاسخ‌های تولیدشده.</li>
              <li><strong>اطلاعات پرداخت:</strong> تاریخچه تراکنش‌ها و کد رهگیری (اطلاعات کارت بانکی نزد درگاه آقای پرداخت ذخیره می‌شود و به ما منتقل نمی‌شود).</li>
              <li><strong>داده‌های فنی:</strong> نوع مرورگر، سیستم‌عامل، آدرس IP، و لاگ‌های خطا برای بهبود پایداری.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۳. نحوه استفاده از داده‌ها</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>ارائه، نگهداری و بهبود عملکرد سرویس.</li>
              <li>پردازش اسناد و تولید پاسخ‌های هوش مصنوعی با استفاده از سرویس‌های Gemini و Groq.</li>
              <li>احراز هویت و ارسال کد یک‌بار مصرف (OTP) از طریق پیامک یا پیام‌رسان بله.</li>
              <li>مدیریت اشتراک، صورت‌حساب و پشتیبانی.</li>
              <li>تشخیص سوءاستفاده، حفظ امنیت و رعایت الزامات قانونی.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۴. اشخاص ثالث و پردازش‌گرهای داده</h2>
            <p className="mb-2">برای ارائه سرویس، از پردازش‌گرهای زیر استفاده می‌کنیم:</p>
            <ul className="list-disc pr-6 space-y-2">
              <li><strong>Supabase:</strong> ذخیره‌سازی پایگاه داده و فایل‌ها (رمزنگاری‌شده در حالت استراحت).</li>
              <li><strong>Vercel:</strong> میزبانی وب‌اپلیکیشن و اجرای کد سمت سرور.</li>
              <li><strong>Google Gemini و Groq:</strong> پردازش زبان طبیعی. محتوای فایل و پیام شما برای تولید پاسخ به این سرویس‌ها ارسال می‌شود.</li>
              <li><strong>سرویس پیامک فراز و پیام‌رسان بله:</strong> ارسال کد یک‌بار مصرف.</li>
              <li><strong>درگاه پرداخت آقای پرداخت:</strong> پردازش تراکنش‌های مالی.</li>
              <li><strong>Google Drive (اختیاری):</strong> در صورت اتصال پروژه به Google Drive، تنها فایل‌های انتخابی شما خوانده می‌شوند.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۵. استفاده از Google API Services</h2>
            <p className="p-4 rounded-xl bg-gold-500/10 border border-gold-500/30 text-sm">
              Docwize's use and transfer to any other app of information received from Google APIs will adhere to the{' '}
              <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
            <p className="mt-2">
              دسترسی Google Drive فقط برای خواندن فایل‌هایی است که شما به‌صورت دستی برای وارد کردن به پروژه انتخاب می‌کنید.
              ما فایل‌های Drive شما را مرور نمی‌کنیم، به اشتراک نمی‌گذاریم، یا به فروش نمی‌رسانیم.
              فایل‌های Drive تنها برای ارائه قابلیت تحلیل و خلاصه‌سازی در همان پروژه استفاده می‌شوند.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۶. ⚠️ سلب مسئولیت درباره از دست رفتن اسناد</h2>
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
              <p className="font-bold text-rose-600 dark:text-rose-400">
                توجه: داک‌وایز هیچ تضمینی برای حفظ دائمی یا بازیابی اسناد و فایل‌های شما ارائه نمی‌دهد.
              </p>
              <ul className="list-disc pr-6 space-y-1">
                <li>ممکن است به دلیل خطای فنی، خرابی سرور، حملات سایبری، خاتمه سرویس یا هر دلیل دیگر، فایل‌های شما از دست بروند.</li>
                <li>ما در قبال هرگونه خسارت مستقیم یا غیرمستقیم ناشی از از دست رفتن داده‌ها، هیچ مسئولیتی نمی‌پذیریم.</li>
                <li>قبل از بارگذاری، از اسناد حیاتی خود یک نسخه پشتیبان در دستگاه یا فضای ابری شخصی تهیه کنید.</li>
                <li>پس از اتمام پردازش، توصیه می‌شود فایل‌های حساس را از پلتفرم حذف کنید.</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۷. مدت نگهداری</h2>
            <p>
              فایل‌ها و گفتگوها تا زمانی که حساب کاربری شما فعال است یا خودتان آن‌ها را حذف کنید نگه‌داری می‌شوند.
              پس از حذف حساب، داده‌های شما حداکثر تا ۳۰ روز از پایگاه داده اصلی و نسخه‌های پشتیبان حذف می‌شوند.
              لاگ‌های امنیتی ممکن است برای مدت بیشتری به‌منظور رعایت الزامات قانونی نگه‌داری شوند.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۸. حقوق شما</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>حق دسترسی به داده‌های خود از طریق پنل کاربری.</li>
              <li>حق حذف فایل‌ها یا کل حساب.</li>
              <li>حق دریافت خروجی داده‌ها (درخواست از طریق پشتیبانی).</li>
              <li>حق قطع اتصال Google Drive و لغو دسترسی از{' '}
                <a className="underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">myaccount.google.com/permissions</a>.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۹. امنیت</h2>
            <p>
              انتقال داده‌ها از طریق HTTPS محافظت می‌شود و داده‌ها در حالت استراحت توسط Supabase رمزنگاری می‌شوند.
              با این حال، هیچ سامانه‌ای صددرصد ایمن نیست و ما نمی‌توانیم نفوذ کامل را تضمین کنیم.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۰. تغییرات در این سیاست</h2>
            <p>
              ممکن است این سیاست را به‌روزرسانی کنیم. تاریخ بالای صفحه نشان‌دهنده آخرین بازبینی است.
              استفاده مستمر از سرویس پس از به‌روزرسانی به معنای پذیرش نسخه جدید است.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۱. تماس</h2>
            <p>
              برای هر پرسش درباره این سیاست، با ایمیل{' '}
              <a className="text-gold-500 underline" href="mailto:info@docwize.site">info@docwize.site</a>{' '}
              با ما در تماس باشید.
            </p>
          </section>

        </div>

        <div className="mt-12 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
          <Link href="/" className="text-neutral-500 hover:text-gold-500">← بازگشت به خانه</Link>
          <Link href="/terms" className="text-brand-cobalt hover:underline">شرایط استفاده</Link>
        </div>
      </main>
    </div>
  );
}
