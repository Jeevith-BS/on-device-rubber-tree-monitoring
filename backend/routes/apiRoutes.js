import { Router } from 'express';

export function createApiRoutes(controller) {
  const router = Router();

  router.get('/health', controller.getHealth);
  router.get('/status', controller.getStatus);
  router.get('/action', controller.triggerAction);
  router.post('/action', controller.triggerAction);
  router.get('/trees', controller.getTrees);
  router.get('/config', controller.getConfig);
  router.post('/config', controller.updateConfig);

  return router;
}
