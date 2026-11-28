const cds = require('@sap/cds');

const TERMINEE = 'C';

// Arrondi au centime pour éviter les écarts de calcul en virgule flottante.
const arrondir = (montant) => Math.round(Number(montant) * 100) / 100;

module.exports = class SalesService extends cds.ApplicationService {
  init() {
    const { SalesOrders, SalesOrderItems, BusinessPartners } = this.entities;

    // Une commande terminée ne se modifie plus et ne se supprime plus.
    this.before(['UPDATE', 'DELETE'], SalesOrders, async (req) => {
      const commande = await SELECT.one.from(req.subject).columns('OverallSDProcessStatus');
      if (commande?.OverallSDProcessStatus === TERMINEE) req.reject(409, 'Commande terminée, modification interdite');
    });

    // Règle de validation : le client donneur d'ordre doit exister.
    this.before(['CREATE', 'UPDATE'], SalesOrders, async (req) => {
      const bp = req.data.SoldToParty_BusinessPartner;
      if (bp === undefined) return;
      const existe = await SELECT.one.from(BusinessPartners).columns('BusinessPartner').where({ BusinessPartner: bp });
      if (!existe) req.error(400, `Business Partner ${bp} inconnu`, 'SoldToParty_BusinessPartner');
    });

    // Total calculé à partir des lignes envoyées avec la commande, comme un champ de cumul Salesforce.
    this.before(['CREATE', 'UPDATE'], SalesOrders, (req) => {
      if (!Array.isArray(req.data.Items)) return;
      req.data.TotalNetAmount = arrondir(req.data.Items.reduce((total, item) => total + Number(item.NetAmount ?? 0), 0));
    });

    // Ligne créée, modifiée ou supprimée seule : contrôle du statut puis recalcul du total en base.
    this.on(['CREATE', 'UPDATE', 'DELETE'], SalesOrderItems, async (req, next) => {
      const salesOrder = await commandeDeLaLigne(req);
      if (salesOrder === undefined) return next();
      const commande = await SELECT.one.from(SalesOrders, salesOrder).columns('OverallSDProcessStatus');
      if (commande?.OverallSDProcessStatus === TERMINEE) return req.reject(409, 'Commande terminée, modification interdite');
      const resultat = await next();
      await recalculerTotal(salesOrder);
      return resultat;
    });

    // Passage au statut terminé, refusé si la commande l'est déjà.
    this.on('complete', SalesOrders, async (req) => {
      const commande = await SELECT.one.from(req.subject).columns('OverallSDProcessStatus');
      if (!commande) return req.error(404, 'Commande introuvable');
      if (commande.OverallSDProcessStatus === TERMINEE) return req.error(409, 'Commande déjà terminée');
      await UPDATE(req.subject).set({ OverallSDProcessStatus: TERMINEE });
      return SELECT.one.from(req.subject);
    });

    // En création la clé de la commande est dans la requête, sinon on la lit sur la ligne existante.
    async function commandeDeLaLigne(req) {
      if (req.event === 'CREATE') return req.data.SalesOrder_SalesOrder;
      const ligne = await SELECT.one.from(req.subject).columns('SalesOrder_SalesOrder');
      return ligne?.SalesOrder_SalesOrder;
    }

    async function recalculerTotal(salesOrder) {
      const { total } = await SELECT.one.from(SalesOrderItems).columns('sum(NetAmount) as total').where({ SalesOrder_SalesOrder: salesOrder });
      await UPDATE(SalesOrders, salesOrder).set({ TotalNetAmount: arrondir(total ?? 0) });
    }

    return super.init();
  }
};
