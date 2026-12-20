import Link from 'next/link';
import { db, hydrateSources, type SourceRow } from '@/lib/db';
import { visitStats } from '@/lib/durable';
import { currentAdmin, ensureAdmin } from '@/lib/auth';
import { LICENSE_LABELS, type LicenseBasis } from '@/lib/sources';
import { addSourceAction, deleteSourceAction, discoverAction, editSourceAction, loginAction, logoutAction, recheckAction, recheckAllAction, setPrimaryAction, toggleSourceAction } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'لوحة التحكم', robots: { index: false, follow: false } };

type Row = SourceRow & { title_name: string };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; msg?: string; n?: string }>;
}) {
  ensureAdmin();
  await hydrateSources();
  const admin = await currentAdmin();
  const sp = await searchParams;

  if (!admin) {
    return (
      <div className="mx-auto max-w-md px-6 py-20">
        <h1 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-white">لوحة تحكم MOVIXA</h1>
        <p className="mt-2 text-[13px] text-muted">دخول المشرف لإدارة مصادر التشغيل.</p>
        {sp.error ? (
          <p className="mt-4 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-[12.5px] text-brand">
            بيانات الدخول غير صحيحة.
          </p>
        ) : null}
        <form action={loginAction} className="mt-6 space-y-3">
          <input name="username" placeholder="اسم المستخدم" defaultValue="admin" className="h-11 w-full rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" />
          <input name="password" type="password" placeholder="كلمة المرور" className="h-11 w-full rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" />
          <button className="h-11 w-full rounded-xl bg-gradient-to-l from-brand to-brand-2 text-[14px] font-semibold text-white">
            دخول
          </button>
        </form>
        <p className="mt-4 text-[11.5px] leading-6 text-muted/70">
          كلمة المرور تُضبط في متغير البيئة MOVIXA_ADMIN_PASSWORD على الخادم، ولا تُخزَّن كنص صريح في قاعدة البيانات.
        </p>
      </div>
    );
  }

  const sources = db()
    .prepare(
      `SELECT s.*, t.title AS title_name FROM sources s JOIN titles t ON t.id = s.title_id
       ORDER BY s.status = 'ok' DESC, s.rank DESC LIMIT 200`
    )
    .all() as Row[];
  const stats = db()
    .prepare(
      `SELECT
        (SELECT count(*) FROM sources) AS total,
        (SELECT count(*) FROM sources WHERE status='ok') AS ok,
        (SELECT count(*) FROM sources WHERE status='broken') AS broken,
        (SELECT count(*) FROM sources WHERE status='rejected') AS rejected,
        (SELECT count(*) FROM views) AS views,
        (SELECT count(*) FROM titles) AS titles`
    )
    .get() as Record<string, number>;
  const visits = await visitStats();
  const titles = db().prepare('SELECT id, title, kind FROM titles ORDER BY title LIMIT 400').all() as {
    id: string;
    title: string;
    kind: string;
  }[];

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-8 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-white">لوحة التحكم</h1>
          <p className="mt-1 text-[12.5px] text-muted">إدارة مصادر التشغيل — كل مصدر يُفحص قبل الحفظ.</p>
        </div>
        <div className="flex items-center gap-2">
          <form action={recheckAllAction}>
            <button className="h-10 rounded-full border border-line px-4 text-[12.5px] text-fog hover:border-white/25">
              إعادة فحص الكل
            </button>
          </form>
          <form action={logoutAction}>
            <button className="h-10 rounded-full border border-line px-4 text-[12.5px] text-muted hover:text-fog">خروج</button>
          </form>
        </div>
      </div>

      {sp.msg ? (
        <p className="mt-4 rounded-xl border border-line bg-white/[0.04] px-3 py-2 text-[12.5px] text-fog">
          {sp.msg === 'saved' && 'تم فحص المصدر وحفظه كمصدر يعمل.'}
          {sp.msg === 'rejected' && 'تم رفض المصدر: لم يجتز الفحص أو لا يسمح بالعرض/التضمين.'}
          {sp.msg === 'checked' && 'تم إعادة فحص المصدر وتحديث حالته.'}
          {sp.msg === 'rechecked' && `تم فحص ${sp.n ?? ''} مصدرًا.`}
          {sp.msg === 'missing' && 'بيانات ناقصة.'}
          {sp.msg === 'discovered' && `تم الاكتشاف: ${sp.n ?? 0} مصدرًا مرخّصًا اجتاز الفحص وحُفظ.`}
          {sp.msg === 'stopped' && 'تم إيقاف المصدر — لن يظهر في المشغل.'}
          {sp.msg === 'enabled' && 'تم تشغيل المصدر.'}
          {sp.msg === 'primary' && 'تم تعيين المصدر أساسيًا لهذا العمل/الحلقة.'}
          {sp.msg === 'deleted' && 'تم حذف المصدر.'}
          {sp.msg === 'edited' && 'تم تحديث المصدر (وأُعيد فحصه إن تغيّر الرابط).'}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-6">
        {[
          ['مصادر', stats.total],
          ['تعمل', stats.ok],
          ['معطلة', stats.broken],
          ['مرفوضة', stats.rejected],
          ['مشاهدات', stats.views],
          ['أعمال', stats.titles],
        ].map(([label, value]) => (
          <div key={String(label)} className="bg-ink-2/80 px-4 py-3.5 text-center">
            <div className="text-[18px] font-bold text-fog">{String(value)}</div>
            <div className="mt-0.5 text-[11px] text-muted">{label}</div>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-surface/50 p-5">
        <h2 className="text-[14px] font-semibold text-fog">الزيارات</h2>
        {visits ? (
          <>
            <p className="mt-1 text-[12px] leading-6 text-muted">
              الزيارة تُحسب مرة لكل صفحة في الجلسة، والجلسة معرّف عشوائي في كوكي أول طرف، ولا يُخزَّن أي شيء آخر عن الزائر.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-6">
              {[
                ['اليوم: جلسات', visits.todaySessions],
                ['اليوم: مشاهدات', visits.todayViews],
                ['اليوم: تشغيل', visits.todayPlays],
                ['الإجمالي: جلسات', visits.totalSessions],
                ['الإجمالي: مشاهدات', visits.totalViews],
                ['الإجمالي: تشغيل', visits.totalPlays],
              ].map(([label, value]) => (
                <div key={String(label)} className="bg-ink-2/80 px-4 py-3.5 text-center">
                  <div className="text-[18px] font-bold text-fog">{String(value)}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{label}</div>
                </div>
              ))}
            </div>
            {visits.days.length ? (
              <div className="mt-4 space-y-1 text-[12px] text-muted">
                {visits.days.slice(0, 7).map((d) => (
                  <div key={d.day} className="flex justify-between border-b border-line/60 pb-1">
                    <span>{d.day}</span>
                    <span className="text-fog">{d.sessions} جلسة · {d.views} مشاهدة</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[12px] text-muted">لا زيارات مسجّلة بعد.</p>
            )}
          </>
        ) : (
          <p className="mt-1 text-[12px] leading-6 text-muted">عدّاد الزيارات غير متصل بقاعدة البيانات بعد.</p>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-surface/50 p-5">
        <h2 className="text-[14px] font-semibold text-fog">اكتشاف تلقائي</h2>
        <p className="mt-1 text-[12px] leading-6 text-muted">
          يبحث داخل المصادر المسموح بها فقط، ويفرّق بين رابط الصفحة ورابط المشغّل ورابط الملف، ولا يحفظ إلا رابط
          مشغّل أو ملف فيديو بعد اجتياز الفحص.
        </p>
        <form action={discoverAction} className="mt-4 flex flex-wrap gap-3">
          <input name="titleId" list="titles" placeholder="معرّف العمل" className="h-11 flex-1 rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" required />
          <button className="h-11 rounded-xl border border-brand/50 bg-brand/12 px-5 text-[13px] font-semibold text-brand">
            ابحث عن مصادر
          </button>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-surface/50 p-5">
        <h2 className="text-[14px] font-semibold text-fog">إضافة مصدر</h2>
        <p className="mt-1 text-[12px] leading-6 text-muted">
          يُفحص الرابط أولًا (النوع، الاستجابة، إمكانية التضمين، الجودة، السرعة) ولا يُحفظ كمصدر يعمل إلا إذا اجتاز الفحص.
          المصادر غير المرخّصة تُرفض بحسب سياسة الاستخدام.
        </p>
        <form action={addSourceAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="titleId" list="titles" placeholder="معرّف العمل (title id)" className="h-11 rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" required />
          <datalist id="titles">
            {titles.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </datalist>
          <input name="episodeId" placeholder="معرّف الحلقة (اختياري)" className="h-11 rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" />
          <input name="url" placeholder="https://… رابط MP4 / HLS / DASH / مشغّل يسمح بالتضمين" className="h-11 rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog sm:col-span-2" required />
          <select name="basis" className="h-11 rounded-xl border border-line bg-white/[0.04] px-3 text-sm text-fog">
            {(Object.keys(LICENSE_LABELS) as LicenseBasis[]).map((b) => (
              <option key={b} value={b}>{LICENSE_LABELS[b]}</option>
            ))}
          </select>
          <input name="licenseNote" placeholder="توضيح حق العرض (مطلوب للمصادر المرخّصة)" className="h-11 rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog" />
          <button className="h-11 rounded-xl bg-gradient-to-l from-brand to-brand-2 text-[13.5px] font-semibold text-white sm:col-span-2">
            فحص ثم إضافة
          </button>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-[14px] font-semibold text-fog">المصادر ({sources.length})</h2>
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-right text-[12.5px]">
            <thead className="bg-white/[0.04] text-muted">
              <tr>
                <th className="px-3 py-2.5 font-medium">العمل</th>
                <th className="px-3 py-2.5 font-medium">الدور</th>
                <th className="px-3 py-2.5 font-medium">الأساس والحقوق</th>
                <th className="px-3 py-2.5 font-medium">فحص التشغيل</th>
                <th className="px-3 py-2.5 font-medium">الخدمة</th>
                <th className="px-3 py-2.5 font-medium">الجودة</th>
                <th className="px-3 py-2.5 font-medium">الاستجابة</th>
                <th className="px-3 py-2.5 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sources.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted">لا مصادر بعد — أضف أول مصدر مرخّص من النموذج أعلاه.</td>
                </tr>
              ) : null}
              {sources.map((s) => (
                <tr key={s.id} className="bg-ink-2/40 align-top">
                  <td className="px-3 py-2.5">
                    <Link href={`/title/${s.title_id}`} className="text-fog hover:underline">{s.title_name}</Link>
                    <div className="mt-0.5 text-[11px] text-muted">{s.episode_id ? 'حلقة' : 'العمل كامل'} · {s.kind.toUpperCase()}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    {s.role === 'primary' ? (
                      <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[11px] text-brand">أساسي</span>
                    ) : (
                      <span className="text-[11.5px] text-muted">بديل</span>
                    )}
                  </td>
                  <td className="max-w-[260px] px-3 py-2.5">
                    <div className="text-[11.5px] text-fog/90">{LICENSE_LABELS[s.license_basis as LicenseBasis] ?? s.license_basis}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-muted">{s.rights_evidence ?? s.license_note ?? '—'}</div>
                    {s.rights_url ? (
                      <a href={s.rights_url} target="_blank" rel="noreferrer noopener" className="text-[11px] text-brand/80 hover:text-brand">دليل الحقوق ↗</a>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={s.check_status === 'ok' ? 'text-emerald-400' : s.check_status === 'broken' ? 'text-brand' : 'text-muted'}>
                      {s.check_status === 'ok' ? 'يعمل' : s.check_status === 'broken' ? 'معطّل' : 'غير مفحوص'}
                    </span>
                    <div className="text-[10.5px] text-muted/70">{s.last_checked_at ?? '—'}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={s.enabled ? 'text-fog' : 'text-muted'}>{s.enabled ? 'مفعّل' : 'موقوف'}</span>
                  </td>
                  <td className="px-3 py-2.5 text-muted">{s.quality ? `${s.quality}p` : '—'}</td>
                  <td className="px-3 py-2.5 text-muted">{s.latency_ms ? `${s.latency_ms}ms` : '—'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <form action={recheckAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="rounded-full border border-line px-2.5 py-1 text-[11px] text-fog hover:border-white/25">فحص</button>
                      </form>
                      <form action={toggleSourceAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="rounded-full border border-line px-2.5 py-1 text-[11px] text-fog hover:border-white/25">
                          {s.enabled ? 'إيقاف' : 'تشغيل'}
                        </button>
                      </form>
                      {s.role !== 'primary' ? (
                        <form action={setPrimaryAction}>
                          <input type="hidden" name="id" value={s.id} />
                          <button className="rounded-full border border-brand/40 px-2.5 py-1 text-[11px] text-brand hover:bg-brand/10">أساسي</button>
                        </form>
                      ) : null}
                      <form action={deleteSourceAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted hover:text-brand">حذف</button>
                      </form>
                    </div>
                    <details className="mt-1.5">
                      <summary className="cursor-pointer text-[11px] text-muted">تعديل</summary>
                      <form action={editSourceAction} className="mt-1.5 space-y-1.5">
                        <input type="hidden" name="id" value={s.id} />
                        <input name="url" defaultValue={s.url} className="h-8 w-56 rounded-lg border border-line bg-white/[0.04] px-2 text-[11px] text-fog" />
                        <input name="rightsEvidence" defaultValue={s.rights_evidence ?? ''} placeholder="دليل الحقوق" className="h-8 w-56 rounded-lg border border-line bg-white/[0.04] px-2 text-[11px] text-fog" />
                        <input name="rightsUrl" defaultValue={s.rights_url ?? ''} placeholder="رابط دليل الحقوق" className="h-8 w-56 rounded-lg border border-line bg-white/[0.04] px-2 text-[11px] text-fog" />
                        <button className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-fog">حفظ</button>
                      </form>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
