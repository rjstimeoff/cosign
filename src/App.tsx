import { createContext, Fragment, useContext, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  SessionProvider,
  useSession,
  REASON_CODES,
  GRANT_DURATION_OPTIONS,
  CURRENT_NOTE_ID,
} from './state/session'
import {
  patient,
  problems,
  medications,
  allergies,
  imaging,
  referrals,
  immunizations,
  visits,
  vitals,
  labs,
  draftTemplate,
  confidentialNotes,
  seedAuditEvents,
} from './data/patient'
import { todaysTrends, watchTrends, stableLabs } from './lib/derive'
import type {
  AccessRequest,
  AuditAction,
  AuditEvent,
  ConfidentialNote,
  LabResult,
  MedFlagSeverity,
  ReferralStatus,
  Role,
  TrendDirection,
  TrendValence,
  VisitNote,
} from './data/types'
import DitherField from './components/anim/DitherField'
import decisionsMd from '../DECISIONS.md?raw'

/**
 * The design reference — a plain, organized record of the decisions made so
 * far, one coherent section per topic. It is NOT the product and holds no
 * product components; things get added here only after we decide them together.
 *
 * Decided so far: white canvas, warm ink + warm grey family, Host Grotesk
 * (one face), teal accent.
 */

function Section({
  n,
  title,
  children,
}: {
  n: string
  title: string
  children: ReactNode
}) {
  return (
    <section style={{ marginBottom: 64 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 12,
          paddingBottom: 10,
          marginBottom: 24,
          borderBottom: '1px solid var(--color-hairline)',
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>{n}</span>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>
          {title}
        </h2>
      </div>
      {children}
    </section>
  )
}

function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        fontSize: 11,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--color-ink-muted)',
        marginBottom: 12,
      }}
    >
      {children}
    </div>
  )
}

function Swatch({
  color,
  name,
  hex,
  role,
}: {
  color: string
  name: string
  hex: string
  role: string
}) {
  return (
    <div style={{ width: 148 }}>
      <div
        style={{
          height: 64,
          borderRadius: 8,
          background: color,
          boxShadow: 'inset 0 0 0 1px rgba(28,25,23,0.08)',
        }}
      />
      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>
        {name}
      </div>
      <div className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>
        {hex}
      </div>
      <div style={{ fontSize: 12, color: 'var(--color-ink-faint)', marginTop: 2 }}>
        {role}
      </div>
    </div>
  )
}

function SwatchRow({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, marginBottom: 28 }}>
      {children}
    </div>
  )
}

/* ── Typography ─────────────────────────────────────────────────────────── */

function Typography() {
  return (
    <Section n="01" title="Typography">
      <GroupLabel>Typeface</GroupLabel>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 40, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.1 }}>
          Host Grotesk
        </div>
        <div style={{ marginTop: 8, fontSize: 14, color: 'var(--color-ink-soft)', maxWidth: '52ch' }}>
          One typeface for the entire project. Names, body, labels, and
          identifiers are all set in it — differentiated by weight, size, and
          tabular figures rather than by switching faces.
        </div>
      </div>

      <GroupLabel>Weights</GroupLabel>
      <div style={{ marginBottom: 32, lineHeight: 1.4 }}>
        {[
          [400, 'Regular'],
          [500, 'Medium'],
          [600, 'Semibold'],
          [700, 'Bold'],
        ].map(([w, label]) => (
          <div key={w} style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span style={{ width: 128, fontSize: 12, color: 'var(--color-ink-muted)' }}>
              {label} · {w}
            </span>
            <span style={{ fontWeight: w as number, fontSize: 22, color: 'var(--color-ink)' }}>
              The quick brown fox
            </span>
          </div>
        ))}
      </div>

      <GroupLabel>Numerals — tabular figures</GroupLabel>
      <div
        className="tnum"
        style={{ display: 'flex', gap: 36, alignItems: 'baseline', flexWrap: 'wrap' }}
      >
        {[['146/92', 'mmHg'], ['8.1', '%'], ['68', 'mL/min'], ['1.28', 'mg/dL']].map(([v, u]) => (
          <span key={v} style={{ fontSize: 28, fontWeight: 500, color: 'var(--color-ink)' }}>
            {v} <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{u}</span>
          </span>
        ))}
      </div>
      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--color-ink-faint)' }}>
        Figures are equal-width, so values line up in a column.
      </div>
    </Section>
  )
}

/* ── Color palette ──────────────────────────────────────────────────────── */

function Color() {
  return (
    <Section n="02" title="Color palette">
      <GroupLabel>Surface</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-canvas)" name="canvas" hex="#ffffff" role="the page" />
      </SwatchRow>

      <GroupLabel>Text — the warm ink family</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-ink)" name="ink" hex="#1c1917" role="primary text" />
        <Swatch color="var(--color-ink-soft)" name="ink-soft" hex="#48423b" role="secondary text" />
        <Swatch color="var(--color-ink-muted)" name="ink-muted" hex="#6b645c" role="metadata" />
        <Swatch color="var(--color-ink-faint)" name="ink-faint" hex="#a49b90" role="disabled" />
      </SwatchRow>

      <GroupLabel>Lines &amp; fills</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-hairline)" name="hairline" hex="#e8e4de" role="dividers" />
        <Swatch color="var(--color-fill)" name="fill" hex="#f6f3ef" role="subtle ground" />
      </SwatchRow>

      <GroupLabel>Accent — deep teal</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-accent)" name="accent" hex="#0f766e" role="interaction" />
        <Swatch color="var(--color-accent-strong)" name="accent-strong" hex="#0b5e57" role="hover / pressed" />
        <Swatch color="var(--color-accent-tint)" name="accent-tint" hex="#e2f0ee" role="selected ground" />
      </SwatchRow>

      <GroupLabel>Status — vibrant, used as accents not blasts</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-positive)" name="positive" hex="#14a44f" role="improving / good" />
        <Swatch color="var(--color-positive-tint)" name="positive-tint" hex="#e6f6ec" role="subtle fill" />
        <Swatch color="var(--color-caution)" name="caution" hex="#f5a524" role="watch / trending" />
        <Swatch color="var(--color-caution-tint)" name="caution-tint" hex="#fdf0d6" role="subtle fill" />
        <Swatch color="var(--color-danger)" name="danger" hex="#e5443c" role="critical / conflict" />
        <Swatch color="var(--color-danger-tint)" name="danger-tint" hex="#fceae8" role="subtle fill" />
      </SwatchRow>

      <GroupLabel>Stable — the one trend state that isn&rsquo;t grey</GroupLabel>
      <SwatchRow>
        <Swatch color="var(--color-stable)" name="stable" hex="#38bdf8" role="steady / in range" />
      </SwatchRow>
      <p style={{ marginTop: -12, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '60ch' }}>
        A measurement holding steady reads as a calm sky-blue, not as absent —
        grey is reserved for access state (a locked item), which is a different
        kind of thing from a clinical reading.
      </p>
    </Section>
  )
}

/* ── Space ──────────────────────────────────────────────────────────────── */

function Space() {
  const steps: [string, number, string][] = [
    ['space-0.5', 2, 'icon-to-text nudge'],
    ['space-1', 4, 'inside a tight control'],
    ['space-2', 8, 'related items, compact gaps'],
    ['space-3', 12, 'comfortable inner padding'],
    ['space-4', 16, 'default padding & gap'],
    ['space-6', 24, 'separating groups'],
    ['space-8', 32, 'section inner padding'],
    ['space-12', 48, 'between sections'],
    ['space-16', 64, 'page-level breaks'],
  ]
  return (
    <Section n="03" title="Space">
      <GroupLabel>One scale · base 4px · padding, gap &amp; margin alike</GroupLabel>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 40 }}>
        {steps.map(([name, px, use]) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span className="tnum" style={{ width: 88, fontSize: 12, color: 'var(--color-ink)', fontWeight: 500 }}>
              {name}
            </span>
            <span className="tnum" style={{ width: 40, fontSize: 12, color: 'var(--color-ink-muted)' }}>
              {px}px
            </span>
            <span style={{ height: 16, width: px, background: 'var(--color-ink-faint)', borderRadius: 3, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>{use}</span>
          </div>
        ))}
      </div>

      <GroupLabel>In place — the same scale on one element</GroupLabel>
      <SpacingExample />
      <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '60ch' }}>
        Illustration only — the card's real design comes later. Note how the
        gaps encode grouping: 68 and mL/min sit 4px apart because they're one
        reading; the lines sit 8px apart; the card breathes at 16.
      </p>
    </Section>
  )
}

/* A teaching figure: a mock lab card shown as it looks, and exploded with each
   gap drawn at true size and labeled. Not a product component. */
