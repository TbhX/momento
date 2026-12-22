import {mountMatchNotes,mountReportedNote} from './notes-panel.mjs';

export function notesTransport(fetcher=fetch) {
 return async (name,args) => {
  const review = name === 'pilot_review_note';
  if (!review && name !== 'pilot_match_notes') throw Error('invalid_operation');
  const response = await fetcher('/api/service/pilot-notes' + (review ? '/review' : ''), {
   method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:{'Content-Type':'application/json','X-Momento-Request':'1'},
   signal:AbortSignal.timeout(10000),body:JSON.stringify(args)
  });
  if (!response.ok) throw Object.assign(Error('pilot_unavailable'),{status:response.status});
  return response.json();
 };
}

export const mountPilotNotes = (host,match,fetcher) => mountMatchNotes(host,match,notesTransport(fetcher));
export const mountPilotReview = (host,report,fetcher) => mountReportedNote(host,report,notesTransport(fetcher));
