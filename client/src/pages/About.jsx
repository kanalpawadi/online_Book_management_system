import { useState } from 'react';
import toast from 'react-hot-toast';
import { ChevronDown, Clock, Eye, Heart, Mail, MapPin, Phone, Send, Target } from 'lucide-react';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';

const FAQS = [
  ['How many books can I borrow at once?', 'Students can hold up to 3 books or pending requests at a time.'],
  ['How long can I keep a book?', 'The standard loan period is 14 days from the day the librarian issues the book.'],
  ['What happens if I return a book late?', 'A fine of ₹10 per day is charged for every day past the due date. You can see live fines on the Fine Details page.'],
  ['How do I request a book?', 'Sign in, find the book in the catalogue and click "Request Book". Collect it from the counter once approved.'],
  ['I lost a book. What should I do?', 'Please contact the librarian as soon as possible using the form on this page or at the front desk.'],
];

export default function About() {
  const [open, setOpen] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/contact', form, { auth: false });
      toast.success(r.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden bg-[#f6efe4]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-amber-600">About us</p>
            <h1 className="mt-3 font-display text-5xl font-extrabold leading-tight">
              We are all <span className="text-brand-600">stories</span> in the end.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
              BookNest is our campus library&apos;s digital home. We combine a carefully curated collection with simple
              technology so every student can find, borrow and enjoy books without the queues and paperwork.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['bg-brand-600', 'Since', '1998'],
              ['bg-amber-500', 'Reading seats', '250+'],
              ['bg-rose-500', 'Open', '7 days'],
              ['bg-emerald-600', 'Digital', '24/7'],
            ].map(([bg, l, v]) => (
              <div key={l} className={`${bg} rounded-3xl p-6 text-white shadow-xl odd:translate-y-6`}>
                <p className="font-display text-4xl font-bold">{v}</p>
                <p className="mt-1 text-white/80">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-3">
        {[
          [Target, 'Our Mission', 'Make knowledge accessible to every student by removing friction from borrowing and returning books.'],
          [Eye, 'Our Vision', 'A library where technology quietly supports a lifelong love of reading and learning.'],
          [Heart, 'Our Values', 'Openness, curiosity and care — for our readers, our collection and our community.'],
        ].map(([Icon, t, d]) => (
          <div key={t} className="card p-8">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber-100 text-amber-600"><Icon className="h-6 w-6" /></div>
            <h3 className="mt-5 text-xl font-semibold">{t}</h3>
            <p className="mt-2 leading-relaxed text-slate-500">{d}</p>
          </div>
        ))}
      </section>

      <section id="contact" className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-amber-500">Get in touch</p>
            <h2 className="mt-2 font-display text-4xl font-bold">Contact Us</h2>
            <p className="mt-3 text-slate-500">
              Questions about membership, a lost book or a suggestion for our collection? We&apos;d love to hear from you.
            </p>
            <ul className="mt-8 space-y-5">
              {[
                [MapPin, 'Address', 'Library Block, Central Campus'],
                [Phone, 'Phone', '+91 98765 43210'],
                [Mail, 'Email', 'library@booknest.edu'],
                [Clock, 'Hours', 'Mon–Sat 8:00 AM – 9:00 PM · Sun 10:00 AM – 4:00 PM'],
              ].map(([Icon, t, d]) => (
                <li key={t} className="flex gap-4">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></div>
                  <div><p className="font-semibold">{t}</p><p className="text-sm text-slate-500">{d}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <form onSubmit={submit} className="card grid gap-4 p-8 sm:grid-cols-2 lg:col-span-3">
            <div><label className="label">Your name *</label><input required className="input" value={form.name} onChange={set('name')} /></div>
            <div><label className="label">Email *</label><input required type="email" className="input" value={form.email} onChange={set('email')} /></div>
            <div className="sm:col-span-2"><label className="label">Subject</label><input className="input" value={form.subject} onChange={set('subject')} /></div>
            <div className="sm:col-span-2">
              <label className="label">Message *</label>
              <textarea required rows={5} className="input resize-none" value={form.message} onChange={set('message')} />
            </div>
            <button disabled={busy} className="btn-primary sm:col-span-2">
              {busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Send message
            </button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-4xl font-bold">FAQs</h2>
        <div className="mt-10 space-y-3">
          {FAQS.map(([q, a], idx) => (
            <div key={q} className="card overflow-hidden">
              <button
                onClick={() => setOpen(open === idx ? -1 : idx)}
                className="flex w-full cursor-pointer items-center justify-between px-6 py-4 text-left font-semibold"
              >
                {q}
                <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === idx ? 'rotate-180' : ''}`} />
              </button>
              {open === idx && <p className="px-6 pb-5 text-slate-600">{a}</p>}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
