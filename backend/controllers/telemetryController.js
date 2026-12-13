export function createTelemetryController(esp32Service) {
  return {
    async getStatus(req, res) {
      const force = req.query.force === '1' || req.query.force === 'true';
      const status = await esp32Service.getStatus(force);
      res.status(200).json(status);
    },

    async triggerAction(req, res) {
      const action = req.query.action ?? req.body?.action;
      try {
        const result = await esp32Service.sendAction(action);
        res.status(result.ok ? 200 : 400).json(result);
      } catch (err) {
        const code = err.statusCode || 500;
        res.status(code).json({
          ok: false,
          action: String(action || ''),
          error: code === 503 ? 'ESP32 Offline' : 'Action Failed',
          message: err.message
        });
      }
    },

    async getTrees(req, res) {
      const status = await esp32Service.getStatus();
      res.status(200).json({
        esp32Connected: status.esp32Connected,
        activeTree: status.tree,
        totalTrees: status.totalTrees,
        monitored: status.monitored,
        trees: status.treeSummaries,
        storage: status.storage
      });
    },

    getConfig(req, res) {
      res.status(200).json(esp32Service.getConfigSummary());
    },

    async updateConfig(req, res) {
      try {
        const summary = esp32Service.updateEsp32Url(req.body?.esp32Url);
        const status = await esp32Service.getStatus(true);
        res.status(200).json({
          ok: true,
          ...summary,
          status
        });
      } catch (err) {
        res.status(400).json({
          ok: false,
          message: err.message
        });
      }
    },

    async getHealth(req, res) {
      const status = await esp32Service.getStatus();
      res.status(200).json({
        ok: true,
        service: 'rubber-tree-backend',
        esp32Connected: status.esp32Connected,
        connectionStatus: status.connectionStatus,
        esp32Url: status.esp32Url
      });
    }
  };
}
