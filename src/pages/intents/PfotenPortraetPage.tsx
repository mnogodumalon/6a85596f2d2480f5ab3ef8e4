/**
 * Pfoten-Portraet erstellen — 2-Schritt-Wizard.
 * Steps: 1) Buchung auswaehlen (nur ausgecheckte) → 2) Titel & Widmung verfassen → Fertig.
 * Reads: buchungen, kunden, hunde, plaetze. Writes: pfotenPortraets (createPfotenPortraet).
 * Composes: IntentWizardShell, EntitySelectStep.
 */

import { useState } from 'react';
import { format } from 'date-fns';
import { IconPawFilled, IconCircleCheck } from '@tabler/icons-react';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichBuchungen } from '@/lib/enrich';
import { formatDate } from '@/lib/formatters';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import type { EnrichedBuchungen } from '@/types/enriched';
import { tx } from '@/i18n';

export default function PfotenPortraetPage() {
  const data = useDashboardData();
  const { buchungen, kundenMap, hundeMap, plaetzeMap, loading, error, fetchAll } = data;

  const [step, setStep] = useState(1);
  const [selectedBuchung, setSelectedBuchung] = useState<EnrichedBuchungen | null>(null);
  const [titel, setTitel] = useState('');
  const [widmung, setWidmung] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const enrichedBuchungen = enrichBuchungen(buchungen, { kundenMap, hundeMap, plaetzeMap });
  const ausgecheckteBuchungen = enrichedBuchungen.filter(
    b => b.fields.status?.key === 'ausgecheckt'
  );

  const handleBuchungSelect = (id: string) => {
    const found = ausgecheckteBuchungen.find(b => b.record_id === id);
    if (found) {
      setSelectedBuchung(found);
      setStep(2);
    }
  };

  const handleSubmit = async () => {
    if (!selectedBuchung || !titel) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const hundId = extractRecordId(selectedBuchung.fields.hund);
      await LivingAppsService.createPfotenPortraet({
        buchung: createRecordUrl(APP_IDS.BUCHUNGEN, selectedBuchung.record_id),
        hund: hundId ? createRecordUrl(APP_IDS.HUNDE, hundId) : undefined,
        titel,
        widmung: widmung || undefined,
        erstellungsdatum: format(new Date(), 'yyyy-MM-dd'),
        versandstatus: 'in_bearbeitung',
      });
      await fetchAll();
      setDone(true);
    } catch {
      setSubmitError(tx('Fehler beim Anlegen des Portraets. Bitte erneut versuchen.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedBuchung(null);
    setTitel('');
    setWidmung('');
    setSubmitError(null);
    setDone(false);
  };

  if (done) {
    return (
      <IntentWizardShell
        title={tx('Pfoten-Portraet erstellen')}
        subtitle={tx('Für abgereiste Gäste')}
        steps={[{ label: tx('Buchung') }, { label: tx('Portraet') }]}
        currentStep={2}
        onStepChange={setStep}
        loading={false}
        error={null}
        onRetry={fetchAll}
      >
        <div className="flex flex-col items-center justify-center py-16 space-y-6 text-center">
          <div className="rounded-full bg-emerald-100 p-5">
            <IconCircleCheck size={48} className="text-emerald-600" stroke={1.5} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-foreground">
              {tx('Pfoten-Portraet erstellt!')}
            </h2>
            <p className="text-sm text-muted-foreground max-w-sm">
              {tx('Du findest es unter den Pfoten-Portraets. Fotos kannst du direkt im Datensatz hinzufügen.')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button onClick={handleReset} variant="outline">
              {tx('Neues Portraet anlegen')}
            </Button>
            <Button asChild>
              <a href="#/">{tx('Zurück zum Dashboard')}</a>
            </Button>
          </div>
        </div>
      </IntentWizardShell>
    );
  }

  return (
    <IntentWizardShell
      title={tx('Pfoten-Portraet erstellen')}
      subtitle={tx('Für abgereiste Gäste')}
      steps={[{ label: tx('Buchung') }, { label: tx('Portraet') }]}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {step === 1 && (
        <EntitySelectStep
          items={ausgecheckteBuchungen.map(b => ({
            id: b.record_id,
            title: b.kundeName || tx('Unbekannter Kunde'),
            subtitle: [
              b.hundName,
              b.fields.anreisedatum && b.fields.abreisedatum
                ? `${formatDate(b.fields.anreisedatum)} – ${formatDate(b.fields.abreisedatum)}`
                : b.fields.anreisedatum
                ? formatDate(b.fields.anreisedatum)
                : null,
            ]
              .filter(Boolean)
              .join(' · '),
            status: b.fields.status
              ? { key: b.fields.status.key, label: b.fields.status.label }
              : undefined,
            icon: <IconPawFilled size={20} className="text-primary" />,
          }))}
          onSelect={handleBuchungSelect}
          searchPlaceholder={tx('Buchung suchen …')}
          emptyText={tx('Keine ausgecheckten Buchungen gefunden.')}
          emptyIcon={<IconPawFilled size={32} className="text-muted-foreground" />}
        />
      )}

      {step === 2 && (
        selectedBuchung ? (
          <div className="space-y-6 max-w-lg mx-auto">
            {/* Context card */}
            <div className="rounded-2xl border bg-secondary/40 p-4 flex items-start gap-3">
              <IconPawFilled size={20} className="text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{selectedBuchung.kundeName}</p>
                <p className="text-sm text-muted-foreground truncate">
                  {[
                    selectedBuchung.hundName,
                    selectedBuchung.fields.anreisedatum && selectedBuchung.fields.abreisedatum
                      ? `${formatDate(selectedBuchung.fields.anreisedatum)} – ${formatDate(selectedBuchung.fields.abreisedatum)}`
                      : selectedBuchung.fields.anreisedatum
                      ? formatDate(selectedBuchung.fields.anreisedatum)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            {/* Form */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="titel">
                  {tx('Titel')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="titel"
                  value={titel}
                  onChange={e => setTitel(e.target.value)}
                  placeholder={tx('z. B. Bello auf Abenteuerpfoten')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="widmung">{tx('Widmung')}</Label>
                <Textarea
                  id="widmung"
                  value={widmung}
                  onChange={e => setWidmung(e.target.value)}
                  placeholder={tx('Eine persönliche Widmung für den Gast …')}
                  rows={4}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {tx('Fotos können nach dem Anlegen im Datensatz hinzugefügt werden.')}
              </p>
            </div>

            {submitError && (
              <p className="text-sm text-destructive">{submitError}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                {tx('Zurück')}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!titel || submitting}
                className="sm:flex-1"
              >
                {submitting ? tx('Wird angelegt …') : tx('Portraet anlegen')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">
              {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
            </p>
            <Button variant="outline" onClick={() => setStep(1)}>
              {tx('Neu starten')}
            </Button>
          </div>
        )
      )}
    </IntentWizardShell>
  );
}
