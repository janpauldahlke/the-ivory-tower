/**
 * Pack: `teaching-de` — German Didaktik (locale `de`).
 *
 * Every template sets `locale: 'de'` so `dsh-galley` emits authentic German
 * print labels (`Aufgabe 1`, `Tipp`, `Achtung`, `Klasse:`, `lang: "de"`) while
 * the workbench UI stays English. The host core stays domain-neutral: these
 * blueprints are data, mounted through `ctx.galley.registerTemplate`.
 */
import type { GalleyTemplateBlueprint, PackDef } from './types.ts'

/** Standard teaching margin (cm) — matches the dsh-galley builtin worksheet. */
const MARGIN = { top: 2, right: 2.5, bottom: 2, left: 2.5 }

const arbeitsblatt: GalleyTemplateBlueprint = {
  id: 'arbeitsblatt',
  title: 'Arbeitsblatt + Erwartungshorizont',
  description:
    'German classroom worksheet: one-page student sheet (with student fill-in line) + Erwartungshorizont answer sheet linked via dependsOn',
  locale: 'de',
  sheets: [
    {
      id: 's1',
      title: 'Arbeitsblatt',
      geometry: { paper: 'a4', orientation: 'portrait', margin: MARGIN, targetPages: 1 },
      starterBlocks: [
        { type: 'header', fields: { titel: 'Arbeitsblatt', fach: '', klasse: '', datum: '', name: '' } },
        { type: 'task', body: 'Erste Aufgabe' },
      ],
    },
    {
      id: 's2',
      title: 'Erwartungshorizont',
      geometry: { paper: 'a4', orientation: 'portrait', margin: MARGIN },
      starterBlocks: [
        { type: 'heading', level: 1, body: 'Erwartungshorizont' },
        { type: 'answer', body: 'Lösung', dependsOn: ['b2'] },
      ],
    },
  ],
}

const verlaufsplan: GalleyTemplateBlueprint = {
  id: 'verlaufsplan',
  title: 'Verlaufsplan',
  description:
    'Landscape A4 lesson plan: 6-column phase table (Zeit, Phase, Ablauf, Material, Ziel, Notizen); teacher-only — header omits the student name line',
  locale: 'de',
  sheets: [
    {
      id: 's1',
      title: 'Verlaufsplan',
      geometry: { paper: 'a4', orientation: 'landscape', margin: MARGIN, targetPages: 1 },
      starterBlocks: [
        // Teacher-only sheet: `name` MUST be omitted (no student fill-in line).
        { type: 'header', fields: { titel: 'Verlaufsplan', fach: '', klasse: '', datum: '' } },
        {
          type: 'table',
          colWidths: ['9%', '12%', '34%', '13%', '17%', '15%'],
          headers: ['Zeit', 'Phase', 'Ablauf (Lehrer / Schüler)', 'Material', 'Ziel', 'Notizen'],
          // 6th column (Notizen) stays empty '' for handwritten teacher notes.
          rows: [
            ['0–5 min', 'Einstieg', '', '', '', ''],
            ['5–25 min', 'Erarbeitung', '', '', '', ''],
            ['25–40 min', 'Sicherung', '', '', '', ''],
            ['40–45 min', 'Abschluss', '', '', '', ''],
          ],
        },
      ],
    },
  ],
}

const quellensammlung: GalleyTemplateBlueprint = {
  id: 'quellensammlung',
  title: 'Quellensammlung',
  description:
    'One-page German source collection: numbered source text (line numbers every 5) + Worterklärungen hint callout',
  locale: 'de',
  sheets: [
    {
      id: 's1',
      title: 'Quellensammlung',
      geometry: { paper: 'a4', orientation: 'portrait', margin: MARGIN, targetPages: 1 },
      starterBlocks: [
        { type: 'header', fields: { titel: 'Quellensammlung', fach: '', klasse: '', datum: '', name: '' } },
        { type: 'source_text', title: 'Quelle M1', lineNumbers: { every: 5, start: 1 }, body: 'Quellentext hier einfügen.' },
        { type: 'callout', tone: 'hint', body: '**Worterklärungen:** Begriff = Erklärung.' },
      ],
    },
  ],
}

export const TEACHING_DE: PackDef = {
  id: 'teaching-de',
  title: 'German Didaktik',
  description:
    'German teaching pack (locale de): arbeitsblatt, verlaufsplan, quellensammlung — German print labels, English UI',
  locale: 'de',
  templates: [arbeitsblatt, verlaufsplan, quellensammlung],
}
