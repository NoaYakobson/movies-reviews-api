import request from 'supertest';
import { createApp } from '../../src/app';
import { listRegisteredEndpoints } from '../helpers/registeredEndpoints';

const app = createApp();

interface DocumentedOperation {
  security?: Array<Record<string, string[]>>;
  responses: Record<string, unknown>;
}

interface OpenApiDocument {
  openapi: string;
  paths: Record<string, Record<string, DocumentedOperation>>;
  components: { securitySchemes: Record<string, unknown> };
}

const documentationEndpoint = 'get /api-docs.json';

const publicEndpoints = [
  'get /health',
  'post /api/auth/register',
  'post /api/auth/login',
  'get /api/movies',
  'get /api/movies/{id}',
  'get /api/movies/{movieId}/reviews',
  'get /api/reviews/{id}',
];

const protectedEndpoints = [
  'get /api/auth/me',
  'post /api/movies',
  'put /api/movies/{id}',
  'delete /api/movies/{id}',
  'post /api/movies/{movieId}/reviews',
  'put /api/reviews/{id}',
  'delete /api/reviews/{id}',
  'get /api/users',
  'patch /api/users/{id}/role',
  'delete /api/users/{id}',
];

async function fetchOpenApiDocument(): Promise<OpenApiDocument> {
  const response = await request(app).get('/api-docs.json');
  return response.body;
}

function findOperation(document: OpenApiDocument, endpoint: string): DocumentedOperation {
  const [method, path] = endpoint.split(' ');
  return document.paths[path][method];
}

describe('Swagger documentation', () => {
  it('serves the Swagger UI page', async () => {
    const response = await request(app).get('/api-docs/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/html/);
    expect(response.text).toContain('swagger-ui');
  });

  it('serves an OpenAPI 3 document with a bearer token scheme', async () => {
    const response = await request(app).get('/api-docs.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.components.securitySchemes.bearerAuth).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });

  it('documents exactly the endpoints registered in the server', async () => {
    const document = await fetchOpenApiDocument();

    const documentedEndpoints = Object.entries(document.paths).flatMap(([path, operations]) =>
      Object.keys(operations).map((method) => `${method} ${path}`),
    );

    const registeredEndpoints = listRegisteredEndpoints(app).filter(
      (endpoint) => endpoint !== documentationEndpoint,
    );

    expect(documentedEndpoints.sort()).toEqual(registeredEndpoints.sort());
  });

  it('checks the access rules of every registered endpoint', () => {
    const checkedEndpoints = [documentationEndpoint, ...publicEndpoints, ...protectedEndpoints];
    expect(checkedEndpoints.sort()).toEqual(listRegisteredEndpoints(app).sort());
  });

  it.each(protectedEndpoints)('requires a token and documents 401 for %s', async (endpoint) => {
    const operation = findOperation(await fetchOpenApiDocument(), endpoint);

    expect(operation.security).toEqual([{ bearerAuth: [] }]);
    expect(operation.responses).toHaveProperty('401');
  });

  it.each(publicEndpoints)('does not require a token for %s', async (endpoint) => {
    const operation = findOperation(await fetchOpenApiDocument(), endpoint);
    expect(operation.security).toBeUndefined();
  });
});
