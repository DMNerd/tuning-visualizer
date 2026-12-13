import { isReadonlyArray } from "@shared/lib/isReadonlyArray";

// Moves favourite options to the front, keeping list order within both parts.
// `favoriteCount` tells grouped lists where the favourites section ends.
export function liftFavorites<T>(
  options: readonly T[] | null | undefined,
  isFavorite: (option: T) => boolean,
): { options: readonly T[]; favoriteCount: number } {
  if (!isReadonlyArray<T>(options)) return { options: [], favoriteCount: 0 };
  const favorites: T[] = [];
  const rest: T[] = [];
  for (const option of options) {
    (isFavorite(option) ? favorites : rest).push(option);
  }
  if (!favorites.length) return { options, favoriteCount: 0 };
  return { options: [...favorites, ...rest], favoriteCount: favorites.length };
}
