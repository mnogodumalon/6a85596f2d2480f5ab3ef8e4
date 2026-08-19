/**
 * Anfrage bearbeiten — 3-Schritt-Wizard.
 * Steps: 1) Offene Buchungsanfrage (status='neu') auswaehlen →
 *        2) Anfrage pruefen und bestaetigen oder ablehnen →
 *        3) Buchung anlegen (Kunde + Hund + Platz auswaehlen oder neu anlegen).
 * Reads: buchungsanfragen, kunden, hunde, plaetze.
 * Writes: buchungsanfragen (updateBuchungsanfragenEntry), buchungen (createBuchungenEntry),
 *         kunden (createKundenEntry), hunde (createHundeEntry).
 * Composes: IntentWizardShell, EntitySelectStep.
 */

import { useState } from 'react';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Buchungsanfragen, Kunden, Hunde, Plaetze } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { tx } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  IconUser,
  IconDog,
  IconHome,
  IconCheck,
  IconX,
  IconAlertCircle,
  IconInfoCircle,
  IconCalendar,
} from '@tabler/icons-react';

export default function AnfrageBearbeitenPage() {
  const data = useDashboardData();
  const { buchungsanfragen, kunden, hunde, plaetze, loading, error, fetchAll } = data;

  // Step state
  const [step, setStep] = useState(1);

  // Step 1 — selected Anfrage
  const [selectedAnfrageId, setSelectedAnfrageId] = useState<string | null>(null);

  // Step 2 — decision outcome
  const [outcome, setOutcome] = useState<'abgelehnt' | 'bestaetigt' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 3 — Kunde selection/creation
  const [selectedKundeId, setSelectedKundeId] = useState<string | null>(null);
  const [showCreateKunde, setShowCreateKunde] = useState(false);
  const [kundeVorname, setKundeVorname] = useState('');
  const [kundeNachname, setKundeNachname] = useState('');
  const [kundeTelefon, setKundeTelefon] = useState('');
  const [kundeEmail, setKundeEmail] = useState('');

  // Step 3 — Hund selection/creation
  const [selectedHundId, setSelectedHundId] = useState<string | null>(null);
  const [showCreateHund, setShowCreateHund] = useState(false);
  const [hundName, setHundName] = useState('');
  const [hundRasse, setHundRasse] = useState('');

  // Step 3 — Platz selection
  const [selectedPlatzId, setSelectedPlatzId] = useState<string | null>(null);

  // Step 3 — Buchung fields
  const [anreisedatum, setAnreisedatum] = useState('');
  const [abreisedatum, setAbreisedatum] = useState('');
  const [preis, setPreis] = useState('');
  const [besondereHinweise, setBesondereHinweise] = useState('');

  // Completion state
  const [done, setDone] = useState<'abgelehnt' | 'gebucht' | null>(null);

  // Derived data — alle Anfragen mit Status 'neu'
  const offeneAnfragen = buchungsanfragen.filter(
    (a) => a.fields.anfrage_status?.key === 'neu'
  );

  const selectedAnfrage: Buchungsanfragen | undefined = buchungsanfragen.find(
    (a) => a.record_id === selectedAnfrageId
  );

  // Hunde gefiltert auf ausgewaehlten Kunden
  const hundeForKunde = selectedKundeId
    ? hunde.filter((h) => {
        const besitzerId = extractRecordId(h.fields.besitzer);
        return besitzerId === selectedKundeId;
      })
    : hunde;

  // Verfuegbare Plaetze
  const verfuegbarePlaetze = plaetze.filter((p) => p.fields.verfuegbar === true);

  // Handler: Anfrage ablehnen
  const handleAblehnen = async () => {
    if (!selectedAnfrageId) return;
    setSubmitting(true);
    try {
      await LivingAppsService.updateBuchungsanfragenEntry(selectedAnfrageId, {
        anfrage_status: 'abgelehnt',
      });
      await fetchAll();
      setOutcome('abgelehnt');
      setDone('abgelehnt');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Anfrage bestaetigen und zu Schritt 3 weiter
  const handleBestaetigenWeiter = async () => {
    if (!selectedAnfrageId || !selectedAnfrage) return;
    setSubmitting(true);
    try {
      await LivingAppsService.updateBuchungsanfragenEntry(selectedAnfrageId, {
        anfrage_status: 'bestaetigt',
      });
      await fetchAll();
      setOutcome('bestaetigt');
      // Prefill dates from Anfrage
      setAnreisedatum(selectedAnfrage.fields.wunsch_anreise ?? '');
      setAbreisedatum(selectedAnfrage.fields.wunsch_abreise ?? '');
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Neuen Kunden anlegen
  const handleCreateKunde = async () => {
    if (!kundeVorname || !kundeNachname) return;
    setSubmitting(true);
    try {
      const result = await LivingAppsService.createKundenEntry({
        vorname: kundeVorname,
        nachname: kundeNachname,
        telefon: kundeTelefon || undefined,
        email: kundeEmail || undefined,
      });
      await fetchAll();
      setShowCreateKunde(false);
      setSelectedKundeId(result.record_id);
      setSelectedHundId(null);
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Neuen Hund anlegen
  const handleCreateHund = async () => {
    if (!hundName || !selectedKundeId) return;
    setSubmitting(true);
    try {
      const result = await LivingAppsService.createHundeEntry({
        name: hundName,
        rasse: hundRasse || undefined,
        besitzer: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
      });
      await fetchAll();
      setShowCreateHund(false);
      setSelectedHundId(result.record_id);
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Buchung anlegen
  const handleBuchungAnlegen = async () => {
    if (!selectedKundeId || !selectedHundId || !selectedPlatzId || !anreisedatum || !abreisedatum) return;
    setSubmitting(true);
    try {
      await LivingAppsService.createBuchungenEntry({
        kunde: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
        hund: createRecordUrl(APP_IDS.HUNDE, selectedHundId),
        platz: createRecordUrl(APP_IDS.PLAETZE, selectedPlatzId),
        anreisedatum,
        abreisedatum,
        status: 'bestaetigt',
        preis: preis ? parseFloat(preis) : undefined,
        besondere_hinweise: besondereHinweise || undefined,
      });
      await fetchAll();
      setDone('gebucht');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset wizard
  const handleReset = () => {
    setStep(1);
    setSelectedAnfrageId(null);
    setOutcome(null);
    setDone(null);
    setSelectedKundeId(null);
    setShowCreateKunde(false);
    setKundeVorname('');
    setKundeNachname('');
    setKundeTelefon('');
    setKundeEmail('');
    setSelectedHundId(null);
    setShowCreateHund(false);
    setHundName('');
    setHundRasse('');
    setSelectedPlatzId(null);
    setAnreisedatum('');
    setAbreisedatum('');
    setPreis('');
    setBesondereHinweise('');
    setSubmitting(false);
  };

  // Abschluss-Screen: Anfrage abgelehnt
  if (done === 'abgelehnt') {
    return (
      <IntentWizardShell
        title={tx('Anfrage bearbeiten')}
        subtitle={tx('Buchungsanfragen sichten und bestätigen')}
        steps={[
          { label: tx('Anfrage wählen') },
          { label: tx('Prüfen & entscheiden') },
          { label: tx('Buchung anlegen') },
        ]}
        currentStep={2}
        onStepChange={setStep}
        loading={loading}
        error={error}
        onRetry={fetchAll}
      >
        <div className="flex flex-col items-center justify-center py-16 space-y-6 text-center">
          <div className="rounded-full bg-destructive/10 p-6">
            <IconX size={48} className="text-destructive" />
          </div>
          <h2 className="text-2xl font-semibold">{tx('Anfrage abgelehnt')}</h2>
          <p className="text-muted-foreground max-w-sm">
            {tx('Die Buchungsanfrage wurde als abgelehnt markiert. Der Interessent kann bei Bedarf erneut anfragen.')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button onClick={handleReset} variant="outline">
              {tx('Weitere Anfrage bearbeiten')}
            </Button>
            <a href="#/">
              <Button>{tx('Zurück zum Dashboard')}</Button>
            </a>
          </div>
        </div>
      </IntentWizardShell>
    );
  }

  // Abschluss-Screen: Buchung erfolgreich angelegt
  if (done === 'gebucht') {
    return (
      <IntentWizardShell
        title={tx('Anfrage bearbeiten')}
        subtitle={tx('Buchungsanfragen sichten und bestätigen')}
        steps={[
          { label: tx('Anfrage wählen') },
          { label: tx('Prüfen & entscheiden') },
          { label: tx('Buchung anlegen') },
        ]}
        currentStep={3}
        onStepChange={setStep}
        loading={loading}
        error={error}
        onRetry={fetchAll}
      >
        <div className="flex flex-col items-center justify-center py-16 space-y-6 text-center">
          <div className="rounded-full bg-emerald-500/10 p-6">
            <IconCheck size={48} className="text-emerald-600" />
          </div>
          <h2 className="text-2xl font-semibold">{tx('Buchung erfolgreich angelegt!')}</h2>
          <p className="text-muted-foreground max-w-sm">
            {tx('Die Anfrage wurde bestätigt und eine Buchung wurde angelegt.')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button onClick={handleReset} variant="outline">
              {tx('Weitere Anfrage bearbeiten')}
            </Button>
            <a href="#/">
              <Button>{tx('Zurück zum Dashboard')}</Button>
            </a>
          </div>
        </div>
      </IntentWizardShell>
    );
  }

  return (
    <IntentWizardShell
      title={tx('Anfrage bearbeiten')}
      subtitle={tx('Buchungsanfragen sichten und bestätigen')}
      steps={[
        { label: tx('Anfrage wählen') },
        { label: tx('Prüfen & entscheiden') },
        { label: tx('Buchung anlegen') },
      ]}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* Step 1: Anfrage auswaehlen */}
      {step === 1 && (
        <EntitySelectStep
          items={offeneAnfragen.map((a) => ({
            id: a.record_id,
            title: `${a.fields.interessent_vorname ?? ''} ${a.fields.interessent_nachname ?? ''}`.trim() || tx('Unbekannter Interessent'),
            subtitle: a.fields.hund_name
              ? `${tx('Hund')}: ${a.fields.hund_name}${a.fields.wunsch_anreise ? ` · ${formatDate(a.fields.wunsch_anreise)}` : ''}${a.fields.wunsch_abreise ? ` – ${formatDate(a.fields.wunsch_abreise)}` : ''}`
              : a.fields.wunsch_anreise
              ? `${formatDate(a.fields.wunsch_anreise)}${a.fields.wunsch_abreise ? ` – ${formatDate(a.fields.wunsch_abreise)}` : ''}`
              : undefined,
            status: a.fields.anfrage_status
              ? { key: a.fields.anfrage_status.key, label: a.fields.anfrage_status.label }
              : undefined,
            icon: <IconUser size={20} className="text-primary" />,
          }))}
          onSelect={(id) => {
            setSelectedAnfrageId(id);
            setStep(2);
          }}
          searchPlaceholder={tx('Interessent oder Hund suchen …')}
          emptyText={tx('Keine offenen Anfragen vorhanden')}
          emptyIcon={<IconCheck size={40} className="text-muted-foreground" />}
        />
      )}

      {/* Step 2: Pruefen und entscheiden */}
      {step === 2 && (
        selectedAnfrage ? (
          <div className="space-y-6">
            {/* Anfrage Details */}
            <div className="rounded-2xl border bg-card p-6 space-y-4">
              <h3 className="font-semibold text-lg">{tx('Anfrage-Details')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Interessent')}</p>
                  <p className="font-medium">
                    {`${selectedAnfrage.fields.interessent_vorname ?? ''} ${selectedAnfrage.fields.interessent_nachname ?? ''}`.trim() || '—'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('E-Mail')}</p>
                  <p className="font-medium">{selectedAnfrage.fields.interessent_email ?? '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Telefon')}</p>
                  <p className="font-medium">{selectedAnfrage.fields.interessent_telefon ?? '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Hund')}</p>
                  <p className="font-medium">
                    {selectedAnfrage.fields.hund_name ?? '—'}
                    {selectedAnfrage.fields.hund_rasse ? ` (${selectedAnfrage.fields.hund_rasse})` : ''}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Gewünschte Anreise')}</p>
                  <p className="font-medium">
                    {selectedAnfrage.fields.wunsch_anreise ? formatDate(selectedAnfrage.fields.wunsch_anreise) : '—'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Gewünschte Abreise')}</p>
                  <p className="font-medium">
                    {selectedAnfrage.fields.wunsch_abreise ? formatDate(selectedAnfrage.fields.wunsch_abreise) : '—'}
                  </p>
                </div>
              </div>
              {selectedAnfrage.fields.nachricht && (
                <div className="space-y-1 pt-2 border-t">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{tx('Nachricht')}</p>
                  <p className="text-sm">{selectedAnfrage.fields.nachricht}</p>
                </div>
              )}
            </div>

            {/* Aktionen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={submitting}
                onClick={handleAblehnen}
                className="rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-6 text-left space-y-2 hover:bg-destructive/10 transition-colors disabled:opacity-50"
              >
                <div className="flex items-center gap-2 text-destructive font-semibold">
                  <IconX size={20} className="shrink-0" />
                  {tx('Anfrage ablehnen')}
                </div>
                <p className="text-sm text-muted-foreground">
                  {tx('Die Anfrage wird als abgelehnt markiert. Keine Buchung wird angelegt.')}
                </p>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleBestaetigenWeiter}
                className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-500/5 p-6 text-left space-y-2 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
              >
                <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                  <IconCheck size={20} className="shrink-0" />
                  {tx('Bestätigen & Buchung anlegen')}
                </div>
                <p className="text-sm text-muted-foreground">
                  {tx('Die Anfrage wird bestätigt und du legst direkt eine Buchung an.')}
                </p>
              </button>
            </div>

            <div className="flex justify-start">
              <Button variant="ghost" onClick={() => setStep(1)}>
                {tx('Andere Anfrage wählen')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">{tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}</p>
            <Button variant="outline" onClick={() => setStep(1)}>{tx('Neu starten')}</Button>
          </div>
        )
      )}

      {/* Step 3: Buchung anlegen */}
      {step === 3 && (
        outcome === 'bestaetigt' ? (
          <div className="space-y-8">
            {/* Hinweis Freitext-Namen */}
            <div className="rounded-xl border bg-secondary/50 p-4 flex gap-3">
              <IconInfoCircle size={20} className="text-primary shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-medium">{tx('Bitte Kundendatensatz auswählen oder anlegen')}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedAnfrage
                    ? tx(tx`Die Anfrage enthält den Namen „${selectedAnfrage.fields.interessent_vorname ?? ''} ${selectedAnfrage.fields.interessent_nachname ?? ''}". Bitte wähle den passenden Kunden aus oder lege einen neuen Datensatz an.`)
                    : tx('Bitte wähle den passenden Kunden aus oder lege einen neuen Datensatz an.')}
                </p>
              </div>
            </div>

            {/* Kunde auswaehlen */}
            <section className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <IconUser size={18} className="text-primary shrink-0" />
                {tx('Kunde')}
                {selectedKundeId && (
                  <span className="ml-auto text-xs text-emerald-600 font-normal flex items-center gap-1">
                    <IconCheck size={14} className="shrink-0" />
                    {tx('Ausgewählt')}
                  </span>
                )}
              </h3>
              <EntitySelectStep
                items={kunden.map((k) => ({
                  id: k.record_id,
                  title: `${k.fields.vorname ?? ''} ${k.fields.nachname ?? ''}`.trim() || tx('Unbekannter Kunde'),
                  subtitle: [k.fields.telefon, k.fields.email].filter(Boolean).join(' · ') || undefined,
                  icon: <IconUser size={18} className="text-primary" />,
                }))}
                onSelect={(id) => {
                  setSelectedKundeId(id);
                  setSelectedHundId(null);
                  setShowCreateHund(false);
                }}
                createLabel={tx('Neuen Kunden anlegen')}
                onCreateNew={() => {
                  setShowCreateKunde((v) => !v);
                  if (!showCreateKunde) {
                    setKundeVorname(selectedAnfrage?.fields.interessent_vorname ?? '');
                    setKundeNachname(selectedAnfrage?.fields.interessent_nachname ?? '');
                    setKundeTelefon(selectedAnfrage?.fields.interessent_telefon ?? '');
                    setKundeEmail(selectedAnfrage?.fields.interessent_email ?? '');
                  }
                }}
                searchPlaceholder={tx('Kunden suchen …')}
                createDialog={showCreateKunde ? (
                  <div className="rounded-2xl border bg-card p-4 space-y-3">
                    <p className="text-sm font-medium">{tx('Neuer Kunde')}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        value={kundeVorname}
                        onChange={(e) => setKundeVorname(e.target.value)}
                        placeholder={tx('Vorname')}
                      />
                      <Input
                        value={kundeNachname}
                        onChange={(e) => setKundeNachname(e.target.value)}
                        placeholder={tx('Nachname')}
                      />
                      <Input
                        value={kundeTelefon}
                        onChange={(e) => setKundeTelefon(e.target.value)}
                        placeholder={tx('Telefon')}
                        type="tel"
                      />
                      <Input
                        value={kundeEmail}
                        onChange={(e) => setKundeEmail(e.target.value)}
                        placeholder={tx('E-Mail')}
                        type="email"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        disabled={!kundeVorname || !kundeNachname || submitting}
                        onClick={handleCreateKunde}
                      >
                        {tx('Anlegen')}
                      </Button>
                      <Button variant="ghost" onClick={() => setShowCreateKunde(false)}>
                        {tx('Abbrechen')}
                      </Button>
                    </div>
                  </div>
                ) : undefined}
              />
            </section>

            {/* Hund auswaehlen (nur wenn Kunde gewaehlt) */}
            {selectedKundeId && (
              <section className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <IconDog size={18} className="text-primary shrink-0" />
                  {tx('Hund')}
                  {selectedHundId && (
                    <span className="ml-auto text-xs text-emerald-600 font-normal flex items-center gap-1">
                      <IconCheck size={14} className="shrink-0" />
                      {tx('Ausgewählt')}
                    </span>
                  )}
                </h3>
                {hundeForKunde.length === 0 && !showCreateHund && (
                  <p className="text-sm text-muted-foreground">
                    {tx('Noch kein Hund für diesen Kunden. Bitte einen anlegen.')}
                  </p>
                )}
                <EntitySelectStep
                  items={hundeForKunde.map((h) => ({
                    id: h.record_id,
                    title: h.fields.name ?? tx('Unbekannter Hund'),
                    subtitle: h.fields.rasse ?? undefined,
                    icon: <IconDog size={18} className="text-primary" />,
                  }))}
                  onSelect={(id) => setSelectedHundId(id)}
                  createLabel={tx('Neuen Hund anlegen')}
                  onCreateNew={() => {
                    setShowCreateHund((v) => !v);
                    if (!showCreateHund) {
                      setHundName(selectedAnfrage?.fields.hund_name ?? '');
                      setHundRasse(selectedAnfrage?.fields.hund_rasse ?? '');
                    }
                  }}
                  searchPlaceholder={tx('Hund suchen …')}
                  createDialog={showCreateHund ? (
                    <div className="rounded-2xl border bg-card p-4 space-y-3">
                      <p className="text-sm font-medium">{tx('Neuer Hund')}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          value={hundName}
                          onChange={(e) => setHundName(e.target.value)}
                          placeholder={tx('Name des Hundes')}
                        />
                        <Input
                          value={hundRasse}
                          onChange={(e) => setHundRasse(e.target.value)}
                          placeholder={tx('Rasse (optional)')}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          disabled={!hundName || submitting}
                          onClick={handleCreateHund}
                        >
                          {tx('Anlegen')}
                        </Button>
                        <Button variant="ghost" onClick={() => setShowCreateHund(false)}>
                          {tx('Abbrechen')}
                        </Button>
                      </div>
                    </div>
                  ) : undefined}
                />
              </section>
            )}

            {/* Platz auswaehlen */}
            <section className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <IconHome size={18} className="text-primary shrink-0" />
                {tx('Platz')}
                {selectedPlatzId && (
                  <span className="ml-auto text-xs text-emerald-600 font-normal flex items-center gap-1">
                    <IconCheck size={14} className="shrink-0" />
                    {tx('Ausgewählt')}
                  </span>
                )}
              </h3>
              <EntitySelectStep
                items={verfuegbarePlaetze.map((p) => ({
                  id: p.record_id,
                  title: p.fields.bezeichnung ?? tx('Unbekannter Platz'),
                  subtitle: p.fields.typ?.label ?? undefined,
                  icon: <IconHome size={18} className="text-primary" />,
                }))}
                onSelect={(id) => setSelectedPlatzId(id)}
                searchPlaceholder={tx('Platz suchen …')}
                emptyText={tx('Keine verfügbaren Plätze')}
                emptyIcon={<IconAlertCircle size={40} className="text-muted-foreground" />}
              />
            </section>

            {/* Buchungsdetails */}
            <section className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <IconCalendar size={18} className="text-primary shrink-0" />
                {tx('Buchungsdetails')}
              </h3>
              <div className="rounded-2xl border bg-card p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">{tx('Anreisedatum')} *</label>
                    <Input
                      type="date"
                      value={anreisedatum}
                      onChange={(e) => setAnreisedatum(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">{tx('Abreisedatum')} *</label>
                    <Input
                      type="date"
                      value={abreisedatum}
                      onChange={(e) => setAbreisedatum(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">{tx('Preis (€)')}</label>
                    <Input
                      type="number"
                      value={preis}
                      onChange={(e) => setPreis(e.target.value)}
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">{tx('Besondere Hinweise')}</label>
                  <Textarea
                    value={besondereHinweise}
                    onChange={(e) => setBesondereHinweise(e.target.value)}
                    placeholder={tx('Allergien, Medikamente, Futterwünsche …')}
                    rows={3}
                  />
                </div>
              </div>
            </section>

            {/* Abschluss-Button */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                disabled={
                  !selectedKundeId ||
                  !selectedHundId ||
                  !selectedPlatzId ||
                  !anreisedatum ||
                  !abreisedatum ||
                  submitting
                }
                onClick={handleBuchungAnlegen}
                size="lg"
              >
                <IconCheck size={18} className="shrink-0 mr-2" />
                {tx('Buchung anlegen')}
              </Button>
              <Button variant="ghost" onClick={() => setStep(2)}>
                {tx('Zurück zur Entscheidung')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">{tx('Dieser Schritt braucht die Bestätigung aus Schritt 2.')}</p>
            <Button variant="outline" onClick={() => setStep(1)}>{tx('Neu starten')}</Button>
          </div>
        )
      )}
    </IntentWizardShell>
  );
}
