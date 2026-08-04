export const environment = {
  production: false,
  /**
   * Relative on purpose. In development the Angular dev-server proxy forwards
   * /api/v1 to the Express server, which keeps requests same-origin so the
   * httpOnly refresh cookie is sent. In production the API is served from the
   * same host, so the same path works unchanged.
   */
  apiUrl: '/api/v1',
};
