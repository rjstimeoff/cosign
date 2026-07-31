import {
  allergies,
  immunizations,
  imaging,
  labs,
  medications,
  patient,
  problems,
  referrals,
  visits,
  vitals,
} from '../data/patient'

/**
 * THE "BEFORE".
 *
 * Every fact in Jordan's chart, rendered flat and equal: uniform type, no
 * colour, no ordering by importance, one table per category. This is the
 * default shape most chart software lands on, and it is what the brief calls
 * out as "presenting everything flat and equal".
 *
 * It is kept in the codebase on purpose. It is the control condition — the
 * thing the designed chart has to beat, and the artefact that makes the
 * case study legible. Nothing here is deleted later; it is re-ranked.
 *
 * Count what is on this screen: 9 problems, 13 medications, 14 lab results
 * across 4 draw dates, 6 vitals rows, 8 visits, 3 studies, 4 referrals,
 * 6 immunizations. Roughly 180 discrete data points. Four of them change
 * what happens at today's visit.
 */

const cellCls = 'px-3 py-1.5 border-b border-ink-200 align-top'
const headCls =
  'px-3 py-1.5 border-b-2 border-ink-300 text-left font-semibold text-ink-700'

function Section({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <section className="mb-8">
      <h2 className="text-base font-semibold text-ink-900 mb-2">
        {title} ({count})
      </h2>
      <div className="overflow-x-auto bg-white border border-ink-200">
        {children}
      </div>
    </section>
  )
}

export default function FlatChart() {
  const labDates = labs[0].points.map((p) => p.date)

  return (
    <div className="mx-auto max-w-[1400px] p-6 text-xs">
      <header className="mb-6 pb-4 border-b border-ink-300">
        <h1 className="text-xl font-semibold text-ink-950">{patient.name}</h1>
        <dl className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-1 text-ink-700">
          {[
            ['DOB', `${patient.dob} (age ${patient.age})`],
            ['Pronouns', patient.pronouns],
            ['MRN', patient.mrn],
            ['Phone', patient.phone],
            ['Address', patient.address],
            ['Insurance', patient.insurance],
            ['Physician', patient.primaryPhysician],
            ['PA', patient.primaryPa],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink-500">{k}</dt>
              <dd className="tnum">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <Section title="Problem list" count={problems.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Problem</th>
              <th className={headCls}>ICD-10</th>
              <th className={headCls}>Onset</th>
            </tr>
          </thead>
          <tbody>
            {problems.map((p) => (
              <tr key={p.id}>
                <td className={cellCls}>{p.name}</td>
                <td className={`${cellCls} tnum`}>{p.icd10}</td>
                <td className={`${cellCls} tnum`}>{p.onsetDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Allergies" count={allergies.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Allergen</th>
              <th className={headCls}>Reaction</th>
              <th className={headCls}>Severity</th>
              <th className={headCls}>Noted</th>
            </tr>
          </thead>
          <tbody>
            {allergies.map((a) => (
              <tr key={a.id}>
                <td className={cellCls}>{a.allergen}</td>
                <td className={cellCls}>{a.reaction}</td>
                <td className={cellCls}>{a.severity}</td>
                <td className={`${cellCls} tnum`}>{a.notedDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Medications" count={medications.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Medication</th>
              <th className={headCls}>Dose</th>
              <th className={headCls}>Frequency</th>
              <th className={headCls}>Started</th>
              <th className={headCls}>Prescriber</th>
              <th className={headCls}>Indication</th>
            </tr>
          </thead>
          <tbody>
            {medications.map((m) => (
              <tr key={m.id}>
                <td className={cellCls}>{m.name}</td>
                <td className={`${cellCls} tnum`}>{m.dose}</td>
                <td className={cellCls}>{m.frequency}</td>
                <td className={`${cellCls} tnum`}>{m.startedDate}</td>
                <td className={cellCls}>{m.prescriber}</td>
                <td className={cellCls}>{m.treats}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Laboratory results" count={labs.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Test</th>
              <th className={headCls}>Units</th>
              <th className={headCls}>Reference</th>
              {labDates.map((d) => (
                <th key={d} className={`${headCls} tnum`}>
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labs.map((l) => (
              <tr key={l.id}>
                <td className={cellCls}>{l.name}</td>
                <td className={cellCls}>{l.unit}</td>
                <td className={`${cellCls} tnum`}>{l.referenceRange}</td>
                {labDates.map((d) => {
                  const pt = l.points.find((p) => p.date === d)
                  return (
                    <td key={d} className={`${cellCls} tnum`}>
                      {pt ? (pt.display ?? pt.value) : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Vitals" count={vitals.length}>
        <table className="w-full">
          <thead>
            <tr>
              {['Date', 'BP', 'HR', 'Weight (lb)', 'BMI', 'Temp (°F)', 'RR', 'SpO₂'].map(
                (h) => (
                  <th key={h} className={headCls}>
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {vitals.map((v) => (
              <tr key={v.date}>
                <td className={`${cellCls} tnum`}>{v.date}</td>
                <td className={`${cellCls} tnum`}>
                  {v.systolic}/{v.diastolic}
                </td>
                <td className={`${cellCls} tnum`}>{v.heartRate}</td>
                <td className={`${cellCls} tnum`}>{v.weightLb}</td>
                <td className={`${cellCls} tnum`}>{v.bmi}</td>
                <td className={`${cellCls} tnum`}>{v.tempF}</td>
                <td className={`${cellCls} tnum`}>{v.respRate}</td>
                <td className={`${cellCls} tnum`}>{v.o2sat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Visit history" count={visits.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Date</th>
              <th className={headCls}>Type</th>
              <th className={headCls}>Provider</th>
              <th className={headCls}>Summary</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((v) => (
              <tr key={v.id}>
                <td className={`${cellCls} tnum`}>{v.date}</td>
                <td className={cellCls}>{v.type}</td>
                <td className={cellCls}>{v.provider}</td>
                <td className={cellCls}>{v.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Imaging" count={imaging.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Study</th>
              <th className={headCls}>Date</th>
              <th className={headCls}>Modality</th>
              <th className={headCls}>Impression</th>
            </tr>
          </thead>
          <tbody>
            {imaging.map((i) => (
              <tr key={i.id}>
                <td className={cellCls}>{i.name}</td>
                <td className={`${cellCls} tnum`}>{i.date}</td>
                <td className={cellCls}>{i.modality}</td>
                <td className={cellCls}>{i.impression}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Referrals" count={referrals.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Specialty</th>
              <th className={headCls}>Status</th>
              <th className={headCls}>Requested</th>
              <th className={headCls}>Reason</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((r) => (
              <tr key={r.id}>
                <td className={cellCls}>{r.specialty}</td>
                <td className={cellCls}>{r.status}</td>
                <td className={`${cellCls} tnum`}>{r.requestedDate}</td>
                <td className={cellCls}>{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Immunizations" count={immunizations.length}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={headCls}>Vaccine</th>
              <th className={headCls}>Date</th>
              <th className={headCls}>Status</th>
            </tr>
          </thead>
          <tbody>
            {immunizations.map((i) => (
              <tr key={i.id}>
                <td className={cellCls}>{i.name}</td>
                <td className={`${cellCls} tnum`}>{i.date}</td>
                <td className={cellCls}>{i.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  )
}
