/**
 * Neue Buchung — 3-Schritt-Wizard für Hundepension-Buchungen.
 * Steps: 1) Besitzer wählen oder neu anlegen → 2) Hund wählen oder neu anlegen
 *        → 3) Zeitraum & Platz festlegen → Bestätigung.
 * Reads: kunden, hunde, plaetze. Writes: buchungen (createBuchungenEntry),
 *        kunden (createKundenEntry), hunde (createHundeEntry).
 * Composes: IntentWizardShell, EntitySelectStep.
 */
import { useState } from 'react';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { tx } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import {
  IconPaw,
  IconUser,
  IconCalendar,
  IconCheck,
  IconHome,
  IconDog,
} from '@tabler/icons-react';
import { differenceInDays, parseISO } from 'date-fns';

export default function NeueBuchungPage() {
  const { kunden, hunde, plaetze, loading, error, fetchAll } = useDashboardData();

  // Step navigation
  const [step, setStep] = useState(1);

  // Step 1 — Besitzer
  const [selectedKundeId, setSelectedKundeId] = useState<string | null>(null);
  const [showKundeCreate, setShowKundeCreate] = useState(false);
  const [kundeVorname, setKundeVorname] = useState('');
  const [kundeNachname, setKundeNachname] = useState('');
  const [kundeTelefon, setKundeTelefon] = useState('');
  const [kundeEmail, setKundeEmail] = useState('');
  const [kundeCreating, setKundeCreating] = useState(false);

  // Step 2 — Hund
  const [selectedHundId, setSelectedHundId] = useState<string | null>(null);
  const [showHundCreate, setShowHundCreate] = useState(false);
  const [hundName, setHundName] = useState('');
  const [hundRasse, setHundRasse] = useState('');
  const [hundGeburtsdatum, setHundGeburtsdatum] = useState('');
  const [hundGewicht, setHundGewicht] = useState('');
  const [hundCreating, setHundCreating] = useState(false);

  // Step 3 — Zeitraum & Platz
  const [anreisedatum, setAnreisedatum] = useState('');
  const [abreisedatum, setAbreisedatum] = useState('');
  const [selectedPlatzId, setSelectedPlatzId] = useState<string | null>(null);
  const [preis, setPreis] = useState('');
  const [besondereHinweise, setBesondereHinweise] = useState('');
  const [buchungCreating, setBuchungCreating] = useState(false);
  const [buchungError, setBuchungError] = useState<string | null>(null);

  // Success
  const [createdBuchungId, setCreatedBuchungId] = useState<string | null>(null);

  // Derived data
  const verfuegbarePlaetze = plaetze.filter(p => p.fields.verfuegbar === true);

  const hundeDesBesitzers = selectedKundeId
    ? hunde.filter(h => extractRecordId(h.fields.besitzer) === selectedKundeId)
    : hunde;

  const selectedKunde = kunden.find(k => k.record_id === selectedKundeId);
  const selectedHund = hunde.find(h => h.record_id === selectedHundId);
  const selectedPlatz = plaetze.find(p => p.record_id === selectedPlatzId);

  const aufenthaltsTage =
    anreisedatum && abreisedatum && anreisedatum < abreisedatum
      ? differenceInDays(parseISO(abreisedatum), parseISO(anreisedatum))
      : 0;

  // Handlers
  const handleKundeCreate = async () => {
    if (!kundeVorname || !kundeNachname) return;
    setKundeCreating(true);
    try {
      const created = await LivingAppsService.createKundenEntry({
        vorname: kundeVorname,
        nachname: kundeNachname,
        telefon: kundeTelefon || undefined,
        email: kundeEmail || undefined,
      });
      await fetchAll();
      setShowKundeCreate(false);
      setSelectedKundeId(created.record_id);
      setKundeVorname('');
      setKundeNachname('');
      setKundeTelefon('');
      setKundeEmail('');
      setStep(2);
    } finally {
      setKundeCreating(false);
    }
  };

  const handleHundCreate = async () => {
    if (!hundName || !selectedKundeId) return;
    setHundCreating(true);
    try {
      const created = await LivingAppsService.createHundeEntry({
        name: hundName,
        rasse: hundRasse || undefined,
        geburtsdatum: hundGeburtsdatum || undefined,
        gewicht_kg: hundGewicht ? parseFloat(hundGewicht) : undefined,
        besitzer: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
      });
      await fetchAll();
      setShowHundCreate(false);
      setSelectedHundId(created.record_id);
      setHundName('');
      setHundRasse('');
      setHundGeburtsdatum('');
      setHundGewicht('');
      setStep(3);
    } finally {
      setHundCreating(false);
    }
  };

  const handleBuchungCreate = async () => {
    if (!selectedKundeId || !selectedHundId || !selectedPlatzId || !anreisedatum || !abreisedatum) return;

    // Idempotency guard — if already created, skip the create
    let bid = createdBuchungId;
    if (!bid) {
      setBuchungCreating(true);
      setBuchungError(null);
      try {
        const created = await LivingAppsService.createBuchungenEntry({
          kunde: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
          hund: createRecordUrl(APP_IDS.HUNDE, selectedHundId),
          platz: createRecordUrl(APP_IDS.PLAETZE, selectedPlatzId),
          anreisedatum,
          abreisedatum,
          status: 'bestaetigt',
          preis: preis ? parseFloat(preis) : undefined,
          besondere_hinweise: besondereHinweise || undefined,
        });
        bid = created.record_id;
        setCreatedBuchungId(bid);
        await fetchAll();
        setStep(4);
      } catch {
        setBuchungError(tx('Die Buchung konnte nicht angelegt werden. Bitte versuche es erneut.'));
      } finally {
        setBuchungCreating(false);
      }
    } else {
      setStep(4);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedKundeId(null);
    setSelectedHundId(null);
    setSelectedPlatzId(null);
    setAnreisedatum('');
    setAbreisedatum('');
    setPreis('');
    setBesondereHinweise('');
    setCreatedBuchungId(null);
    setBuchungError(null);
    setShowKundeCreate(false);
    setShowHundCreate(false);
  };

  return (
    <IntentWizardShell
      title={tx('Neue Buchung')}
      subtitle={tx('Hundepension-Buchung in 3 Schritten anlegen')}
      steps={[
        { label: tx('Besitzer') },
        { label: tx('Hund') },
        { label: tx('Zeitraum & Platz') },
        { label: tx('Fertig') },
      ]}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── Step 1: Besitzer wählen ── */}
      {step === 1 && (
        <EntitySelectStep
          items={kunden.map(k => ({
            id: k.record_id,
            title: [k.fields.vorname, k.fields.nachname].filter(Boolean).join(' ') || tx('Unbekannter Kunde'),
            subtitle: [k.fields.telefon, k.fields.email].filter(Boolean).join(' · ') || undefined,
            icon: <IconUser size={20} className="text-primary" />,
          }))}
          onSelect={(id) => {
            setSelectedKundeId(id);
            setSelectedHundId(null);
            setStep(2);
          }}
          createLabel={tx('Neuen Kunden anlegen')}
          onCreateNew={() => setShowKundeCreate(true)}
          searchPlaceholder={tx('Kunde suchen …')}
          emptyText={tx('Noch keine Kunden vorhanden')}
          emptyIcon={<IconUser size={32} className="text-muted-foreground" />}
          createDialog={showKundeCreate && (
            <div className="rounded-2xl border bg-card p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">{tx('Neuen Kunden anlegen')}</p>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  value={kundeVorname}
                  onChange={e => setKundeVorname(e.target.value)}
                  placeholder={tx('Vorname')}
                />
                <Input
                  value={kundeNachname}
                  onChange={e => setKundeNachname(e.target.value)}
                  placeholder={tx('Nachname')}
                />
              </div>
              <Input
                value={kundeTelefon}
                onChange={e => setKundeTelefon(e.target.value)}
                placeholder={tx('Telefon (optional)')}
                type="tel"
              />
              <Input
                value={kundeEmail}
                onChange={e => setKundeEmail(e.target.value)}
                placeholder={tx('E-Mail (optional)')}
                type="email"
              />
              <div className="flex gap-2">
                <Button
                  disabled={!kundeVorname || !kundeNachname || kundeCreating}
                  onClick={handleKundeCreate}
                  className="flex-1"
                >
                  {kundeCreating ? tx('Anlegen …') : tx('Anlegen & weiter')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowKundeCreate(false)}
                >
                  {tx('Abbrechen')}
                </Button>
              </div>
            </div>
          )}
        />
      )}

      {/* ── Step 2: Hund wählen ── */}
      {step === 2 && (
        selectedKundeId ? (
          <div className="space-y-4">
            {selectedKunde && (
              <div className="flex items-center gap-2 px-1">
                <IconUser size={16} className="text-muted-foreground shrink-0" />
                <span className="text-sm text-muted-foreground">
                  {tx('Besitzer')}{': '}
                  <span className="font-medium text-foreground">
                    {[selectedKunde.fields.vorname, selectedKunde.fields.nachname].filter(Boolean).join(' ')}
                  </span>
                </span>
                <Button variant="ghost" size="sm" className="ml-auto text-xs" onClick={() => setStep(1)}>
                  {tx('Ändern')}
                </Button>
              </div>
            )}
            <EntitySelectStep
              items={hundeDesBesitzers.map(h => ({
                id: h.record_id,
                title: h.fields.name ?? tx('Unbekannter Hund'),
                subtitle: [
                  h.fields.rasse,
                  h.fields.geburtsdatum ? formatDate(h.fields.geburtsdatum) : undefined,
                  h.fields.gewicht_kg ? `${h.fields.gewicht_kg} kg` : undefined,
                ].filter(Boolean).join(' · ') || undefined,
                icon: <IconDog size={20} className="text-primary" />,
              }))}
              onSelect={(id) => {
                setSelectedHundId(id);
                setStep(3);
              }}
              createLabel={tx('Neuen Hund anlegen')}
              onCreateNew={() => setShowHundCreate(true)}
              searchPlaceholder={tx('Hund suchen …')}
              emptyText={
                hundeDesBesitzers.length === 0 && hunde.length > 0
                  ? tx('Noch kein Hund für diesen Besitzer — bitte anlegen')
                  : tx('Noch keine Hunde vorhanden')
              }
              emptyIcon={<IconDog size={32} className="text-muted-foreground" />}
              createDialog={showHundCreate && (
                <div className="rounded-2xl border bg-card p-4 space-y-3">
                  <p className="text-sm font-medium text-foreground">{tx('Neuen Hund anlegen')}</p>
                  <Input
                    value={hundName}
                    onChange={e => setHundName(e.target.value)}
                    placeholder={tx('Name des Hundes')}
                  />
                  <Input
                    value={hundRasse}
                    onChange={e => setHundRasse(e.target.value)}
                    placeholder={tx('Rasse (optional)')}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">{tx('Geburtsdatum (optional)')}</label>
                      <Input
                        type="date"
                        value={hundGeburtsdatum}
                        onChange={e => setHundGeburtsdatum(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">{tx('Gewicht in kg (optional)')}</label>
                      <Input
                        type="number"
                        value={hundGewicht}
                        onChange={e => setHundGewicht(e.target.value)}
                        placeholder="z. B. 12"
                        min="0"
                        step="0.1"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      disabled={!hundName || hundCreating}
                      onClick={handleHundCreate}
                      className="flex-1"
                    >
                      {hundCreating ? tx('Anlegen …') : tx('Anlegen & weiter')}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowHundCreate(false)}
                    >
                      {tx('Abbrechen')}
                    </Button>
                  </div>
                </div>
              )}
            />
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">{tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}</p>
            <Button variant="outline" onClick={() => setStep(1)}>{tx('Neu starten')}</Button>
          </div>
        )
      )}

      {/* ── Step 3: Zeitraum & Platz ── */}
      {step === 3 && (
        selectedKundeId && selectedHundId ? (
          <div className="space-y-6">
            {/* Context breadcrumb */}
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground px-1">
              <span className="flex items-center gap-1">
                <IconUser size={14} className="shrink-0" />
                <span className="font-medium text-foreground">
                  {[selectedKunde?.fields.vorname, selectedKunde?.fields.nachname].filter(Boolean).join(' ')}
                </span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <IconPaw size={14} className="shrink-0" />
                <span className="font-medium text-foreground">{selectedHund?.fields.name}</span>
              </span>
              <Button variant="ghost" size="sm" className="ml-auto text-xs" onClick={() => setStep(2)}>
                {tx('Zurück')}
              </Button>
            </div>

            {/* Dates */}
            <div className="rounded-2xl border bg-card p-4 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <IconCalendar size={16} className="text-primary shrink-0" />
                {tx('Aufenthaltszeitraum')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">{tx('Anreisedatum *')}</label>
                  <Input
                    type="date"
                    value={anreisedatum}
                    onChange={e => {
                      setAnreisedatum(e.target.value);
                      if (abreisedatum && e.target.value >= abreisedatum) setAbreisedatum('');
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">{tx('Abreisedatum *')}</label>
                  <Input
                    type="date"
                    value={abreisedatum}
                    min={anreisedatum || undefined}
                    onChange={e => setAbreisedatum(e.target.value)}
                  />
                </div>
              </div>
              {aufenthaltsTage > 0 && (
                <p className="text-sm text-muted-foreground">
                  {tx('Aufenthaltsdauer')}:{' '}
                  <span className="font-medium text-foreground">
                    {aufenthaltsTage === 1
                      ? tx('1 Nacht')
                      : `${aufenthaltsTage} ${tx('Nächte')}`}
                  </span>
                </p>
              )}
            </div>

            {/* Platz */}
            <div className="rounded-2xl border bg-card p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <IconHome size={16} className="text-primary shrink-0" />
                {tx('Platz auswählen *')}
              </h3>
              {verfuegbarePlaetze.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  {tx('Keine verfügbaren Plätze vorhanden')}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {verfuegbarePlaetze.map(p => (
                    <button
                      key={p.record_id}
                      type="button"
                      onClick={() => setSelectedPlatzId(p.record_id)}
                      className={[
                        'rounded-xl border p-3 text-left transition-colors',
                        selectedPlatzId === p.record_id
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-secondary hover:bg-secondary/80',
                      ].join(' ')}
                    >
                      <p className="font-medium text-sm text-foreground truncate">
                        {p.fields.bezeichnung ?? tx('Unbekannter Platz')}
                      </p>
                      {p.fields.typ && (
                        <p className="text-xs text-muted-foreground mt-0.5">{p.fields.typ.label}</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Preis & Hinweise */}
            <div className="rounded-2xl border bg-card p-4 space-y-3">
              <h3 className="text-sm font-semibold">{tx('Weitere Angaben (optional)')}</h3>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{tx('Preis (€)')}</label>
                <Input
                  type="number"
                  value={preis}
                  onChange={e => setPreis(e.target.value)}
                  placeholder="z. B. 150"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{tx('Besondere Hinweise')}</label>
                <Textarea
                  value={besondereHinweise}
                  onChange={e => setBesondereHinweise(e.target.value)}
                  placeholder={tx('Allergien, Medikamente, Verhaltenshinweise …')}
                  rows={3}
                />
              </div>
            </div>

            {buchungError && (
              <p className="text-sm text-destructive px-1">{buchungError}</p>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                disabled={
                  !anreisedatum ||
                  !abreisedatum ||
                  !selectedPlatzId ||
                  anreisedatum >= abreisedatum ||
                  buchungCreating
                }
                onClick={handleBuchungCreate}
                className="flex-1"
              >
                {buchungCreating ? tx('Buchung anlegen …') : tx('Buchung bestätigen')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">{tx('Dieser Schritt braucht die Auswahl aus Schritt 1 und 2.')}</p>
            <Button variant="outline" onClick={() => setStep(1)}>{tx('Neu starten')}</Button>
          </div>
        )
      )}

      {/* ── Step 4: Erfolg ── */}
      {step === 4 && (
        createdBuchungId ? (
          <div className="flex flex-col items-center text-center py-10 space-y-6">
            <div className="rounded-full bg-primary/10 p-5">
              <IconCheck size={48} className="text-primary" stroke={1.5} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">{tx('Buchung erfolgreich angelegt!')}</h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                {[selectedKunde?.fields.vorname, selectedKunde?.fields.nachname].filter(Boolean).join(' ')}
                {' — '}
                {selectedHund?.fields.name}
                {anreisedatum && abreisedatum
                  ? ` · ${formatDate(anreisedatum)} → ${formatDate(abreisedatum)}`
                  : ''}
                {selectedPlatz?.fields.bezeichnung ? ` · ${selectedPlatz.fields.bezeichnung}` : ''}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleReset} variant="outline">
                {tx('Neue Buchung anlegen')}
              </Button>
              <Button asChild>
                <a href="#/">{tx('Zurück zum Dashboard')}</a>
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">{tx('Dieser Schritt braucht die Auswahl aus Schritt 3.')}</p>
            <Button variant="outline" onClick={() => setStep(3)}>{tx('Zurück')}</Button>
          </div>
        )
      )}
    </IntentWizardShell>
  );
}
