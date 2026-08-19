import { useMemo, useState, useCallback } from 'react';
import { format, parseISO, isToday, isBefore, isAfter, startOfDay } from 'date-fns';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { DashboardSkeleton, DashboardError } from '@/components/DashboardStates';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { ResourceTimeline, ResourceTimelineSkeleton, type ResourceEvent, type ResourceGroup } from '@/components/widgets/ResourceTimeline';
import { tx, dateFnsLocale, appLabel } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { APP_IDS, lookupOption } from '@/types/app';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import {
  IconPaw, IconDoor, IconDoorExit, IconPlus, IconCheck, IconAlertTriangle,
} from '@tabler/icons-react';

export default function DashboardOverview() {
  const data = useDashboardData();
  const {
    kunden, hunde, plaetze, buchungen, buchungsanfragen,
    kundenMap, hundeMap, plaetzeMap, buchungenMap,
    setBuchungen, setBuchungsanfragen,
    loading, error, fetchAll,
  } = data;

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'buchungen') {
        const b = top.record;
        const status = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
        if (status === 'bestaetigt') {
          return { label: tx('Einchecken'), onClick: () => void checkIn(b.record_id) };
        }
        if (status === 'eingecheckt') {
          return { label: tx('Auschecken'), onClick: () => void checkOut(b.record_id) };
        }
      }
      if (top.type === 'buchungsanfragen') {
        const a = top.record;
        const status = typeof a.fields.anfrage_status === 'object' ? a.fields.anfrage_status?.key : a.fields.anfrage_status;
        if (status === 'neu') {
          return { label: tx('Bestätigen'), onClick: () => void confirmAnfrage(a.record_id) };
        }
      }
      return undefined;
    },
  });

  const enrichedBuchungen = crud.enriched.buchungen;
  const enrichedHunde = crud.enriched.hunde;

  const clock = useClock();

  // ─── Computed values for KPIs and lists ────────────────────────────────
  const today = useMemo(() => format(clock, 'yyyy-MM-dd'), [clock]);

  const belegtHeute = useMemo(() =>
    buchungen.filter(b => {
      const status = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
      if (status === 'storniert' || status === 'ausgecheckt') return false;
      const an = b.fields.anreisedatum ?? '';
      const ab = b.fields.abreisedatum ?? '';
      return an <= today && ab >= today;
    }), [buchungen, today]);

  const anreiseHeute = useMemo(() =>
    enrichedBuchungen.filter(b => b.fields.anreisedatum === today && (() => {
      const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
      return s !== 'storniert' && s !== 'ausgecheckt';
    })()),
    [enrichedBuchungen, today]);

  const abreiseHeute = useMemo(() =>
    enrichedBuchungen.filter(b => b.fields.abreisedatum === today && (() => {
      const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
      return s === 'eingecheckt' || s === 'bestaetigt';
    })()),
    [enrichedBuchungen, today]);

  const neueAnfragen = useMemo(() =>
    buchungsanfragen.filter(a => {
      const s = typeof a.fields.anfrage_status === 'object' ? a.fields.anfrage_status?.key : a.fields.anfrage_status;
      return s === 'neu' || !s;
    }),
    [buchungsanfragen]);

  const MAX_PLAETZE = Math.max(plaetze.filter(p => p.fields.verfuegbar !== false).length, 12);
  const freie = MAX_PLAETZE - belegtHeute.length;

  // Context line
  const contextLine = useMemo(() => {
    const ankünfte = anreiseHeute.map(b => b.hundName || b.kundeName).filter(Boolean);
    const abreisen = abreiseHeute.map(b => b.hundName || b.kundeName).filter(Boolean);
    if (ankünfte.length === 0 && abreisen.length === 0) {
      return tx('Heute keine An- oder Abreisen geplant.');
    }
    if (ankünfte.length > 0 && abreisen.length > 0) {
      return tx`${namen(ankünfte)} reist an — ${namen(abreisen)} reist ab.`;
    }
    if (ankünfte.length > 0) {
      return tx`Heute reist ${namen(ankünfte)} an.`;
    }
    return tx`Heute reist ${namen(abreisen)} ab.`;
  }, [anreiseHeute, abreiseHeute, clock]);

  // ─── ResourceTimeline groups & events ─────────────────────────────────
  const groups = useMemo<ResourceGroup[]>(() =>
    plaetze
      .filter(p => p.fields.verfuegbar !== false)
      .map(p => ({
        key: p.record_id,
        label: p.fields.bezeichnung ?? p.record_id,
      })),
    [plaetze]);

  const events = useMemo<ResourceEvent[]>(() =>
    buchungen
      .filter(b => {
        const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
        return s !== 'storniert' && !!b.fields.anreisedatum;
      })
      .map(b => {
        const status = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
        const platzId = extractRecordId(b.fields.platz) ?? '';
        const kundeId = extractRecordId(b.fields.kunde);
        const hundId = extractRecordId(b.fields.hund);
        const kunde = kundeId ? kundenMap.get(kundeId) : undefined;
        const hund = hundId ? hundeMap.get(hundId) : undefined;
        const title = [hund?.fields.name, kunde ? `${kunde.fields.vorname ?? ''} ${kunde.fields.nachname ?? ''}`.trim() : '']
          .filter(Boolean).join(' · ');
        const tone =
          status === 'eingecheckt' ? 'success' as const
          : status === 'ausgecheckt' ? 'default' as const
          : status === 'bestaetigt' ? 'primary' as const
          : 'default' as const;
        return {
          id: `buchung:${b.record_id}`,
          start: b.fields.anreisedatum!,
          end: b.fields.abreisedatum,
          allDay: true,
          title: title || tx('Buchung'),
          subtitle: status ? (typeof b.fields.status === 'object' ? b.fields.status?.label : status) ?? undefined : undefined,
          tone,
          group: platzId,
        };
      }),
    [buchungen, kundenMap, hundeMap]);

  // ─── Write helpers ─────────────────────────────────────────────────────
  const checkIn = useCallback(async (id: string) => {
    const prev = buchungen.map(b => b);
    setBuchungen(bs => bs.map(b =>
      b.record_id === id ? { ...b, fields: { ...b.fields, status: lookupOption('buchungen', 'status', 'eingecheckt') } } : b
    ));
    try {
      await LivingAppsService.updateBuchungenEntry(id, { status: 'eingecheckt' });
      undoToast(tx('Eingecheckt'), async () => {
        setBuchungen(prev);
        await LivingAppsService.updateBuchungenEntry(id, { status: 'bestaetigt' });
      });
    } catch {
      await fetchAll();
    }
  }, [buchungen, setBuchungen, fetchAll]);

  const checkOut = useCallback(async (id: string) => {
    const prev = buchungen.map(b => b);
    setBuchungen(bs => bs.map(b =>
      b.record_id === id ? { ...b, fields: { ...b.fields, status: lookupOption('buchungen', 'status', 'ausgecheckt') } } : b
    ));
    try {
      await LivingAppsService.updateBuchungenEntry(id, { status: 'ausgecheckt' });
      undoToast(tx('Ausgecheckt'), async () => {
        setBuchungen(prev);
        await LivingAppsService.updateBuchungenEntry(id, { status: 'eingecheckt' });
      });
    } catch {
      await fetchAll();
    }
  }, [buchungen, setBuchungen, fetchAll]);

  const confirmAnfrage = useCallback(async (id: string) => {
    const prev = buchungsanfragen.map(a => a);
    setBuchungsanfragen(as => as.map(a =>
      a.record_id === id ? { ...a, fields: { ...a.fields, anfrage_status: lookupOption('buchungsanfragen', 'anfrage_status', 'bestaetigt') } } : a
    ));
    try {
      await LivingAppsService.updateBuchungsanfragenEntry(id, { anfrage_status: 'bestaetigt' });
      undoToast(tx('Anfrage bestätigt'), async () => {
        setBuchungsanfragen(prev);
        await LivingAppsService.updateBuchungsanfragenEntry(id, { anfrage_status: 'neu' });
      });
    } catch {
      await fetchAll();
    }
  }, [buchungsanfragen, setBuchungsanfragen, fetchAll]);

  const reschedule = useCallback(async (id: string, newStart: string, newEnd?: string, newGroup?: string) => {
    const rid = id.split(':')[1] ?? '';
    if (!rid) return;
    const prev = buchungen.map(b => b);
    const platzPatch = newGroup ? { platz: createRecordUrl(APP_IDS.PLAETZE, newGroup) } : {};
    setBuchungen(bs => bs.map(b =>
      b.record_id === rid
        ? { ...b, fields: { ...b.fields, anreisedatum: newStart, ...(newEnd ? { abreisedatum: newEnd } : {}), ...platzPatch } }
        : b
    ));
    try {
      await LivingAppsService.updateBuchungenEntry(rid, {
        anreisedatum: newStart,
        ...(newEnd ? { abreisedatum: newEnd } : {}),
        ...platzPatch,
      });
      undoToast(tx('Buchung verschoben'));
    } catch {
      setBuchungen(prev);
      await fetchAll();
    }
  }, [buchungen, setBuchungen, fetchAll]);

  const resize = useCallback(async (id: string, newStart: string, newEnd: string) => {
    const rid = id.split(':')[1] ?? '';
    if (!rid) return;
    const prev = buchungen.map(b => b);
    setBuchungen(bs => bs.map(b =>
      b.record_id === rid ? { ...b, fields: { ...b.fields, anreisedatum: newStart, abreisedatum: newEnd } } : b
    ));
    try {
      await LivingAppsService.updateBuchungenEntry(rid, { anreisedatum: newStart, abreisedatum: newEnd });
      undoToast(tx('Zeitraum angepasst'));
    } catch {
      setBuchungen(prev);
      await fetchAll();
    }
  }, [buchungen, setBuchungen, fetchAll]);

  // ─── Hero: unconfirmed check-outs today ────────────────────────────────
  const fälligeAbreisen = useMemo(() =>
    abreiseHeute.filter(b => {
      const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
      return s === 'eingecheckt';
    }),
    [abreiseHeute]);

  // ─── Early returns (hooks above this line!) ────────────────────────────
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // ─── Worklist items ────────────────────────────────────────────────────
  const anreiseItems = anreiseHeute.map(b => {
    const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
    return {
      id: b.record_id,
      title: b.hundName || b.kundeName || tx('Buchung'),
      secondLine: (
        <>
          <span className="text-muted-foreground">{b.kundeName || ''}</span>
          {b.platzName ? <span className="text-muted-foreground"> · {b.platzName}</span> : null}
          {s === 'bestaetigt'
            ? <span className="ml-1 font-medium text-amber-600"> · {tx('Einchecken ausstehend')}</span>
            : s === 'eingecheckt'
            ? <span className="ml-1 font-medium text-emerald-600"> · {tx('Eingecheckt')}</span>
            : null}
        </>
      ),
      action: s === 'bestaetigt'
        ? { label: tx('✓ Check-in'), onClick: () => void checkIn(b.record_id) }
        : undefined,
    };
  });

  const abreiseItems = abreiseHeute.map(b => {
    const s = typeof b.fields.status === 'object' ? b.fields.status?.key : b.fields.status;
    return {
      id: b.record_id,
      title: b.hundName || b.kundeName || tx('Buchung'),
      secondLine: (
        <>
          <span className="text-muted-foreground">{b.kundeName || ''}</span>
          {b.platzName ? <span className="text-muted-foreground"> · {b.platzName}</span> : null}
          {s === 'eingecheckt'
            ? <span className="ml-1 font-medium text-amber-600"> · {tx('Check-out ausstehend')}</span>
            : null}
        </>
      ),
      action: s === 'eingecheckt'
        ? { label: tx('✓ Check-out'), onClick: () => void checkOut(b.record_id) }
        : undefined,
    };
  });

  const anfragenItems = neueAnfragen.slice(0, 8).map(a => ({
    id: a.record_id,
    title: `${a.fields.hund_name ?? '?'} (${a.fields.interessent_vorname ?? ''} ${a.fields.interessent_nachname ?? ''}`.trim() + ')',
    secondLine: (
      <>
        <span className="text-muted-foreground">
          {a.fields.wunsch_anreise ? formatDate(a.fields.wunsch_anreise) : ''}
          {a.fields.wunsch_abreise ? ` – ${formatDate(a.fields.wunsch_abreise)}` : ''}
        </span>
        <span className="ml-1 font-medium text-primary"> · {tx('Neu')}</span>
      </>
    ),
    action: { label: tx('✓ Bestätigen'), onClick: () => void confirmAnfrage(a.record_id) },
  }));

  // Empty state for worklists
  const nextAnreise = enrichedBuchungen
    .filter(b => (b.fields.anreisedatum ?? '') > today)
    .sort((a, b) => (a.fields.anreisedatum ?? '') < (b.fields.anreisedatum ?? '') ? -1 : 1)[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{gruss(clock)}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <button
          onClick={() => crud.buchungen.openCreate({ anreisedatum: today, status: 'bestaetigt' })}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
        >
          <IconPlus size={16} className="shrink-0" />
          {tx('Neue Buchung')}
        </button>
      </div>

      <DashboardGrid
        variant="wide"
        hero={fälligeAbreisen.length > 0 && (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{
              label: tx('Auschecken'),
              onClick: () => void checkOut(fälligeAbreisen[0].record_id),
            }}
          >
            <b>{namen(fälligeAbreisen.map(b => b.hundName || b.kundeName).filter(Boolean))}</b>
            {' '}{tx('wartet auf Check-out — bitte jetzt abmelden.')}
          </HeroBanner>
        )}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Belegt heute')}
              value={`${belegtHeute.length} / ${MAX_PLAETZE}`}
              icon={<IconPaw size={16} className="shrink-0" />}
              tone={belegtHeute.length >= MAX_PLAETZE ? 'warning' : 'default'}
            />
            <StatStripItem
              title={tx('Freie Plätze')}
              value={freie}
              icon={<IconPaw size={16} className="shrink-0" />}
              tone={freie === 0 ? 'destructive' : freie <= 2 ? 'warning' : 'success'}
            />
            <StatStripItem
              title={tx('Anreisen heute')}
              value={anreiseHeute.length}
              icon={<IconDoor size={16} className="shrink-0" />}
              tone={anreiseHeute.length > 0 ? 'primary' : 'default'}
            />
            <StatStripItem
              title={tx('Abreisen heute')}
              value={abreiseHeute.length}
              icon={<IconDoorExit size={16} className="shrink-0" />}
              tone={fälligeAbreisen.length > 0 ? 'warning' : 'default'}
            />
            <StatStripItem
              title={tx('Neue Anfragen')}
              value={neueAnfragen.length}
              icon={<IconCheck size={16} className="shrink-0" />}
              tone={neueAnfragen.length > 0 ? 'primary' : 'default'}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            events={events}
            groups={groups}
            axis="day"
            defaultRange="week"
            locale={dateFnsLocale()}
            onEventClick={ev => {
              const rid = ev.id.split(':')[1] ?? '';
              const b = buchungen.find(x => x.record_id === rid);
              if (b) crud.buchungen.openDetail(b);
            }}
            onEventDrop={reschedule}
            onEventResize={resize}
            onRangeCreate={(start, end, group) => {
              crud.buchungen.openCreate({
                anreisedatum: format(start, 'yyyy-MM-dd'),
                abreisedatum: format(end, 'yyyy-MM-dd'),
                platz: group,
                status: 'bestaetigt',
              });
            }}
            onEmptyClick={(date, group) => {
              crud.buchungen.openCreate({
                anreisedatum: format(date, 'yyyy-MM-dd'),
                platz: group,
                status: 'bestaetigt',
              });
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Anreisen & Abreisen heute')}
              items={[...anreiseItems, ...abreiseItems]}
              onItemClick={id => {
                const b = buchungen.find(x => x.record_id === id);
                if (b) crud.buchungen.openDetail(b);
              }}
              empty={
                nextAnreise
                  ? {
                      text: tx`Nächste Anreise: ${nextAnreise.hundName || nextAnreise.kundeName} am ${formatDate(nextAnreise.fields.anreisedatum)}`,
                      action: { label: tx('Neue Buchung'), onClick: () => crud.buchungen.openCreate({ anreisedatum: today }) },
                    }
                  : {
                      text: tx('Keine Buchungen geplant — jetzt starten!'),
                      action: { label: tx('Erste Buchung anlegen'), onClick: () => crud.buchungen.openCreate({ status: 'bestaetigt' }) },
                    }
              }
            />
            <WorkList
              title={tx('Neue Buchungsanfragen')}
              items={anfragenItems}
              onItemClick={id => {
                const a = buchungsanfragen.find(x => x.record_id === id);
                if (a) crud.buchungsanfragen.openDetail(a);
              }}
              empty={{
                text: tx('Keine offenen Anfragen — alles bestätigt!'),
                action: { label: tx('Anfrage anlegen'), onClick: () => crud.buchungsanfragen.openCreate({}) },
              }}
            />
          </>
        }
      />

      {crud.surfaces}
    </div>
  );
}
