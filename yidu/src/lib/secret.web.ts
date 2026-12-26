const memory = new Map<string, string>();

/** У браузері надійного сховища для ключів немає: ключ живе, поки відкрита сторінка. */
export const secret = {
  get: async (name: string): Promise<string | null> => memory.get(name) ?? null,
  set: async (name: string, value: string): Promise<void> => void memory.set(name, value),
  remove: async (name: string): Promise<void> => void memory.delete(name),
};
