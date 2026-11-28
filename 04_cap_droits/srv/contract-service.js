const cds = require('@sap/cds');

const LOG = cds.log('s4');
const SEUIL_MWH = 1000;

module.exports = class ContractService extends cds.ApplicationService {
  async init() {
    const { Customers, Contracts } = this.entities;
    const s4 = await cds.connect.to('API_BUSINESS_PARTNER');

    // Lecture des clients déléguée à S/4HANA : filtres, tri et pagination partent avec la requête.
    this.on('READ', Customers, (req) => appelerS4(req, () => s4.run(req.query)));

    // Contrôles enchaînés dans un seul handler : CAP exécute les before en parallèle, un refus ne doit pas couper un appel S/4HANA en cours.
    this.before(['CREATE', 'UPDATE'], Contracts, async (req) => {
      // Règle liée au rôle, vérifiée d'abord car elle ne demande aucun appel externe.
      if (Number(req.data.AnnualVolumeMWh) > SEUIL_MWH && !req.user.is('Responsable'))
        return req.reject(403, `Un volume supérieur à ${SEUIL_MWH} MWh doit être engagé par un responsable`, 'AnnualVolumeMWh');

      // Le client doit exister dans S/4HANA et ne pas être bloqué ; son nom est recopié sur le contrat.
      const numero = req.data.Customer;
      if (!numero) return;
      const client = await appelerS4(req, () =>
        s4.run(SELECT.one.from(Customers).columns('BusinessPartnerFullName', 'BusinessPartnerIsBlocked').where({ BusinessPartner: numero }))
      );
      if (!client) return req.reject(400, `Client ${numero} inconnu dans S/4HANA`, 'Customer');
      if (client.BusinessPartnerIsBlocked) return req.reject(409, `Client ${numero} bloqué dans S/4HANA`, 'Customer');
      req.data.CustomerName = client.BusinessPartnerFullName;
    });

    // Notification S/4HANA : on relit le client par l'API puis on rafraîchit son nom sur ses contrats.
    s4.on('BusinessPartner.Changed', async (msg) => {
      const numero = msg.data.BusinessPartner;
      try {
        const client = await s4.run(SELECT.one.from(Customers).columns('BusinessPartnerFullName').where({ BusinessPartner: numero }));
        if (!client) return LOG.warn(`Événement reçu pour le client ${numero}, introuvable dans S/4HANA`);
        const nombre = await UPDATE(Contracts)
          .set({ CustomerName: client.BusinessPartnerFullName })
          .where({ Customer: numero, CustomerName: { '!=': client.BusinessPartnerFullName } });
        LOG.info(`Client ${numero} modifié dans S/4HANA : ${nombre} contrat(s) mis à jour`);
      } catch (e) {
        LOG.error(`Traitement de l'événement du client ${numero} en échec`, e);
        throw e;
      }
    });

    // Une panne de S/4HANA devient une erreur 503 lisible au lieu d'une erreur technique.
    async function appelerS4(req, appel) {
      try {
        return await appel();
      } catch (e) {
        LOG.error('Appel API_BUSINESS_PARTNER en échec', e);
        return req.reject(503, 'S/4HANA indisponible, réessayer plus tard');
      }
    }

    return super.init();
  }
};
