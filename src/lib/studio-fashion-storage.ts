import type { FashionAnalysis, FashionBrief, FashionJob, FashionPlan } from "./studio-fashion";

export interface FashionProduct {
  id: string;
  updatedAt: number;
  brief: FashionBrief;
  photos: { file: File; role: string }[];
  modelPhoto?: File;
  analysis?: FashionAnalysis;
  plans: FashionPlan[];
  selectedPlanId?: string;
  selectedShotIds?: string[];
}

let database: Promise<IDBDatabase> | undefined;
function openDatabase() {
  return database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("aigokey-fashion", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("products", { keyPath: "id" });
      request.result.createObjectStore("jobs", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
  });
}

async function transaction<T>(name: "products" | "jobs", mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const request = action(tx.objectStore(name));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const readFashionProducts = () => transaction("products", "readonly", store => store.getAll()) as Promise<FashionProduct[]>;
export const saveFashionProduct = (product: FashionProduct) => transaction("products", "readwrite", store => store.put(product));
export const deleteFashionProduct = (id: string) => transaction("products", "readwrite", store => store.delete(id));
export const readFashionJobs = () => transaction("jobs", "readonly", store => store.getAll()) as Promise<FashionJob[]>;
export const saveFashionJob = (job: FashionJob) => transaction("jobs", "readwrite", store => store.put(job));
export const deleteFashionJob = (id: string) => transaction("jobs", "readwrite", store => store.delete(id));

export async function saveFashionJobs(jobs: FashionJob[]) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("jobs", "readwrite");
    const store = tx.objectStore("jobs");
    for (const job of jobs) store.add(job);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export async function claimFashionReview(id: string) {
  const db = await openDatabase();
  return new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction("jobs", "readwrite");
    const store = tx.objectStore("jobs");
    const request = store.get(id);
    let claimed = false;
    request.onsuccess = () => {
      const job: FashionJob | undefined = request.result;
      if (!job?.autoReview) return;
      store.put({ ...job, autoReview: false });
      claimed = true;
    };
    tx.oncomplete = () => resolve(claimed);
    tx.onabort = () => reject(tx.error);
  });
}

// Claim the job in a single transaction so two open tabs cannot both submit it.
export async function claimFashionJob(id: string) {
  const db = await openDatabase();
  return new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction("jobs", "readwrite");
    const store = tx.objectStore("jobs");
    const request = store.get(id);
    let claimed = false;
    request.onsuccess = () => {
      const job: FashionJob | undefined = request.result;
      if (job?.state !== "queued") return;
      store.put({ ...job, state: "running", recordId: id });
      claimed = true;
    };
    tx.oncomplete = () => resolve(claimed);
    tx.onabort = () => reject(tx.error);
  });
}
