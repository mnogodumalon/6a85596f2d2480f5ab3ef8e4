import { useEffect, useRef, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import {
  loadPublicPagesConfig,
  listPublicRecords,
  type PublicPagesConfig,
  type PublicPageConfig,
} from '@/lib/publicClient';
import { tx } from '@/i18n';

interface WebsiteFields {
  unternehmensname: string | null;
  slogan: string | null;
  ueber_uns: string | null;
  leistungen: string | null;
  anzahl_plaetze: number | null;
  preise: string | null;
  oeffnungszeiten: string | null;
  website_telefon: string | null;
  website_email: string | null;
  website_strasse: string | null;
  website_hausnummer: string | null;
  website_plz: string | null;
  website_ort: string | null;
  titelbild: string | null;
  logo: string | null;
  galerie_bild_1: string | null;
  galerie_bild_2: string | null;
  galerie_bild_3: string | null;
  galerie_bild_4: string | null;
  galerie_bild_5: string | null;
}

interface WebsiteRecord {
  id: string;
  fields: WebsiteFields;
}

const SLUG = 'hundepension';

export default function HundepensionWebsite() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [website, setWebsite] = useState<WebsiteRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const leistungenRef = useRef<HTMLElement>(null);
  const preiseRef = useRef<HTMLElement>(null);
  const kontaktRef = useRef<HTMLElement>(null);

  useEffect(() => {
    loadPublicPagesConfig(SLUG).then(async (c) => {
      if (!c) { setLoading(false); return; }
      const p = c.pages[SLUG] ?? null;
      setCfg(c);
      setPage(p);
      if (p) {
        const ep = p.endpoints?.find(e => e.op === 'list');
        if (ep) {
          const result = await listPublicRecords(c, p, { appId: ep.app_id, limit: 1 });
          const first = Object.values(result)[0] as unknown as WebsiteRecord | undefined;
          setWebsite(first ?? null);
        }
      }
      setLoading(false);
    });
  }, []);

  if (loading || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading && (!cfg || !page)} />;
  }

  const w = website?.fields;
  const name = w?.unternehmensname ?? tx('Hundepension');
  const galerie = [
    w?.galerie_bild_1,
    w?.galerie_bild_2,
    w?.galerie_bild_3,
    w?.galerie_bild_4,
    w?.galerie_bild_5,
  ].filter(Boolean) as string[];

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <PublicShell title={name} fullBleed>
      {/* ── Lightbox ── */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[var(--z-overlay)] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox}
            alt=""
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
            onClick={e => e.stopPropagation()}
          />
          <button
            className="absolute top-4 right-4 text-white text-2xl font-bold leading-none"
            onClick={() => setLightbox(null)}
            aria-label={tx('Schließen')}
          >
            ×
          </button>
        </div>
      )}

      {/* ── HERO ── */}
      <section className="relative min-h-[70vh] flex flex-col items-center justify-center text-center overflow-hidden bg-stone-800">
        {w?.titelbild && (
          <img
            src={w.titelbild}
            alt={name}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        )}
        <div className="relative z-10 px-6 py-16 max-w-3xl mx-auto">
          {w?.logo && (
            <img
              src={w.logo}
              alt={name}
              className="h-20 w-auto mx-auto mb-6 drop-shadow-lg"
            />
          )}
          <h1 className="text-4xl sm:text-5xl font-bold text-white drop-shadow-lg mb-4">
            {name}
          </h1>
          {w?.slogan && (
            <p className="text-xl sm:text-2xl text-white/90 drop-shadow mb-8 italic">
              {w.slogan}
            </p>
          )}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => scrollTo(leistungenRef)}
              className="px-6 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-white font-semibold text-sm transition-colors shadow"
            >
              {tx('Leistungen entdecken')}
            </button>
            <button
              onClick={() => scrollTo(kontaktRef)}
              className="px-6 py-3 rounded-full bg-white/20 hover:bg-white/30 text-white font-semibold text-sm transition-colors border border-white/40 backdrop-blur-sm"
            >
              {tx('Kontakt aufnehmen')}
            </button>
          </div>
        </div>
      </section>

      {/* ── ÜBER UNS ── */}
      {w?.ueber_uns && (
        <section className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mb-6">
              {tx('Über uns')}
            </h2>
            <p className="text-stone-600 leading-relaxed text-lg whitespace-pre-line">
              {w.ueber_uns}
            </p>
          </div>
        </section>
      )}

      {/* ── GALERIE ── */}
      {galerie.length > 0 && (
        <section className="py-16 bg-stone-50">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 text-center mb-8">
              {tx('Galerie')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galerie.map((url, i) => (
                <button
                  key={i}
                  className="aspect-square overflow-hidden rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                  onClick={() => setLightbox(url)}
                  aria-label={tx('Bild vergrößern')}
                >
                  <img
                    src={url}
                    alt=""
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── LEISTUNGEN ── */}
      {(w?.leistungen || w?.anzahl_plaetze != null) && (
        <section ref={leistungenRef} className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 text-center mb-8">
              {tx('Leistungen & Angebote')}
            </h2>
            {w?.anzahl_plaetze != null && (
              <div className="flex items-center justify-center gap-3 mb-8">
                <div className="bg-amber-100 text-amber-800 rounded-full px-5 py-2 text-sm font-semibold">
                  {tx('Plätze verfügbar')}: <span className="text-lg font-bold">{w.anzahl_plaetze}</span>
                </div>
              </div>
            )}
            {w?.leistungen && (
              <p className="text-stone-600 leading-relaxed text-base whitespace-pre-line">
                {w.leistungen}
              </p>
            )}
          </div>
        </section>
      )}

      {/* ── PREISE ── */}
      {w?.preise && (
        <section ref={preiseRef} className="py-16 bg-amber-50">
          <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 text-center mb-8">
              {tx('Preise')}
            </h2>
            <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8">
              <p className="text-stone-700 leading-relaxed whitespace-pre-line">
                {w.preise}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── ÖFFNUNGSZEITEN ── */}
      {w?.oeffnungszeiten && (
        <section className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mb-8">
              {tx('Öffnungszeiten')}
            </h2>
            <div className="inline-block text-left bg-stone-50 rounded-2xl px-8 py-6">
              <p className="text-stone-700 leading-relaxed whitespace-pre-line">
                {w.oeffnungszeiten}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── KONTAKT ── */}
      <section ref={kontaktRef} className="py-16 bg-stone-800 text-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10">
            {tx('Kontakt')}
          </h2>
          <div className="grid sm:grid-cols-2 gap-8">
            {/* Adresse & Erreichbarkeit */}
            <div className="space-y-3">
              {(w?.website_strasse || w?.website_hausnummer || w?.website_plz || w?.website_ort) && (
                <div>
                  <p className="text-stone-400 text-xs uppercase tracking-wide mb-1">
                    {tx('Adresse')}
                  </p>
                  <p className="text-white leading-snug">
                    {[w?.website_strasse, w?.website_hausnummer].filter(Boolean).join(' ')}
                    {(w?.website_plz || w?.website_ort) && (
                      <>
                        <br />
                        {[w?.website_plz, w?.website_ort].filter(Boolean).join(' ')}
                      </>
                    )}
                  </p>
                </div>
              )}
              {w?.website_telefon && (
                <div>
                  <p className="text-stone-400 text-xs uppercase tracking-wide mb-1">
                    {tx('Telefon')}
                  </p>
                  <a
                    href={`tel:${w.website_telefon}`}
                    className="text-amber-400 hover:text-amber-300 font-medium"
                  >
                    {w.website_telefon}
                  </a>
                </div>
              )}
              {w?.website_email && (
                <div>
                  <p className="text-stone-400 text-xs uppercase tracking-wide mb-1">
                    {tx('E-Mail')}
                  </p>
                  <a
                    href={`mailto:${w.website_email}`}
                    className="text-amber-400 hover:text-amber-300 font-medium break-all"
                  >
                    {w.website_email}
                  </a>
                </div>
              )}
            </div>

            {/* Buchungsanfrage CTA */}
            <div className="flex flex-col justify-center items-start sm:items-center text-left sm:text-center">
              <p className="text-stone-300 mb-4 text-sm leading-relaxed">
                {tx('Interesse an einem Platz für deinen Hund? Sende uns eine unverbindliche Buchungsanfrage.')}
              </p>
              <a
                href="#/public/buchungsanfrage"
                className="inline-block px-7 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-white font-semibold text-sm transition-colors shadow-lg"
              >
                {tx('Jetzt Anfrage stellen')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-6 bg-stone-900 text-center text-stone-500 text-xs">
        <span>© {new Date().getFullYear()} {name}</span>
      </footer>
    </PublicShell>
  );
}
