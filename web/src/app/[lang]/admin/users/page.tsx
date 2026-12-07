import { Search } from 'lucide-react';
import { Suspense } from 'react';
import { buttonClass } from '@/components/ui/button';
import { pageParam, Pagination } from '@/components/ui/pagination';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { formatDate } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { apiAuthed, getCurrentUser } from '@/lib/api/server';
import type { Paginated, User } from '@/lib/api/types';
import { updateUserAction } from '../actions';
import { TableSkeleton } from '@/components/skeletons';

type Props = PageProps<'/[lang]/admin/users'>;

export default async function AdminUsersPage({ params, searchParams }: Props) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-4">
      <form className="flex max-w-md gap-2" action={`/${locale}/admin/users`}>
        <input name="q" className="field h-10" placeholder={dict.admin.searchUsers} aria-label={dict.admin.searchUsers} />
        <button type="submit" className={buttonClass('secondary', 'md')} aria-label={dict.admin.searchUsers}>
          <Search className="size-4" />
        </button>
      </form>
      <Suspense fallback={<TableSkeleton rows={8} thumb={false} />}>
        <UsersTable locale={locale} dict={dict} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UsersTable({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Props['searchParams'] }) {
  const { q: rawQ, page: rawPage } = await searchParams;
  const q = typeof rawQ === 'string' && rawQ.trim() ? rawQ.trim() : undefined;
  const page = pageParam(rawPage);
  const [result, me] = await Promise.all([
    apiAuthed<Paginated<User>>('/admin/users', { query: { q, page, pageSize: 20 } }),
    getCurrentUser(),
  ]);
  const users = result.items;
  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (p > 1) params.set('page', String(p));
    const qs = params.toString();
    return `/${locale}/admin/users${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="flex flex-col gap-4">
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th className="px-4 py-3">{dict.auth.name}</th>
            <th className="px-4 py-3">{dict.auth.email}</th>
            <th className="px-4 py-3">{dict.admin.role}</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((u) => (
            <tr key={u.id} className={u.status === 'banned' ? 'bg-red-50/50' : undefined}>
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{u.name}</p>
                <p className="text-xs text-ink-muted">{u.phone ?? '—'} · {formatDate(u.createdAt, locale)}</p>
              </td>
              <td className="px-4 py-3 text-ink-soft">{u.email}</td>
              <td className="px-4 py-3">
                <span className={u.role === 'admin' ? 'font-semibold text-brand-700' : 'text-ink-soft'}>{u.role}</span>
                {u.status === 'banned' && <span className="ml-2 text-xs font-semibold text-danger">banned</span>}
              </td>
              <td className="px-4 py-3">
                {u.id !== me?.id && (
                  <div className="flex justify-end gap-2">
                    <form action={updateUserAction.bind(null, u.id, { role: u.role === 'admin' ? 'user' : 'admin' })}>
                      <button type="submit" className={buttonClass('ghost', 'sm')}>
                        {u.role === 'admin' ? dict.admin.makeUser : dict.admin.makeAdmin}
                      </button>
                    </form>
                    <form action={updateUserAction.bind(null, u.id, { status: u.status === 'banned' ? 'active' : 'banned' })}>
                      <button type="submit" className={buttonClass(u.status === 'banned' ? 'secondary' : 'danger', 'sm')}>
                        {u.status === 'banned' ? dict.admin.unban : dict.admin.ban}
                      </button>
                    </form>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && <p className="p-8 text-center text-sm text-ink-muted">{dict.admin.empty}</p>}
    </div>
    <Pagination
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      pageSize={result.pageSize}
      hrefFor={hrefFor}
      locale={locale}
      labels={dict.pagination}
    />
    </div>
  );
}
