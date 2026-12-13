// Block colours cycle through the note tokens; the list and strip share them.
const BLOCK_TONES = [
  "bg-root",
  "bg-note",
  "bg-note-micro",
  "bg-block-violet",
] as const;

export function blockTone(index: number) {
  return BLOCK_TONES[index % BLOCK_TONES.length];
}
