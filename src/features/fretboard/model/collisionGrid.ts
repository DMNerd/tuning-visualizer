export interface Bounds1D {
  left: number;
  right: number;
}

export interface Bounds2D extends Bounds1D {
  top: number;
  bottom: number;
}

export type BucketStore<B> = Map<string, B[]>;

type BucketKeyVisitor<B> = (
  bounds: B,
  bucketSize: number,
  visit: (key: string) => void,
) => void;

function forEachBucketKey2D(
  bounds: Bounds2D,
  bucketSize: number,
  visit: (key: string) => void,
) {
  const startX = Math.floor(bounds.left / bucketSize);
  const endX = Math.floor(bounds.right / bucketSize);
  const startY = Math.floor(bounds.top / bucketSize);
  const endY = Math.floor(bounds.bottom / bucketSize);
  for (let bx = startX; bx <= endX; bx += 1) {
    for (let by = startY; by <= endY; by += 1) {
      visit(`${bx}:${by}`);
    }
  }
}

function forEachBucketKey1D(
  bounds: Bounds1D,
  bucketSize: number,
  visit: (key: string) => void,
) {
  const startX = Math.floor(bounds.left / bucketSize);
  const endX = Math.floor(bounds.right / bucketSize);
  for (let bx = startX; bx <= endX; bx += 1) {
    visit(String(bx));
  }
}

const overlapsX = (a: Bounds1D, b: Bounds1D) =>
  a.left < b.right && a.right > b.left;
const overlapsXY = (a: Bounds2D, b: Bounds2D) =>
  overlapsX(a, b) && a.top < b.bottom && a.bottom > b.top;

function collidesInBuckets<B>(
  forEachBucketKey: BucketKeyVisitor<B>,
  overlaps: (a: B, b: B) => boolean,
  bounds: B,
  bucketStore: BucketStore<B>,
  bucketSize: number,
) {
  let collided = false;
  forEachBucketKey(bounds, bucketSize, (key) => {
    if (collided) return;
    const bucket = bucketStore.get(key);
    if (!bucket) return;
    for (let i = 0; i < bucket.length; i += 1) {
      if (overlaps(bounds, bucket[i])) {
        collided = true;
        return;
      }
    }
  });
  return collided;
}

function addToBuckets<B>(
  forEachBucketKey: BucketKeyVisitor<B>,
  bounds: B,
  bucketStore: BucketStore<B>,
  bucketSize: number,
) {
  forEachBucketKey(bounds, bucketSize, (key) => {
    const bucket = bucketStore.get(key);
    if (bucket) bucket.push(bounds);
    else bucketStore.set(key, [bounds]);
  });
}

export function collides2D(
  bounds: Bounds2D,
  bucketStore: BucketStore<Bounds2D>,
  bucketSize: number,
) {
  return collidesInBuckets(
    forEachBucketKey2D,
    overlapsXY,
    bounds,
    bucketStore,
    bucketSize,
  );
}

export function addBounds2D(
  bounds: Bounds2D,
  bucketStore: BucketStore<Bounds2D>,
  bucketSize: number,
) {
  addToBuckets(forEachBucketKey2D, bounds, bucketStore, bucketSize);
}

export function collides1D(
  bounds: Bounds1D,
  bucketStore: BucketStore<Bounds1D>,
  bucketSize: number,
) {
  return collidesInBuckets(
    forEachBucketKey1D,
    overlapsX,
    bounds,
    bucketStore,
    bucketSize,
  );
}

export function addBounds1D(
  bounds: Bounds1D,
  bucketStore: BucketStore<Bounds1D>,
  bucketSize: number,
) {
  addToBuckets(forEachBucketKey1D, bounds, bucketStore, bucketSize);
}
