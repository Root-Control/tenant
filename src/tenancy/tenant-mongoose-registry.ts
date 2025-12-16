import { Injectable, OnModuleDestroy } from '@nestjs/common';
import mongoose, { Connection } from 'mongoose';
import type { TenantConfig } from './tenant-config.resolver';

@Injectable()
export class TenantMongooseRegistry implements OnModuleDestroy {
  // single-flight: evita 10 conexiones paralelas por 10 requests concurrentes
  private connPromises = new Map<string, Promise<Connection>>();

  async getConnection(tenant: TenantConfig): Promise<Connection> {
    const slug = tenant.slug;
    const existing = this.connPromises.get(slug);
    if (existing) return existing;

    // ⚠️ createConnection SOLO aquí (regla dura)
    const p = mongoose
      .createConnection(tenant.mongodbUri, {
        // opciones defensivas para que no se quede colgado y te mate watch
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
      })
      .asPromise();

    // setear ANTES de await (single-flight real)
    this.connPromises.set(slug, p);

    // si falla, limpia cache para permitir retry
    p.catch(() => {
      this.connPromises.delete(slug);
    });

    return p;
  }

  async onModuleDestroy(): Promise<void> {
    // cerrar lo que esté resuelto; si la Promise no resolvió aún, ignorar
    const entries = Array.from(this.connPromises.entries());
    await Promise.all(
      entries.map(async ([slug, prom]) => {
        try {
          const conn = await prom;
          await conn.close();
        } catch {
          // no-op
          this.connPromises.delete(slug);
        }
      }),
    );
  }
}

