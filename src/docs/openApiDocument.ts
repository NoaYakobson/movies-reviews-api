const bearerSecurity = [{ bearerAuth: [] }];

function schemaReference(schemaName: string) {
  return { $ref: `#/components/schemas/${schemaName}` };
}

function responseReference(responseName: string) {
  return { $ref: `#/components/responses/${responseName}` };
}

function parameterReference(parameterName: string) {
  return { $ref: `#/components/parameters/${parameterName}` };
}

function jsonBody(schema: object) {
  return { required: true, content: { 'application/json': { schema } } };
}

function jsonResponse(description: string, schema: object) {
  return { description, content: { 'application/json': { schema } } };
}

function wrappedIn(propertyName: string, schemaName: string) {
  return {
    type: 'object',
    properties: { [propertyName]: schemaReference(schemaName) },
  };
}

function pageOf(propertyName: string, schemaName: string) {
  return {
    type: 'object',
    properties: {
      [propertyName]: { type: 'array', items: schemaReference(schemaName) },
      pagination: schemaReference('Pagination'),
    },
  };
}

const noContentResponse = { description: 'Deleted' };

const searchParameter = (name: string, description: string) => ({
  name,
  in: 'query',
  required: false,
  description,
  schema: { type: 'string' },
});

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Movie Reviews API',
    version: '1.0.0',
    description:
      'REST API for managing movies and their reviews. Reading is open to everyone. ' +
      'Creating, editing and deleting require a JWT: register or log in, then click Authorize and paste the accessToken. ' +
      'Only the creator of a movie or review, or an admin, can change it. User management is for admins only.',
  },
  tags: [
    { name: 'Health' },
    { name: 'Auth', description: 'Registration, login and the current user' },
    { name: 'Movies', description: 'Movies with search, pagination and ratings' },
    { name: 'Reviews', description: 'One review per user per movie, rated 1 to 10' },
    { name: 'Users', description: 'User management, admins only' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check that the service is running',
        responses: {
          200: jsonResponse('The service is running', {
            type: 'object',
            properties: { status: { type: 'string', example: 'ok' } },
          }),
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        description: 'New users always get the user role.',
        requestBody: jsonBody(schemaReference('RegisterInput')),
        responses: {
          201: jsonResponse('Registered', schemaReference('AuthenticationResult')),
          400: responseReference('BadRequest'),
          409: responseReference('Conflict'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive an access token',
        requestBody: jsonBody(schemaReference('LoginInput')),
        responses: {
          200: jsonResponse('Logged in', schemaReference('AuthenticationResult')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get the current user',
        security: bearerSecurity,
        responses: {
          200: jsonResponse('The current user', wrappedIn('user', 'User')),
          401: responseReference('Unauthorized'),
        },
      },
    },
    '/api/movies': {
      get: {
        tags: ['Movies'],
        summary: 'List and search movies',
        description: 'Text filters ignore case. Each movie includes its average rating and review count.',
        parameters: [
          searchParameter('search', 'Part of the title'),
          searchParameter('genre', 'A whole genre, for example drama'),
          searchParameter('director', 'Part of the director name'),
          searchParameter('actor', 'Part of an actor name'),
          { name: 'year', in: 'query', required: false, schema: { type: 'integer', example: 2008 } },
          parameterReference('Page'),
          parameterReference('Limit'),
        ],
        responses: {
          200: jsonResponse('One page of movies', pageOf('movies', 'MovieWithRating')),
          400: responseReference('BadRequest'),
        },
      },
      post: {
        tags: ['Movies'],
        summary: 'Add a movie',
        security: bearerSecurity,
        requestBody: jsonBody(schemaReference('MovieInput')),
        responses: {
          201: jsonResponse('Created', wrappedIn('movie', 'Movie')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
        },
      },
    },
    '/api/movies/{id}': {
      get: {
        tags: ['Movies'],
        summary: 'Get movie details with its average rating and review count',
        parameters: [parameterReference('Id')],
        responses: {
          200: jsonResponse('The movie', wrappedIn('movie', 'MovieWithRating')),
          400: responseReference('BadRequest'),
          404: responseReference('NotFound'),
        },
      },
      put: {
        tags: ['Movies'],
        summary: 'Update a movie (creator or admin)',
        description: 'Send only the fields to change.',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        requestBody: jsonBody(schemaReference('MovieUpdate')),
        responses: {
          200: jsonResponse('Updated', wrappedIn('movie', 'Movie')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
      delete: {
        tags: ['Movies'],
        summary: 'Delete a movie and its reviews (creator or admin)',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        responses: {
          204: noContentResponse,
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
    },
    '/api/movies/{movieId}/reviews': {
      get: {
        tags: ['Reviews'],
        summary: 'List the reviews of a movie',
        parameters: [parameterReference('MovieId'), parameterReference('Page'), parameterReference('Limit')],
        responses: {
          200: jsonResponse('One page of reviews', pageOf('reviews', 'Review')),
          400: responseReference('BadRequest'),
          404: responseReference('NotFound'),
        },
      },
      post: {
        tags: ['Reviews'],
        summary: 'Review a movie',
        description: 'Each user can review a movie once.',
        security: bearerSecurity,
        parameters: [parameterReference('MovieId')],
        requestBody: jsonBody(schemaReference('ReviewInput')),
        responses: {
          201: jsonResponse('Created', wrappedIn('review', 'Review')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          404: responseReference('NotFound'),
          409: responseReference('Conflict'),
        },
      },
    },
    '/api/reviews/{id}': {
      get: {
        tags: ['Reviews'],
        summary: 'Get a review',
        parameters: [parameterReference('Id')],
        responses: {
          200: jsonResponse('The review', wrappedIn('review', 'Review')),
          400: responseReference('BadRequest'),
          404: responseReference('NotFound'),
        },
      },
      put: {
        tags: ['Reviews'],
        summary: 'Update a review (author or admin)',
        description: 'Send only the fields to change.',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        requestBody: jsonBody(schemaReference('ReviewUpdate')),
        responses: {
          200: jsonResponse('Updated', wrappedIn('review', 'Review')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
      delete: {
        tags: ['Reviews'],
        summary: 'Delete a review (author or admin)',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        responses: {
          204: noContentResponse,
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List users (admin)',
        security: bearerSecurity,
        parameters: [parameterReference('Page'), parameterReference('Limit')],
        responses: {
          200: jsonResponse('One page of users', pageOf('users', 'User')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
        },
      },
    },
    '/api/users/{id}/role': {
      patch: {
        tags: ['Users'],
        summary: 'Change the role of another user (admin)',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        requestBody: jsonBody(schemaReference('RoleInput')),
        responses: {
          200: jsonResponse('Updated', wrappedIn('user', 'User')),
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
    },
    '/api/users/{id}': {
      delete: {
        tags: ['Users'],
        summary: 'Delete another user and their reviews; their movies stay (admin)',
        security: bearerSecurity,
        parameters: [parameterReference('Id')],
        responses: {
          204: noContentResponse,
          400: responseReference('BadRequest'),
          401: responseReference('Unauthorized'),
          403: responseReference('Forbidden'),
          404: responseReference('NotFound'),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    parameters: {
      Id: { name: 'id', in: 'path', required: true, schema: { type: 'string', example: '665f1c2b8a1e4b2f9c3d4e5f' } },
      MovieId: {
        name: 'movieId',
        in: 'path',
        required: true,
        schema: { type: 'string', example: '665f1c2b8a1e4b2f9c3d4e5f' },
      },
      Page: { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } },
      Limit: {
        name: 'limit',
        in: 'query',
        required: false,
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
      },
    },
    responses: {
      BadRequest: jsonResponse('Invalid input', schemaReference('Error')),
      Unauthorized: jsonResponse('Missing, invalid or expired token, or wrong credentials', schemaReference('Error')),
      Forbidden: jsonResponse('Not allowed to perform this action', schemaReference('Error')),
      NotFound: jsonResponse('Not found', schemaReference('Error')),
      Conflict: jsonResponse('Already exists', schemaReference('Error')),
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Validation failed' },
          details: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'rating' },
                message: { type: 'string', example: 'Number must be less than or equal to 10' },
              },
            },
          },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Noa' },
          email: { type: 'string', format: 'email', example: 'noa@example.com' },
          password: { type: 'string', minLength: 8, example: 'secret123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'noa@example.com' },
          password: { type: 'string', example: 'secret123' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Noa' },
          email: { type: 'string', example: 'noa@example.com' },
          role: { type: 'string', enum: ['user', 'admin'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthenticationResult: {
        type: 'object',
        properties: {
          user: schemaReference('User'),
          accessToken: { type: 'string' },
        },
      },
      RoleInput: {
        type: 'object',
        required: ['role'],
        properties: { role: { type: 'string', enum: ['user', 'admin'] } },
      },
      MovieInput: {
        type: 'object',
        required: ['title', 'releaseYear', 'genres', 'director'],
        properties: {
          title: { type: 'string', example: 'The Dark Knight' },
          releaseYear: { type: 'integer', minimum: 1888, example: 2008 },
          genres: { type: 'array', minItems: 1, items: { type: 'string' }, example: ['Action', 'Drama'] },
          director: { type: 'string', example: 'Christopher Nolan' },
          actors: { type: 'array', items: { type: 'string' }, example: ['Christian Bale', 'Heath Ledger'] },
          description: { type: 'string', example: 'Batman faces the Joker.' },
        },
      },
      MovieUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string' },
          releaseYear: { type: 'integer', minimum: 1888 },
          genres: { type: 'array', minItems: 1, items: { type: 'string' } },
          director: { type: 'string' },
          actors: { type: 'array', items: { type: 'string' } },
          description: { type: 'string' },
        },
        example: { title: 'The Dark Knight Rises', releaseYear: 2012 },
      },
      Movie: {
        allOf: [
          schemaReference('MovieInput'),
          {
            type: 'object',
            properties: {
              id: { type: 'string' },
              createdBy: { type: 'string', description: 'Id of the user who added the movie' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      MovieWithRating: {
        allOf: [
          schemaReference('Movie'),
          {
            type: 'object',
            properties: {
              averageRating: {
                type: 'number',
                nullable: true,
                example: 7.7,
                description: 'Rounded to one decimal, null when there are no reviews',
              },
              reviewCount: { type: 'integer', example: 3 },
            },
          },
        ],
      },
      ReviewInput: {
        type: 'object',
        required: ['rating'],
        properties: {
          rating: { type: 'integer', minimum: 1, maximum: 10, example: 8 },
          text: { type: 'string', example: 'Great movie' },
        },
      },
      ReviewUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          rating: { type: 'integer', minimum: 1, maximum: 10 },
          text: { type: 'string' },
        },
        example: { rating: 9 },
      },
      Review: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          movie: { type: 'string', description: 'Id of the reviewed movie' },
          user: {
            type: 'object',
            properties: { id: { type: 'string' }, name: { type: 'string', example: 'Noa' } },
          },
          rating: { type: 'integer', example: 8 },
          text: { type: 'string', example: 'Great movie' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};
