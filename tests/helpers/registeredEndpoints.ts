import { Express } from 'express';

interface RouteLayer {
  regexp: RegExp;
  keys: Array<{ name: string }>;
  route?: { path: string; methods: Record<string, boolean> };
  handle: { stack?: RouteLayer[] };
}

const MOUNT_PATH_ENDING = '\\/?(?=\\/|$)';
const MOUNT_PATH_PARAMETER = '(?:\\/([^/]+?))';

function readMountPath({ regexp, keys }: RouteLayer): string {
  const pathPattern = regexp.source.replace(/^\^/, '').replace(MOUNT_PATH_ENDING, '');
  const pathWithParameters = keys.reduce(
    (path, key) => path.replace(MOUNT_PATH_PARAMETER, `/{${key.name}}`),
    pathPattern,
  );
  return pathWithParameters.replace(/\\/g, '');
}

function toDocumentedPath(mountPath: string, routePath: string): string {
  const fullPath = `${mountPath}${routePath}`.replace(/:(\w+)/g, '{$1}');
  return fullPath.replace(/\/$/, '');
}

function collectEndpoints(layers: RouteLayer[], mountPath = ''): string[] {
  return layers.flatMap((layer) => {
    if (layer.route) {
      const path = toDocumentedPath(mountPath, layer.route.path);
      return Object.keys(layer.route.methods).map((method) => `${method} ${path}`);
    }
    if (layer.handle.stack) {
      return collectEndpoints(layer.handle.stack, `${mountPath}${readMountPath(layer)}`);
    }
    return [];
  });
}

export function listRegisteredEndpoints(app: Express): string[] {
  return collectEndpoints(app._router.stack);
}
