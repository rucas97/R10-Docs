import type { Metadata } from 'next';
import Link from 'next/link';
import { DocwizeLogo } from '@/components/DocwizeLogo';

export const metadata: Metadata = {
  title: 'شرایط استفاده | Docwize',
  description: 'شرایط استفاده از سرویس Docwize — حقوق و مسئولیت‌های کاربران.',
};

export default function TermsPage() {
  return (
    <div className="bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 min-h-screen" dir="rtl">
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A]">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <DocwizeLogo className="w-8 h-8 text-gold-500" />
            <span className="font-black text-lg">Docwize</span>
          </Link>
          <Link href="/privacy" className="text-xs font-bold text-brand-cobalt hover:underline">
            حریم خصوصی
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black mb-2">شرایط استفاده</h1>
        <p className="text-xs text-neutral-500 mb-8">آخرین به‌روزرسانی: ۱۴ آذر ۱۴۰۵</p>

        <div className="prose prose-sm max-w-none space-y-6 text-sm leading-relaxed">

          <section>
            <h2 className="text-lg font-bold mb-2">۱. پذیرش شرایط</h2>
            <p>
              با ایجاد حساب کاربری یا استفاده از خدمات Docwize (داک‌وایز)، شما با این شرایط موافقت می‌کنید.
              اگر با این شرایط موافق نیستید، لطفاً از سرویس استفاده نکنید.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۲. واجد شرایط بودن</h2>
            <p>
              برای استفاده از سرویس باید حداقل ۱۸ سال سن داشته باشید و از نظر قانونی توانایی انعقاد قرارداد را داشته باشید.
              اگر از طرف یک سازمان ثبت‌شده ثبت‌نام می‌کنید، تأیید می‌کنید که مجاز به پذیرش این شرایط به نمایندگی از آن سازمان هستید.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۳. حساب کاربری</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>شما مسئول حفظ امنیت شماره موبایل و کدهای یک‌بار مصرف خود هستید.</li>
              <li>هر اقدامی که از حساب شما انجام شود، به مسئولیت شما است.</li>
              <li>در صورت مشاهده دسترسی غیرمجاز، فوراً با پشتیبانی تماس بگیرید.</li>
              <li>ما حق تعلیق یا حذف حساب‌هایی که این شرایط را نقض کنند را برای خود محفوظ می‌داریم.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۴. استفاده مجاز</h2>
            <p className="mb-2">شما متعهد می‌شوید از سرویس برای موارد زیر استفاده نکنید:</p>
            <ul className="list-disc pr-6 space-y-2">
              <li>بارگذاری محتوای غیرقانونی، تهدیدآمیز، توهین‌آمیز یا ناقض حقوق مالکیت فکری دیگران.</li>
              <li>بارگذاری اسنادی که حق قانونی دسترسی به آن‌ها را ندارید.</li>
              <li>تلاش برای نفوذ، آزمایش نفوذ، مهندسی معکوس، یا اخلال در عملکرد سرویس.</li>
              <li>استفاده از ربات‌ها یا ابزارهای خودکار برای استخراج داده یا ایجاد فشار بیش از حد.</li>
              <li>اجاره، فروش، بازتوزیع یا کلاهبرداری از سرویس.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۵. ⚠️ سلب مسئولیت اصلی — اسناد شما</h2>
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3">
              <p className="font-bold text-rose-600 dark:text-rose-400">
                مهم‌ترین نکته‌ای که باید بدانید: Docwize هیچ تضمینی برای حفظ، بازیابی یا عدم از دست رفتن اسناد و فایل‌های شما ارائه نمی‌دهد.
              </p>
              <ul className="list-disc pr-6 space-y-2">
                <li><strong>بدون تضمین پشتیبان‌گیری:</strong> فایل‌ها ممکن است به دلیل خطای سرور، خرابی پایگاه داده، حملات سایبری، قطعی برق، خاتمه همکاری با سرویس‌دهنده‌ها، یا هر دلیل غیرقابل پیش‌بینی دیگر از دست بروند.</li>
                <li><strong>مسئولیت شما:</strong> پیش از بارگذاری، از هر فایل حیاتی یک نسخه پشتیبان در دستگاه شخصی یا فضای ابری خود تهیه کنید.</li>
                <li><strong>مسئولیت ما محدود است:</strong> در قبال از دست رفتن، خسارت، یا تغییر در فایل‌ها و داده‌های شما، هیچ مسئولیت حقوقی یا مالی نمی‌پذیریم.</li>
                <li><strong>فایل‌های حساس:</strong> از بارگذاری اسناد فوق‌محرمانه (مانند مدارک هویتی، اسرار تجاری، داده پزشکی) خودداری کنید، یا پس از پردازش آن‌ها را حذف نمایید.</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۶. ⚠️ سلب مسئولیت درباره خروجی هوش مصنوعی</h2>
            <div className="p-4 rounded-xl bg-gold-500/10 border border-gold-500/30 space-y-2">
              <p className="font-bold">
                پاسخ‌های هوش مصنوعی ممکن است نادرست، ناقص یا گمراه‌کننده باشند.
              </p>
              <ul className="list-disc pr-6 space-y-1">
                <li>خروجی Docwize جایگزین مشاوره حقوقی، پزشکی، مالی یا هر نوع مشاوره تخصصی نیست.</li>
                <li>هر تصمیم مهمی که بر اساس پاسخ‌های هوش مصنوعی می‌گیرید، باید توسط یک متخصص انسانی تأیید شود.</li>
                <li>ما مسئول هیچ خسارت ناشی از اعتماد به خروجی هوش مصنوعی نیستیم.</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۷. اشتراک و پرداخت</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>پلن‌های رایگان و پولی طبق قیمت صفحه پلن‌ها ارائه می‌شوند.</li>
              <li>پرداخت‌ها از طریق درگاه آقای پرداخت انجام می‌شود و غیرقابل بازگشت است، مگر در مواردی که قانون الزام کند.</li>
              <li>در صورت تخلف از این شرایط، ممکن است اشتراک شما بدون بازپرداخت لغو شود.</li>
              <li>قیمت‌ها ممکن است بدون اطلاع قبلی تغییر کنند؛ تغییرات بر دوره‌های قبلاً پرداخت‌شده اثر نمی‌گذارد.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۸. مالکیت فکری</h2>
            <p className="mb-2">
              <strong>مالکیت شما:</strong> محتوایی که بارگذاری می‌کنید متعلق به شما باقی می‌ماند.
              با بارگذاری، به ما مجوز محدود و موقت می‌دهید تا فایل شما را پردازش کنیم و پاسخ تولید نماییم.
            </p>
            <p>
              <strong>مالکیت ما:</strong> کد، طراحی، رابط کاربری، لوگو و برند Docwize متعلق به ما است
              و شما اجازه کپی، تغییر یا بازتوزیع آن‌ها را ندارید.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۹. قطع سرویس</h2>
            <p>
              ما حق توقف، تعلیق، یا تغییر سرویس را در هر زمانی و به هر دلیلی برای خود محفوظ می‌داریم.
              در صورت قطع دائمی سرویس، تلاش می‌کنیم اطلاع‌رسانی کنیم، اما تعهدی برای انتقال داده‌ها وجود ندارد.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۰. محدودیت مسئولیت</h2>
            <p>
              تا حداکثر مجاز قانونی، Docwize و تیم آن در قبال خسارات غیرمستقیم، تبعی، یا از دست رفتن سود، داده، یا فرصت‌های تجاری مسئولیتی ندارند.
              در هر صورت، حداکثر مسئولیت ما به مبلغی که در ۳ ماه اخیر برای سرویس پرداخت کرده‌اید محدود می‌شود.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۱. قانون حاکم</h2>
            <p>
              این شرایط تابع قوانین جمهوری اسلامی ایران است. هر اختلاف از طریق مذاکره حل می‌شود و در صورت عدم توافق،
              مراجع قضایی صالح تهران صالح به رسیدگی هستند.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۲. تغییرات</h2>
            <p>
              ممکن است این شرایط را به‌روزرسانی کنیم. استفاده مستمر از سرویس پس از تغییرات به معنای پذیرش نسخه جدید است.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">۱۳. تماس</h2>
            <p>
              پرسش درباره این شرایط:{' '}
              <a className="text-gold-500 underline" href="mailto:info@docwize.site">info@docwize.site</a>
            </p>
          </section>

        </div>

        <div className="mt-12 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
          <Link href="/" className="text-neutral-500 hover:text-gold-500">← بازگشت به خانه</Link>
          <Link href="/privacy" className="text-brand-cobalt hover:underline">حریم خصوصی</Link>
        </div>
      </main>
    </div>
  );
}
