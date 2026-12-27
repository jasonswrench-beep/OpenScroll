/**
 * Test in Track: downloads a SCORM package of the current edits and says how to open it in OpenStage Track, a separate
 * free desktop program. A website cannot start a program or see whether it is installed, so the author opens the file.
 */
import { OctagonAlert } from 'lucide';
import { buildPackage } from '../client/publishing.js';
import type { PortableProject } from '../shared/course.js';
import { hasWrittenResponses } from '../project/checks.js';
import { fileName } from './api.js';
import { button, h, icon, openDialog, saveBlob } from './dom.js';

export const TRACK_PAGE = 'https://github.com/jasonswrench-beep/openstage_track/releases/latest';
type Format = 'scorm-12' | 'scorm-2004';
/** The package tested last in this tab, offered again. Until then, the one Export recommends. */
let lastFormat: Format | undefined;

export function trackDialog(opener: HTMLElement, options: { project: () => PortableProject; blocking: number; openChecks: () => void }) {
  const { blocking } = options;
  const format = h('select', { attrs: { id: 'track-format', disabled: blocking > 0 } }, [
    h('option', { text: 'SCORM 1.2', attrs: { value: 'scorm-12' } }), h('option', { text: 'SCORM 2004', attrs: { value: 'scorm-2004' } }),
  ]);
  format.value = lastFormat ?? (hasWrittenResponses(options.project()) ? 'scorm-2004' : 'scorm-12');
  const file = h('b');
  const steps = h('div', { attrs: { hidden: true } }, [
    h('h3', { text: 'Now open it in Track' }),
    h('ol', {}, [
      h('li', {}, ['Start OpenStage Track on this computer.']),
      h('li', {}, ['Press Ctrl+O (Command+O on a Mac).']),
      h('li', {}, ['Choose ', file, ' in your downloads folder. Your browser may have added a number to the name.']),
    ]),
  ]);
  const review = button('Fix the issues in Checks', () => { sheet.close(); options.openChecks(); }, { class: 'btn btn-sm' });
  const sheet = openDialog({ title: 'Test in Track', opener, body: [
    blocking ? h('div', { class: 'banner bad', attrs: { role: 'alert' } }, [icon(OctagonAlert), h('p', { text: `${blocking} ${blocking === 1 ? 'issue blocks' : 'issues block'} the test package.` }), review]) : null,
    h('p', { text: 'OpenStage Track is a free program that plays your course on your own computer the way an LMS would, and shows what it reports. Download a test package here, then open it in Track.' }),
    h('p', {}, [h('a', { text: 'Get OpenStage Track (opens in a new tab)', attrs: { href: TRACK_PAGE, target: '_blank', rel: 'noopener noreferrer' } })]),
    h('div', { class: 'fld' }, [h('label', { text: 'Package to test', attrs: { for: 'track-format' } }), format]),
    h('p', { class: 'hint', text: 'The package uses your current edits, including changes not saved yet. It is the same one Export makes.' }),
    steps,
  ], actions: blocking ? [] : [{ label: 'Download test package', kind: 'primary', run: async () => {
    const chosen = format.value as Format, project = options.project(), name = fileName(project.document.course.title, `-${chosen}.zip`);
    lastFormat = chosen;
    steps.hidden = true;
    sheet.status.textContent = 'Building the package\u2026';
    const zip = await buildPackage(project, chosen);
    if (!sheet.live()) return true;
    saveBlob(zip, name);
    file.textContent = name;
    steps.hidden = false;
    sheet.status.textContent = `${name} is downloading. Open it in OpenStage Track with the steps above.`;
    return false;
  } }] });
}
