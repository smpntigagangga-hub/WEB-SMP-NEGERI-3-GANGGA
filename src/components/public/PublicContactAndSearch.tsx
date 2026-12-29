import React, { useState } from 'react';
import { Mail, MapPin, Phone, Search, Send } from 'lucide-react';
import { usePortalStore } from '../../core/store';
import { formatIndonesianDate, sanitizeUrl } from '../../core/validators';

interface PublicContactAndSearchProps {
  page: 'kontak' | 'cari';
  initialQuery?: string;
  onNavigate: (page: string, param?: string) => void;
}

export const PublicContactAndSearch: React.FC<PublicContactAndSearchProps> = ({
  page,
  initialQuery = '',
  onNavigate,
}) => {
  const { db, showToast } = usePortalStore();
  const [query, setQuery] = useState(initialQuery);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  if (page === 'kontak') {
    const handleSend = (e: React.FormEvent) => {
      e.preventDefault();
      if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return;
      setSent(true);
      setContactForm({ name: '', email: '', subject: '', message: '' });
      showToast('success', 'Pesan Anda telah terkirim ke layanan humas sekolah.');
    };

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Layanan Informasi
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Kontak Sekolah</h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Hubungi tata usaha atau panitia PPDB {db.school.name} pada jam kerja Senin–Jumat
              07.00–15.30 WIB.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Alamat & Saluran Resmi</h2>
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
                  <span>{db.school.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="tabular-nums">{db.school.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{db.school.email}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <iframe
                title={`Peta ${db.school.name}`}
                src={sanitizeUrl(db.school.mapEmbedUrl)}
                className="w-full h-64 border-0 bg-slate-100"
                loading="lazy"
              />
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Kirim Pesan ke Sekolah</h2>
            {sent ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-3">
                <div className="font-bold">Terima kasih! Pesan Anda telah diterima.</div>
                <p>Tim Tata Usaha / Humas kami akan menanggapi melalui email yang Anda cantumkan.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-emerald-800 underline cursor-pointer"
                >
                  Kirim pesan lain
                </button>
              </div>
            ) : (
              <form onSubmit={handleSend} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="c-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Email *
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="c-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                    Subjek
                  </label>
                  <input
                    id="c-subject"
                    type="text"
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    placeholder="Pertanyaan seputar PPDB / Akademik / Kerjasama"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="c-msg" className="block text-xs font-semibold text-slate-700 mb-1">
                    Pesan *
                  </label>
                  <textarea
                    id="c-msg"
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                  style={{ backgroundColor: 'var(--school-primary)' }}
                >
                  <Send className="w-4 h-4" />
                  Kirim Pesan
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Global Search (/cari)
  const q = query.trim().toLowerCase();
  const matchedNews = q
    ? db.news.filter(
        (n) =>
          n.status === 'Published' &&
          (n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q)),
      )
    : [];
  const matchedTeachers = q
    ? db.teachers.filter(
        (t) => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q),
      )
    : [];
  const matchedAnnouncements = q
    ? db.announcements.filter(
        (a) => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q),
      )
    : [];
  const matchedDocs = q
    ? db.documents.filter(
        (d) => d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q),
      )
    : [];
  const totalHits =
    matchedNews.length + matchedTeachers.length + matchedAnnouncements.length + matchedDocs.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Pencarian Global Portal Sekolah</h1>
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik kata kunci: OSN, PPDB, Fisika, Brosur..."
            className="w-full h-12 pl-11 pr-4 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        {q && (
          <div className="text-xs text-slate-500">
            Ditemukan <strong className="text-slate-900 tabular-nums">{totalHits}</strong> hasil
            untuk “{query}”.
          </div>
        )}
      </div>

      {q && totalHits === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Tidak ditemukan konten yang cocok dengan kata kunci “{query}”. Coba kata kunci lain seperti
          “PPDB”, “OSN”, atau “Matematika”.
        </div>
      )}

      {matchedNews.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Berita ({matchedNews.length})</h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {matchedNews.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate('berita-detail', String(n.id))}
                className="w-full text-left p-4 hover:bg-slate-50 block cursor-pointer"
              >
                <div className="text-xs text-slate-500">{formatIndonesianDate(n.publishedAt)}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{n.title}</div>
                <div className="text-xs text-slate-600 mt-1">{n.excerpt}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {matchedTeachers.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Guru ({matchedTeachers.length})</h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {matchedTeachers.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate('guru-tendik')}
                className="w-full text-left p-4 hover:bg-slate-50 flex justify-between items-center cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">Mata Pelajaran: {t.subject}</div>
                </div>
                <span className="text-xs text-blue-700 font-semibold">Lihat Direktori</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {matchedAnnouncements.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Pengumuman ({matchedAnnouncements.length})
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {matchedAnnouncements.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onNavigate('pengumuman')}
                className="w-full text-left p-4 hover:bg-slate-50 block cursor-pointer"
              >
                <div className="text-sm font-bold text-slate-900">{a.title}</div>
                <div className="text-xs text-slate-600 mt-1">{a.content}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {matchedDocs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Dokumen ({matchedDocs.length})</h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {matchedDocs.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onNavigate('download')}
                className="w-full text-left p-4 hover:bg-slate-50 flex justify-between items-center cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{d.title}</div>
                  <div className="text-xs text-slate-500">{d.fileName}</div>
                </div>
                <span className="text-xs text-blue-700 font-semibold">Unduh</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
