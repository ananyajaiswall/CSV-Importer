/**
 * Run async tasks with a bounded concurrency limit while preserving input
 * order in the results array. Kept tiny and dependency-free.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const limit = Math.max(1, Math.min(concurrency, items.length || 1));

  async function runner(): Promise<void> {
    let index = cursor;
    cursor += 1;
    while (index < items.length) {
      results[index] = await worker(items[index]!, index);
      index = cursor;
      cursor += 1;
    }
  }

  await Promise.all(Array.from({ length: limit }, () => runner()));
  return results;
}
