/// <reference path="../.astro/types.d.ts" />

declare const __FOTOS__: string[];

declare namespace App {
  interface Locals {
    /** Enlace con el que entró esta persona (tabla "accesos" de Supabase). */
    acceso: { id: string; nombre: string };
    /** Motivo por el que no se puede comprobar el acceso (falta configuración o no responde la base de datos). */
    problema?: 'config' | 'bd';
  }
}
