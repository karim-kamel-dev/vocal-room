const KEY='vocal-room-presets-v1';
export const PRESET_LIMIT=60;
export function cleanName(input){
  return String(input??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,40);
}
export const sameName=(a,b)=>cleanName(a).normalize('NFC').toLowerCase()===cleanName(b).normalize('NFC').toLowerCase();
export function cleanSnapshot(raw, schema, defaults){
  const params={...defaults};
  for(const [key,min,max] of Object.values(schema).flat()){
    const v=raw?.params?.[key];
    if(typeof v==='number'&&Number.isFinite(v))params[key]=Math.max(min,Math.min(max,v));
  }
  const level=raw?.backingLevel;
  return {params,backingLevel:typeof level==='number'&&Number.isFinite(level)?Math.max(0,Math.min(1,level)):.44};
}
export function readPresets(storage,schema,defaults){
  const str=storage.getItem(KEY);if(str===null)return [];
  const parsed=JSON.parse(str);
  if(parsed?.version!==1||!Array.isArray(parsed.items))throw new Error('presets unreadable');
  const out=[],ids=new Set();
  for(const item of parsed.items.slice(0,PRESET_LIMIT)){
    const name=cleanName(item?.name),id=item?.id;
    if(typeof id!=='string'||id.length>64||ids.has(id)||!name)continue;
    ids.add(id);out.push({id,name,...cleanSnapshot(item,schema,defaults)});
  }
  return out;
}
export function writePresets(storage,items){
  storage.setItem(KEY,JSON.stringify({version:1,items}));
}
