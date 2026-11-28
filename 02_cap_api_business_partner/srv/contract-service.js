const cds = require('@sap/cds');

module.exports = class ContractService extends cds.ApplicationService {
  async init() {
    const { Customers, Contracts } = this.entities;
    const s4 = await cds.connect.to('API_BUSINESS_PARTNER');

    // Lecture des clients déléguée à S/4HANA : filtres, tri et pagination partent avec la requête.
    this.on('READ', Customers, (req) => appelerS4(req, () => s4.run(req.query)));

    // Le client doit exister dans S/4HANA et ne pas être bloqué ; son nom est recopié sur le contrat.
    this.before(['CREATE', 'UPDATE'], Contracts, async (req) => {
      const numero = req.data.Customer;
      if (!numero) return;
      const client = await appelerS4(req, () =>
        s4.run(SELECT.one.from(Customers).columns('BusinessPartnerFullName', 'BusinessPartnerIsBlocked').where({ BusinessPartner: numero }))
      );
      if (!client) return req.reject(400, `Client ${numero} inconnu dans S/4HANA`, 'Customer');
      if (client.BusinessPartnerIsBlocked) return req.reject(409, `Client ${numero} bloqué dans S/4HANA`, 'Customer');
      req.data.CustomerName = client.BusinessPartnerFullName;
    });

    // Une panne de S/4HANA devient une erreur 503 lisible au lieu d'une erreur technique.
    async function appelerS4(req, appel) {
      try {
        return await appel();
      } catch (e) {
        cds.log('s4').error('Appel API_BUSINESS_PARTNER en échec', e);
        return req.reject(503, 'S/4HANA indisponible, réessayer plus tard');
      }
    }

    return super.init();
  }
};
