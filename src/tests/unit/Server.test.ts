import request from 'supertest';
import app from '../../server';

/**
 * Test the root path
 * Best Practices Demonstrated:
 * - Use of Jest for testing
 * - Supertest for HTTP assertions
 */
describe('API Endpoints', () => {
  // Before all tests, set up necessary preconditions
  beforeAll(async () => {
    // If there are any necessary setup steps like connecting to DB, etc.
  });

  // Close server and clean up connections after tests
  afterAll(done => {
    // Clean up operations like disconnecting DB
    done();
  });

  // Sample test for the root path
  it('should respond with a welcome message on GET /', async () => {
    const res = await request(app).get('/').send();
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('message', 'Welcome to the API');
  });

  // More tests can go here...
});
