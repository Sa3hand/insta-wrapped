import { repairText } from './text';

/**
 * Readers for the record shapes in an export. Every reader tolerates missing fields and wrong types,
 * and every string goes through repairText.
 */
export type Obj = Record<string, unknown>;

export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
export const str = (v: unknown): string | undefined => (typeof v === 'string' ? repairText(v) : undefined);
export const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
export const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);
export const secToMs = (s: number): number => Math.round(s * 1000);
const nonEmpty = (s: string | undefined) => (s ? s : undefined);

/** Fields only a record has. A wrapper object holds lists under names like "story_activities_polls". */
const RECORD_FIELDS = ['timestamp', 'label_values', 'string_list_data', 'string_map_data', 'creation_timestamp', 'uri'];

/**
 * A file's list of records: the array itself, a lone record (Instagram writes a file with one entry as a
 * bare object), or the first array inside a wrapper object.
 */
export function unwrap(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (!isObj(json)) return [];
  if (RECORD_FIELDS.some(k => k in json)) return [json];
  for (const v of Object.values(json)) if (Array.isArray(v)) return v;
  return [];
}

export const records = (json: unknown): Obj[] => unwrap(json).filter(isObj);

const labelValues = (rec: Obj) => objs(rec.label_values);
const stringList = (rec: Obj) => objs(rec.string_list_data)[0];
const stringMap = (rec: Obj): Obj => (isObj(rec.string_map_data) ? rec.string_map_data : {});

export function labelValue(rec: Obj, label: string): string | undefined {
  return str(labelValues(rec).find(x => x.label === label)?.value);
}

export function titled(rec: Obj, title: string): Obj[] {
  return objs(labelValues(rec).find(x => x.title === title)?.dict);
}

/** Seconds: the record's own timestamp, else its string list's, else its string map's. */
export function recordTs(rec: Obj): number | undefined {
  const own = num(rec.timestamp);
  if (own !== undefined) return own;
  const sl = stringList(rec);
  if (sl && num(sl.timestamp) !== undefined) return num(sl.timestamp);
  const map = stringMap(rec);
  if (isObj(map.Time) && num(map.Time.timestamp) !== undefined) return num(map.Time.timestamp);
  for (const v of Object.values(map)) if (isObj(v) && num(v.timestamp)) return num(v.timestamp);
  return undefined;
}

export function recordUrl(rec: Obj): string {
  for (const x of labelValues(rec)) if (typeof x.href === 'string' && x.href) return x.href;
  const sl = stringList(rec);
  if (sl && typeof sl.href === 'string' && sl.href) return sl.href;
  for (const v of Object.values(stringMap(rec))) if (isObj(v) && typeof v.href === 'string' && v.href) return v.href;
  return '';
}

/** The account a post belongs to: Owner → Username, or the record title in older shapes. */
export function recordOwner(rec: Obj): string | undefined {
  for (const group of titled(rec, 'Owner')) {
    const u = nonEmpty(str(objs(group.dict).find(x => x.label === 'Username')?.value));
    if (u) return u;
  }
  return nonEmpty(str(rec.title));
}

export function recordHashtags(rec: Obj): string[] {
  return titled(rec, 'Hashtags')
    .flatMap(group => objs(group.dict))
    .filter(x => x.label === 'Name')
    .map(x => (str(x.value) ?? '').replace(/^#/, '').toLowerCase())
    .filter(Boolean);
}

export const mapValue = (rec: Obj, key: string): string | undefined => {
  const v = stringMap(rec)[key];
  return isObj(v) ? str(v.value) : undefined;
};

export const mapTimestamp = (rec: Obj, key: string): number | undefined => {
  const v = stringMap(rec)[key];
  return isObj(v) ? num(v.timestamp) : undefined;
};

/** A follower or following entry: the username is the title, else the value, else the link's last part. */
export function followName(rec: Obj): string | undefined {
  const sl = stringList(rec);
  return nonEmpty(str(rec.title)) ?? nonEmpty(str(sl?.value)) ??
    nonEmpty((typeof sl?.href === 'string' ? sl.href : '').replace(/\/+$/, '').split('/').pop());
}

/** URIs of a post's media: the record's media list, else media inside its label values. */
export function mediaUris(rec: Obj): { uri: string; ts?: number }[] {
  const direct = objs(rec.media);
  const nested = labelValues(rec).flatMap(x => objs(x.media));
  return (direct.length ? direct : nested)
    .filter(m => typeof m.uri === 'string' && m.uri)
    .map(m => ({ uri: (m.uri as string).replace(/\\/g, '/'), ts: num(m.creation_timestamp) }));
}