function SpacingExample() {
  const CardLines = () => (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink-soft)' }}>eGFR</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 7, height: 7, borderRadius: 999, background: 'var(--color-caution)' }} />
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-caution)' }}>Watch</span>
        </span>
      </div>
    </>
  )
  const Value = () => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }} className="tnum">
      <span style={{ fontSize: 28, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>68</span>
      <span style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>mL/min</span>
    </div>
  )
  const Ref = () => (
    <div style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>ref &gt; 90</div>
  )

  // exploded gap strip drawn at true height
  const Strip = ({ px, label }: { px: number; label: string }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div
        style={{
          height: px,
          width: 200,
          background: 'var(--color-fill)',
          outline: '1px dashed #d9d3c8',
        }}
      />
      <span className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-muted)' }}>{label}</span>
    </div>
  )

  return (
    <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      {/* Real */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--color-ink-faint)', marginBottom: 8 }}>AS IT LOOKS</div>
        <div style={{ width: 224, background: '#fff', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)', padding: 16 }}>
          <CardLines />
          <div style={{ height: 8 }} />
          <Value />
          <div style={{ height: 8 }} />
          <Ref />
        </div>
      </div>

      {/* Exploded */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--color-ink-faint)', marginBottom: 8 }}>EXPLODED — every gap at true size</div>
        <div style={{ width: 340, background: '#fff', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)' }}>
          <Strip px={16} label="16 · padding (space-4)" />
          <div style={{ padding: '0 12px' }}><CardLines /></div>
          <Strip px={8} label="8 · title ↔ value (space-2)" />
          <div style={{ padding: '0 12px', display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <Value />
            <span style={{ width: 4, height: 20, background: 'var(--color-fill)', outline: '1px dashed #d9d3c8', alignSelf: 'center' }} />
            <span className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-muted)' }}>← 4 · value ↔ unit (space-1)</span>
          </div>
          <Strip px={8} label="8 · value ↔ ref (space-2)" />
          <div style={{ padding: '0 12px' }}><Ref /></div>
          <Strip px={16} label="16 · padding (space-4)" />
        </div>
        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--color-ink-faint)', maxWidth: '40ch' }}>
          Between two such cards: 16 (space-4). Between this block and the next
          section: 48 (space-12).
        </div>
      </div>
    </div>
  )
}

/* ── Radius ─────────────────────────────────────────────────────────────── */

function Radius() {
  const radii: [string, string, string, string][] = [
    ['radius', '16px', '16px', 'controls, inputs, cards, panels, modals — everything'],
    ['pill', 'var(--radius-pill)', '999px', 'pills, avatars, toggles'],
  ]
  return (
    <Section n="04" title="Radius">
      <GroupLabel>One radius on everything · plus pill</GroupLabel>
      <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
        {radii.map(([name, radius, px, use]) => (
          <div key={name} style={{ width: 220 }}>
            <div
              style={{
                height: 72,
                background: 'var(--color-fill)',
                border: '1px solid var(--color-hairline)',
                borderRadius: radius,
              }}
            />
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>{name}</div>
            <div className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>{px}</div>
            <div style={{ fontSize: 12, color: 'var(--color-ink-faint)', marginTop: 2 }}>{use}</div>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* ── Brand ──────────────────────────────────────────────────────────────── */

function Brand() {
  return (
    <section style={{ marginBottom: 56 }}>
      <div
        style={{
          position: 'relative',
          width: 480,
          maxWidth: '100%',
          margin: '0 auto',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <img
          src="/cosign-hero.png"
          alt="COSIGN brand key visual — gold particle spray rising over a deep green sea"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
        {/* soft scrim so white type stays legible over the bright particle core */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(60% 40% at 50% 50%, rgba(5,28,19,0.34), rgba(5,28,19,0) 72%)',
          }}
        />
        <h1
          style={{
            position: 'absolute',
            margin: 0,
            color: '#ffffff',
            fontSize: 56,
            fontWeight: 600,
            letterSpacing: 'normal',
            textShadow: '0 2px 22px rgba(3,20,12,0.6)',
          }}
        >
          COSIGN
        </h1>
      </div>
      <p style={{ marginTop: 12, textAlign: 'center', fontSize: 12, color: 'var(--color-ink-faint)' }}>
        Brand art direction — the emotional register (login, marketing, splash).
        The app UI itself stays on the white canvas below.
      </p>
    </section>
  )
}

/* ── North star ─────────────────────────────────────────────────────────── */

function NorthStar() {
  const principles: [string, string][] = [
    ['Minimalist', 'only what earns its place is on screen'],
    ['Intentional', 'every element is a decision, nothing by accident'],
    ['Creative', 'minimal ≠ generic; considered, not templated'],
    ['Simple', 'low cognitive load; obvious beats clever'],
    ['Speed of retrieval & scannability', 'the eye finds the fact fast; structure guides it'],
    ['Easy for non-technical people', 'no jargon-gated UI; a layperson can navigate it'],
    ['Trust', 'accurate, calm, nothing sketchy or overwhelming'],
    ['Legible', 'readable at a glance, always'],
  ]
  return (
    <Section n="00" title="North star">
      <GroupLabel>What every visual decision is checked against</GroupLabel>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 40px' }}>
        {principles.map(([name, gloss]) => (
          <li key={name} style={{ display: 'flex', gap: 10 }}>
            <span style={{ marginTop: 7, width: 5, height: 5, borderRadius: 999, background: 'var(--color-accent)', flexShrink: 0 }} />
            <span>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)' }}>{name}</span>
              <span style={{ fontSize: 14, color: 'var(--color-ink-muted)' }}> — {gloss}</span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* ── Highlighted data card ─────────────────────────────────────────────── */

type CardStatus = 'danger' | 'caution' | 'positive' | 'neutral'

// The dither ramp per clinical state — pale crest → deep base, keyed to our
// status tokens (neutral uses the warm grey family).
const FIELD_PALETTE: Record<CardStatus, string[]> = {
  danger: ['rgba(248,201,197,0.85)', 'rgba(242,159,153,0.92)', 'rgba(236,110,102,0.97)', 'rgba(229,68,60,1)'],
  caution: ['rgba(250,224,160,0.85)', 'rgba(248,203,110,0.92)', 'rgba(246,184,68,0.97)', 'rgba(245,165,36,1)'],
  positive: ['rgba(183,232,202,0.85)', 'rgba(120,210,158,0.92)', 'rgba(58,186,116,0.97)', 'rgba(20,164,79,1)'],
  neutral: ['rgba(236,248,255,0.62)', 'rgba(210,238,254,0.70)', 'rgba(170,224,252,0.78)', 'rgba(122,208,249,0.85)'],
}

const STATUS_INK: Record<CardStatus, string> = {
  danger: 'var(--color-danger)',
  caution: 'var(--color-caution)',
  positive: 'var(--color-positive)',
  neutral: 'var(--color-stable)',
}

/* One lab's full record — the card shows the short form, the modal the rest.
   Values are Jordan's real data (src/data/patient.ts). */
type SeriesPoint = { date: string; value: number; abnormal?: 'high' | 'low' }

type Lab = {
  short: string // card name — 'A1c'
  full: string // modal name — 'Hemoglobin A1c'
  panel: string // 'Diabetes'
  unit: string // card unit — 'mL/min'
  unitFull: string // modal unit — 'mL/min/1.73m²'
  arrow: string
  status: CardStatus
  statusLabel: string
  refShort: string // card — '< 7.0*'
  refFull: string // modal — '< 7.0 (treated)'
  refLow?: number // threshold(s) drawn on the graph
  refHigh?: number
  recency: string
  resulted: string // '2026-07-24'
  interpretation: string
  series: SeriesPoint[]
}

const D = { d1: '2024-08-15', d2: '2025-03-20', d3: '2025-11-14', d4: '2026-07-24' }

const LABS: Lab[] = [
  {
    short: 'A1c', full: 'Hemoglobin A1c', panel: 'Diabetes',
    unit: '%', unitFull: '%', arrow: '↑', status: 'danger', statusLabel: 'Critical',
    refShort: '< 7.0*', refFull: '< 7.0 (treated)', refHigh: 7.0,
    recency: '7d ago', resulted: D.d4,
    interpretation:
      'Up 1.2 points over two years and still climbing 10 weeks after semaglutide was added.',
    series: [
      { date: D.d1, value: 6.6 }, { date: D.d2, value: 6.9 },
      { date: D.d3, value: 7.4, abnormal: 'high' }, { date: D.d4, value: 8.1, abnormal: 'high' },
    ],
  },
  {
    short: 'eGFR', full: 'Estimated GFR', panel: 'Renal',
    unit: 'mL/min', unitFull: 'mL/min/1.73m²', arrow: '↓', status: 'caution', statusLabel: 'Watch',
    refShort: '> 90', refFull: '> 90', refLow: 90,
    recency: '7d ago', resulted: D.d4,
    interpretation:
      'Down 30 points in two years. Crossed into stage 2 CKD. Affects metformin, lisinopril, and ibuprofen.',
    series: [
      { date: D.d1, value: 98 }, { date: D.d2, value: 88, abnormal: 'low' },
      { date: D.d3, value: 78, abnormal: 'low' }, { date: D.d4, value: 68, abnormal: 'low' },
    ],
  },
  {
    short: 'LDL', full: 'LDL cholesterol', panel: 'Lipids',
    unit: 'mg/dL', unitFull: 'mg/dL', arrow: '↓', status: 'positive', statusLabel: 'Improving',
    refShort: '< 100', refFull: '< 100', refHigh: 100,
    recency: '7d ago', resulted: D.d4,
    interpretation: 'Down 62 points. The statin is doing its job.',
    series: [
      { date: D.d1, value: 148, abnormal: 'high' }, { date: D.d2, value: 122, abnormal: 'high' },
      { date: D.d3, value: 98 }, { date: D.d4, value: 86 },
    ],
  },
  {
    short: 'TSH', full: 'Thyroid stimulating hormone', panel: 'Endocrine',
    unit: 'µIU/mL', unitFull: 'µIU/mL', arrow: '→', status: 'neutral', statusLabel: 'Stable',
    refShort: '0.40 – 4.00', refFull: '0.40 – 4.00', refLow: 0.4, refHigh: 4.0,
    recency: '7d ago', resulted: D.d4,
    interpretation: 'In range throughout.',
    series: [
      { date: D.d1, value: 2.2 }, { date: D.d2, value: 1.9 },
      { date: D.d3, value: 2.4 }, { date: D.d4, value: 2.1 },
    ],
  },
]

/* Bridge from the record's `LabResult` (data/derive) to the block components'
   `Lab` shape. Colour comes from valence — worsening is amber "watch", improving
   green, stable neutral — with a per-id override where the clinical read is
   louder than the trend (A1c 8.1 is critical, not just watch). This is the only
   glue between the intact logic and the built vocabulary; significance still
   lives in the data, so what lands in which tier is never decided here. */
const STATUS_FROM_VALENCE: Record<TrendValence, CardStatus> = {
  worsening: 'caution',
  improving: 'positive',
  neutral: 'neutral',
}
const STATUS_LABEL: Record<CardStatus, string> = {
  danger: 'Critical',
  caution: 'Watch',
  positive: 'Improving',
  neutral: 'Stable',
}
const ARROW: Record<TrendDirection, string> = { rising: '↑', falling: '↓', flat: '→' }
const STATUS_OVERRIDE: Record<string, CardStatus> = { 'lab-a1c': 'danger' }

function labFromResult(l: LabResult): Lab {
  const status = STATUS_OVERRIDE[l.id] ?? STATUS_FROM_VALENCE[l.valence]
  return {
    short: l.shortName,
    full: l.name,
    panel: l.panel,
    unit: l.unit,
    unitFull: l.unit,
    arrow: ARROW[l.trend],
    status,
    statusLabel: STATUS_LABEL[status],
    refShort: l.referenceRange,
    refFull: l.referenceRange,
    refLow: l.refLow,
    refHigh: l.refHigh,
    recency: '',
    resulted: l.resultedDate,
    interpretation: l.interpretation ?? '',
    series: l.points.map((p) => ({ date: p.date, value: p.value, abnormal: p.abnormal })),
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// '2024-08-15' → "Aug '24"
function shortDate(iso: string): string {
  const [y, m] = iso.split('-')
  return `${MONTHS[Number(m) - 1]} '${y.slice(2)}`
}
// '2026-07-24' → '24 Jul 2026'
function longDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`
}
// '2026-07-24' → 'Jul 24, 2026'
function medDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`
}

/* The precise trend — a real line with dated points and the reference
   threshold drawn in, laid over a larger, calmer version of the card's dither.
   The line is dark ink so it reads over any colour field; the field carries the
   mood, the line carries the facts. */
function TrendGraph({ lab }: { lab: Lab }) {
  const { series, status } = lab
  const ink = STATUS_INK[status]
  const wrapRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<{ v: number; x: number; y: number } | null>(null)
  const showTip = (v: number) => (e: { clientX: number; clientY: number }) => {
    const r = wrapRef.current?.getBoundingClientRect()
    if (!r) return
    setTip({ v, x: e.clientX - r.left, y: e.clientY - r.top })
  }
  const W = 560, H = 210
  // dates ride along the top (a sparse, legible band); the value labels sit
  // just above each point below them, so the top margin holds both.
  const mT = 48, mR = 18, mB = 16, mL = 18
  const plotW = W - mL - mR
  const plotH = H - mT - mB
  const n = series.length

  const thresholds = [lab.refLow, lab.refHigh].filter(
    (t): t is number => typeof t === 'number',
  )
  const vals = series.map((s) => s.value)
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  for (const t of thresholds) {
    lo = Math.min(lo, t)
    hi = Math.max(hi, t)
  }
  const pad = (hi - lo) * 0.12 || 1
  const dmin = lo - pad
  const dmax = hi + pad
  const span = dmax - dmin || 1

  const x = (i: number) => mL + (n === 1 ? 0 : (i / (n - 1)) * plotW)
  const y = (v: number) => mT + (1 - (v - dmin) / span) * plotH
  const anchor = (i: number) => (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle')

  const linePath = series.map((s, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(s.value)}`).join(' ')

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, opacity: 0.85 }}>
        <DitherField
          points={vals}
          palette={FIELD_PALETTE[status]}
          amplitude={status === 'neutral' ? 0.16 : 1}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'relative', display: 'block', width: '100%', height: 'auto' }}>
        {/* reference threshold(s) — solid thin line the value is judged against.
            No static number (it's already in the meta); a fat invisible line
            over each catches hover → the number pops near the cursor. */}
        {thresholds.map((t) => (
          <g key={t}>
            <line x1={mL} x2={W - mR} y1={y(t)} y2={y(t)} stroke="var(--color-ink)" strokeWidth={1} />
            <line
              x1={mL} x2={W - mR} y1={y(t)} y2={y(t)}
              stroke="transparent" strokeWidth={18}
              style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
              onMouseMove={showTip(t)}
              onMouseEnter={showTip(t)}
              onMouseLeave={() => setTip(null)}
            />
          </g>
        ))}
        {/* the trend */}
        <path d={linePath} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {series.map((s, i) => (
          <g key={s.date}>
            <circle
              cx={x(i)} cy={y(s.value)} r={s.abnormal ? 4.5 : 3.5}
              fill={s.abnormal ? ink : 'var(--color-ink)'}
              stroke="#fff" strokeWidth={2}
            />
            <text
              x={x(i)} y={y(s.value) - 10} textAnchor={anchor(i)}
              className="tnum" fontSize={11} fontWeight={i === n - 1 ? 600 : 500}
              fill="var(--color-ink)"
            >
              {s.value}
            </text>
            <text
              x={x(i)} y={18} textAnchor={anchor(i)}
              className="tnum" fontSize={10} fill="var(--color-ink-muted)"
            >
              {shortDate(s.date)}
            </text>
          </g>
        ))}
      </svg>
      {tip && (
        <div
          className="tnum"
          style={{
            position: 'absolute',
            left: tip.x,
            top: tip.y,
            transform: 'translate(-50%, -150%)',
            pointerEvents: 'none',
            background: 'var(--color-ink)',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            lineHeight: 1,
            padding: '5px 9px',
            borderRadius: 'var(--radius)',
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 16px -6px rgba(28,25,23,0.4)',
            animation: 'refTipPop 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          Ref {tip.v}
        </div>
      )}
    </div>
  )
}

/* The expanded state — one lab given the whole screen's attention, for review
   or to show the patient. Portaled to <body> so the card's hover-transform (a
   containing block for fixed children) can't trap it. */
function LabModal({ lab, onClose }: { lab: Lab; onClose: () => void }) {
  const ink = STATUS_INK[lab.status]
  const [shown, setShown] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [closeHover, setCloseHover] = useState(false)
  const closeTimer = useRef(0)

  // play the reverse, THEN unmount — so the modal animates out instead of
  // vanishing. The timer ref also guards against double-firing.
  const requestClose = () => {
    if (closeTimer.current) return
    setShown(false)
    setLeaving(true)
    closeTimer.current = window.setTimeout(onClose, 240)
  }

  useEffect(() => {
    setShown(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      window.clearTimeout(closeTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return createPortal(
    <div
      onClick={requestClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'grid', placeItems: 'center', padding: 24,
        background: 'rgba(28,25,23,0.32)',
        opacity: shown ? 1 : 0,
        transition: 'opacity 220ms ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={lab.full}
        style={{
          width: 'min(640px, 100%)',
          background: '#fff',
          borderRadius: 'var(--radius)',
          boxShadow: '0 24px 64px -16px rgba(28,25,23,0.35), 0 4px 12px rgba(28,25,23,0.10)',
          padding: 28,
          position: 'relative',
          transform: shown ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(8px)',
          opacity: shown ? 1 : 0,
          // enter springs in with a little overshoot; exit is a clean ease-in
          // (a spring shrinking away looks wrong), so it recedes rather than pops
          transition: leaving
            ? 'transform 220ms cubic-bezier(0.4, 0, 1, 1), opacity 200ms ease'
            : 'transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease',
        }}
      >
        {/* top bar: panel + when it resulted on the left, × alone on the right */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <span style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>
              {lab.panel}
            </span>
            <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>
              Resulted {longDate(lab.resulted)}
            </span>
          </div>
          <button
            onClick={requestClose}
            onMouseEnter={() => setCloseHover(true)}
            onMouseLeave={() => setCloseHover(false)}
            aria-label="Close"
            style={{
              // fontSize stays at the original 20 so the button's box (and thus
              // the top-bar row height) is unchanged — the visual size comes from
              // a base transform scale, which doesn't reflow the card.
              border: 'none', background: 'transparent', cursor: 'pointer',
              fontSize: 20, lineHeight: 1, padding: 2,
              display: 'inline-flex',
              color: closeHover ? 'var(--color-ink)' : 'var(--color-ink-muted)',
              transform: closeHover ? 'scale(1.65)' : 'scale(1.4)',
              transformOrigin: 'center',
              transition: 'transform 220ms cubic-bezier(0.4, 0, 0.2, 1), color 220ms ease',
            }}
          >
            ×
          </button>
        </div>

        {/* the reading */}
        <h2 style={{ margin: '10px 0 0', fontSize: 22, fontWeight: 600, color: 'var(--color-ink)' }}>
          {lab.full}
        </h2>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 12, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }} className="tnum">
            <span style={{ fontSize: 44, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
              {series_last(lab)}
            </span>
            <span style={{ fontSize: 18, color: ink, fontWeight: 600 }}>{lab.arrow}</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{lab.unitFull}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{lab.statusLabel}</span>
            </span>
            <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>ref {lab.refFull}</span>
          </div>
        </div>

        <TrendGraph lab={lab} />

        {/* the clinical why — the most valuable thing hidden behind the card */}
        <p style={{ margin: '18px 0 0 2px', fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
          {lab.interpretation}
        </p>
      </div>
    </div>,
    document.body,
  )
}

// current (most recent) reading, formatted at the lab's own precision. A stored
// 5.0 is the JS number 5, so we read the intended decimals from the rest of the
// series (K⁺ 4.1/4.3/4.5 → 1 decimal → "5.0"; eGFR whole numbers → "68").
function decimalsOf(n: number): number {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot === -1 ? 0 : s.length - dot - 1
}
function series_last(lab: Lab): string {
  const v = lab.series[lab.series.length - 1].value
  const dec = Math.max(0, ...lab.series.map((s) => decimalsOf(s.value)))
  return v.toFixed(dec)
}

function DataCard({ lab }: { lab: Lab }) {
  const { status } = lab
  const ink = STATUS_INK[status]
  const name = lab.short
  const value = series_last(lab)
  const unit = lab.unit
  const arrow = lab.arrow
  const statusLabel = lab.statusLabel
  const refRange = lab.refShort
  const recency = lab.recency
  const points = lab.series.map((s) => s.value)
  const [hovered, setHovered] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <>
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => setOpen(true)}
      style={{
        width: 244,
        position: 'relative',
        background: '#fff',
        border: '1px solid var(--color-hairline)',
        borderRadius: 'var(--radius)',
        // hover says "this opens": the card lifts on a simple, neutral shadow.
        boxShadow: hovered
          ? '0 10px 24px -8px rgba(28,25,23,0.14), 0 2px 4px rgba(28,25,23,0.05)'
          : '0 1px 2px rgba(28,25,23,0.05)',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        transition:
          'transform 480ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 480ms cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      {/* status flag, tucked in the top-right corner */}
      <span style={{ position: 'absolute', top: 12, right: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
        <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--color-ink-muted)' }}>{statusLabel}</span>
      </span>
      {/* name · value · recency — left-aligned. The big number has side bearing,
          so the small labels get a ~2px optical indent to sit flush with it. */}
      <div style={{ padding: '14px 14px 0' }}>
        <div style={{ textAlign: 'left' }}>
          <div style={{ marginLeft: 2, fontSize: 13, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{name}</div>
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              marginTop: 8,
              // the value leans in on hover — a slight, eager enlarge from its
              // left edge, as if the reading itself wants to open up
              transform: hovered ? 'scale(1.05)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 480ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <span className="tnum" style={{ fontSize: 30, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>{value}</span>
            {/* arrow + unit sit to the right, out of flow — zero effect on the number's left edge */}
            <span style={{ position: 'absolute', left: '100%', bottom: 4, marginLeft: 5, display: 'flex', alignItems: 'baseline', gap: 5, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: 14, color: ink, fontWeight: 600 }}>{arrow}</span>
              <span style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>{unit}</span>
            </span>
          </div>
          {/* footer: when it was measured / the range it's judged against —
              one left-loaded group, slash-separated */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4, marginLeft: 2 }}>
            <span style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>{recency}</span>
            <span style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>/</span>
            <span className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>ref {refRange}</span>
          </div>
        </div>
      </div>
      <div style={{ height: 80, marginTop: 8 }}>
        {/* stable measures read flat — their movement isn't clinically meaningful */}
        <DitherField
          points={points}
          palette={FIELD_PALETTE[status]}
          amplitude={status === 'neutral' ? 0.16 : 1}
          speed={hovered ? 3 : 1}
        />
      </div>
    </div>
    {open && <LabModal lab={lab} onClose={() => setOpen(false)} />}
    </>
  )
}

/* ── Highlighted data block ─────────────────────────────────────────────── */

/* The expanded content for a block row — the same reading, trend and
   interpretation the modal shows, but rendered inline to drop down beneath the
   row rather than portal to a modal. */
function RowDetail({ lab }: { lab: Lab }) {
  return (
    <div style={{ padding: '2px 20px 20px' }}>
      <TrendGraph lab={lab} />
      <p style={{ margin: '14px 0 0 2px', fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
        {lab.interpretation}
      </p>
    </div>
  )
}

/* One row inside a block: name / value · unit · date on the left, the dither
   field sized down to a strip on the right. No status text — the field's colour
   carries the clinical state, the way the reference lets the mark speak.
   A click drops the full trend down inline beneath the row. */
function DataRow({ lab, open, onToggle }: { lab: Lab; open: boolean; onToggle: () => void }) {
  const { status } = lab
  const ink = STATUS_INK[status]
  const value = series_last(lab)
  const points = lab.series.map((s) => s.value)
  const [hovered, setHovered] = useState(false)
  // A click leaves the cursor on the row; that leftover hover shouldn't shrink
  // the value. So a click marks the hover "stale" and it holds big through any
  // twitching — the shrink ("click to close") only arms once the cursor actually
  // leaves the row and returns. Stale clears on mouseleave, so the next enter is
  // a fresh, armed hover.
  const [stale, setStale] = useState(false)
  const effHover = hovered && !stale
  // Expanded = the row is "active": big when open, and a *deliberate* hover
  // flips it — hovering a closed row grows it (click will open), hovering an
  // open row shrinks it (click will close). On whenever open and hover disagree.
  const expanded = open !== effHover
  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false)
          setStale(false)
        }}
        onClick={() => {
          onToggle()
          setStale(true)
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '16px 20px',
          cursor: 'pointer',
          position: 'relative',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 500,
              color: 'var(--color-ink-soft)',
              display: 'inline-block',
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {lab.full}
          </div>
          <div
            className="tnum"
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              marginTop: 4,
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <span style={{ fontSize: 28, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
              {value}
            </span>
            <span style={{ fontSize: 14, color: ink, fontWeight: 600 }}>{lab.arrow}</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{lab.unit}</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-faint)' }}>·</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{medDate(lab.resulted)}</span>
          </div>
        </div>
        {/* right side: the dither strip when closed; when the row opens it hands
            off to the big graph below (strip collapses out, no two dithers in
            one view) and the panel/status/ref meta crossfades into its place. */}
        <div style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: 132, height: 46 }}>
          <div
            style={{
              width: 132,
              height: 46,
              opacity: open ? 0 : 1,
              transform: open ? 'scale(0.92)' : 'scale(1)',
              transformOrigin: 'center right',
              transition: 'opacity 200ms ease, transform 260ms cubic-bezier(0.4, 0, 0.2, 1)',
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, #000 16%, #000 88%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, #000 16%, #000 88%, transparent 100%)',
            }}
          >
            <DitherField
              points={points}
              palette={FIELD_PALETTE[status]}
              amplitude={status === 'neutral' ? 0.16 : 1.35}
              speed={hovered ? 3 : 1}
            />
          </div>
          {/* meta — right-anchored stack (status / category / ref), overflows
              left over the now-empty strip */}
          <div
            aria-hidden={!open}
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 5,
              whiteSpace: 'nowrap',
              opacity: open ? 1 : 0,
              // rise in as it fades, timed with the graph below (with a small
              // stagger so it lands as the strip clears); quick fade on close
              transform: open ? 'translateY(-50%)' : 'translateY(calc(-50% + 6px))',
              transition: open
                ? 'opacity 260ms ease 70ms, transform 260ms ease 70ms'
                : 'opacity 150ms ease, transform 150ms ease',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{lab.statusLabel}</span>
            </span>
            <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>ref {lab.refFull}</span>
          </div>
        </div>
      </div>
      {/* the dropdown — grid-rows 0fr→1fr animates the height open without
          measuring; the inner div clips and the content fades in */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          transition: 'grid-template-rows 340ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div style={{ overflow: 'hidden' }}>
          <div style={{ opacity: open ? 1 : 0, transition: 'opacity 240ms ease' }}>
            <RowDetail lab={lab} />
          </div>
        </div>
      </div>
    </>
  )
}

/* The row divider, drawn as an inset line *over* the row rather than a spacer
   *between* rows. Laid inside a position:relative row wrapper, it sits on the
   row's own background, so a coloured row (safety tint, the restricted fill)
   fills right up to it — no white card showing through the 16px inset ends. */
function RowSeam({ color = 'var(--color-hairline)' }: { color?: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 16,
        right: 16,
        height: 1,
        background: color,
        zIndex: 1,
        pointerEvents: 'none',
      }}
    />
  )
}

/* A titled list of rows — the block. Title sits above a hairline-bordered
   white card, one row per lab. Sits at the top of the chart in place of the
   cards; grouped by why the row is on screen, not by panel. */
function DataBlock({ title, labs }: { title: string; labs: Lab[] }) {
  // accordion — one row open at a time, so attention slides down the list
  const [openKey, setOpenKey] = useState<string | null>(null)
  return (
    <div style={{ flex: '1 1 360px', minWidth: 320 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--color-ink)', marginBottom: 18, marginLeft: 2 }}>
        {title}
      </div>
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(28,25,23,0.05)',
        }}
      >
        {labs.map((lab, i) => (
          <div key={lab.short} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            <DataRow
              lab={lab}
              open={openKey === lab.short}
              onToggle={() => setOpenKey((k) => (k === lab.short ? null : lab.short))}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Blood pressure — the dual-series shape ─────────────────────────────── */

/* Heart mask for the BP row preview, with a feathered (blurred) edge so the
   dither dots dissolve at the outline instead of being sliced off a grid — a
   clean, recognizable heart that still fades like the rest of our field. */
const HEART_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><defs><filter id='f' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='0.7'/></filter></defs><path fill='black' filter='url(#f)' d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'/></svg>"
const HEART_MASK = `url("data:image/svg+xml,${encodeURIComponent(HEART_SVG)}")`

/* Warning triangle for the safety rows — an upward triangle with softly rounded
   corners, feathered like the heart so the dither dots dissolve at the edge
   instead of being sliced. The safety mark is a hazard sign, not a reading. */
const TRIANGLE_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><defs><filter id='t' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='0.55'/></filter></defs><path fill='black' filter='url(#t)' d='M12 3.6c.66 0 1.27.35 1.6.92l8.1 14.03c.66 1.15-.16 2.58-1.48 2.58H3.78c-1.32 0-2.14-1.43-1.48-2.58L10.4 4.52c.33-.57.94-.92 1.6-.92z'/></svg>"
const TRIANGLE_MASK = `url("data:image/svg+xml,${encodeURIComponent(TRIANGLE_SVG)}")`

/* Jordan's real BP series (src/data/patient.ts vitals). Two numbers per date;
   the dither fills the band between diastolic and systolic. */
const BP = {
  name: 'Blood pressure',
  unit: 'mmHg',
  status: 'caution' as CardStatus,
  statusLabel: 'Watch',
  resulted: '2026-07-31',
  refFull: '< 130 / 80',
  interpretation:
    'Both numbers have climbed steadily for two years — 124/78 up to 146/92 — tracking the weight gain, now into stage 2 range.',
  dates: ['2024-08-15', '2024-11-20', '2025-03-20', '2025-11-14', '2026-03-05', '2026-07-31'],
  systolic: [124, 128, 131, 138, 141, 146],
  diastolic: [78, 82, 84, 88, 90, 92],
}

/* The expanded BP trend: the band field, with the two dark fact-lines
   (systolic above, diastolic below) drawn over it — the two-line analogue of
   the lab graph's single line over its field. */
function BpTrendGraph() {
  const { systolic, diastolic, dates } = BP
  const wrapRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<{ v: number; x: number; y: number } | null>(null)
  const showTip = (v: number) => (e: { clientX: number; clientY: number }) => {
    const r = wrapRef.current?.getBoundingClientRect()
    if (!r) return
    setTip({ v, x: e.clientX - r.left, y: e.clientY - r.top })
  }
  const W = 560, H = 210
  const mT = 48, mR = 18, mB = 16, mL = 18
  const plotW = W - mL - mR
  const plotH = H - mT - mB
  const n = systolic.length

  const all = systolic.concat(diastolic)
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const pad = (hi - lo) * 0.12 || 1
  const dmin = lo - pad
  const dmax = hi + pad
  const span = dmax - dmin || 1

  const x = (i: number) => mL + (n === 1 ? 0 : (i / (n - 1)) * plotW)
  const y = (v: number) => mT + (1 - (v - dmin) / span) * plotH
  const anchor = (i: number) => (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle')
  const pathOf = (arr: number[]) => arr.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ')

  // The ribbon between the two lines, as a FEATHERED mask (blurred polygon) in
  // the chart's own viewBox coords — along systolic left→right (top edge), back
  // along diastolic right→left (bottom edge). The blur softens the top/bottom
  // edges so the field dissolves at the lines instead of a hard slice, and it
  // stays locked to the real lines (same coordinate space).
  const ribbonPts = [
    ...systolic.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`),
    ...diastolic.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse(),
  ].join(' ')
  const ribbonSvg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}'><defs><filter id='r' x='-6%' y='-6%' width='112%' height='112%'><feGaussianBlur stdDeviation='3.5'/></filter></defs><polygon points='${ribbonPts}' fill='black' filter='url(#r)'/></svg>`
  const ribbonMask = `url("data:image/svg+xml,${encodeURIComponent(ribbonSvg)}")`

  return (
    <div ref={wrapRef} style={{ position: 'relative', overflow: 'visible' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.9,
          WebkitMaskImage: ribbonMask,
          maskImage: ribbonMask,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      >
        <DitherField fill palette={FIELD_PALETTE[BP.status]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'relative', display: 'block', width: '100%', height: 'auto' }}>
        {/* target lines — how BP is judged: systolic < 130, diastolic < 80.
            A fat invisible line over each catches hover → tooltip near cursor. */}
        {[130, 80].map((v) => (
          <g key={`target-${v}`}>
            <line x1={mL} x2={W - mR} y1={y(v)} y2={y(v)} stroke="var(--color-ink)" strokeWidth={1} />
            <line
              x1={mL}
              x2={W - mR}
              y1={y(v)}
              y2={y(v)}
              stroke="transparent"
              strokeWidth={18}
              style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
              onMouseMove={showTip(v)}
              onMouseEnter={showTip(v)}
              onMouseLeave={() => setTip(null)}
            />
          </g>
        ))}
        <path d={pathOf(systolic)} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <path d={pathOf(diastolic)} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {dates.map((d, i) => (
          <g key={d}>
            <circle cx={x(i)} cy={y(systolic[i])} r={3.5} fill="var(--color-ink)" stroke="#fff" strokeWidth={2} />
            <circle cx={x(i)} cy={y(diastolic[i])} r={3.5} fill="var(--color-ink)" stroke="#fff" strokeWidth={2} />
            <text x={x(i)} y={18} textAnchor={anchor(i)} className="tnum" fontSize={10} fill="var(--color-ink-muted)">
              {shortDate(d)}
            </text>
          </g>
        ))}
        {/* label only the current reading — systolic above, diastolic below;
            targets carry the left, so this keeps the two apart */}
        {[n - 1].map((i) => (
          <g key={`ep-${i}`}>
            <text x={x(i)} y={y(systolic[i]) - 9} textAnchor={anchor(i)} className="tnum" fontSize={11} fontWeight={i === n - 1 ? 600 : 500} fill="var(--color-ink)">
              {systolic[i]}
            </text>
            <text x={x(i)} y={y(diastolic[i]) - 9} textAnchor={anchor(i)} className="tnum" fontSize={11} fontWeight={i === n - 1 ? 600 : 500} fill="var(--color-ink)">
              {diastolic[i]}
            </text>
          </g>
        ))}
      </svg>
      {tip && (
        <div
          className="tnum"
          style={{
            position: 'absolute',
            left: tip.x,
            top: tip.y,
            transform: 'translate(-50%, -150%)',
            pointerEvents: 'none',
            background: 'var(--color-ink)',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            lineHeight: 1,
            padding: '5px 9px',
            borderRadius: 'var(--radius)',
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 16px -6px rgba(28,25,23,0.4)',
            animation: 'refTipPop 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          Target {tip.v}
        </div>
      )}
    </div>
  )
}

/* The BP row — same shell as a lab row (hover-grow with stale guard, band mark
   → meta crossfade, dropdown), but the value is two numbers and the mark/graph
   are the band. */
function BpRow({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const ink = STATUS_INK[BP.status]
  const value = `${BP.systolic[BP.systolic.length - 1]}/${BP.diastolic[BP.diastolic.length - 1]}`
  const [hovered, setHovered] = useState(false)
  const [stale, setStale] = useState(false)
  const effHover = hovered && !stale
  const expanded = open !== effHover
  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false)
          setStale(false)
        }}
        onClick={() => {
          onToggle()
          setStale(true)
        }}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 20px', cursor: 'pointer', position: 'relative' }}
      >
        <div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 500,
              color: 'var(--color-ink-soft)',
              display: 'inline-block',
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {BP.name}
          </div>
          <div
            className="tnum"
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              marginTop: 4,
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <span style={{ fontSize: 28, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>{value}</span>
            <span style={{ fontSize: 14, color: ink, fontWeight: 600 }}>↑</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{BP.unit}</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-faint)' }}>·</span>
            <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{medDate(BP.resulted)}</span>
          </div>
        </div>
        <div style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: 132, height: 54 }}>
          <div
            style={{
              width: 132,
              height: 54,
              opacity: open ? 0 : 1,
              transform: open ? 'scale(0.85)' : 'scale(1)',
              transformOrigin: 'center',
              transition: 'opacity 200ms ease, transform 260ms cubic-bezier(0.4, 0, 0.2, 1)',
              // heart shape from a feathered mask; the field dissolves at the edge
              WebkitMaskImage: HEART_MASK,
              maskImage: HEART_MASK,
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
              WebkitMaskSize: '52px',
              maskSize: '52px',
            }}
          >
            {/* BP is the heart — finer lattice so the ~52px heart resolves */}
            <DitherField fill palette={FIELD_PALETTE[BP.status]} spacing={3} dot={1.8} speed={hovered ? 3 : 1} />
          </div>
          <div
            aria-hidden={!open}
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 5,
              whiteSpace: 'nowrap',
              opacity: open ? 1 : 0,
              transform: open ? 'translateY(-50%)' : 'translateY(calc(-50% + 6px))',
              transition: open
                ? 'opacity 260ms ease 70ms, transform 260ms ease 70ms'
                : 'opacity 150ms ease, transform 150ms ease',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{BP.statusLabel}</span>
            </span>
            <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>ref {BP.refFull}</span>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 340ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ opacity: open ? 1 : 0, transition: 'opacity 240ms ease', padding: '2px 20px 20px' }}>
            <BpTrendGraph />
            <p style={{ margin: '14px 0 0 2px', fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
              {BP.interpretation}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

/* ── Mixed-type block (§07, sandbox) ────────────────────────────────────── */

/* A categorical result — no magnitude, no slope, just a state. Illustrative
   (the §07 sandbox), not tied to the scenario's restricted HCV result. */
const CAT = {
  name: 'Hepatitis C antibody',
  result: 'Non-reactive',
  status: 'positive' as CardStatus, // a clear screen reads as normal / good
  statusLabel: 'Normal',
  resulted: '2026-07-24',
  refFull: 'Non-reactive',
  screensFor: 'Hepatitis C infection',
  interpretation: 'No HCV antibodies detected — no laboratory evidence of hepatitis C exposure.',
}

/* The categorical row — same shell, but the "value" is a word not a number, and
   there is no trend to plot. The mark is a soft dither disc in the state colour
   (our material, without faking a series); expanding gives a small result card
   rather than a graph. */
function CatRow({ open, onToggle, cat = CAT }: { open: boolean; onToggle: () => void; cat?: typeof CAT }) {
  const CAT = cat
  const ink = STATUS_INK[CAT.status]
  const [hovered, setHovered] = useState(false)
  const [stale, setStale] = useState(false)
  const effHover = hovered && !stale
  const expanded = open !== effHover
  const disc =
    'radial-gradient(circle at 50% 50%, #000 52%, rgba(0,0,0,0) 70%)'
  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false)
          setStale(false)
        }}
        onClick={() => {
          onToggle()
          setStale(true)
        }}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 20px', cursor: 'pointer', position: 'relative' }}
      >
        <div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 500,
              color: 'var(--color-ink-soft)',
              display: 'inline-block',
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {CAT.name}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 6,
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <span style={{ fontSize: 22, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>{CAT.result}</span>
            <span style={{ width: 7, height: 7, borderRadius: 999, background: ink, flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: 'var(--color-ink-faint)' }}>·</span>
            <span className="tnum" style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>{medDate(CAT.resulted)}</span>
          </div>
        </div>
        <div style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 132, height: 54 }}>
          <div
            style={{
              width: 46,
              height: 46,
              opacity: open ? 0 : 1,
              transform: open ? 'scale(0.85)' : 'scale(1)',
              transformOrigin: 'center',
              transition: 'opacity 200ms ease, transform 260ms cubic-bezier(0.4, 0, 0.2, 1)',
              // a soft dither disc in the state colour — a result "on file"
              WebkitMaskImage: disc,
              maskImage: disc,
            }}
          >
            <DitherField fill palette={FIELD_PALETTE[CAT.status]} speed={hovered ? 3 : 1} />
          </div>
          <div
            aria-hidden={!open}
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 5,
              whiteSpace: 'nowrap',
              opacity: open ? 1 : 0,
              transform: open ? 'translateY(-50%)' : 'translateY(calc(-50% + 6px))',
              transition: open
                ? 'opacity 260ms ease 70ms, transform 260ms ease 70ms'
                : 'opacity 150ms ease, transform 150ms ease',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{CAT.statusLabel}</span>
            </span>
            <span style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>ref {CAT.refFull}</span>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 340ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ opacity: open ? 1 : 0, transition: 'opacity 240ms ease', padding: '2px 20px 20px' }}>
            {/* a result card, not a graph — categorical has no trend */}
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)', marginBottom: 4 }}>
              Screens for
            </div>
            <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{CAT.screensFor}</div>
            <p style={{ margin: '14px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
              {CAT.interpretation}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

/* ── Restricted row — the pending-release result ────────────────────────── */

/* A padlock, drawn in neutral ink — the lock is a *state*, not a danger, so it
   wears no status hue (the kit's rule: locked = neutral grey). */
function LockGlyph({ size = 16, color = 'var(--color-ink-muted)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

/* A clock face — the granted-access countdown reads as time, not danger. */
function ClockGlyph({ size = 16, color = 'var(--color-ink-muted)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}

/* A time readout — a clock glyph + the time. Deliberately NOT a pill: pills are
   reserved for pressable buttons, so a countdown or a timestamp reads as plain
   text, sized to sit in line with the row's right-hand controls. stopPropagation
   keeps it inert inside the physician's clickable status header. */
function TimeReadout({ children }: { children: ReactNode }) {
  return (
    <span
      onClick={(e) => e.stopPropagation()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        whiteSpace: 'nowrap',
        cursor: 'default',
      }}
    >
      <ClockGlyph size={14} color="var(--color-ink-muted)" />
      {children}
    </span>
  )
}

/* The PA's way in — a secondary action, not a loud CTA. Requesting access to a
   restricted item is a deliberate act, so it reads as an option, not the path.
   Opening it expands the inline reason capture below. */
function RequestAccessButton({
  onClick,
  label = 'Request access',
  active = false,
}: {
  onClick: () => void
  label?: string
  active?: boolean
}) {
  const [hover, setHover] = useState(false)
  const lit = hover || active
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        border: '1px solid var(--color-hairline)',
        background: lit ? 'var(--color-accent-tint)' : '#fff',
        color: 'var(--color-accent)',
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 600,
        padding: '9px 16px',
        borderRadius: 12,
        whiteSpace: 'nowrap',
        flexShrink: 0,
        transition: 'background 160ms ease',
      }}
    >
      {/* two hover faces: closed → the ground lights (accent-tint); open (active)
          → it's already lit, so hovering instead swells the label a touch, cueing
          "click to close". Scaling an inner span keeps the pill from reflowing. */}
      <span
        style={{
          display: 'inline-block',
          transform: active && hover ? 'scale(1.09)' : 'scale(1)',
          transition: 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {label}
      </span>
    </button>
  )
}

// 'mm:ss' left on a countdown (never negative)
function fmtCountdown(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
// an ISO timestamp → 'h:mm AM' wall-clock, for a decided/expired moment
function clockTime(iso: string): string {
  const d = new Date(iso)
  let h = d.getHours()
  const m = d.getMinutes()
  const ap = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${String(m).padStart(2, '0')} ${ap}`
}

/* A filled/ghost pill whose label swells a touch on hover — the same affordance
   the PA's Request-access / Send / Cancel buttons use, factored out so the
   physician's actions speak the same language. */
function SwellButton({
  children,
  onClick,
  disabled = false,
  tone = 'accent',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  tone?: 'accent' | 'ink' | 'ghost' | 'danger'
}) {
  const [hover, setHover] = useState(false)
  const p = {
    accent: { bg: 'var(--color-accent)', fg: '#fff', border: 'none', hoverBg: 'var(--color-accent)', pad: '9px 16px' },
    ink: { bg: 'var(--color-ink)', fg: '#fff', border: 'none', hoverBg: 'var(--color-ink)', pad: '9px 16px' },
    ghost: { bg: 'transparent', fg: 'var(--color-ink-muted)', border: 'none', hoverBg: 'transparent', pad: '9px 6px' },
    // an outlined danger pill — reads as "stop", distinct from the accent grant
    danger: { bg: '#fff', fg: 'var(--color-danger)', border: '1px solid rgba(229,68,60,0.35)', hoverBg: 'var(--color-danger-tint)', pad: '8px 15px' },
  }[tone]
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: disabled ? 'none' : p.border,
        background: disabled ? 'var(--color-hairline)' : hover ? p.hoverBg : p.bg,
        color: disabled ? 'var(--color-ink-faint)' : p.fg,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: tone === 'ghost' ? 500 : 600,
        padding: p.pad,
        borderRadius: 12,
        whiteSpace: 'nowrap',
        flexShrink: 0,
        transition: 'background 140ms ease',
      }}
    >
      <span
        style={{
          display: 'inline-block',
          transform: !disabled && hover ? 'scale(1.09)' : 'scale(1)',
          transition: 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {children}
      </span>
    </button>
  )
}

/* The release is a moment. Grant and deny resolve inline because they are part
   of an ongoing exchange with the PA; release ends the exchange — it publishes a
   flagged result to the permanent record and to the PA — so it earns a beat that
   has to be dismissed. Same modal vocabulary as the lab expander (portal,
   backdrop, spring-in, Esc / click-away), narrower, and it states the two things
   that make it consequential: who will see it, and that it cannot be undone. */
function ReleaseConfirm({
  lab,
  onRelease,
  onCancel,
}: {
  lab: LabResult
  onRelease: () => void
  onCancel: () => void
}) {
  const [shown, setShown] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const closeTimer = useRef(0)

  const close = (then: () => void) => {
    if (closeTimer.current) return
    setShown(false)
    setLeaving(true)
    closeTimer.current = window.setTimeout(then, 240)
  }

  useEffect(() => {
    setShown(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(onCancel)
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      window.clearTimeout(closeTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return createPortal(
    <div
      onClick={() => close(onCancel)}
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        display: 'grid', placeItems: 'center', padding: 24,
        background: 'rgba(28,25,23,0.32)',
        opacity: shown ? 1 : 0,
        transition: 'opacity 220ms ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Release ${lab.name}`}
        style={{
          width: 'min(440px, 100%)',
          background: '#fff',
          borderRadius: 'var(--radius)',
          boxShadow: '0 24px 64px -16px rgba(28,25,23,0.35), 0 4px 12px rgba(28,25,23,0.10)',
          padding: 28,
          transform: shown ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(8px)',
          opacity: shown ? 1 : 0,
          transition: leaving
            ? 'transform 220ms cubic-bezier(0.4, 0, 1, 1), opacity 200ms ease'
            : 'transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease',
        }}
      >
        <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600, color: 'var(--color-ink-muted)' }}>
          Release to chart
        </div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-ink)', lineHeight: 1.1 }}>{lab.name}</span>
          <span style={{ width: 7, height: 7, borderRadius: 999, background: 'var(--color-danger)', alignSelf: 'center' }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-danger)' }}>Reactive</span>
        </div>
        <p style={{ marginTop: 14, fontSize: 15, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
          This adds the result to {patient.preferredName || patient.name}'s chart. Sam Whitfield,
          PA-C will see it, and it can't be undone.
        </p>
        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <SwellButton tone="ghost" onClick={() => close(onCancel)}>Cancel</SwellButton>
          <SwellButton tone="ink" onClick={() => close(onRelease)}>Release</SwellButton>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/* The row with two faces. The PA sees category only — that a result is withheld
   and what class, never the payload (D8). The physician sees the flagged result
   itself, with the action to release it. Same slot in Driving today; the lock is
   a state the row wears, not a relocation. */
function RestrictedRow({ lab, open, onToggle }: { lab: LabResult; open?: boolean; onToggle?: () => void }) {
  const { role, isReleased } = useSession()
  // The block accordion drives the dropdown when it can (open/onToggle passed);
  // standalone (the design-reference showcase) it manages its own.
  const [selfOpen, setSelfOpen] = useState(false)
  const isOpen = open ?? selfOpen
  const toggle = onToggle ?? (() => setSelfOpen((v) => !v))
  // Once released, the gate is gone for good and the result stops being special:
  // it becomes an ordinary categorical row, identical for whoever is looking.
  // The receipt — who released it, when — lives in the audit trail, not on the
  // row; a result that keeps announcing its own release is still special, and
  // the whole point of releasing is that it isn't any more.
  if (isReleased(lab.id)) return <CatRow open={isOpen} onToggle={toggle} cat={releasedCat(lab)} />
  if (role === 'physician') return <PhysicianRestrictedRow lab={lab} open={isOpen} onToggle={toggle} />
  // PA face — a small state machine (locked → pending → granted → expired),
  // driven by the session's access logic.
  return <PaRestrictedRow lab={lab} open={isOpen} onToggle={toggle} />
}

/* The lease/access strip that rides under a revealed result card — the same
   shape on both sides. A neutral ground (not the payload's colour), a state
   dot, a label, and a right-aligned readout in the sibling rows' graph slot so
   countdowns line up. Grant and release both reveal the card; only the leased
   states wear this footer, and it is the one place the temporary-vs-permanent
   difference lives. */
function AccessFooter({
  dot,
  label,
  who,
  readout,
  action,
  tone = 'neutral',
  labelColor = 'var(--color-ink)',
}: {
  dot: string
  label: string
  who?: string
  /** A readout centered in the 132px graph slot — countdowns line up here. */
  readout?: ReactNode
  /** A right-aligned action (a button), when the footer carries a control. */
  action?: ReactNode
  /** `positive` gives the granted lease a soft green glow. */
  tone?: 'neutral' | 'positive'
  labelColor?: string
}) {
  const positive = tone === 'positive'
  return (
    <div
      style={{
        position: 'relative',
        background: positive ? 'var(--color-positive-tint)' : 'var(--color-fill)',
        // an inner green glow rather than an outer one — the card clips overflow
        boxShadow: positive ? 'inset 0 0 28px rgba(20,164,79,0.20)' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '13px 20px',
      }}
    >
      {/* the divider from what's above — inset at both ends like the row seams */}
      <RowSeam color={positive ? 'rgba(20,164,79,0.22)' : 'var(--color-hairline)'} />
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: dot, flexShrink: 0 }} />
        <span style={{ fontSize: 14, fontWeight: 600, color: labelColor }}>{label}</span>
        {who && (
          <span style={{ fontSize: 14, color: 'var(--color-ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {who}
          </span>
        )}
      </span>
      {action ? (
        <div style={{ flexShrink: 0 }}>{action}</div>
      ) : (
        <div style={{ width: 132, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {readout}
        </div>
      )}
    </div>
  )
}


/* A released result mapped into the categorical-row vocabulary — a word for a
   value, no trend to plot, the state carried by colour. Reactive is abnormal,
   so it wears danger; the confirmatory caveat rides in the result card on
   expand. Same shape the un-gated Hep C row would have had all along. */
function releasedCat(lab: LabResult): typeof CAT {
  return {
    name: lab.name,
    result: 'Reactive',
    status: 'danger',
    statusLabel: 'Abnormal',
    resulted: lab.resultedDate,
    refFull: lab.referenceRange,
    screensFor: 'Hepatitis C infection',
    interpretation: lab.interpretation ?? '',
  }
}

/* The physician's face. The top row is the result's identity — flagged, and the
   action to release it — and never moves. When a PA has asked to see it, a
   second fold drops open beneath it carrying that request: who asked, why, and
   the grant/deny controls. Two different things (a result, and a task handed to
   you), so they get two rows, not one crowded line. */
function PhysicianRestrictedRow({ lab, open, onToggle }: { lab: LabResult; open: boolean; onToggle: () => void }) {
  const { lastRequestFor, activeGrantFor, grantAccess, denyAccess, revokeAccess, releaseResult, now } =
    useSession()
  const req = lastRequestFor(lab.id)
  const grant = activeGrantFor(lab.id)
  // release is a moment, not a one-click — it publishes to the record for good
  const [confirming, setConfirming] = useState(false)

  // the request's phase drives the status bar. A live grant wins over the
  // stored status (which flips to 'expired' only on the next tick).
  const phase: 'none' | 'pending' | 'granted' | 'denied' | 'expired' = grant
    ? 'granted'
    : req?.status === 'pending'
      ? 'pending'
      : req?.status === 'denied'
        ? 'denied'
        : req
          ? 'expired'
          : 'none'

  // pending and granted have controls to reveal; a decided request is just a line
  const actionable = phase === 'pending' || phase === 'granted'
  // the footer's own fold (grant/deny controls) — distinct from the card's
  // dropdown, which is driven by the block accordion via `open`/`onToggle`
  const [foldOpen, setFoldOpen] = useState(true)
  const [headHover, setHeadHover] = useState(false)
  const [minutes, setMinutes] = useState(GRANT_DURATION_OPTIONS[0].minutes)
  const detailOpen = foldOpen && actionable
  // collapse the detail first, THEN mutate state — so deny / end-access animate
  // the fold shut instead of the row snapping to its resolved status
  const smoothResolve = (fn: () => void) => {
    setFoldOpen(false)
    window.setTimeout(fn, 300)
  }

  const reasonLabel = req
    ? REASON_CODES.find((c) => c.id === req.reasonCode)?.label ?? req.reasonCode
    : ''

  const STATUS: Record<'pending' | 'granted' | 'denied' | 'expired', { dot: string; text: string }> = {
    pending: { dot: 'var(--color-accent)', text: 'Access requested' },
    granted: { dot: 'var(--color-positive)', text: 'Access granted' },
    denied: { dot: 'var(--color-ink-faint)', text: 'Access denied' },
    expired: { dot: 'var(--color-ink-faint)', text: 'Access expired' },
  }
  const meta = phase === 'none' ? null : STATUS[phase]

  // the right-hand detail: a live countdown while granted, else the decision time
  let rightMeta: string | null = null
  if (phase === 'granted' && grant?.expiresAt) rightMeta = `expires in ${fmtCountdown(grant.expiresAt - now)}`
  else if (phase === 'expired' && req?.expiresAt) rightMeta = clockTime(new Date(req.expiresAt).toISOString())
  else if (phase === 'denied' && req?.decidedAt) rightMeta = clockTime(req.decidedAt)

  return (
    <div>
      {/* the result never changes — it is always the full detail card, the same
          one the PA (once granted) and the released chart show. The physician's
          flag and every action live in the footers below it, never in the card. */}
      <CatRow open={open} onToggle={onToggle} cat={releasedCat(lab)} />

      {/* release footer — the standing task: this flagged result is pending
          release; review it and publish it to the record. Here until released. */}
      <AccessFooter
        dot="var(--color-danger)"
        labelColor="var(--color-danger)"
        label="Pending release"
        who="awaiting your review"
        action={<SwellButton tone="ink" onClick={() => setConfirming(true)}>Review &amp; release</SwellButton>}
      />

      {confirming && (
        <ReleaseConfirm
          lab={lab}
          onRelease={() => {
            releaseResult(lab.id)
            setConfirming(false)
          }}
          onCancel={() => setConfirming(false)}
        />
      )}

      {/* the access status bar — appears once a PA has asked, and persists
          through the decision so the row keeps a record of what happened */}
      {meta && (
        <div style={{ position: 'relative', background: 'var(--color-fill)' }}>
          {/* the divider from what's above — inset at both ends like the row seams */}
          <RowSeam />
          {/* header strip — the current status; clickable while there's a control */}
          <div
            onClick={actionable ? () => setFoldOpen((v) => !v) : undefined}
            onMouseEnter={() => setHeadHover(true)}
            onMouseLeave={() => setHeadHover(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '13px 20px',
              cursor: actionable ? 'pointer' : 'default',
              background: actionable && headHover ? 'rgba(15,118,110,0.06)' : 'transparent',
              transition: 'background 160ms ease',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: meta.dot, flexShrink: 0 }} />
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)' }}>{meta.text}</span>
              <span style={{ fontSize: 14, color: 'var(--color-ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {req?.requestedBy}
              </span>
            </span>
            {/* right column — sized to the sibling rows' mini-graph slot and
                centered, so the readout lines up with the graphs/buttons above
                and below it. No chevron: the detail auto-opens, and the whole
                status row stays clickable to collapse it. */}
            <div style={{ width: 132, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {rightMeta && (
                <TimeReadout>
                  <span className="tnum" style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink-soft)' }}>{rightMeta}</span>
                </TimeReadout>
              )}
            </div>
          </div>

          {/* detail — grant/deny while pending, end-early while granted; kept
              mounted (driven by detailOpen) so it animates shut when the
              decision resolves or the grant lapses. Content is indented to the
              status text ("Access…"), not the row edge. */}
          <div style={{ display: 'grid', gridTemplateRows: detailOpen ? '1fr' : '0fr', transition: 'grid-template-rows 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ opacity: detailOpen ? 1 : 0, transition: 'opacity 220ms ease', padding: '2px 20px 18px 38px' }}>
                {/* inset separating line under the status header — breaks before
                    the edges, like the row seams (16px from the card edge) */}
                <div style={{ height: 1, background: 'var(--color-hairline)', margin: '0 -4px 0 -22px' }} />
                {/* granted: the reason on the left, End access now on the right */}
                {phase === 'granted' && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 16 }}>
                    <div style={{ fontSize: 13, color: 'var(--color-ink-soft)', lineHeight: 1.5 }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Reason — </span>
                      {reasonLabel}
                      {req?.reasonNote ? (
                        <span style={{ color: 'var(--color-ink-muted)' }}> · “{req.reasonNote}”</span>
                      ) : null}
                    </div>
                    <SwellButton tone="danger" onClick={() => req && smoothResolve(() => revokeAccess(req.id))}>
                      End access now
                    </SwellButton>
                  </div>
                )}

                {phase === 'pending' && (
                  <>
                    {/* the decision, laid out like the PA's reason-capture: the
                        duration dropdown up top as a settings row, the request's
                        reason under it, then the text commit bar — no divider */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 56 }}>
                      <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)' }}>
                        Grant access for
                      </span>
                      <Select
                        value={minutes}
                        options={GRANT_DURATION_OPTIONS.map((o) => ({ value: o.minutes, label: o.label }))}
                        onChange={(v) => setMinutes(v as number)}
                      />
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--color-ink-soft)', lineHeight: 1.5, marginTop: 2 }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Reason — </span>
                      {reasonLabel}
                      {req?.reasonNote ? (
                        <span style={{ color: 'var(--color-ink-muted)' }}> · “{req.reasonNote}”</span>
                      ) : null}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                      <TextButton tone="muted" onClick={() => req && smoothResolve(() => denyAccess(req.id, ''))}>
                        Deny
                      </TextButton>
                      <TextButton tone="accent" onClick={() => req && smoothResolve(() => grantAccess(req.id, minutes))}>
                        Grant access
                      </TextButton>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* One break-the-glass reason as a selectable pill, with a small hover lift so it
   reads as pressable. Selected wears the accent; unselected warms on hover. */
/* Shared width for the reason / duration dropdowns. */
const SELECT_W = 200

type SelectOption = { value: string | number; label: string }

/* A squared-pill dropdown: one control, every option behind it. The trigger
   shows the current pick; the menu — portaled over everything (the card clips an
   in-flow menu) and popped open from its centre — lists each option with the
   selected one lit accent. Used for both the PA's reason and the physician's
   grant duration, so the two halves speak one vocabulary. */
function Select({
  value,
  options,
  onChange,
}: {
  value: string | number
  options: SelectOption[]
  onChange: (value: string | number) => void
}) {
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]

  // measure the trigger, so the menu can be portaled over everything and still
  // sit anchored to the control
  const openMenu = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom + 6, left: r.left, width: r.width })
    setOpen(true)
  }
  const toggle = () => (open ? setOpen(false) : openMenu())

  // click-away (both the trigger and the portaled menu count as "inside");
  // close on scroll/resize so the floating menu never detaches from the control
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node
      if (ref.current?.contains(t) || menuRef.current?.contains(t)) return
      setOpen(false)
    }
    const onMove = () => setOpen(false)
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open])

  const lit = open || hover
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block', width: SELECT_W }}>
      <button
        onClick={toggle}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          gap: 10,
          border: `1px solid ${open ? 'var(--color-accent)' : lit ? 'var(--color-ink-faint)' : 'var(--color-hairline)'}`,
          background: '#fff',
          color: 'var(--color-ink)',
          fontFamily: 'inherit',
          fontSize: 13,
          fontWeight: 500,
          padding: '9px 12px',
          borderRadius: 12,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'border-color 140ms ease',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current.label}</span>
        <svg
          width={12}
          height={12}
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-ink-muted)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 200ms ease' }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && pos && createPortal(
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: pos.top,
            left: pos.left,
            width: pos.width,
            zIndex: 1000,
            background: '#fff',
            border: '1px solid var(--color-hairline)',
            borderRadius: 12,
            boxShadow: '0 18px 40px -12px rgba(28,25,23,0.34)',
            padding: 4,
            transformOrigin: 'center',
            animation: 'popExpand 340ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
        >
          {options.map((o) => {
            const sel = o.value === value
            return (
              <button
                key={String(o.value)}
                onClick={() => {
                  onChange(o.value)
                  setOpen(false)
                }}
                onMouseEnter={(e) => {
                  if (!sel) e.currentTarget.style.background = 'var(--color-fill)'
                }}
                onMouseLeave={(e) => {
                  if (!sel) e.currentTarget.style.background = 'transparent'
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  border: 'none',
                  background: sel ? 'var(--color-accent-tint)' : 'transparent',
                  color: sel ? 'var(--color-accent)' : 'var(--color-ink-soft)',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: sel ? 600 : 500,
                  lineHeight: 1.35,
                  padding: '8px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                {o.label}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </div>
  )
}

/* A plain-text button whose label swells a touch on hover — the commit-bar
   vocabulary shared by the PA's Cancel/Send and the physician's Deny/Grant.
   `accent` is the primary verb, `muted` the secondary; disabled fades faint and
   eases the colour so an enabling edit (e.g. typing a note) doesn't snap. */
function TextButton({
  children,
  onClick,
  tone = 'accent',
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  tone?: 'accent' | 'muted'
  disabled?: boolean
}) {
  const [hover, setHover] = useState(false)
  const color = disabled
    ? 'var(--color-ink-faint)'
    : tone === 'accent'
      ? 'var(--color-accent)'
      : 'var(--color-ink-muted)'
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: 'none',
        background: 'transparent',
        color,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: tone === 'accent' ? 600 : 500,
        padding: '9px 4px',
        flexShrink: 0,
        transition: 'color 240ms ease',
      }}
    >
      <span
        style={{
          display: 'inline-block',
          transform: !disabled && hover ? 'scale(1.09)' : 'scale(1)',
          transition: 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {children}
      </span>
    </button>
  )
}

/* The PA's gated row. What it shows is a function of `accessFor` + any live
   request: locked (lock + a way in), pending (asked, awaiting the physician),
   and — next slice — granted (unlocked, counting down) and expired. */
function PaRestrictedRow({ lab, open, onToggle }: { lab: LabResult; open: boolean; onToggle: () => void }) {
  const { accessFor, pendingRequestFor, lastRequestFor, activeGrantFor, requestAccess, now } =
    useSession()
  const state = accessFor(lab.id)
  const pending = pendingRequestFor(lab.id)
  const grant = activeGrantFor(lab.id)
  const last = lastRequestFor(lab.id)

  const [picking, setPicking] = useState(false)
  const [reason, setReason] = useState(REASON_CODES[0].id)
  const [note, setNote] = useState('')
  const [sendHover, setSendHover] = useState(false)
  const [cancelHover, setCancelHover] = useState(false)

  const needsNote = reason === 'unspecified'
  const canSend = !needsNote || note.trim().length > 0

  // the note field auto-grows as its text wraps — a plain, smooth height change
  const taRef = useRef<HTMLTextAreaElement>(null)
  const [taH, setTaH] = useState(40)
  const growTa = () => {
    const el = taRef.current
    if (!el) return
    // measure natural height without painting the 'auto' state, then animate
    const prev = el.style.height
    el.style.height = 'auto'
    const next = Math.min(el.scrollHeight, 176)
    el.style.height = prev || `${taH}px`
    setTaH(next)
  }
  // when "Other" opens, let the pop begin, then focus + size the field
  useEffect(() => {
    if (!needsNote) return
    const id = window.setTimeout(() => {
      taRef.current?.focus()
      growTa()
    }, 80)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsNote])

  const send = () => {
    if (!canSend) return
    // collapse the reason dropdown first, then fire — so the panel animates
    // shut (300ms) instead of the row snapping straight to the pending face
    setPicking(false)
    window.setTimeout(() => {
      requestAccess(lab.id, reason, needsNote ? note.trim() : '')
    }, 300)
  }

  // ── granted: the full result card, on a lease ────────────────────────────
  // The PA sees exactly what the physician sees — the whole card, disc and the
  // confirmatory-caveat dropdown — and the footer is the mirror of the
  // physician's "Access granted" bar, from the grantee's side. The lease lives
  // in the footer; the card itself is the same card a release would leave.
  if (state === 'granted' && grant) {
    return (
      <div key="granted" style={{ animation: 'faceIn 260ms ease' }}>
        <CatRow open={open} onToggle={onToggle} cat={releasedCat(lab)} />
        <AccessFooter
          tone="positive"
          dot="var(--color-positive)"
          label="Temporary access"
          readout={
            <TimeReadout>
              <span className="tnum" style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink-soft)' }}>
                {grant.expiresAt ? `expires in ${fmtCountdown(grant.expiresAt - now)}` : ''}
              </span>
            </TimeReadout>
          }
        />
      </div>
    )
  }

  // ── pending: the request is in, the physician hasn't decided ──────────────
  if (pending) {
    return (
      <div key="pending" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 20px', background: 'var(--color-fill)', animation: 'faceIn 260ms ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ flexShrink: 0 }}>
            <LockGlyph size={26} />
          </span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink-soft)' }}>
              {lab.restricted?.placeholderLabel}
            </div>
            <div style={{ marginTop: 4, fontSize: 13, color: 'var(--color-ink-muted)' }}>
              <span className="tnum">Requested {clockTime(pending.requestedAt)}</span> · awaiting Dr. Osei's review.
            </div>
          </div>
        </div>
        {/* a plain status readout — no pill, since nothing here is pressable;
            centered in the sibling rows' graph column */}
        <div style={{ width: 132, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 7, height: 7, borderRadius: 999, border: '1.5px solid var(--color-ink-faint)' }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink-muted)' }}>Pending</span>
          </span>
        </div>
      </div>
    )
  }

  // ── locked / expired / denied — each with its own copy, all re-requestable ─
  const denied = !grant && state !== 'expired' && last?.status === 'denied'
  const variant: 'locked' | 'expired' | 'denied' = state === 'expired' ? 'expired' : denied ? 'denied' : 'locked'
  // expiry is a time event, so its copy carries the wall-clock it ended —
  // bookending the "Requested …" time on the pending face
  const endedAt = last?.expiresAt ? clockTime(new Date(last.expiresAt).toISOString()) : ''
  const sub: ReactNode = {
    locked: 'Released to you once the physician reviews it.',
    expired: endedAt ? (
      <>
        <span className="tnum">Ended {endedAt}</span> · request it again to reopen.
      </>
    ) : (
      'Your access ended. Request it again to reopen.'
    ),
    denied: 'Dr. Osei declined your request.',
  }[variant]
  const reRequest = variant !== 'locked'
  return (
    <div key={variant} style={{ background: 'var(--color-fill)', animation: 'faceIn 260ms ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ flexShrink: 0 }}>
            <LockGlyph size={26} />
          </span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink-soft)' }}>
              {lab.restricted?.placeholderLabel}
            </div>
            <div style={{ marginTop: 4, fontSize: 13, color: 'var(--color-ink-muted)' }}>
              {sub}
            </div>
          </div>
        </div>
        {lab.restricted?.requestable && (
          <RequestAccessButton
            onClick={() => setPicking((v) => !v)}
            active={picking}
            label={reRequest ? 'Request again' : 'Request access'}
          />
        )}
      </div>

      {/* inline reason capture — break-the-glass: a code, and a note when "Other" */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: picking ? '1fr' : '0fr',
          transition: 'grid-template-rows 300ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div style={{ overflow: 'hidden' }}>
          <div
            style={{
              opacity: picking ? 1 : 0,
              transition: 'opacity 220ms ease',
              padding: '0 20px 18px',
            }}
          >
            {/* inset divider — breaks before the edges like the card's row seams
                (16px from the card edge = -4 past the row's 20px padding) */}
            <div style={{ height: 1, background: 'var(--color-hairline)', margin: '0 -4px' }} />
            {/* a settings-style row: label hard-left, the reason dropdown
                hard-right, one line, generous height */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 56 }}>
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)' }}>
                Why do you need this?
              </span>
              <Select
                value={reason}
                options={REASON_CODES.map((c) => ({ value: c.id, label: c.label }))}
                onChange={(v) => setReason(v as string)}
              />
            </div>

            {/* the note field — pops open for "Other", and grows as its text wraps */}
            <div
              style={{
                display: 'grid',
                gridTemplateRows: needsNote ? '1fr' : '0fr',
                transition: 'grid-template-rows 260ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <div style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    paddingTop: 10,
                    opacity: needsNote ? 1 : 0,
                    transform: needsNote ? 'scale(1)' : 'scale(0.94)',
                    transformOrigin: 'left top',
                    transition:
                      'opacity 200ms ease, transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  <textarea
                    ref={taRef}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value)
                      growTa()
                    }}
                    placeholder="Briefly, why…"
                    rows={1}
                    style={{
                      width: '100%',
                      display: 'block',
                      resize: 'none',
                      overflowY: 'auto',
                      height: taH,
                      border: '1px solid var(--color-hairline)',
                      borderRadius: 12,
                      padding: '9px 12px',
                      fontFamily: 'inherit',
                      fontSize: 14,
                      lineHeight: 1.4,
                      color: 'var(--color-ink)',
                      background: '#fff',
                      outline: 'none',
                      transition:
                        'height 140ms ease-out, border-color 140ms ease',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--color-hairline)')}
                  />
                </div>
              </div>
            </div>

            {/* Cancel + Send sit together at the right, a comfortable gap apart —
                no longer stretched to the dropdown width */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button
                onClick={() => setPicking(false)}
                onMouseEnter={() => setCancelHover(true)}
                onMouseLeave={() => setCancelHover(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--color-ink-muted)',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: 500,
                  padding: '9px 4px',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    transform: cancelHover ? 'scale(1.09)' : 'scale(1)',
                    transition: 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  Cancel
                </span>
              </button>
              <button
                onClick={send}
                disabled={!canSend}
                onMouseEnter={() => setSendHover(true)}
                onMouseLeave={() => setSendHover(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  background: 'transparent',
                  color: canSend ? 'var(--color-accent)' : 'var(--color-ink-faint)',
                  cursor: canSend ? 'pointer' : 'not-allowed',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: 600,
                  padding: '9px 4px',
                  flexShrink: 0,
                  transition: 'color 240ms ease',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    transform: canSend && sendHover ? 'scale(1.09)' : 'scale(1)',
                    transition: 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  Send request
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

type MixedItem =
  | { kind: 'lab'; id: string; lab: Lab }
  | { kind: 'bp'; id: string }
  | { kind: 'cat'; id: string }
  | { kind: 'restricted'; id: string; lab: LabResult }

/* Like DataBlock, but its rows are different data shapes — so it dispatches on
   kind. Only the lab shape is designed; the rest are stubs for now. */
function MixedBlock({ title, items }: { title: string; items: MixedItem[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const toggle = (id: string) => setOpenKey((k) => (k === id ? null : id))
  return (
    <div style={{ flex: '1 1 360px', minWidth: 320 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--color-ink)', marginBottom: 18, marginLeft: 2 }}>
        {title}
      </div>
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(28,25,23,0.05)',
        }}
      >
        {items.map((it, i) => (
          <div key={it.id} id={`chart-row-${it.id}`} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            {it.kind === 'lab' ? (
              <DataRow lab={it.lab} open={openKey === it.id} onToggle={() => toggle(it.id)} />
            ) : it.kind === 'bp' ? (
              <BpRow open={openKey === it.id} onToggle={() => toggle(it.id)} />
            ) : it.kind === 'cat' ? (
              <CatRow open={openKey === it.id} onToggle={() => toggle(it.id)} />
            ) : (
              <RestrictedRow lab={it.lab} open={openKey === it.id} onToggle={() => toggle(it.id)} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Safety concerns — the conflict shape ───────────────────────────────── */

/* A safety concern is not a reading — it's a collision between two things that
   should not coexist. No series, no slope; the row carries what conflicts with
   what, and the dropdown carries the evidence, when it entered the chart, and
   who put it there. These two are the critical rows `safetyFlags()` derives
   (src/lib/derive.ts): amoxicillin against a penicillin allergy, and ibuprofen
   against a failing kidney on an ACE inhibitor. All fields are the real record. */
type SafetyConcern = {
  id: string
  category: string // flag.label — 'Allergy conflict' / 'Renal risk'
  med: string // the drug on the chart
  against: string // the thing it collides with
  consequence: string // the harm, in two or three words
  statusLabel: string
  started: string
  by: string
  detail: string // flag.detail — the evidence sentence
  loud: boolean // does this row break the muted palette and shout
}

const SAFETY: SafetyConcern[] = [
  {
    id: 'sfty-amox',
    category: 'Allergy conflict',
    med: 'Amoxicillin',
    against: 'Penicillin allergy',
    consequence: 'Anaphylaxis',
    statusLabel: 'Critical',
    started: '2026-06-18',
    by: 'Sam Whitfield, PA-C',
    detail:
      'Amoxicillin is a penicillin-class antibiotic. Jordan has a documented penicillin allergy with anaphylaxis (severe), noted 2014. Prescribed during an acute sinusitis visit.',
    loud: true,
  },
  {
    id: 'sfty-ibuprofen',
    category: 'Renal risk',
    med: 'Ibuprofen',
    against: 'Lisinopril',
    consequence: 'Kidney injury',
    statusLabel: 'Critical',
    started: '2024-02-14',
    by: 'Dr. Amara Osei',
    detail:
      'NSAID taken alongside lisinopril (ACE inhibitor) with eGFR falling 98 → 68. This combination accelerates kidney injury. Usually the first drug to stop.',
    loud: true,
  },
]

/* One safety row — the same shell as every other row (hover-grow with the
   stale-click guard, mark → meta crossfade, click-to-dropdown), but the value
   is a collision, not a number. The mark is a danger dither disc — a warning
   lamp, the categorical disc recoloured to the hazard field. `loud` rows sit on
   a faint danger ground so the one that can kill separates itself from the one
   that's a slow harm; muted rows read like the rest of the system. */
function SafetyRow({ concern, open, onToggle }: { concern: SafetyConcern; open: boolean; onToggle: () => void }) {
  const ink = STATUS_INK.danger
  const [hovered, setHovered] = useState(false)
  const [stale, setStale] = useState(false)
  const effHover = hovered && !stale
  const expanded = open !== effHover
  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false)
          setStale(false)
        }}
        onClick={() => {
          onToggle()
          setStale(true)
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '16px 20px',
          cursor: 'pointer',
          position: 'relative',
          background: concern.loud ? 'var(--color-danger-tint)' : 'transparent',
        }}
      >
        <div>
          {/* eyebrow: the kind of conflict, from the real flag label */}
          <div
            style={{
              fontSize: 11,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              fontWeight: 600,
              color: concern.loud ? ink : 'var(--color-ink-muted)',
              display: 'inline-block',
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {concern.category}
          </div>
          {/* the collision — the two agents that must not meet, ✕ in danger ink */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 8,
              marginTop: 5,
              transform: expanded ? 'scale(1.12)' : 'scale(1)',
              transformOrigin: 'left center',
              transition: 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>{concern.med}</span>
            <span style={{ fontSize: 15, color: ink, fontWeight: 600 }}>✕</span>
            <span style={{ fontSize: 20, fontWeight: 500, color: 'var(--color-ink-soft)', lineHeight: 1 }}>{concern.against}</span>
          </div>
        </div>
        <div style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 132, height: 54 }}>
          <div
            style={{
              width: 46,
              height: 46,
              opacity: open ? 0 : 1,
              transform: open ? 'scale(0.85)' : 'scale(1)',
              transformOrigin: 'center',
              transition: 'opacity 200ms ease, transform 260ms cubic-bezier(0.4, 0, 0.2, 1)',
              WebkitMaskImage: TRIANGLE_MASK,
              maskImage: TRIANGLE_MASK,
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
            }}
          >
            <DitherField fill palette={FIELD_PALETTE.danger} speed={hovered ? 3 : 1} />
          </div>
          <div
            aria-hidden={!open}
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 5,
              whiteSpace: 'nowrap',
              opacity: open ? 1 : 0,
              transform: open ? 'translateY(-50%)' : 'translateY(calc(-50% + 6px))',
              transition: open
                ? 'opacity 260ms ease 70ms, transform 260ms ease 70ms'
                : 'opacity 150ms ease, transform 150ms ease',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: ink }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{concern.statusLabel}</span>
            </span>
          </div>
        </div>
      </div>
      {/* tint rides BOTH the grid container and the non-fading wrapper so the
          danger ground is fully painted the instant the height starts opening —
          only the text fades, no untinted layer to flash white behind it */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          transition: 'grid-template-rows 340ms cubic-bezier(0.4, 0, 0.2, 1)',
          background: concern.loud ? 'var(--color-danger-tint)' : 'transparent',
        }}
      >
        <div style={{ overflow: 'hidden', background: concern.loud ? 'var(--color-danger-tint)' : 'transparent' }}>
          <div
            style={{
              opacity: open ? 1 : 0,
              transition: 'opacity 240ms ease',
              padding: '2px 20px 20px',
            }}
          >
            {/* no graph — a conflict has no trend. The harm leads (it's the
                thing you opened the row to learn), then the evidence, then the
                two facts that let a reader trust it: when, and by whom. */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 17, fontWeight: 600, color: ink }}>{concern.consequence}</span>
              <span className="tnum" style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}>since {medDate(concern.started)}</span>
            </div>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)', marginBottom: 4 }}>
              Why this is flagged
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>
              {concern.detail}
            </p>
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--color-ink-muted)' }}>
              On the chart from {concern.by}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* The safety block — the same titled, hairline-bordered shell as the others,
   but its rows are conflicts. Accordion, one open at a time. */
function SafetyBlock({ title, concerns }: { title: string; concerns: SafetyConcern[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  return (
    <div style={{ flex: '1 1 360px', minWidth: 320 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--color-ink)', marginBottom: 18, marginLeft: 2 }}>
        {title}
      </div>
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(28,25,23,0.05)',
        }}
      >
        {concerns.map((c, i) => (
          <div key={c.id} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            <SafetyRow
              concern={c}
              open={openKey === c.id}
              onToggle={() => setOpenKey((k) => (k === c.id ? null : c.id))}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Quiet-tier block — the reference body ──────────────────────────────── */

/* Everything below the three loud blocks. The chart's rosters and logs —
   problems, meds, allergies, imaging, referrals, immunizations, visits — all
   share one shape: a titled group of rows, each a fact with detail behind it.
   So they share ONE component, dialled down. The quiet tier drops the dither
   (that's the loud tier's signature, and reserving it is what keeps the top
   three special), trades the mark→meta crossfade for a small chevron, and
   whispers status only when a row isn't at rest. Same chassis, lower volume —
   the emphasis difference is what carries the hierarchy.

   This block holds one real row of each type as a build reference. Labs and
   vitals reuse the trend row from the loud tier at quiet emphasis, so they're
   not re-shown here. */
type QuietTone = 'danger' | 'caution' | 'muted'
type QuietItem = {
  id: string
  kind: string // the domain, labelled so this reads as a per-type reference
  title: string
  sub?: string // the facts line beside the title
  meta?: string // right-side identifier or date (tabular figures)
  tag?: { label: string; tone: QuietTone } // the status whisper, only when notable
  detail?: string // dropdown body; absent → the row doesn't expand
  detailMeta?: string // dropdown footer — dates, attribution
}

const QUIET: QuietItem[] = [
  {
    id: 'q-problem',
    kind: 'Problem',
    title: 'Hypothyroidism',
    sub: 'Onset Jun 2017',
    meta: 'E03.9',
    detail: 'TSH 2.1, in range on levothyroxine.',
  },
  {
    id: 'q-med',
    kind: 'Medication',
    title: 'Metformin',
    sub: '1000 mg · twice daily',
    tag: { label: 'Renal dosing', tone: 'caution' },
    detail:
      'Treats type 2 diabetes. eGFR 68 and declining — dose review is indicated below 45; not there yet, but the trend matters.',
    detailMeta: 'Dr. Amara Osei · started Apr 2019',
  },
  {
    id: 'q-allergy',
    kind: 'Allergy',
    title: 'Sulfa drugs',
    sub: 'Diffuse maculopapular rash',
    tag: { label: 'Moderate', tone: 'muted' },
    detail: 'Cross-reacts with sulfamethoxazole, Bactrim, sulfasalazine.',
    detailMeta: 'Noted Jul 21, 2018',
  },
  {
    id: 'q-imaging',
    kind: 'Imaging',
    title: 'Abdominal ultrasound',
    sub: 'Ultrasound',
    meta: 'Jul 24, 2026',
    tag: { label: 'Watch', tone: 'caution' },
    detail:
      'Increased hepatic echogenicity consistent with hepatic steatosis. No focal lesion. Gallbladder, kidneys, and spleen unremarkable.',
    detailMeta: 'Ordered by Dr. Amara Osei',
  },
  {
    id: 'q-referral',
    kind: 'Referral',
    title: 'Endocrinology',
    sub: 'Pending · requested May 2026',
    tag: { label: 'Unscheduled', tone: 'caution' },
    detail:
      'Uncontrolled type 2 diabetes despite dual therapy. Placed 11 weeks ago, still unscheduled.',
  },
  {
    id: 'q-immun',
    kind: 'Immunization',
    title: 'Influenza, seasonal',
    sub: 'Up to date',
    meta: 'Oct 8, 2025',
    // nothing more to show — this row doesn't expand
  },
  {
    id: 'q-visit',
    kind: 'Visit',
    title: 'Diabetes follow-up',
    sub: 'Dr. Amara Osei',
    meta: 'May 15, 2026',
    detail: 'A1c trending up despite dual therapy. Semaglutide 0.5 mg weekly started.',
  },
]

const QUIET_TONE: Record<QuietTone, string> = {
  danger: 'var(--color-danger)',
  caution: 'var(--color-caution)',
  muted: 'var(--color-ink-faint)',
}

function QuietRow({ item, open, onToggle }: { item: QuietItem; open: boolean; onToggle: () => void }) {
  const [hovered, setHovered] = useState(false)
  const expandable = Boolean(item.detail)
  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={expandable ? onToggle : undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '16px 20px',
          // match the loud tier's row footprint — a consistent rhythm across
          // every block; the recede comes from the quiet material, not shorter rows
          minHeight: 82,
          cursor: expandable ? 'pointer' : 'default',
          background: hovered && expandable ? 'var(--color-fill)' : 'transparent',
          transition: 'background 160ms ease',
        }}
      >
        {/* two lines stacked, like every other block — title over facts. The
            row carries no type label; the type is the block's title, above. */}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--color-ink)', lineHeight: 1.2 }}>{item.title}</div>
          {item.sub && (
            <div style={{ fontSize: 13, color: 'var(--color-ink-muted)', marginTop: 4 }}>{item.sub}</div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
            {item.tag && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: QUIET_TONE[item.tag.tone] }} />
                <span style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>{item.tag.label}</span>
              </span>
            )}
            {item.meta && (
              <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>{item.meta}</span>
            )}
          </div>
          {/* the quiet-tier affordance — a small chevron that turns on open,
              shown only when there's something to open */}
          {expandable && (
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              style={{
                color: 'var(--color-ink-faint)',
                transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 240ms ease',
                flexShrink: 0,
              }}
            >
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      </div>
      {expandable && (
        <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ opacity: open ? 1 : 0, transition: 'opacity 220ms ease', padding: '0 20px 16px' }}>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>{item.detail}</p>
              {item.detailMeta && (
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--color-ink-muted)' }}>{item.detailMeta}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function QuietBlock({ title, items }: { title: string; items: QuietItem[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  return (
    <div style={{ flex: '1 1 360px', minWidth: 320 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--color-ink)', marginBottom: 18, marginLeft: 2 }}>
        {title}
      </div>
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(28,25,23,0.05)',
        }}
      >
        {items.map((it, i) => (
          <div key={it.id} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            <QuietRow
              item={it}
              open={openKey === it.id}
              onToggle={() => setOpenKey((k) => (k === it.id ? null : it.id))}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

/* Every face of the restricted-access flow, in isolation, so it can be designed
   without driving the live state machine one click at a time. It mounts the REAL
   `RestrictedRow` inside its own `SessionProvider`, each primed to a fixed state
   — so editing the component updates every tile at once, and the doc can never
   drift from the product. */
function RestrictedFlowGallery() {
  const HCV = labs.find((l) => l.id === 'lab-hcv')
  if (!HCV) return null

  const DOC = 'Dr. Amara Osei'
  // one seeded request, varied per state. A live grant needs its expiry in the
  // future; a lapsed one in the past. Fixed decision timestamps keep the readouts
  // deterministic across renders.
  const mkReq = (over: Partial<AccessRequest>): AccessRequest => ({
    id: `seed-${over.status ?? 'req'}`,
    itemId: 'lab-hcv',
    requestedBy: 'Sam Whitfield, PA-C',
    requestedAt: '2026-08-04T14:20:00',
    reasonCode: 'direct-care',
    status: 'pending',
    ...over,
  })
  const pending = mkReq({ status: 'pending' })
  const granted = mkReq({ status: 'granted', decidedAt: '2026-08-04T14:21:00', decidedBy: DOC, expiresAt: Date.now() + 60 * 60_000, grantedDurationMinutes: 60 })
  const denied = mkReq({ status: 'denied', decidedAt: '2026-08-04T14:32:00', decidedBy: DOC })
  const expired = mkReq({ status: 'expired', decidedAt: '2026-08-04T14:22:00', decidedBy: DOC, expiresAt: Date.parse('2026-08-04T14:24:00'), grantedDurationMinutes: 2 })

  const groups: { role: Role; heading: string; tiles: { caption: string; requests: AccessRequest[] }[] }[] = [
    {
      role: 'pa',
      heading: 'Physician assistant — what Sam sees',
      tiles: [
        { caption: 'Locked — the way in (click Request access to open the reason capture)', requests: [] },
        { caption: 'Pending — asked, awaiting the physician', requests: [pending] },
        { caption: 'Granted — unlocked, payload revealed, counting down', requests: [granted] },
        { caption: 'Denied — re-requestable, its own copy', requests: [denied] },
        { caption: 'Expired — re-requestable, its own copy', requests: [expired] },
      ],
    },
    {
      role: 'physician',
      heading: 'Physician — what Dr. Osei sees',
      tiles: [
        { caption: 'Awaiting review — no request yet, just the result + release', requests: [] },
        { caption: 'Access requested — the grant / deny fold', requests: [pending] },
        { caption: 'Access granted — end early', requests: [granted] },
        { caption: 'Access denied — kept on the record', requests: [denied] },
        { caption: 'Access expired — kept on the record', requests: [expired] },
      ],
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      {groups.map((g) => (
        <div key={g.role}>
          <GroupLabel>{g.heading}</GroupLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {g.tiles.map((t) => (
              <div key={t.caption}>
                <div style={{ fontSize: 12, color: 'var(--color-ink-faint)', marginBottom: 8 }}>{t.caption}</div>
                {/* framed like a row mid-block: flat top with the real inset seam
                    above it (as if another row sits there), sides + rounded
                    bottom to close the tile. No top border, so the seam is the
                    only top line — exactly the product's inter-row divider. */}
                <div
                  style={{
                    background: '#fff',
                    borderLeft: '1px solid var(--color-hairline)',
                    borderRight: '1px solid var(--color-hairline)',
                    borderBottom: '1px solid var(--color-hairline)',
                    borderBottomLeftRadius: 'var(--radius)',
                    borderBottomRightRadius: 'var(--radius)',
                    overflow: 'hidden',
                    boxShadow: '0 1px 2px rgba(28,25,23,0.05)',
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <RowSeam />
                    <SessionProvider seedRole={g.role} seedRequests={t.requests}>
                      <RestrictedRow lab={HCV} />
                    </SessionProvider>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Reference() {
  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '72px 40px' }}>
      <header style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>
          COSIGN · Design reference
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--color-ink-soft)' }}>
          Brand at the top, then the decisions made so far, one section at a time.
        </p>
      </header>
      <Brand />
      <NorthStar />
      <Typography />
      <Color />
      <Space />
      <Radius />
      <Section n="05" title="Highlighted data card">
        <GroupLabel>All colour states — the tier is the size, the colour is the clinical state</GroupLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {LABS.map((lab) => (
            <DataCard key={lab.short} lab={lab} />
          ))}
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          Same card, four clinical states. Colour is the state, not the direction:
          LDL (green) and eGFR (amber) both slope down — one's the statin working,
          the other's kidney decline. All shapes are Jordan's real data. Stable
          (TSH) now reads flat: its amplitude is dialled down since its movement
          isn't clinically meaningful. <span className="tnum">*</span> marks a
          treatment target rather than the healthy-population range — A1c &lt; 7.0
          is the goal for a treated patient. <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>Click a card</strong> to
          expand it into the full dated trend, range and interpretation.
        </p>
      </Section>
      <Section n="06" title="Highlighted data block">
        <GroupLabel>A scannable list — one row per lab, the mark carries the state, a row opens the full trend</GroupLabel>
        {/* one block at roughly the reference's width, holding all four rows */}
        <div style={{ width: 490, maxWidth: '100%' }}>
          <DataBlock title="Driving today" labs={LABS} />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          First pass. A block sits at the top of the chart in place of the cards
          — the card stays as the single-lab form, this is the at-a-glance list.
          The right-side field is our dither, sized down to a row; there's no
          status text because the colour already carries the clinical state.
          These four rows are illustrative, not Jordan's actual "driving today"
          set. A block is grouped by <em>why the rows are on screen</em> rather
          than by panel.{' '}
          <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>Click a row</strong> to
          drop the full dated trend and interpretation down inline — the same
          detail the cards show in a modal, kept in place for the list.
        </p>
      </Section>
      <Section n="07" title="Mixed data types">
        <GroupLabel>One block, three shapes — a lab trend, a blood pressure, a categorical result. The shell is shared; the mark and dropdown specialize per type.</GroupLabel>
        <div style={{ width: 490, maxWidth: '100%' }}>
          <MixedBlock
            title="Watch list"
            items={[
              { kind: 'lab', id: 'egfr', lab: LABS[1] },
              { kind: 'bp', id: 'bp' },
              { kind: 'cat', id: 'hcv' },
            ]}
          />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          Sandbox for the point RJ raised: not every row is a single numeric
          trend. The lab row (eGFR) is the shape we built. Blood pressure is two
          numbers (146/92) — the dither fills the <em>band</em> between diastolic
          and systolic, and the dropdown draws both fact-lines over it. Hep C
          antibody is categorical — a state, not a slope; its mark is a soft
          dither disc and it expands to a result card, no graph. Three shapes,
          one shell. And three rows on purpose: a block isn't always four.
        </p>
      </Section>
      <Section n="08" title="Safety concerns">
        <GroupLabel>The conflict shape — a collision, not a reading; and the open question of how loud danger gets</GroupLabel>
        <div style={{ width: 490, maxWidth: '100%' }}>
          <SafetyBlock title="Safety" concerns={SAFETY} />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          The third block type. A safety concern isn't a number that moved — it's
          two things that must not coexist, so the row reads{' '}
          <em>med ✕ what it collides with</em>, the harm sits under it, and the
          dropdown carries the evidence, when it entered the chart, and who put
          it there — no graph, because a conflict has no trend. Both rows are the
          critical conflicts the chart <em>derives</em> from Jordan's record
          (<span className="tnum">safetyFlags()</span>), not authored warnings.{' '}
          <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>Safety is the one block that shouts.</strong>{' '}
          The kit's <span className="tnum">--danger</span> is muted by design, but
          a whole block that only appears when something is wrong earns the break:
          both rows sit on a faint danger ground with a red eyebrow. It's the
          exception that proves the rule — colour is earned, and nothing else in
          the chart gets to raise its voice this way.
        </p>
      </Section>
      <Section n="09" title="Quiet tier — the reference body">
        <GroupLabel>One chassis, dialled down — the row vocabulary every roster and log draws from</GroupLabel>
        <div style={{ width: 490, maxWidth: '100%' }}>
          <QuietBlock title="Reference — one row per type" items={QUIET} />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          A build reference: one real row of each remaining data type, so we have
          a template for each when the full chart goes together. In the real chart
          each type is <em>its own</em> block, and the type name is the block's
          title above it — so the row itself carries no type label. Here they're
          mixed into one card, so for the doc only, the rows top-to-bottom are:{' '}
          <span style={{ color: 'var(--color-ink-muted)' }}>Problem · Medication · Allergy · Imaging · Referral · Immunization · Visit</span>.
        </p>
        <p style={{ marginTop: 10, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          Everything below the three loud blocks shares this shape — a titled list
          of rows, each a fact with detail behind it — so it's <em>one</em>
          component, quieted. The quiet tier drops the dither (that's the loud
          tier's signature; reserving it keeps the top three special), swaps the
          mark for a small chevron, and whispers status only when a row isn't at
          rest — Metformin's renal-dosing note, the watch on the ultrasound, the
          unscheduled referral. Stable rows show just their date or code; a row
          with nothing more to say — the immunization — doesn't expand at all.
          Labs and vitals reuse the trend row from the loud tier at this same
          quiet emphasis, so they're not repeated.
        </p>
      </Section>
      <Section n="10" title="Restricted access — the request flow">
        <GroupLabel>Every face of the break-the-glass flow, in isolation — the real row, one seeded state per tile</GroupLabel>
        {/* matched to the product's masonry column (~530px on RJ's screen) so the
            row lays out identically — at 490 the Request-access button squeezed
            the text block and wrapped the subtitle */}
        <div style={{ width: 530, maxWidth: '100%' }}>
          <RestrictedFlowGallery />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          The gated HCV result, shown from both sides at once so the flow can be
          designed whole rather than clicked through a state at a time. Each tile
          is the same <span className="tnum">RestrictedRow</span> the chart uses,
          mounted in its own session primed to that state — so a change to the
          component lands on every tile here and in the product together. The
          tiles are interactive: on the PA's locked tile, <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>Request access</strong> opens
          the reason capture live.
        </p>
      </Section>

      <Section n="11" title="Notification — the final-minute heads-up">
        <GroupLabel>The one-minute-left toast, in both roles' words</GroupLabel>
        {/* on a soft panel so the white card and its shadow read the way they do
            floating over the chart; in the product this is portaled top-center */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            alignItems: 'flex-start',
            padding: '28px 24px',
            background: 'var(--color-fill)',
            borderRadius: 'var(--radius)',
          }}
        >
          <ExpiryToastCard name="Hepatitis C antibody" variant="pa" />
          <ExpiryToastCard name="Hepatitis C antibody" variant="physician" />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          Fired once as a live access grant crosses into its last minute, to
          whichever role is watching — the same <span className="tnum">ExpiryToastCard</span> the
          product floats top-centre. A <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>toast, not a modal</strong>:
          the grant is still running, so this is a nudge to wrap up, not a
          decision to make — it springs in, auto-dismisses after a few seconds,
          and can be closed. The clock wears amber (<span className="tnum">--color-caution</span>) for
          time running out rather than red for an error, and the copy names the
          side losing time so each role reads its own stake.
        </p>
      </Section>

      <Section n="12" title="Visit note — the co-sign workflow">
        <GroupLabel>The lifecycle as a state machine, not a text box — three forward stations, and the states that ride on them</GroupLabel>
        {(() => {
          const base = { ...draftTemplate, id: 'ref-note', createdAt: '2026-07-31T09:12:00', updatedAt: '2026-07-31T09:24:00' }
          const rows: [string, VisitNote | undefined, string][] = [
            ['Not started', undefined, 'No note yet — the track ghosted. A real state: the physician sees “Sam hasn’t started,” not an empty form pretending to be in progress.'],
            ['Draft', { ...base, status: 'draft' }, 'The PA is writing. Editable to its author, invisible to the physician — presence is workflow information, contents are not (D20).'],
            ['Submitted', { ...base, status: 'submitted', submittedAt: '2026-07-31T09:31:00' }, 'Frozen, even for its author (D15) — that’s what makes “submitted” mean something. Now the physician can read it and co-sign.'],
            ['Returned', { ...base, status: 'returned', submittedAt: '2026-07-31T09:31:00', returnedAt: '2026-07-31T10:02:00', returnComment: 'Please add the repeat BP and confirm the ibuprofen was stopped, not just recommended.' }, 'Not a fourth station — the marker travels back to Draft wearing a came-back mark (D14). The physician’s comment rides above the fields (D16).'],
            ['Co-signed', { ...base, status: 'cosigned', submittedAt: '2026-07-31T09:31:00', cosignedAt: '2026-07-31T10:14:00', cosignedBy: 'Dr. Amara Osei' }, 'The terminal, positive state — the note has entered the permanent record. Both stations behind it are settled.'],
          ]
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: 490, maxWidth: '100%' }}>
              {rows.map(([label, note, gloss]) => (
                <div key={label} style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)', padding: '18px 22px' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: 16 }}>{label}</div>
                  <NoteStatusTrack note={note} />
                  <p style={{ margin: '16px 0 0', fontSize: 12, color: 'var(--color-ink-faint)', lineHeight: 1.5 }}>{gloss}</p>
                </div>
              ))}
            </div>
          )
        })()}
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          The note is the reason the PA opened the chart, so it lives in a{' '}
          <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>floating dock</strong> — a
          rounded button bottom-right of the chart, badged with whatever’s blocked
          on you — that expands into a right-hand panel. A{' '}
          <em>panel, not a modal</em>: writing a note is sustained work you do
          while glancing at the evidence, not a moment to dismiss. Today’s note
          sits at the head with this track above it; the prior co-signed notes are
          a quiet history beneath. Open the chart to try it live — the same face
          changes by role, the same way every other surface does.
        </p>
      </Section>

      <Section n="13" title="Audit trail — the receipt">
        <GroupLabel>Physician-only. Who viewed and changed what, and when — grouped by day, access events marked</GroupLabel>
        <div style={{ width: 490, maxWidth: '100%' }}>
          <AuditReferenceCard />
        </div>
        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-faint)', maxWidth: '64ch' }}>
          The countdown is the promise; the log is the receipt. Every view, edit,
          request, grant, deny, expiry and release is recorded, and this surface
          reads it back. It is <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>physician-only</strong> —
          the log is the one place a restricted item&rsquo;s real name appears
          outside a granted view (D13), and it owes the PA no tab because it
          withholds nothing from them (D17). In the product it rides in a{' '}
          <em>bottom-left dock</em>, the mirror of the note dock, opening the same
          kind of slide-over. A single filter isolates the{' '}
          <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>access events</strong> a
          compliance reader actually wants (teal dot); the demo role-switch is not
          logged at all (D18), so the trail reads like a real clinical record.
          These five rows are the seeded history — <strong style={{ fontWeight: 600, color: 'var(--color-ink-muted)' }}>the filter is live</strong>,
          try it.
        </p>
      </Section>
    </div>
  )
}

/* An icon button in the portal chrome — the global wrapper's affordances (home,
   inbox). Represents the layer the chart is opened from; not a chart action. */
function NavIcon({
  label,
  children,
  badge = 0,
  onClick,
  active = false,
}: {
  label: string
  children: ReactNode
  badge?: number
  onClick?: () => void
  active?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const lit = hovered || active
  return (
    <button
      aria-label={badge ? `${label} (${badge})` : label}
      title={label}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 36,
        height: 36,
        border: 'none',
        cursor: 'pointer',
        borderRadius: 'var(--radius)',
        background: lit ? 'var(--color-fill)' : 'transparent',
        color: lit ? 'var(--color-ink)' : 'var(--color-ink-muted)',
        transition: 'background 160ms ease, color 160ms ease',
      }}
    >
      {children}
      {badge > 0 && (
        <span
          aria-hidden
          className="tnum"
          style={{
            position: 'absolute',
            top: 3,
            right: 3,
            minWidth: 15,
            height: 15,
            padding: '0 3px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--color-accent)',
            color: '#fff',
            fontSize: 10,
            fontWeight: 700,
            lineHeight: 1,
            borderRadius: 999,
            // a white ring so the dot reads cleanly over the icon glyph
            boxShadow: '0 0 0 2px rgba(255,255,255,0.92)',
          }}
        >
          {badge}
        </span>
      )}
    </button>
  )
}

/* One queue row in the Inbox — patient first (§11: a queue whose rows don't name
   the subject invites acting on the wrong person's work), then what it is and
   what's needed, with the time it landed. */
type InboxRowData = { key: string; patient: string; title: string; sub: string; time: string; dot: string; onClick: () => void }

function InboxRowButton({ row }: { row: InboxRowData }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={row.onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: '100%',
        textAlign: 'left',
        border: 'none',
        background: hover ? 'var(--color-fill)' : 'transparent',
        cursor: 'pointer',
        fontFamily: 'inherit',
        padding: '10px 12px',
        borderRadius: 12,
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        transition: 'background 140ms ease',
      }}
    >
      <span style={{ width: 7, height: 7, borderRadius: 999, background: row.dot, marginTop: 5, flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>{row.patient}</span>
          {row.time && <span className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-faint)', flexShrink: 0 }}>{row.time}</span>}
        </div>
        <div style={{ fontSize: 13, color: 'var(--color-ink)', marginTop: 1 }}>{row.title}</div>
        <div style={{ fontSize: 12, color: 'var(--color-ink-muted)', marginTop: 1 }}>{row.sub}</div>
      </span>
    </button>
  )
}

/* The Inbox popover — the cross-patient "what's blocked on me" the badge points
   at. Physician: a work queue (notes to co-sign + access requests to decide). PA:
   a status board (a returned note to revise, a fresh co-signature to read). Both
   draw from the same `pendingNotes` the badge does, so the list can't disagree
   with the count. A co-sign / note row opens the same slide-over the dock does; an
   access row jumps to that result on the chart, where its decision already lives. */
function InboxPopover({ onClose }: { onClose: () => void }) {
  const { role, notes, requests, seenCosigns, seenRequests, acknowledgeRequest, now } = useSession()
  const { openNote } = useNoteUI()

  const openTheNote = () => {
    onClose()
    openNote()
  }
  const gotoRow = (itemId: string) => {
    onClose()
    window.setTimeout(() => {
      const el = document.getElementById(`chart-row-${itemId}`)
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      // a brief ring so the eye lands on the right row (the wrapper is
      // position:relative, so the overlay anchors to it)
      const flash = document.createElement('div')
      flash.className = 'row-land-flash'
      el.appendChild(flash)
      window.setTimeout(() => flash.remove(), 1400)
    }, 60)
  }

  // one row's worth of display, chosen by entry kind. Access rows respect the
  // gate: a *granted* row can name the result (the PA now has access); a *denied*
  // row must not (D8 — the name is itself the disclosure), so it wears the
  // placeholder. Seeing a decision (clicking through) acknowledges it.
  const toRow = (e: InboxEntry): InboxRowData => {
    if ('note' in e) {
      if (e.kind === 'cosign')
        return { key: e.note.id, patient: patient.name, title: 'Visit note', sub: 'Awaiting your co-signature', time: e.note.submittedAt ? clockTime(e.note.submittedAt) : '', dot: 'var(--color-accent)', onClick: openTheNote }
      if (e.kind === 'returned')
        return { key: e.note.id, patient: patient.name, title: 'Visit note', sub: 'Returned — needs revision', time: e.note.returnedAt ? clockTime(e.note.returnedAt) : '', dot: 'var(--color-caution)', onClick: openTheNote }
      return { key: e.note.id, patient: patient.name, title: 'Visit note', sub: `Co-signed by ${e.note.cosignedBy ?? 'Dr. Osei'}`, time: e.note.cosignedAt ? clockTime(e.note.cosignedAt) : '', dot: 'var(--color-positive)', onClick: openTheNote }
    }
    // access entries
    const r = e.req
    const lab = labs.find((l) => l.id === r.itemId)
    if (e.kind === 'access-request') {
      const reason = REASON_CODES.find((c) => c.id === r.reasonCode)?.label ?? r.reasonCode
      return { key: r.id, patient: patient.name, title: lab?.name ?? 'Restricted result', sub: `Access requested · ${reason}`, time: clockTime(r.requestedAt), dot: 'var(--color-accent)', onClick: () => gotoRow(r.itemId) }
    }
    if (e.kind === 'access-granted') {
      return { key: r.id, patient: patient.name, title: lab?.name ?? 'Restricted result', sub: `Access granted · expires in ${fmtCountdown((r.expiresAt ?? 0) - now)}`, time: '', dot: 'var(--color-positive)', onClick: () => { acknowledgeRequest(r.id); gotoRow(r.itemId) } }
    }
    // access-denied — no name (still gated), calm grey, reason if given
    return { key: r.id, patient: patient.name, title: lab?.restricted?.placeholderLabel ?? 'Restricted result', sub: r.decisionNote ? `Declined — “${r.decisionNote}”` : 'Access declined', time: r.decidedAt ? clockTime(r.decidedAt) : '', dot: 'var(--color-ink-faint)', onClick: () => { acknowledgeRequest(r.id); gotoRow(r.itemId) } }
  }

  const entries = inboxEntries(role, notes, requests, seenCosigns, seenRequests, now)
  const groupOf = (e: InboxEntry): string =>
    e.kind === 'cosign'
      ? 'To co-sign'
      : e.kind === 'access-request'
        ? 'Access requests'
        : e.kind === 'returned' || e.kind === 'cosigned'
          ? 'Your notes'
          : 'Your requests'
  const order = ['To co-sign', 'Your notes', 'Access requests', 'Your requests']
  const groups = order
    .map((label) => ({ label, rows: entries.filter((e) => groupOf(e) === label).map(toRow) }))
    .filter((g) => g.rows.length > 0)
  const empty = groups.length === 0

  return (
    <div
      style={{
        position: 'absolute',
        top: 46,
        left: 0,
        width: 328,
        background: '#fff',
        border: '1px solid var(--color-hairline)',
        borderRadius: 'var(--radius)',
        boxShadow: '0 20px 48px -16px rgba(28,25,23,0.32), 0 4px 12px rgba(28,25,23,0.08)',
        padding: 8,
        zIndex: 65,
        transformOrigin: 'top left',
        animation: 'popExpand 240ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      }}
    >
      <div style={{ padding: '6px 10px 8px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)', fontWeight: 600 }}>Inbox</span>
        <span style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>{role === 'physician' ? 'Work queue' : 'Status board'}</span>
      </div>
      {empty ? (
        <div style={{ padding: '20px 16px 24px', textAlign: 'center' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-faint)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block' }}>
            <circle cx="12" cy="12" r="9" />
            <path d="M8.5 12.5l2.5 2.5 4.5-5" />
          </svg>
          <div style={{ fontSize: 13, color: 'var(--color-ink-muted)', marginTop: 8 }}>You're all caught up.</div>
        </div>
      ) : (
        groups.map((g, gi) => (
          <div key={g.label} style={{ marginTop: gi === 0 ? 0 : 6 }}>
            <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-ink-faint)', fontWeight: 600, padding: '6px 10px 4px' }}>{g.label}</div>
            {g.rows.map((r) => (
              <InboxRowButton key={r.key} row={r} />
            ))}
          </div>
        ))
      )}
    </div>
  )
}

/* The Inbox nav affordance — the icon, its badge, and the popover it toggles.
   Click-away and Esc close it; `active` keeps the icon lit while open. */
function InboxNav({ badge }: { badge: number }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <NavIcon label="Inbox" badge={badge} active={open} onClick={() => setOpen((v) => !v)}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="21 12 15.5 12 14 15 10 15 8.5 12 3 12" />
          <path d="M6 5.5 3 12v5.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V12L18 5.5A1.5 1.5 0 0 0 16.6 4.6H7.4A1.5 1.5 0 0 0 6 5.5z" />
        </svg>
      </NavIcon>
      {open && <InboxPopover onClose={() => setOpen(false)} />}
    </div>
  )
}

/* The role switch — the brief's demo toggle. "Who am I", account chrome, kept in
   the portal bar and out of the patient header (which is "who am I looking at").
   Wired to real session state, so flipping it re-renders the chart per role. */
function RoleSwitch() {
  const { role, setRole } = useSession()
  const opts: { id: 'pa' | 'physician'; label: string }[] = [
    { id: 'pa', label: 'PA' },
    { id: 'physician', label: 'Physician' },
  ]
  return (
    <div
      style={{
        display: 'flex',
        gap: 2,
        padding: 3,
        background: 'var(--color-fill)',
        borderRadius: 'var(--radius-pill)',
      }}
    >
      {opts.map((o) => {
        const active = role === o.id
        return (
          <button
            key={o.id}
            onClick={() => setRole(o.id)}
            style={{
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 500,
              padding: '5px 14px',
              borderRadius: 'var(--radius-pill)',
              color: active ? 'var(--color-ink)' : 'var(--color-ink-muted)',
              background: active ? '#fff' : 'transparent',
              boxShadow: active ? '0 1px 2px rgba(28,25,23,0.10)' : 'none',
              transition: 'background 180ms ease, color 180ms ease, box-shadow 180ms ease',
            }}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* The portal top bar — the global wrapper the chart lives inside. Left: the app
   mark plus home / inbox, the way OUT to the practice layer (represented, not
   built). Right: the role switch. Chart-scoped things (patient identity, audit)
   live below, in the chart itself. */
function TopNav() {
  const { role, requests, notes, seenCosigns, seenRequests, now } = useSession()
  // The Inbox is the cross-patient "blocked on you" signal — the note dock only
  // knows this chart, so work on another patient could only surface here.
  // Physician: notes to co-sign + access requests to decide. PA: a returned /
  // co-signed note + the answer to a request they made (a live grant / a
  // decline). Same `inboxEntries` the popover renders, so count and list agree.
  const inboxCount = inboxEntries(role, notes, requests, seenCosigns, seenRequests, now).length
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        height: 56,
        padding: '0 32px',
        background: 'rgba(255,255,255,0.86)',
        backdropFilter: 'saturate(1.4) blur(8px)',
        WebkitBackdropFilter: 'saturate(1.4) blur(8px)',
        borderBottom: '1px solid var(--color-hairline)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {/* The COSIGN wordmark — set in Host Grotesk, the one face, in ink on the
            white bar. */}
        <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: '0.01em', color: 'var(--color-ink)' }}>COSIGN</span>
        <span style={{ width: 1, height: 22, background: 'var(--color-hairline)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <NavIcon label="Home">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5.5 9.2V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.2" />
            </svg>
          </NavIcon>
          <InboxNav badge={inboxCount} />
        </div>
      </div>
      <RoleSwitch />
    </header>
  )
}

/* The patient identity header — chart-level orientation, "who am I looking at".
   Identity leads; all clinical weight lives in the blocks below. Right side
   carries the care team and, for the physician only, the audit affordance
   (chart-scoped, so it lives here and not in the portal top bar). */
function PatientHeader() {
  const meta = [
    `${patient.age}`,
    patient.pronouns,
    patient.mrn,
    `DOB ${medDate(patient.dob)}`,
  ]
  return (
    <header
      style={{
        position: 'sticky',
        top: 56,
        zIndex: 30,
        background: '#fff',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 24,
        padding: '28px 0 24px',
        borderBottom: '1px solid var(--color-hairline)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div
          aria-hidden
          style={{
            width: 52,
            height: 52,
            borderRadius: 'var(--radius-pill)',
            background: 'var(--color-fill)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 17,
            fontWeight: 600,
            color: 'var(--color-ink-soft)',
            flexShrink: 0,
          }}
        >
          {patient.photoInitials}
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.1 }}>
            {patient.name}
          </h1>
          <div className="tnum" style={{ marginTop: 5, fontSize: 13, color: 'var(--color-ink-muted)' }}>
            {meta.map((m, i) => (
              <Fragment key={m}>
                {i > 0 && <span style={{ color: 'var(--color-ink-faint)', margin: '0 7px' }}>·</span>}
                {m}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>
          Care team
        </div>
        <div style={{ marginTop: 6, fontSize: 13, color: 'var(--color-ink-soft)', lineHeight: 1.5 }}>
          <div>{patient.primaryPhysician}</div>
          <div>{patient.primaryPa}</div>
        </div>
      </div>
    </header>
  )
}

/* ── Quiet-tier blocks, adapted from the record ─────────────────────────── */

/* Each roster/log type becomes its own quiet block, drawing from the shared
   QuietRow vocabulary (§09). The type name is the block title, so rows carry no
   type label. Everything here is Jordan's real record. */

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// The one restricted result — HCV antibody, reactive, pending release.
const HCV = labs.find((l) => l.id === 'lab-hcv')!

// last reading of a lab, at its own precision, with units
function labReading(l: LabResult): string {
  const p = l.points[l.points.length - 1]
  const dec = Math.max(0, ...l.points.map((pt) => decimalsOf(pt.value)))
  return `${p.value.toFixed(dec)}${l.unit ? ` ${l.unit}` : ''}`
}

const PROBLEM_ITEMS: QuietItem[] = problems.map((p) => ({
  id: p.id,
  kind: 'Problem',
  title: p.name,
  sub: `Onset ${medDate(p.onsetDate)}`,
  meta: p.icd10,
  detail: p.note,
}))

const MED_TONE: Record<MedFlagSeverity, QuietTone> = { critical: 'danger', warning: 'caution' }
const MED_ITEMS: QuietItem[] = medications.map((m) => {
  const flag = m.flags?.[0]
  return {
    id: m.id,
    kind: 'Medication',
    title: m.name,
    sub: `${m.dose} · ${m.frequency}`,
    tag: flag ? { label: flag.label, tone: MED_TONE[flag.severity] } : undefined,
    detail: flag ? flag.detail : `Treats ${m.treats}.`,
    detailMeta: `${m.prescriber} · started ${medDate(m.startedDate)}`,
  }
})

const ALLERGY_ITEMS: QuietItem[] = allergies.map((a) => ({
  id: a.id,
  kind: 'Allergy',
  title: a.allergen,
  sub: a.reaction,
  tag: { label: cap(a.severity), tone: a.severity === 'severe' ? 'danger' : 'muted' },
  detail: `Cross-reacts with ${a.crossReactsWith.join(', ')}.`,
  detailMeta: `Noted ${medDate(a.notedDate)}`,
}))

const LAB_ITEMS: QuietItem[] = stableLabs().map((l) => ({
  id: l.id,
  kind: 'Lab',
  title: l.name,
  sub: `Ref ${l.referenceRange}`,
  meta: labReading(l),
  detail: l.interpretation,
}))

const vlast = vitals[vitals.length - 1]
const VITAL_ITEMS: QuietItem[] = [
  { id: 'vital-hr', kind: 'Vital', title: 'Heart rate', meta: `${vlast.heartRate} bpm` },
  { id: 'vital-temp', kind: 'Vital', title: 'Temperature', meta: `${vlast.tempF} °F` },
  { id: 'vital-resp', kind: 'Vital', title: 'Respiratory rate', meta: `${vlast.respRate} /min` },
  { id: 'vital-o2', kind: 'Vital', title: 'O₂ saturation', meta: `${vlast.o2sat}%` },
]

const IMAGING_ITEMS: QuietItem[] = imaging.map((s) => ({
  id: s.id,
  kind: 'Imaging',
  title: s.name,
  sub: s.modality,
  meta: medDate(s.date),
  tag: s.significance === 'watch' ? { label: 'Watch', tone: 'caution' } : undefined,
  detail: s.impression,
  detailMeta: `Ordered by ${s.orderedBy}`,
}))

const REFERRAL_TAG: Record<ReferralStatus, { label: string; tone: QuietTone }> = {
  pending: { label: 'Pending', tone: 'caution' },
  'awaiting-scheduling': { label: 'Awaiting scheduling', tone: 'caution' },
  'no-show': { label: 'No-show', tone: 'danger' },
  completed: { label: 'Completed', tone: 'muted' },
}
const REFERRAL_ITEMS: QuietItem[] = referrals.map((r) => ({
  id: r.id,
  kind: 'Referral',
  title: r.specialty,
  sub: `Requested ${medDate(r.requestedDate)}`,
  tag: REFERRAL_TAG[r.status],
  detail: r.note ? `${r.reason}. ${r.note}` : `${r.reason}.`,
}))

const IMMUN_ITEMS: QuietItem[] = immunizations.map((im) => ({
  id: im.id,
  kind: 'Immunization',
  title: im.name,
  sub: 'Up to date',
  meta: medDate(im.date),
}))

const VISIT_ITEMS: QuietItem[] = visits.map((v) => ({
  id: v.id,
  kind: 'Visit',
  title: v.type,
  sub: v.provider,
  meta: medDate(v.date),
  tag: v.isCurrent ? { label: 'Today · draft', tone: 'caution' } : undefined,
  detail: v.summary,
}))

/* A block placed in the masonry: its title/node plus a row count, so columns
   can be balanced by estimated height. */
type MasonryBlock = { key: string; rows: number; node: ReactNode }

/* Greedy masonry: place each block into the currently-shortest of the three
   columns. The three loud blocks come first and land one per empty column, so
   they pin to the top; the quiet blocks then fill the stagger. Height is
   estimated from row count — enough to balance, no measuring needed. */
function distribute(blocks: MasonryBlock[], cols = 3): MasonryBlock[][] {
  const columns: MasonryBlock[][] = Array.from({ length: cols }, () => [])
  const heights = new Array(cols).fill(0)
  const est = (b: MasonryBlock) => 60 + b.rows * 84
  for (const b of blocks) {
    let mi = 0
    for (let i = 1; i < cols; i++) if (heights[i] < heights[mi]) mi = i
    columns[mi].push(b)
    heights[mi] += est(b)
  }
  return columns
}

/* The chart body — every block, laid out as a balanced 3-column masonry. The
   loud tier (Safety / Driving today / Watch list) is listed first, so it pins to
   the top of the three columns; the quiet rosters and logs fill in beneath,
   greedily balanced. Order among the quiet blocks is tallest-first, which packs
   the columns more evenly. */
function ChartBody() {
  const blocks: MasonryBlock[] = [
    // loud tier — one per column, at the top
    { key: 'safety', rows: SAFETY.length, node: <SafetyBlock title="Safety" concerns={SAFETY} /> },
    {
      key: 'driving',
      rows: 4,
      node: (
        <MixedBlock
          title="Driving today"
          items={[
            { kind: 'lab', id: 'lab-a1c', lab: labFromResult(todaysTrends()[0]) },
            { kind: 'bp', id: 'vital-bp' },
            { kind: 'lab', id: 'lab-egfr', lab: labFromResult(todaysTrends()[2]) },
            { kind: 'restricted', id: 'lab-hcv', lab: HCV },
          ]}
        />
      ),
    },
    {
      key: 'watch',
      rows: watchTrends().length,
      node: (
        <MixedBlock
          title="Watch list"
          items={watchTrends().map((l) => ({ kind: 'lab' as const, id: l.id, lab: labFromResult(l) }))}
        />
      ),
    },
    // quiet tier — tallest first for a tighter pack
    { key: 'meds', rows: MED_ITEMS.length, node: <QuietBlock title="Medications" items={MED_ITEMS} /> },
    { key: 'problems', rows: PROBLEM_ITEMS.length, node: <QuietBlock title="Problems" items={PROBLEM_ITEMS} /> },
    { key: 'visits', rows: VISIT_ITEMS.length, node: <QuietBlock title="Visit history" items={VISIT_ITEMS} /> },
    { key: 'immun', rows: IMMUN_ITEMS.length, node: <QuietBlock title="Immunizations" items={IMMUN_ITEMS} /> },
    { key: 'labs', rows: LAB_ITEMS.length, node: <QuietBlock title="Labs" items={LAB_ITEMS} /> },
    { key: 'referrals', rows: REFERRAL_ITEMS.length, node: <QuietBlock title="Referrals" items={REFERRAL_ITEMS} /> },
    { key: 'vitals', rows: VITAL_ITEMS.length, node: <QuietBlock title="Vitals" items={VITAL_ITEMS} /> },
    { key: 'imaging', rows: IMAGING_ITEMS.length, node: <QuietBlock title="Imaging" items={IMAGING_ITEMS} /> },
    { key: 'allergies', rows: ALLERGY_ITEMS.length, node: <QuietBlock title="Allergies" items={ALLERGY_ITEMS} /> },
  ]
  const columns = distribute(blocks, 3)
  return (
    <div style={{ display: 'flex', gap: 20, marginTop: 28, alignItems: 'flex-start' }}>
      {columns.map((col, ci) => (
        <div key={ci} style={{ flex: '1 1 0', minWidth: 320 }}>
          {col.map((b) => (
            <div key={b.key} style={{ marginBottom: 24 }}>
              {b.node}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/* ── Visit note — the co-sign workflow (§12) ─────────────────────────────────
   The note is the reason the PA opened the chart. It lives in a floating dock
   (a rounded button, bottom-right) that expands into a right-hand panel — a
   panel, not a modal, because writing a note is sustained work done while
   glancing at the chart, not a moment to dismiss. Today's note sits at the head;
   the prior notes are a quiet history beneath it. Logic is intact in
   state/session (start/update/submit/cosign/return); this is the surface. */

type NotePhase = 'not-started' | 'draft' | 'returned' | 'submitted' | 'cosigned'

// The lifecycle phase, collapsed from the stored status. No current note at all
// is the real, first-class "not started" state; 'revised' rides as a draft (a
// draft that came back and was reworked).
function notePhase(note?: VisitNote): NotePhase {
  if (!note) return 'not-started'
  if (note.status === 'revised') return 'draft'
  return note.status
}

/* The single derivation of "notes blocked on / news for you" — so the chart's
   dock and the top-nav Inbox can never disagree (cf. the safety count that once
   appeared twice from two derivations and drifted). Returns the actual notes, so
   the badge counts them and the Inbox lists the very same rows. Physician: notes
   awaiting co-signature, a work queue cleared by acting. PA: a returned note
   (revise) plus a freshly co-signed one (news, cleared on view). Chart-scoped for
   the dock; the Inbox reuses it as the cross-patient set, which coincides here
   only because there is one patient. */
function pendingNotes(role: Role, notes: VisitNote[], seenCosigns: string[]): VisitNote[] {
  if (role === 'physician') return notes.filter((n) => n.status === 'submitted')
  return notes.filter(
    (n) =>
      n.status === 'returned' ||
      (n.status === 'cosigned' && n.id === CURRENT_NOTE_ID && !seenCosigns.includes(n.id)),
  )
}
function notesBadgeCount(role: Role, notes: VisitNote[], seenCosigns: string[]): number {
  return pendingNotes(role, notes, seenCosigns).length
}

/* One entry in the Inbox — a note or an access item, tagged by kind. The Inbox
   badge counts these and the popover renders them, so the two derive from one
   list and can't drift. Physician: notes to co-sign + requests to decide (a work
   queue, cleared by acting). PA: a returned note / fresh co-signature + the answer
   to a request they made — a live grant (drops on expiry) or a decline (cleared
   on view). Only the *answer* reaches the PA; a pending request is the physician's
   to hold. */
type InboxEntry =
  | { kind: 'cosign' | 'returned' | 'cosigned'; note: VisitNote }
  | { kind: 'access-request' | 'access-granted' | 'access-denied'; req: AccessRequest }

function inboxEntries(
  role: Role,
  notes: VisitNote[],
  requests: AccessRequest[],
  seenCosigns: string[],
  seenRequests: string[],
  now: number,
): InboxEntry[] {
  const out: InboxEntry[] = []
  if (role === 'physician') {
    for (const n of pendingNotes('physician', notes, seenCosigns)) out.push({ kind: 'cosign', note: n })
    for (const r of requests.filter((r) => r.status === 'pending')) out.push({ kind: 'access-request', req: r })
    return out
  }
  for (const n of pendingNotes('pa', notes, seenCosigns))
    out.push({ kind: n.status === 'returned' ? 'returned' : 'cosigned', note: n })
  for (const r of requests) {
    if (seenRequests.includes(r.id)) continue
    if (r.status === 'granted' && (r.expiresAt ?? 0) > now) out.push({ kind: 'access-granted', req: r })
    else if (r.status === 'denied') out.push({ kind: 'access-denied', req: r })
  }
  return out
}

/* A tiny shared control for the note panel: the dock's FAB and the Inbox both
   open the same slide-over, so its open state lives above them here rather than
   inside either one. Provided by Chart. */
const NoteUIContext = createContext<{ open: boolean; openNote: () => void; closeNote: () => void }>({
  open: false,
  openNote: () => {},
  closeNote: () => {},
})
function useNoteUI() {
  return useContext(NoteUIContext)
}

/* The status track — the state machine made visible. Three forward stations
   only: Draft → Submitted → Co-signed. "Not started" is the whole track shown
   ghosted; "Returned" is NOT a fourth station — it sends the marker back to
   Draft wearing a came-back mark (D14). Position is the signal, the label
   confirms it. Reached stations carry their timestamp, so the track doubles as
   the note's own short audit line. */
const NOTE_STATIONS: { key: 'draft' | 'submitted' | 'cosigned'; label: string }[] = [
  { key: 'draft', label: 'Draft' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'cosigned', label: 'Co-signed' },
]

function NoteStatusTrack({ note }: { note?: VisitNote }) {
  const phase = notePhase(note)
  const returned = phase === 'returned'
  const reachedIndex =
    phase === 'not-started' ? -1 : phase === 'cosigned' ? 2 : phase === 'submitted' ? 1 : 0
  const stampFor = (key: string): string | null => {
    if (!note) return null
    if (key === 'draft')
      return returned && note.returnedAt
        ? `Returned ${clockTime(note.returnedAt)}`
        : note.createdAt
          ? `Started ${clockTime(note.createdAt)}`
          : null
    if (key === 'submitted' && note.submittedAt && !returned) return `Submitted ${clockTime(note.submittedAt)}`
    if (key === 'cosigned' && note.cosignedAt) return clockTime(note.cosignedAt)
    return null
  }
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start' }}>
      {NOTE_STATIONS.map((st, i) => {
        const reached = i <= reachedIndex
        const current = i === reachedIndex
        const isReturnNode = returned && i === 0
        const isDoneTerminal = st.key === 'cosigned' && reached
        const solid = isReturnNode
          ? 'var(--color-caution)'
          : isDoneTerminal
            ? 'var(--color-positive)'
            : 'var(--color-accent)'
        const ring = isReturnNode
          ? 'var(--color-caution-tint)'
          : isDoneTerminal
            ? 'var(--color-positive-tint)'
            : 'var(--color-accent-tint)'
        const stamp = stampFor(st.key)
        return (
          <Fragment key={st.key}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: 88, flexShrink: 0 }}>
              <span style={{ position: 'relative', width: 18, height: 18, display: 'grid', placeItems: 'center' }}>
                <span
                  style={{
                    position: 'absolute',
                    inset: -4,
                    borderRadius: 999,
                    boxShadow: current ? `0 0 0 3px ${ring}` : '0 0 0 0 transparent',
                    transition: 'box-shadow 400ms ease',
                  }}
                />
                <span
                  style={{
                    position: 'relative',
                    width: 15,
                    height: 15,
                    borderRadius: 999,
                    background: reached ? solid : '#fff',
                    border: `1.5px solid ${reached ? solid : 'var(--color-hairline)'}`,
                    display: 'grid',
                    placeItems: 'center',
                    transition: 'background 400ms ease, border-color 400ms ease',
                  }}
                >
                  {isReturnNode ? (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 17l-5-5 5-5" />
                      <path d="M6 12h11" />
                    </svg>
                  ) : isDoneTerminal ? (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </svg>
                  ) : null}
                </span>
              </span>
              <span style={{ fontSize: 12, fontWeight: current ? 600 : 500, color: reached ? 'var(--color-ink)' : 'var(--color-ink-faint)', transition: 'color 400ms ease' }}>
                {isReturnNode ? 'Returned' : st.label}
              </span>
              {stamp && (
                <span className="tnum" style={{ fontSize: 10.5, color: 'var(--color-ink-faint)', textAlign: 'center', lineHeight: 1.3 }}>
                  {stamp}
                </span>
              )}
            </div>
            {i < NOTE_STATIONS.length - 1 && (
              <span
                style={{
                  flex: 1,
                  height: 1.5,
                  marginTop: 8,
                  borderRadius: 2,
                  minWidth: 16,
                  background: i < reachedIndex ? 'var(--color-accent)' : 'var(--color-hairline)',
                  transition: 'background 450ms ease',
                }}
              />
            )}
          </Fragment>
        )
      })}
    </div>
  )
}

/* The four SOAP sections — one shape, in order. */
const SOAP: { key: 'subjective' | 'objective' | 'assessment' | 'plan'; label: string; hint: string }[] = [
  { key: 'subjective', label: 'Subjective', hint: "The patient's report — symptoms, history, what they tell you" },
  { key: 'objective', label: 'Objective', hint: 'Exam findings, vitals, results' },
  { key: 'assessment', label: 'Assessment', hint: 'Your clinical impression' },
  { key: 'plan', label: 'Plan', hint: 'What happens next' },
]

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-ink-muted)', fontWeight: 600, marginBottom: 6 }}>
      {children}
    </div>
  )
}

/* An auto-growing field, flat until focused — the fill ground of the kit, no
   heavy box; the accent border only appears while you're in it. */
function NoteTextArea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [focus, setFocus] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      value={value}
      placeholder={placeholder}
      rows={2}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: '100%',
        boxSizing: 'border-box',
        resize: 'none',
        fontFamily: 'inherit',
        fontSize: 14,
        lineHeight: 1.5,
        color: 'var(--color-ink)',
        background: focus ? '#fff' : 'var(--color-fill)',
        border: `1px solid ${focus ? 'var(--color-accent)' : 'transparent'}`,
        borderRadius: 12,
        padding: '10px 12px',
        outline: 'none',
        overflow: 'hidden',
        transition: 'border-color 140ms ease, background 140ms ease',
      }}
    />
  )
}

/* What the physician sees before a note is submitted (D20) — presence, never
   contents. A *locked* card, not just an update: note-writing for this visit is
   gated to its author. The lock implies a physician can draft in general, but for
   this encounter the note is Sam's; the physician's levers are co-sign and return,
   not co-authoring. */
function GatedNoteCard({ title, body, tone = 'neutral' }: { title: string; body: string; tone?: 'neutral' | 'caution' }) {
  const caution = tone === 'caution'
  return (
    <div style={{ padding: '34px 20px', textAlign: 'center' }}>
      <div
        style={{
          width: 46,
          height: 46,
          margin: '0 auto 14px',
          borderRadius: 999,
          background: caution ? 'var(--color-caution-tint)' : 'var(--color-fill)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <LockGlyph size={20} color={caution ? 'var(--color-caution)' : 'var(--color-ink-muted)'} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>{title}</div>
      <p style={{ margin: '8px auto 0', maxWidth: '34ch', fontSize: 13, color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>{body}</p>
    </div>
  )
}

/* The physician's return comment, rendered ABOVE the fields it sent back (D16). */
function ReturnBanner({ comment, at }: { comment: string; at?: string }) {
  return (
    <div style={{ background: 'var(--color-caution-tint)', borderRadius: 12, padding: '12px 14px', marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-caution)" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 17l-5-5 5-5" />
          <path d="M6 12h11" />
        </svg>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-ink-soft)' }}>
          Returned for revision · Dr. Osei
        </span>
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-soft)' }}>{comment}</p>
      {at && <div className="tnum" style={{ marginTop: 6, fontSize: 11, color: 'var(--color-ink-faint)' }}>{clockTime(at)}</div>}
    </div>
  )
}

/* A resting status line — a dot and a sentence, for the frozen/settled states
   (submitted, co-signed) where there's nothing to do but read where it stands. */
function StatusLine({ dot, text }: { dot: string; text: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: dot, marginTop: 5, flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: 'var(--color-ink-soft)', lineHeight: 1.5 }}>{text}</span>
    </div>
  )
}

/* Today's note — the head of the panel. Its whole face is a function of role and
   phase: the PA writes and submits (frozen once submitted, D15); the physician
   can't read it until it's submitted (D20), then co-signs or returns it with a
   required comment. */
function CurrentNote({ note }: { note?: VisitNote }) {
  const { role, startNote, updateNote, submitNote, cosignNote, returnNote } = useSession()
  const [returning, setReturning] = useState(false)
  const [comment, setComment] = useState('')
  const phase = notePhase(note)
  const isPa = role === 'pa'

  // ── not started — a real state ─────────────────────────────────────────────
  if (phase === 'not-started' || !note) {
    if (isPa) {
      return (
        <div key="na-start" style={{ animation: 'faceIn 300ms ease', textAlign: 'center', padding: '32px 16px' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>No note for today's visit yet</div>
          <p style={{ margin: '8px auto 20px', maxWidth: '34ch', fontSize: 13, color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
            Starting pulls the encounter's vitals and problem list forward into a draft you can edit.
          </p>
          <SwellButton tone="accent" onClick={() => startNote()}>Start note</SwellButton>
        </div>
      )
    }
    return (
      <div key="na-gated" style={{ animation: 'faceIn 300ms ease' }}>
        <GatedNoteCard
          title="Sam Whitfield hasn't started this visit's note"
          body="A visit note has one author — for this encounter that's Sam. You'll review and co-sign it once it's submitted."
        />
      </div>
    )
  }

  const canRead = isPa || phase === 'submitted' || phase === 'cosigned'
  const canEdit = isPa && (phase === 'draft' || phase === 'returned')
  const hasContent = !!(note.subjective || note.objective || note.assessment || note.plan).trim()

  // ── physician, before submission: presence only (D20) ──────────────────────
  if (!canRead) {
    if (phase === 'returned') {
      return (
        <div key="gate-returned" style={{ animation: 'faceIn 300ms ease' }}>
          <GatedNoteCard
            tone="caution"
            title="Returned to Sam Whitfield for revision"
            body="Awaiting resubmission before you can co-sign it."
          />
        </div>
      )
    }
    return (
      <div key="gate-draft" style={{ animation: 'faceIn 300ms ease' }}>
        <GatedNoteCard
          title="Sam Whitfield is drafting the note for this visit"
          body="A visit note has one author, and this one is Sam's. You'll be able to review and co-sign it once it's submitted."
        />
      </div>
    )
  }

  return (
    <div key={`read-${phase}`} style={{ animation: 'faceIn 300ms ease' }}>
      {phase === 'returned' && isPa && note.returnComment && (
        <ReturnBanner comment={note.returnComment} at={note.returnedAt} />
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {SOAP.map((f) => (
          <div key={f.key}>
            <FieldLabel>{f.label}</FieldLabel>
            {canEdit ? (
              <NoteTextArea value={note[f.key]} placeholder={f.hint} onChange={(v) => updateNote(note.id, { [f.key]: v } as Partial<VisitNote>)} />
            ) : (
              <div style={{ fontSize: 14, lineHeight: 1.55, color: note[f.key] ? 'var(--color-ink)' : 'var(--color-ink-faint)', whiteSpace: 'pre-wrap' }}>
                {note[f.key] || 'Not documented'}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--color-hairline)' }}>
        {isPa ? (
          phase === 'submitted' ? (
            <StatusLine dot="var(--color-accent)" text="Submitted — awaiting Dr. Osei's co-signature. A submitted note is locked, even for you." />
          ) : phase === 'cosigned' ? (
            <StatusLine dot="var(--color-positive)" text={`Co-signed by ${note.cosignedBy ?? 'Dr. Osei'}${note.cosignedAt ? ` · ${clockTime(note.cosignedAt)}` : ''}. In the permanent record.`} />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 12, color: 'var(--color-ink-faint)', lineHeight: 1.4 }}>You won't be able to edit after submitting.</span>
              <SwellButton tone="accent" disabled={!hasContent} onClick={() => submitNote(note.id)}>
                {phase === 'returned' ? 'Resubmit' : 'Submit for co-signature'}
              </SwellButton>
            </div>
          )
        ) : phase === 'cosigned' ? (
          <StatusLine dot="var(--color-positive)" text={`Co-signed by you${note.cosignedAt ? ` · ${clockTime(note.cosignedAt)}` : ''}. In the permanent record.`} />
        ) : returning ? (
          <div key="returning" style={{ animation: 'faceIn 200ms ease' }}>
            <FieldLabel>Reason for return (required)</FieldLabel>
            <NoteTextArea value={comment} placeholder="What does Sam need to change before you can co-sign?" onChange={setComment} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <TextButton tone="muted" onClick={() => { setReturning(false); setComment('') }}>Cancel</TextButton>
              <SwellButton tone="ink" disabled={!comment.trim()} onClick={() => returnNote(note.id, comment.trim())}>Return note</SwellButton>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
            <TextButton tone="muted" onClick={() => setReturning(true)}>Return with comment</TextButton>
            <SwellButton tone="accent" onClick={() => cosignNote(note.id)}>Co-sign</SwellButton>
          </div>
        )}
      </div>
    </div>
  )
}

/* A prior, co-signed note — read-only, collapsed to a dated row that expands to
   the full SOAP in place. Both roles can read it; it's part of the record. */
function HistoryRow({ note }: { note: VisitNote }) {
  const [open, setOpen] = useState(false)
  const visit = visits.find((v) => v.id === note.visitId)
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          textAlign: 'left',
          border: 'none',
          background: open ? 'var(--color-fill)' : 'transparent',
          cursor: 'pointer',
          fontFamily: 'inherit',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          transition: 'background 140ms ease',
        }}
      >
        <span>
          <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
            {medDate(note.createdAt.slice(0, 10))}
          </span>
          {visit && <span style={{ fontSize: 13, color: 'var(--color-ink-muted)' }}> · {visit.type}</span>}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--color-positive)' }} />
            <span style={{ fontSize: 12, color: 'var(--color-ink-muted)' }}>Co-signed</span>
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--color-ink-faint)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 200ms ease' }}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ padding: '2px 16px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {SOAP.map((f) => (
              <div key={f.key}>
                <FieldLabel>{f.label}</FieldLabel>
                <div style={{ fontSize: 13.5, lineHeight: 1.5, color: note[f.key] ? 'var(--color-ink-soft)' : 'var(--color-ink-faint)', whiteSpace: 'pre-wrap' }}>
                  {note[f.key] || 'Not documented'}
                </div>
              </div>
            ))}
            <div className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>
              {note.author}
              {note.cosignedBy ? ` · Co-signed by ${note.cosignedBy}` : ''}
              {note.cosignedAt ? ` · ${medDate(note.cosignedAt.slice(0, 10))}` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function NoteHistory({ notes }: { notes: VisitNote[] }) {
  return (
    <div>
      <FieldLabel>History</FieldLabel>
      <div style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        {notes.map((n, i) => (
          <div key={n.id} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            <HistoryRow note={n} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* A confidential clinical note — physician-only, and unlike the pending-release
   result it is a *permanent* gate: no request path exists (D5), because the note
   is restricted at the patient's request and a "request access" button would
   invite pressure the patient never consented to. The PA never sees it at all —
   for a note restricted this way, even revealing that it exists is a disclosure,
   so it is absent from their panel entirely, not shown as a locked placeholder. */
function ConfidentialRow({ note }: { note: ConfidentialNote }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          textAlign: 'left',
          border: 'none',
          background: open ? 'var(--color-fill)' : 'transparent',
          cursor: 'pointer',
          fontFamily: 'inherit',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          transition: 'background 140ms ease',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <LockGlyph size={15} color="var(--color-ink-muted)" />
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{note.title}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span className="tnum" style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>{medDate(note.createdAt.slice(0, 10))}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--color-ink-faint)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 200ms ease' }}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ padding: '2px 16px 16px' }}>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--color-ink-soft)', whiteSpace: 'pre-wrap' }}>{note.body}</p>
            <div className="tnum" style={{ marginTop: 12, fontSize: 11, color: 'var(--color-ink-faint)' }}>
              {note.author} · {medDate(note.createdAt.slice(0, 10))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* The confidential section — rendered only for the physician, and only when there
   is something to show. Its own heading marks it as a different kind of thing from
   the co-sign lifecycle above it. */
function ConfidentialNotes() {
  const { role } = useSession()
  if (role !== 'physician' || confidentialNotes.length === 0) return null
  return (
    <div style={{ marginTop: 32 }}>
      <FieldLabel>Confidential · physician only</FieldLabel>
      <div style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        {confidentialNotes.map((n, i) => (
          <div key={n.id} style={{ position: 'relative' }}>
            {i > 0 && <RowSeam />}
            <ConfidentialRow note={n} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* The panel itself — a full-height rounded card inset from the right edge, so
   its rounding reads and the chart stays visible behind it. It expands from the
   dock's corner (transform-origin bottom-right) and eases back the same way.
   Esc and a faint click-away scrim close it; the chart is never fully covered. */
function NotePanel({ onClose }: { onClose: () => void }) {
  const { notes, acknowledgeCosign } = useSession()
  const current = notes.find((n) => n.id === CURRENT_NOTE_ID)
  const prior = notes.filter((n) => n.id !== CURRENT_NOTE_ID)
  const currentVisit = visits.find((v) => v.isCurrent)
  const [shown, setShown] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [closeHover, setCloseHover] = useState(false)
  const timer = useRef(0)
  const close = () => {
    if (timer.current) return
    setShown(false)
    setLeaving(true)
    timer.current = window.setTimeout(onClose, 260)
  }
  useEffect(() => {
    // opening the panel on a co-signed note is the PA "seeing" it — clears the
    // dock and Inbox badges at once (idempotent in session)
    if (current?.status === 'cosigned') acknowledgeCosign(current.id)
    setShown(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 55, pointerEvents: 'none' }}>
      <aside
        role="dialog"
        aria-label="Visit note"
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          bottom: 12,
          pointerEvents: 'auto',
          width: 'min(452px, calc(100vw - 24px))',
          background: '#fff',
          borderRadius: 'var(--radius)',
          boxShadow: '0 24px 64px -16px rgba(28,25,23,0.35), 0 4px 12px rgba(28,25,23,0.10)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transformOrigin: 'bottom right',
          opacity: shown ? 1 : 0,
          transform: shown ? 'translateX(0) scale(1)' : 'translateX(12px) scale(0.96)',
          transition: leaving
            ? 'opacity 200ms ease, transform 220ms cubic-bezier(0.4, 0, 1, 1)'
            : 'opacity 220ms ease, transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        <div style={{ position: 'relative', padding: '20px 22px 18px', flexShrink: 0 }}>
          <button
            onClick={close}
            onMouseEnter={() => setCloseHover(true)}
            onMouseLeave={() => setCloseHover(false)}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 20,
              lineHeight: 1,
              padding: 2,
              display: 'inline-flex',
              color: closeHover ? 'var(--color-ink)' : 'var(--color-ink-muted)',
              transform: closeHover ? 'scale(1.2)' : 'scale(1)',
              transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), color 200ms ease',
            }}
          >
            ×
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>Visit note</div>
            <div style={{ marginTop: 4, fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>{patient.name}</div>
            <div className="tnum" style={{ marginTop: 2, fontSize: 12, color: 'var(--color-ink-faint)' }}>
              Today{currentVisit ? ` · ${medDate(currentVisit.date)}` : ''}
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <NoteStatusTrack note={current} />
          </div>
          {/* inset divider — breaks at both ends, like the row seams */}
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 0, height: 1, background: 'var(--color-hairline)' }} />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px 28px' }}>
          <CurrentNote note={current} />
          {prior.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <NoteHistory notes={prior} />
            </div>
          )}
          <ConfidentialNotes />
        </div>
      </aside>
    </div>,
    document.body,
  )
}

/* A ruled note. The page outline is static; the three ruled lines carry the
   `note-line` classes so the dock can animate them writing in on hover. */
function NoteGlyph({ size = 24, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-3.5-3.5z" />
      <line className="note-line" x1="8.5" y1="9.5" x2="15.5" y2="9.5" strokeDasharray={8} />
      <line className="note-line note-line-2" x1="8.5" y1="13" x2="15.5" y2="13" strokeDasharray={8} />
      <line className="note-line note-line-3" x1="8.5" y1="16.5" x2="12.5" y2="16.5" strokeDasharray={8} />
    </svg>
  )
}

/* The dock — a rounded ink button floating bottom-right, the note always one
   reach away. The badge counts what's blocked on you: submitted notes awaiting
   the physician's co-signature; a returned note back on the PA's desk. It shrinks
   away as the panel expands, so the button reads as becoming the panel. */
function FloatingNoteButton({ badge, hidden, onClick }: { badge: number; hidden: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return createPortal(
    <button
      className="note-fab"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label={badge ? `Visit note — ${badge} awaiting you` : 'Visit note'}
      title="Visit note"
      style={{
        position: 'fixed',
        right: 24,
        bottom: 24,
        zIndex: 50,
        width: 72,
        height: 72,
        borderRadius: 'var(--radius)',
        background: 'var(--color-ink)',
        color: '#fff',
        border: 'none',
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        boxShadow: hover ? '0 14px 30px -8px rgba(28,25,23,0.34)' : '0 8px 22px -6px rgba(28,25,23,0.26)',
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
        transform: hidden ? 'scale(0.6)' : hover ? 'translateY(-2px) scale(1.04)' : 'scale(1)',
        transition: 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 240ms ease, opacity 200ms ease',
      }}
    >
      <NoteGlyph size={31} />
      {badge > 0 && (
        <span
          className="tnum"
          style={{
            position: 'absolute',
            top: -5,
            right: -5,
            minWidth: 20,
            height: 20,
            padding: '0 5px',
            borderRadius: 999,
            background: 'var(--color-accent)',
            color: '#fff',
            fontSize: 11,
            fontWeight: 700,
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 0 0 2px #fff',
          }}
        >
          {badge}
        </span>
      )}
    </button>,
    document.body,
  )
}

function NoteDock() {
  const { role, notes, seenCosigns } = useSession()
  const { open, openNote } = useNoteUI()
  const badge = notesBadgeCount(role, notes, seenCosigns)
  return <FloatingNoteButton badge={badge} hidden={open} onClick={openNote} />
}

/* ── Audit trail — the receipt (§13) ─────────────────────────────────────────
   The countdown is the promise; the log is the receipt. Every view, edit,
   request, grant, deny, expiry and release is recorded; this surface reads it
   back, physician-only (D13 — the log is the one place a restricted item's
   real name appears outside a granted view). Same dock/panel format as the note,
   mirrored to the bottom-left so the two never collide. */

/* A bulleted log. */
function AuditGlyph({ size = 24, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5.5" cy="6.5" r="1.4" fill={color} stroke="none" />
      <line className="audit-line" x1="9.5" y1="6.5" x2="19" y2="6.5" strokeDasharray={12} />
      <circle cx="5.5" cy="12" r="1.4" fill={color} stroke="none" />
      <line className="audit-line audit-line-2" x1="9.5" y1="12" x2="19" y2="12" strokeDasharray={12} />
      <circle cx="5.5" cy="17.5" r="1.4" fill={color} stroke="none" />
      <line className="audit-line audit-line-3" x1="9.5" y1="17.5" x2="15" y2="17.5" strokeDasharray={12} />
    </svg>
  )
}

const AUDIT_LABEL: Record<AuditAction, string> = {
  'viewed-chart': 'Opened the chart',
  'viewed-item': 'Viewed',
  'edited-note': 'Edited the note',
  'submitted-note': 'Submitted the note',
  'cosigned-note': 'Co-signed the note',
  'returned-note': 'Returned the note',
  'requested-access': 'Requested access',
  'granted-access': 'Granted access',
  'denied-access': 'Denied access',
  'access-expired': 'Access ended',
  'released-result': 'Released to the chart',
  'switched-role': 'Switched role',
  'pinned-item': 'Pinned',
  'unpinned-item': 'Unpinned',
}
const AUDIT_ROLE_TAG: Record<Role, string> = { physician: 'Physician', pa: 'PA' }
// the access-control events a compliance reader actually wants to isolate
const ACCESS_ACTIONS = new Set<AuditAction>([
  'requested-access',
  'granted-access',
  'denied-access',
  'access-expired',
  'released-result',
])
const isAccessEvent = (e: AuditEvent) => e.sensitive === true || ACCESS_ACTIONS.has(e.action)

// group most-recent-first, split into day buckets with a readable header
function auditByDay(events: AuditEvent[]): { key: string; label: string; rows: AuditEvent[] }[] {
  const sorted = [...events].sort((a, b) => b.timestamp - a.timestamp)
  const out: { key: string; label: string; rows: AuditEvent[] }[] = []
  for (const e of sorted) {
    const d = new Date(e.timestamp)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const last = out[out.length - 1]
    if (last && last.key === iso) last.rows.push(e)
    else out.push({ key: iso, label: medDate(iso), rows: [e] })
  }
  return out
}

function AuditRow({ e }: { e: AuditEvent }) {
  const access = isAccessEvent(e)
  return (
    <div style={{ display: 'flex', gap: 10, padding: '12px 18px', alignItems: 'flex-start' }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: access ? 'var(--color-accent)' : 'var(--color-ink-faint)', marginTop: 5, flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>{AUDIT_LABEL[e.action]}</span>
          <span className="tnum" style={{ fontSize: 11, color: 'var(--color-ink-faint)', flexShrink: 0 }}>{clockTime(new Date(e.timestamp).toISOString())}</span>
        </div>
        <div style={{ fontSize: 13, color: 'var(--color-ink-soft)', marginTop: 1 }}>{e.target}</div>
        <div style={{ fontSize: 12, color: 'var(--color-ink-muted)', marginTop: 2 }}>
          {e.actor} · {AUDIT_ROLE_TAG[e.actorRole]}
          {e.detail ? <span style={{ color: 'var(--color-ink-faint)' }}> · {e.detail}</span> : null}
        </div>
      </span>
    </div>
  )
}

/* A filter toggle — lit (accent) when on. */
function AuditToggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        border: `1px solid ${active ? 'var(--color-accent)' : 'var(--color-hairline)'}`,
        background: active ? 'var(--color-accent-tint)' : hover ? 'var(--color-fill)' : '#fff',
        color: active ? 'var(--color-accent)' : 'var(--color-ink-muted)',
        fontFamily: 'inherit',
        fontSize: 12,
        fontWeight: 600,
        padding: '7px 12px',
        borderRadius: 12,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        transition: 'background 140ms ease, border-color 140ms ease, color 140ms ease',
      }}
    >
      {children}
    </button>
  )
}

/* The audit panel — same slide-over shell as the note, mirrored to the left
   (expands from the bottom-left dock). Filters ride under the header; the log
   scrolls below, grouped by day, most recent first. */
function AuditPanel({ onClose, badgeOn, onToggleBadge }: { onClose: () => void; badgeOn: boolean; onToggleBadge: () => void }) {
  const { audit } = useSession()
  const [accessOnly, setAccessOnly] = useState(false)
  const [shown, setShown] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [closeHover, setCloseHover] = useState(false)
  const timer = useRef(0)
  const close = () => {
    if (timer.current) return
    setShown(false)
    setLeaving(true)
    timer.current = window.setTimeout(onClose, 260)
  }
  useEffect(() => {
    setShown(true)
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const events = audit.filter((e) => !accessOnly || isAccessEvent(e))
  const groups = auditByDay(events)

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 55, pointerEvents: 'none' }}>
      <aside
        role="dialog"
        aria-label="Audit trail"
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          bottom: 12,
          pointerEvents: 'auto',
          width: 'min(452px, calc(100vw - 24px))',
          background: '#fff',
          borderRadius: 'var(--radius)',
          boxShadow: '0 24px 64px -16px rgba(28,25,23,0.35), 0 4px 12px rgba(28,25,23,0.10)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transformOrigin: 'bottom left',
          opacity: shown ? 1 : 0,
          transform: shown ? 'translateX(0) scale(1)' : 'translateX(-12px) scale(0.96)',
          transition: leaving
            ? 'opacity 200ms ease, transform 220ms cubic-bezier(0.4, 0, 1, 1)'
            : 'opacity 220ms ease, transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        <div style={{ position: 'relative', padding: '20px 22px 16px', flexShrink: 0, textAlign: 'center' }}>
          <button
            onClick={close}
            onMouseEnter={() => setCloseHover(true)}
            onMouseLeave={() => setCloseHover(false)}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 20,
              lineHeight: 1,
              padding: 2,
              display: 'inline-flex',
              color: closeHover ? 'var(--color-ink)' : 'var(--color-ink-muted)',
              transform: closeHover ? 'scale(1.2)' : 'scale(1)',
              transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), color 200ms ease',
            }}
          >
            ×
          </button>
          <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>
            Audit trail · physician only
          </div>
          <div style={{ marginTop: 4, fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>{patient.name}</div>
          <div style={{ marginTop: 2, fontSize: 12, color: 'var(--color-ink-faint)' }}>Every view, change and access event on this chart</div>
          <div style={{ marginTop: 16, display: 'flex', gap: 8, justifyContent: 'center' }}>
            <AuditToggle active={accessOnly} onClick={() => setAccessOnly((v) => !v)}>Access events only</AuditToggle>
            <AuditToggle active={badgeOn} onClick={onToggleBadge}>Badge icons: {badgeOn ? 'On' : 'Off'}</AuditToggle>
          </div>
          {/* inset divider — breaks at both ends, like the row seams */}
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 0, height: 1, background: 'var(--color-hairline)' }} />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0 24px' }}>
          {groups.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', fontSize: 13, color: 'var(--color-ink-muted)' }}>No events to show.</div>
          ) : (
            groups.map((g, gi) => (
              <Fragment key={g.key}>
                {gi > 0 && <div style={{ height: 1, background: 'var(--color-hairline)', margin: '10px 16px' }} />}
                <div>
                  <div style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2, padding: '12px 22px 6px', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-ink-faint)', fontWeight: 600 }}>
                    {g.label}
                  </div>
                  <div>
                    {g.rows.map((e, i) => (
                      <div key={e.id} style={{ position: 'relative' }}>
                        {i > 0 && <RowSeam />}
                        <AuditRow e={e} />
                      </div>
                    ))}
                  </div>
                </div>
              </Fragment>
            ))
          )}
        </div>
      </aside>
    </div>,
    document.body,
  )
}

/* The audit dock — a rounded ink button bottom-left, mirror of the note dock,
   physician-only (D13; the log names restricted items). */
function AuditFab({ badge, hidden, onClick }: { badge: number; hidden: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return createPortal(
    <button
      className="audit-fab"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label="Audit trail"
      title="Audit trail"
      style={{
        position: 'fixed',
        left: 24,
        bottom: 24,
        zIndex: 50,
        width: 72,
        height: 72,
        borderRadius: 'var(--radius)',
        background: 'var(--color-ink)',
        color: '#fff',
        border: 'none',
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        boxShadow: hover ? '0 14px 30px -8px rgba(28,25,23,0.34)' : '0 8px 22px -6px rgba(28,25,23,0.26)',
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
        transform: hidden ? 'scale(0.6)' : hover ? 'translateY(-2px) scale(1.04)' : 'scale(1)',
        transition: 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 240ms ease, opacity 200ms ease',
      }}
    >
      <AuditGlyph size={30} />
      {badge > 0 && (
        <span
          className="tnum"
          style={{
            position: 'absolute',
            top: -5,
            right: -5,
            minWidth: 20,
            height: 20,
            padding: '0 5px',
            borderRadius: 999,
            background: 'var(--color-accent)',
            color: '#fff',
            fontSize: 11,
            fontWeight: 700,
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 0 0 2px #fff',
          }}
        >
          {badge}
        </span>
      )}
    </button>,
    document.body,
  )
}

/* A static stand-in for the audit panel body, for the design reference — the
   seeded log, the day grouping, the access filter and the marked access rows,
   rendered inline instead of in the slide-over. */
function AuditReferenceCard() {
  const [accessOnly, setAccessOnly] = useState(false)
  const events = seedAuditEvents.filter((e) => !accessOnly || isAccessEvent(e))
  const groups = auditByDay(events)
  return (
    <div style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius)', overflow: 'hidden', background: '#fff' }}>
      <div style={{ position: 'relative', padding: '16px 18px 14px', textAlign: 'center' }}>
        <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>Audit trail · physician only</div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
          <AuditToggle active={accessOnly} onClick={() => setAccessOnly((v) => !v)}>Access events only</AuditToggle>
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 0, height: 1, background: 'var(--color-hairline)' }} />
      </div>
      <div style={{ padding: '4px 0 10px' }}>
        {groups.map((g, gi) => (
          <Fragment key={g.key}>
            {gi > 0 && <div style={{ height: 1, background: 'var(--color-hairline)', margin: '10px 16px' }} />}
            <div>
              <div style={{ padding: '10px 18px 4px', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-ink-faint)', fontWeight: 600 }}>{g.label}</div>
              {g.rows.map((e, i) => (
                <div key={e.id} style={{ position: 'relative' }}>
                  {i > 0 && <RowSeam />}
                  <AuditRow e={e} />
                </div>
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

function AuditDock() {
  const { role, audit } = useSession()
  const [open, setOpen] = useState(false)
  // the badge counts audit events logged since the physician last opened the
  // trail; a toggle in the panel turns it on/off. The seed length is the baseline
  // so the events already on the chart don't badge — only fresh activity does.
  const [badgeOn, setBadgeOn] = useState(true)
  const [seenCount, setSeenCount] = useState(() => audit.length)
  useEffect(() => {
    if (open) setSeenCount(audit.length)
  }, [open, audit.length])
  if (role !== 'physician') return null
  const badge = badgeOn ? Math.max(0, audit.length - seenCount) : 0
  return (
    <>
      <AuditFab badge={badge} hidden={open} onClick={() => setOpen(true)} />
      {open && (
        <AuditPanel onClose={() => setOpen(false)} badgeOn={badgeOn} onToggleBadge={() => setBadgeOn((v) => !v)} />
      )}
    </>
  )
}

/* The working product — the actual chart portal, built bit by bit. The top bar
   frames it; below, a centered content column holds the chart, filled in piece
   by piece. The note rides above it all in a floating dock. */
function Chart() {
  const [noteOpen, setNoteOpen] = useState(false)
  return (
    <NoteUIContext.Provider
      value={{ open: noteOpen, openNote: () => setNoteOpen(true), closeNote: () => setNoteOpen(false) }}
    >
      <div style={{ minHeight: '100vh' }}>
        <TopNav />
        <div style={{ padding: '0 32px 96px' }}>
          <PatientHeader />
          <ChartBody />
        </div>
        <NoteDock />
        <AuditDock />
        {noteOpen && <NotePanel onClose={() => setNoteOpen(false)} />}
      </div>
    </NoteUIContext.Provider>
  )
}

/* The toast body on its own — a self-contained card so the live notification
   and the design-reference tile render the exact same thing. Amber clock (time
   running out, not an error), the copy naming the side that's losing time, and a
   dismiss ×. Positioning, portalling and animation belong to its callers. */
function ExpiryToastCard({
  name,
  variant,
  onDismiss,
}: {
  name: string
  variant: 'pa' | 'physician'
  onDismiss?: () => void
}) {
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        maxWidth: 460,
        background: '#fff',
        border: '1px solid var(--color-hairline)',
        borderRadius: 'var(--radius)',
        boxShadow: '0 12px 32px -8px rgba(28,25,23,0.28), 0 2px 8px rgba(28,25,23,0.08)',
        padding: '12px 12px 12px 16px',
      }}
    >
      <span style={{ display: 'inline-flex', flexShrink: 0 }}>
        <ClockGlyph size={18} color="var(--color-caution)" />
      </span>
      <span style={{ fontSize: 14, color: 'var(--color-ink)', lineHeight: 1.45 }}>
        <strong style={{ fontWeight: 600 }}>1 minute left</strong>
        {variant === 'physician' ? <> of Sam Whitfield's access to {name}.</> : <> of your access to {name}.</>}
      </span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: '2px 4px', color: 'var(--color-ink-muted)', flexShrink: 0 }}
      >
        ×
      </button>
    </div>
  )
}

/* A final-minute heads-up on a live grant, shown to whichever role is watching.
   A toast, not a modal — the grant is still running, so this is a nudge to wrap
   up, not a decision to make. Portaled to <body>, slides in from the top,
   auto-dismisses, and can be closed. */
function AccessToast() {
  const { expiryWarning, acknowledgeExpiryWarning, role } = useSession()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!expiryWarning) return
    setShown(true)
    const hide = window.setTimeout(() => setShown(false), 7000)
    const clear = window.setTimeout(() => acknowledgeExpiryWarning(), 7320)
    return () => {
      window.clearTimeout(hide)
      window.clearTimeout(clear)
    }
  }, [expiryWarning, acknowledgeExpiryWarning])

  if (!expiryWarning) return null
  const name = labs.find((l) => l.id === expiryWarning.itemId)?.name ?? 'this result'
  const dismiss = () => {
    setShown(false)
    window.setTimeout(acknowledgeExpiryWarning, 300)
  }

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: 24,
        left: '50%',
        zIndex: 70,
        transform: `translateX(-50%) translateY(${shown ? 0 : -14}px)`,
        opacity: shown ? 1 : 0,
        transition: 'opacity 240ms ease, transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      <ExpiryToastCard name={name} variant={role === 'physician' ? 'physician' : 'pa'} onDismiss={dismiss} />
    </div>,
    document.body,
  )
}

/* ── Decision log (#/decisions) ──────────────────────────────────────────────
   DECISIONS.md, rendered in the design system. The .md file is the single source
   of truth (imported raw); this is a small renderer for the subset of Markdown
   the log uses — headings, bold, inline code, blockquotes, rules, lists. */

// inline: **bold** and `code`
function mdInline(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let key = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith('**')) {
      parts.push(
        <strong key={key++} style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
          {tok.slice(2, -2)}
        </strong>,
      )
    } else {
      parts.push(
        <code
          key={key++}
          style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '0.86em',
            background: 'var(--color-fill)',
            padding: '1px 5px',
            borderRadius: 6,
            color: 'var(--color-ink)',
          }}
        >
          {tok.slice(1, -1)}
        </code>,
      )
    }
    last = m.index + tok.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

// a decision heading, "D5 — Two restricted items…", with the id in accent
function mdHeading(text: string, level: 2 | 3): ReactNode {
  const m = text.match(/^(D\d+\w*)\s+—\s+(.+)$/)
  const style: CSSProperties = {
    margin: level === 2 ? '52px 0 14px' : '32px 0 12px',
    fontSize: level === 2 ? 20 : 16,
    fontWeight: 600,
    lineHeight: 1.3,
    color: 'var(--color-ink)',
  }
  const inner = m ? (
    <>
      <span style={{ color: 'var(--color-accent)' }}>{m[1]}</span>
      <span style={{ color: 'var(--color-ink-faint)', margin: '0 6px' }}>—</span>
      {m[2]}
    </>
  ) : (
    text
  )
  return level === 2 ? <h2 style={style}>{inner}</h2> : <h3 style={style}>{inner}</h3>
}

function renderDecisions(md: string): ReactNode[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out: ReactNode[] = []
  let key = 0
  const para: string[] = []
  const push = (el: ReactNode) => out.push(<Fragment key={key++}>{el}</Fragment>)
  const flush = () => {
    if (para.length) {
      push(<p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.65, color: 'var(--color-ink-soft)' }}>{mdInline(para.join(' '))}</p>)
      para.length = 0
    }
  }
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^\s*$/.test(line)) { flush(); i++; continue }
    if (/^---\s*$/.test(line)) { flush(); push(<div style={{ height: 1, background: 'var(--color-hairline)', margin: '36px 0' }} />); i++; continue }
    if (/^# /.test(line)) { flush(); push(<h1 style={{ margin: '0 0 6px', fontSize: 32, fontWeight: 600, color: 'var(--color-ink)', letterSpacing: '-0.01em' }}>{line.slice(2)}</h1>); i++; continue }
    if (/^### /.test(line)) { flush(); push(mdHeading(line.slice(4), 3)); i++; continue }
    if (/^## /.test(line)) { flush(); push(mdHeading(line.slice(3), 2)); i++; continue }
    if (/^> /.test(line)) {
      flush()
      const q: string[] = []
      while (i < lines.length && /^>/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++ }
      push(
        <blockquote style={{ margin: '0 0 16px', padding: '12px 16px', background: 'var(--color-fill)', borderRadius: 12, borderLeft: '3px solid var(--color-accent)', fontSize: 14, lineHeight: 1.6, color: 'var(--color-ink-soft)' }}>
          {mdInline(q.join(' '))}
        </blockquote>,
      )
      continue
    }
    if (/^[-*] /.test(line)) {
      flush()
      const items: string[] = []
      while (i < lines.length && /^[-*] /.test(lines[i])) { items.push(lines[i].replace(/^[-*] /, '')); i++ }
      push(
        <ul style={{ margin: '0 0 14px', paddingLeft: 22 }}>
          {items.map((it, ix) => (
            <li key={ix} style={{ margin: '0 0 6px', fontSize: 15, lineHeight: 1.6, color: 'var(--color-ink-soft)' }}>{mdInline(it)}</li>
          ))}
        </ul>,
      )
      continue
    }
    if (/^\d+\.\s/.test(line)) {
      flush()
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s/, '')); i++ }
      push(
        <ol style={{ margin: '0 0 14px', paddingLeft: 22 }}>
          {items.map((it, ix) => (
            <li key={ix} style={{ margin: '0 0 6px', fontSize: 15, lineHeight: 1.6, color: 'var(--color-ink-soft)' }}>{mdInline(it)}</li>
          ))}
        </ol>,
      )
      continue
    }
    para.push(line)
    i++
  }
  flush()
  return out
}

function Decisions() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-canvas)' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '64px 40px 128px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 40 }}>
          <a href="#/" style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)', textDecoration: 'none' }}>COSIGN</a>
          <span style={{ width: 1, height: 14, background: 'var(--color-hairline)', alignSelf: 'center' }} />
          <span style={{ fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--color-ink-muted)' }}>Concordare take-home</span>
        </div>
        {renderDecisions(decisionsMd)}
      </div>
    </div>
  )
}

type View = 'reference' | 'chart' | 'decisions'

// The doc and the product are two addresses, so both can live in their own tab:
// the chart is the root, the design reference is #/design.
function viewFromHash(): View {
  const h = window.location.hash.replace(/^#/, '')
  if (h.startsWith('/design')) return 'reference'
  if (h.startsWith('/decisions')) return 'decisions'
  return 'chart'
}

/* The gate for phones / narrow windows — shown by CSS below 900px (see
   index.css). Always in the tree; the media query decides whether it covers the
   app. On-brand and calm: this is a deliberate "not here" rather than a broken
   layout. */
function MobileGate() {
  return (
    <div className="mobile-gate">
      <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.02em', color: 'var(--color-ink)' }}>COSIGN</div>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-faint)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="4" width="19" height="13" rx="2" />
        <path d="M8.5 20.5h7M12 17.5v3" />
      </svg>
      <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--color-ink)' }}>Best viewed on desktop</div>
      <p style={{ margin: 0, maxWidth: '32ch', fontSize: 14, lineHeight: 1.55, color: 'var(--color-ink-muted)' }}>
        This is a dense, two-role clinical chart portal built for a wide screen —
        the ranked chart, the docks, and the access flows need the room. Open it on
        a laptop or desktop to explore it.
      </p>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState<View>(viewFromHash)
  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return (
    <>
      <MobileGate />
      <SessionProvider>
        {view === 'reference' ? <Reference /> : view === 'decisions' ? <Decisions /> : <Chart />}
        <AccessToast />
      </SessionProvider>
    </>
  )
}
