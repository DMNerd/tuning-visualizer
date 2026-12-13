import test from "node:test";
import assert from "node:assert/strict";

import {
  MemoryStorage,
  importFresh,
  rehydrateFresh,
} from "../../helpers/storeTestUtils";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import type { Routine } from "@features/training/model/routine";
import type * as TrainingRoutineStoreModule from "@features/training/store/useTrainingRoutineStore";

type RoutineStoreModule = typeof TrainingRoutineStoreModule;
type RoutineStore = RoutineStoreModule["useTrainingRoutineStore"];

const routineFixture = (fields: Partial<Routine>) => fields as Routine;

const storage = new MemoryStorage();
const sessionStorage = new MemoryStorage();
globalThis.localStorage = storage;
globalThis.sessionStorage = sessionStorage;

// Clears storage and returns a freshly imported (empty) routine store.
async function freshRoutineStore() {
  storage.clear();
  const { useTrainingRoutineStore } = await importFresh<RoutineStoreModule>(
    "@features/training/store/useTrainingRoutineStore.ts",
  );
  return useTrainingRoutineStore;
}

function seedTwoRoutines(store: RoutineStore) {
  store.getState().upsertRoutine(routineFixture({ id: "r1", name: "First" }));
  store.getState().upsertRoutine(routineFixture({ id: "r2", name: "Second" }));
}

function readStoredJson(key: string) {
  const raw = storage.getItem(key);
  return raw ? (JSON.parse(raw) as { state?: { routines?: Routine[] } }) : null;
}

void test("upsertRoutine inserts new and updates existing by id", async () => {
  const useTrainingRoutineStore = await freshRoutineStore();

  seedTwoRoutines(useTrainingRoutineStore);
  useTrainingRoutineStore
    .getState()
    .upsertRoutine(routineFixture({ id: "r1", name: "First (updated)" }));

  const { routines } = useTrainingRoutineStore.getState();
  assert.equal(routines.length, 2);
  assert.equal(routines.find((r) => r.id === "r1")?.name, "First (updated)");
  assert.equal(routines.find((r) => r.id === "r2")?.name, "Second");
});

void test("renameRoutine updates name and updatedAt", async () => {
  const useTrainingRoutineStore = await freshRoutineStore();

  useTrainingRoutineStore
    .getState()
    .upsertRoutine(routineFixture({ id: "r1", name: "Old", updatedAt: 1 }));
  useTrainingRoutineStore.getState().renameRoutine("r1", "New name");

  const routine = useTrainingRoutineStore
    .getState()
    .routines.find((r) => r.id === "r1");
  assert.equal(routine?.name, "New name");
  assert.notEqual(routine?.updatedAt, 1);
});

void test("removeRoutine removes by id", async () => {
  const useTrainingRoutineStore = await freshRoutineStore();

  seedTwoRoutines(useTrainingRoutineStore);
  useTrainingRoutineStore.getState().removeRoutine("r1");

  const { routines } = useTrainingRoutineStore.getState();
  assert.equal(routines.length, 1);
  assert.equal(routines[0].id, "r2");
});

void test("routines persist under STORAGE_KEYS.TRAINING_ROUTINES and rehydrate", async () => {
  const useTrainingRoutineStore = await freshRoutineStore();

  useTrainingRoutineStore
    .getState()
    .upsertRoutine(routineFixture({ id: "r1", name: "Persisted routine" }));

  const persisted = readStoredJson(STORAGE_KEYS.TRAINING_ROUTINES);
  assert.equal(Array.isArray(persisted?.state?.routines), true);
  assert.equal(persisted?.state?.routines?.[0]?.name, "Persisted routine");

  const reloadedStore = await rehydrateFresh<RoutineStore>(
    "@features/training/store/useTrainingRoutineStore.ts",
    "useTrainingRoutineStore",
  );
  assert.equal(reloadedStore.getState().routines[0].name, "Persisted routine");
});

void test("resetTrainingRoutines clears the list", async () => {
  const useTrainingRoutineStore = await freshRoutineStore();

  useTrainingRoutineStore
    .getState()
    .upsertRoutine(routineFixture({ id: "r1", name: "First" }));
  useTrainingRoutineStore.getState().resetTrainingRoutines();

  assert.deepEqual(useTrainingRoutineStore.getState().routines, []);
});
