import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../errors/app-error';
import type { SignedUpload, StorageRepository } from '../ports';

/** Stockage Supabase privé : URLs signées d'upload (≤10 min) et de lecture (≤5 min). */
export class SupabaseStorageRepository implements StorageRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly bucket: string,
  ) {}

  async createSignedUploadUrl(path: string, ttlSeconds: number): Promise<SignedUpload> {
    const { data, error } = await this.client.storage.from(this.bucket).createSignedUploadUrl(path);
    if (error || !data) throw this.storageError(error?.message);
    return {
      url: data.signedUrl,
      token: data.token,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  }

  async createSignedUrl(path: string, ttlSeconds: number): Promise<SignedUpload> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUrl(path, ttlSeconds);
    if (error || !data) throw this.storageError(error?.message);
    return {
      url: data.signedUrl,
      token: '',
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  }

  async exists(path: string): Promise<boolean> {
    const { data, error } = await this.client.storage.from(this.bucket).exists(path);
    if (error) throw this.storageError(error.message);
    return data === true;
  }

  async download(path: string): Promise<Uint8Array> {
    const { data, error } = await this.client.storage.from(this.bucket).download(path);
    if (error || !data) throw this.storageError(error?.message);
    return new Uint8Array(await data.arrayBuffer());
  }

  private storageError(detail: string | undefined): AppError {
    return new AppError(
      'STORAGE_ERROR',
      502,
      'Le stockage sécurisé est momentanément indisponible.',
      detail ? [{ path: 'storage', message: detail }] : undefined,
    );
  }
}
