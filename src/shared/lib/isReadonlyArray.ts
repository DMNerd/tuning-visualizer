// Array.isArray narrows a readonly array to any[]; this keeps the element type.
export function isReadonlyArray<T>(value: unknown): value is readonly T[] {
  return Array.isArray(value);
}
