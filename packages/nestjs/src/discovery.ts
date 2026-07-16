import "reflect-metadata";
import {
  ApplicationConfig,
  DiscoveryService,
  MetadataScanner,
  Reflector,
} from "@nestjs/core";
import { Injectable } from "@nestjs/common";
import { RequestMethod } from "@nestjs/common";
import type { HttpMethod, Route } from "./types";

const PATH_METADATA = "path";
const METHOD_METADATA = "method";

// Cuma 5 method yang dashboard dukung. @All / wildcard di-skip (lihat memory Q12).
const METHOD_MAP: Partial<Record<RequestMethod, HttpMethod>> = {
  [RequestMethod.GET]: "GET",
  [RequestMethod.POST]: "POST",
  [RequestMethod.PUT]: "PUT",
  [RequestMethod.DELETE]: "DELETE",
  [RequestMethod.PATCH]: "PATCH",
};

function joinPath(controllerPath: string, methodPath: string): string {
  const a = (controllerPath || "").replace(/^\/|\/$/g, "");
  const b = (methodPath || "").replace(/^\/|\/$/g, "");
  const joined = [a, b].filter(Boolean).join("/");
  return "/" + joined;
}

/**
 * Baca semua @Controller/@Get/@Post/dst via DiscoveryService + Reflector.
 * Global prefix (app.setGlobalPrefix) dibaca dari ApplicationConfig runtime —
 * gak perlu user isi manual lagi. Versioning tetap tidak didukung.
 */
@Injectable()
export class RouteDiscovery {
  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
    private readonly applicationConfig: ApplicationConfig,
  ) {}

  discover(): Route[] {
    const controllers = this.discoveryService.getControllers();
    const globalPrefix = this.applicationConfig.getGlobalPrefix();
    const out: Route[] = [];

    for (const wrapper of controllers) {
      const { instance, metatype } = wrapper;
      if (!instance || !metatype) continue;

      const controllerPath: string =
        this.reflector.get(PATH_METADATA, metatype) ?? "";
      const prototype = Object.getPrototypeOf(instance);

      for (const methodName of this.metadataScanner.getAllMethodNames(
        prototype,
      )) {
        const handler = prototype[methodName];
        const methodPath: string | undefined = Reflect.getMetadata(
          PATH_METADATA,
          handler,
        );
        const requestMethod: RequestMethod | undefined = Reflect.getMetadata(
          METHOD_METADATA,
          handler,
        );
        if (methodPath === undefined || requestMethod === undefined) continue;

        const method = METHOD_MAP[requestMethod];
        if (!method) continue; // skip @All / unsupported method

        const paths = Array.isArray(methodPath) ? methodPath : [methodPath];
        for (const p of paths) {
          out.push({
            method,
            path: joinPath(globalPrefix, joinPath(controllerPath, p)),
          });
        }
      }
    }

    // Dedup (route bisa muncul ganda kalau controller ke-register lebih dari sekali).
    const seen = new Map<string, Route>();
    for (const r of out) seen.set(`${r.method} ${r.path}`, r);
    return [...seen.values()];
  }
}
