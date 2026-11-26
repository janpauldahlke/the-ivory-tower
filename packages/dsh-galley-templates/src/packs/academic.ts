/**
 * Pack: `academic` — English Academic & Research (locale `en`).
 *
 * Every template sets `locale: 'en'` (the dsh-galley default) so English
 * print labels (`Task 1`, `Info`, `Klasse:`-free headers) are emitted. Zero
 * German templates in this pack.
 */
import type { GalleyTemplateBlueprint, PackDef } from './types.ts'

/** Standard margin (cm) — matches the dsh-galley builtin worksheet. */
const MARGIN = { top: 2, right: 2.5, bottom: 2, left: 2.5 }

const seminarHandout: GalleyTemplateBlueprint = {
  id: 'seminar-handout',
  title: 'Seminar Handout',
  description:
    'Two-page A4 seminar handout: thesis callout, numbered primary excerpt, discussion prompt',
  locale: 'en',
  sheets: [
    {
      id: 's1',
      title: 'Seminar Handout',
      geometry: { paper: 'a4', orientation: 'portrait', margin: MARGIN, targetPages: 2 },
      starterBlocks: [
        { type: 'header', fields: { title: 'Seminar Handout', subtitle: '', meta: '', date: '' } },
        { type: 'callout', tone: 'info', body: '**Thesis / Core Question:** Summarize the central argument.' },
        { type: 'source_text', title: 'Primary Excerpt', lineNumbers: { every: 5, start: 1 }, body: 'Insert primary quotation or passage here.' },
        { type: 'task', body: 'Discussion prompt for seminar participants.' },
      ],
    },
  ],
}

const peerReviewResponse: GalleyTemplateBlueprint = {
  id: 'peer-review-response',
  title: 'Peer-Review Response Letter',
  description:
    'Unbounded A4 author-response letter: point-by-point comment table (R1.1, R1.2, R2.1)',
  locale: 'en',
  sheets: [
    {
      id: 's1',
      title: 'Author Response',
      geometry: { paper: 'a4', orientation: 'portrait', margin: MARGIN },
      starterBlocks: [
        { type: 'header', fields: { title: 'Response to Reviewers', subtitle: 'Manuscript ID', meta: '', date: '' } },
        {
          type: 'prose',
          body: 'We thank the editors and reviewers for their constructive feedback. Below we address each comment point by point.',
        },
        {
          type: 'table',
          colWidths: ['14%', '43%', '43%'],
          headers: ['Comment', 'Reviewer Point', 'Author Response & Changes'],
          rows: [
            ['R1.1', '', ''],
            ['R1.2', '', ''],
            ['R2.1', '', ''],
          ],
        },
      ],
    },
  ],
}

const literatureMatrix: GalleyTemplateBlueprint = {
  id: 'literature-matrix',
  title: 'Literature Synthesis Matrix',
  description:
    'Landscape A4 synthesis matrix: one row per study (research question, methodology, key findings, limitations)',
  locale: 'en',
  sheets: [
    {
      id: 's1',
      title: 'Literature Matrix',
      geometry: { paper: 'a4', orientation: 'landscape', margin: MARGIN },
      starterBlocks: [
        { type: 'header', fields: { title: 'Literature Matrix', subtitle: '', meta: '', date: '' } },
        {
          type: 'table',
          colWidths: ['18%', '22%', '24%', '20%', '16%'],
          headers: ['Study / Year', 'Research Question', 'Methodology / Sample', 'Key Findings', 'Limitations / Notes'],
          rows: [
            ['', '', '', '', ''],
            ['', '', '', '', ''],
          ],
        },
      ],
    },
  ],
}

export const ACADEMIC: PackDef = {
  id: 'academic',
  title: 'Academic & Research',
  description:
    'English academic pack (locale en): seminar-handout, peer-review-response, literature-matrix',
  locale: 'en',
  templates: [seminarHandout, peerReviewResponse, literatureMatrix],
}
