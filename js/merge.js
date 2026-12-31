// Junta lo del teléfono con lo de la cuenta sin perder nada.
export const forCloud=({session,owner,...s})=>s;
export function merge(local,remote){
  const gone=[...new Set([...(remote.gone??[]),...(local.gone??[])])].slice(-2000),skip=new Set(gone);
  const all=new Map([...remote.history,...local.history].map(w=>[w.id,w]));
  const newer=(local.editedAt??0)>=(remote.editedAt??0)?local:remote;
  // Sin dueño: rutina creada antes de tener cuenta. Se suma a la que ya estaba.
  const ids=new Set(remote.days.map(d=>d.id)),days=local.owner?newer.days:[...remote.days,...local.days.filter(d=>!ids.has(d.id))];
  const mine=local.owner||local.editedAt>0&&!remote.editedAt?newer:remote.editedAt?remote:local;
  return {...local,days,gone,history:[...all.values()].filter(w=>!skip.has(w.id)).sort((a,b)=>a.end-b.end),
    settings:mine.settings,profile:mine.profile,notes:mine.notes,coach:mine.coach??null,editedAt:Math.max(local.editedAt??0,remote.editedAt??0),backupAt:Math.max(local.backupAt??0,remote.backupAt??0)};
}
