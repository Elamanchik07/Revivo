import { Platform } from 'react-native';

/**
 * Cross-platform secure storage abstraction.
 * Uses expo-secure-store on native, localStorage on web.
 */
class Storage {
  private secureStore: any = null;

  private async getSecureStore() {
    if (Platform.OS === 'web') return null;
    if (!this.secureStore) {
      this.secureStore = require('expo-secure-store');
    }
    return this.secureStore;
  }

  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    const store = await this.getSecureStore();
    return store?.getItemAsync(key) ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return;
    }
    const store = await this.getSecureStore();
    await store?.setItemAsync(key, value);
  }

  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return;
    }
    const store = await this.getSecureStore();
    await store?.deleteItemAsync(key);
  }
}

export const storage = new Storage();
