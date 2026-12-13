import toast from 'react-hot-toast';
import { Inbox, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { date } from '../../lib/format';
import { ConfirmButton, EmptyState, PageHeader, PageLoader } from '../../components/ui';

export default function Messages() {
  const { data: messages, loading, reload } = useApi('/contact', { initial: [] });

  const remove = async (id) => {
    try {
      await api.del(`/contact/${id}`);
      toast.success('Message deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader title="Contact Messages" subtitle="Messages sent from the About & Contact page." />
      {loading ? (
        <PageLoader />
      ) : !messages.length ? (
        <div className="card"><EmptyState icon={Inbox} title="Inbox is empty" text="New messages from visitors will appear here." /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {messages.map((m) => (
            <div key={m.id} className="card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.subject || 'No subject'}</p>
                  <p className="text-sm text-slate-500">
                    {m.name} · <a className="text-brand-600" href={`mailto:${m.email}`}>{m.email}</a>
                  </p>
                </div>
                <ConfirmButton className="btn-danger btn-sm" message="Delete this message?" onConfirm={() => remove(m.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </ConfirmButton>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
              <p className="mt-4 text-xs text-slate-400">{date(m.created_at)}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
