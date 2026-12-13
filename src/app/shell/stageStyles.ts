// Shared Tailwind class lists for the top bar, stage toolbar and transport.
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

// Colours stay out of the base so variants never fight over bg/border.
const controlBase = `inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border font-sans text-body transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

const outlined = `${controlBase} border-control-line bg-transparent text-fg hover:bg-raised`;

// 32px chip: toolbar Capo/Frets, transport Routines
export const stageButton = `${outlined} h-8 rounded-control px-3`;

// 30px chip: transport Tap
export const smallStageButton = `${outlined} h-[30px] rounded-md px-2.5`;

const iconButtonBase = `${controlBase} size-8 rounded-control border-control-line p-0 hover:bg-raised hover:text-fg`;

export const stageIconButton = `${iconButtonBase} bg-transparent text-muted`;

export const stageIconButtonPressed = `${iconButtonBase} bg-raised text-fg`;

// 30px square: transport BPM steppers
export const stepperButton = `${outlined} size-[30px] rounded-md p-0`;

const contextChipBase = `${controlBase} h-8 max-w-64 rounded-2xl px-3`;

export const contextChip = `${contextChipBase} border-control-line bg-raised text-fg hover:border-input-line`;

// Breadcrumb chip for the current scale
export const contextChipCurrent = `${contextChipBase} border-accent-tint-line bg-accent-tint font-semibold text-note-text`;

export const focusVisibleRing = focusRing;
