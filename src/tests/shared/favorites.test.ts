import test from "node:test";
import assert from "node:assert/strict";

import {
  MemoryStorage,
  importFresh,
  rehydrateFresh,
} from "../helpers/storeTestUtils";

import { liftFavorites } from "@shared/lib/favorites";
import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import type * as FavoritesStoreModule from "@shared/store/useFavoritesStore";

const storage = new MemoryStorage();
globalThis.localStorage = storage;
globalThis.sessionStorage = new MemoryStorage();

const STORE_PATH = "@shared/store/useFavoritesStore.ts";

type FavoritesModule = typeof FavoritesStoreModule;

void test("liftFavorites moves favourites first and keeps list order", () => {
  const isFavorite = (option: string) => option === "c" || option === "a";
  assert.deepEqual(liftFavorites(["a", "b", "c", "d"], isFavorite), {
    options: ["a", "c", "b", "d"],
    favoriteCount: 2,
  });
});

void test("liftFavorites returns the same array when nothing is starred", () => {
  const options = ["a", "b"];
  const result = liftFavorites(options, () => false);
  assert.equal(result.options, options);
  assert.equal(result.favoriteCount, 0);
});

void test("toggleFavorite stars and unstars per scope", async () => {
  storage.clear();
  const { useFavoritesStore } = await importFresh<FavoritesModule>(STORE_PATH);
  const { toggleFavorite } = useFavoritesStore.getState();

  toggleFavorite("scale", "12-TET-Major");
  toggleFavorite("chord", "maj7");
  toggleFavorite("scale", "12-TET-Dorian");
  toggleFavorite("scale", "12-TET-Major");

  assert.deepEqual(useFavoritesStore.getState().favorites, {
    scale: ["12-TET-Dorian"],
    chord: ["maj7"],
  });
});

void test("favourites persist globally and drop malformed entries", async () => {
  storage.clear();
  storage.setItem(
    STORAGE_KEYS.FAVORITES,
    JSON.stringify({
      state: { favorites: { preset: ["6:Drop D", 3], chord: "maj" } },
      version: 1,
    }),
  );

  const store = await rehydrateFresh<FavoritesModule["useFavoritesStore"]>(
    STORE_PATH,
    "useFavoritesStore",
  );
  assert.deepEqual(store.getState().favorites, { preset: ["6:Drop D"] });

  store.getState().resetFavorites();
  assert.deepEqual(store.getState().favorites, {});
});

void test("a starred quartal chord keeps its notes across versions", async () => {
  const load = async (version: number, chord: string[]) => {
    storage.clear();
    storage.setItem(
      STORAGE_KEYS.FAVORITES,
      JSON.stringify({ state: { favorites: { chord } }, version }),
    );
    const store = await rehydrateFresh<FavoritesModule["useFavoritesStore"]>(
      STORE_PATH,
      "useFavoritesStore",
    );
    return store.getState().favorites.chord;
  };
  // version 1: "quartal" is gv's old three-note chord, "4" the four-note one
  assert.deepEqual(await load(1, ["quartal", "4"]), ["7sus4no5", "quartal"]);
  assert.deepEqual(await load(2, ["quartal"]), ["quartal"]);
});
