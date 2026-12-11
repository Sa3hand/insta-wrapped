/** Builders for records in Instagram's export shapes. Every name here is made up. */

/** The inverse of repairText: UTF-8 bytes stored as Latin-1 characters, the way Instagram writes them. */
export function mojibake(s: string): string {
  return Array.from(new TextEncoder().encode(s), b => String.fromCharCode(b)).join('');
}

/** A like, save, story view or story interaction (the label_values shape). ts in seconds. */
export function postRec(o: { ts: number; url?: string; owner?: string; hashtags?: string[]; caption?: string; extra?: object[] }) {
  return {
    timestamp: o.ts,
    media: [],
    label_values: [
      ...(o.extra ?? []),
      ...(o.url ? [{ label: 'URL', value: o.url, href: o.url }] : []),
      { label: 'Caption', value: mojibake(o.caption ?? '') },
      { label: 'Title', value: '' },
      { title: 'Hashtags', dict: (o.hashtags ?? []).map(h => ({ dict: [{ label: 'Name', value: mojibake(h) }], title: '' })) },
      {
        title: 'Owner',
        dict: o.owner
          ? [{ dict: [
              { label: 'URL', value: `https://www.instagram.com/${o.owner}` },
              { label: 'Name', value: mojibake(o.owner) },
              { label: 'Username', value: mojibake(o.owner) },
            ], title: '' }]
          : [],
      },
      { title: 'Brand partner', dict: [] },
    ],
  };
}

/** A follower or following entry (the string_list_data shape). ts in seconds. */
export function slRec(o: { title?: string; value?: string; href?: string; ts: number }) {
  return {
    title: mojibake(o.title ?? ''),
    media_list_data: [],
    string_list_data: [{ href: o.href ?? '', ...(o.value !== undefined ? { value: mojibake(o.value) } : {}), timestamp: o.ts }],
  };
}

/** A comment you wrote. ts in seconds. */
export function commentRec(o: { ts: number; owner?: string }) {
  return {
    media_list_data: [{ uri: '' }],
    string_map_data: {
      Comment: { value: mojibake('nice one') },
      ...(o.owner ? { 'Media Owner': { value: mojibake(o.owner) } } : {}),
      Time: { timestamp: o.ts },
    },
  };
}

export interface MsgRec {
  sender: string; ms: number; content?: string; link?: string; reactions?: [emoji: string, actor: string][];
  call?: number; photo?: boolean; audio?: boolean;
}

/** One message_N.json file. */
export function threadFile(o: { title: string; participants: string[]; messages: MsgRec[] }) {
  return {
    participants: o.participants.map(name => ({ name: mojibake(name) })),
    messages: o.messages.map(m => ({
      sender_name: mojibake(m.sender),
      timestamp_ms: m.ms,
      ...(m.content !== undefined ? { content: mojibake(m.content) } : {}),
      ...(m.link ? { share: { link: m.link } } : {}),
      ...(m.reactions ? { reactions: m.reactions.map(([reaction, actor]) => ({ reaction: mojibake(reaction), actor: mojibake(actor) })) } : {}),
      ...(m.call !== undefined ? { call_duration: m.call } : {}),
      ...(m.photo ? { photos: [{ uri: 'your_instagram_activity/messages/inbox/x/photos/1.jpg', creation_timestamp: 1 }] } : {}),
      ...(m.audio ? { audio_files: [{ uri: 'your_instagram_activity/messages/inbox/x/audio/1.mp4', creation_timestamp: 1 }] } : {}),
      is_geoblocked_for_viewer: false,
    })),
    title: mojibake(o.title),
    is_still_participant: true,
    thread_path: 'inbox/x',
  };
}
