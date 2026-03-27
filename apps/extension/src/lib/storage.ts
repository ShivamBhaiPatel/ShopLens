export async function storageGet<T>(key: string): Promise<T | null> {
  try {
    const result = await chrome.storage.local.get(key);
    const value = result[key] as T | undefined;
    return value ?? null;
  } catch (err) {
    console.error('[ShopLens] storage.get failed for key:', key, err);
    return null;
  }
}

export async function storageSet<T>(key: string, value: T): Promise<void> {
  try {
    await chrome.storage.local.set({ [key]: value });
  } catch (err) {
    console.error('[ShopLens] storage.set failed for key:', key, err);
    throw err;
  }
}

export async function storageRemove(key: string): Promise<void> {
  try {
    await chrome.storage.local.remove(key);
  } catch (err) {
    console.error('[ShopLens] storage.remove failed for key:', key, err);
    throw err;
  }
}
